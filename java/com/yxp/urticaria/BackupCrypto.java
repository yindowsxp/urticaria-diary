package com.yxp.urticaria;

import java.io.EOFException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Arrays;

import javax.crypto.BadPaddingException;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * 备份包的加密容器实现。刻意不依赖任何 Android API，
 * 便于在桌面 JDK 上直接做单元测试。
 *
 * 容器格式（与 1.12.0 兼容）：
 * MAGIC(9) | version(1) | saltLen(1) | salt | ivLen(1) | iv | AES-GCM 密文
 */
final class BackupCrypto {

    static final byte[] MAGIC = new byte[]{'X', 'Q', 'J', 'B', 'A', 'C', 'K', 'U', 'P'};
    static final int FORMAT_VERSION = 1;
    static final int SALT_LENGTH = 16;
    static final int IV_LENGTH = 12;
    static final int PBKDF2_ITERATIONS = 120000;

    private static final int BUFFER_SIZE = 16384;
    private static final SecureRandom RANDOM = new SecureRandom();

    private BackupCrypto() {
    }

    static boolean hasMagic(byte[] prefix) {
        if (prefix == null || prefix.length < MAGIC.length) {
            return false;
        }
        for (int i = 0; i < MAGIC.length; i++) {
            if (prefix[i] != MAGIC[i]) {
                return false;
            }
        }
        return true;
    }

    static void encrypt(InputStream input, OutputStream output, String password) throws Exception {
        byte[] salt = new byte[SALT_LENGTH];
        byte[] iv = new byte[IV_LENGTH];
        RANDOM.nextBytes(salt);
        RANDOM.nextBytes(iv);
        SecretKeySpec key = deriveKey(password, salt);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));

        output.write(MAGIC);
        output.write(FORMAT_VERSION);
        output.write(salt.length);
        output.write(salt);
        output.write(iv.length);
        output.write(iv);
        output.flush();

        byte[] buffer = new byte[BUFFER_SIZE];
        int count;
        while ((count = input.read(buffer)) != -1) {
            if (count == 0) {
                continue;
            }
            byte[] encrypted = cipher.update(buffer, 0, count);
            if (encrypted != null && encrypted.length > 0) {
                output.write(encrypted);
            }
        }
        output.write(cipher.doFinal());
        output.flush();
    }

    static void decrypt(InputStream input, OutputStream output, String password) throws Exception {
        try {
            byte[] magic = new byte[MAGIC.length];
            readFully(input, magic);
            if (!hasMagic(magic)) {
                throw new Exception("不是有效的加密备份文件");
            }
            int version = input.read();
            if (version < 0) {
                throw new EOFException();
            }
            if (version != FORMAT_VERSION) {
                throw new Exception("不支持此加密备份版本：" + version);
            }
            int saltLength = input.read();
            if (saltLength != SALT_LENGTH) {
                throw new Exception("加密备份的 salt 长度无效");
            }
            byte[] salt = new byte[saltLength];
            readFully(input, salt);
            int ivLength = input.read();
            if (ivLength != IV_LENGTH) {
                throw new Exception("加密备份的 IV 长度无效");
            }
            byte[] iv = new byte[ivLength];
            readFully(input, iv);

            SecretKeySpec key = deriveKey(password, salt);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            try {
                byte[] buffer = new byte[BUFFER_SIZE];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (count == 0) {
                        continue;
                    }
                    byte[] plain = cipher.update(buffer, 0, count);
                    if (plain != null && plain.length > 0) {
                        output.write(plain);
                    }
                }
                output.write(cipher.doFinal());
            } catch (BadPaddingException e) {
                throw new Exception("密码错误或备份文件已损坏", e);
            }
        } catch (EOFException e) {
            throw new Exception("加密备份头不完整", e);
        }
    }

    static SecretKeySpec deriveKey(String password, byte[] salt) throws GeneralSecurityException {
        char[] chars = password.toCharArray();
        PBEKeySpec spec = null;
        try {
            spec = new PBEKeySpec(chars, salt, PBKDF2_ITERATIONS, 256);
            byte[] encoded = null;
            try {
                encoded = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                        .generateSecret(spec).getEncoded();
                return new SecretKeySpec(encoded, "AES");
            } finally {
                if (encoded != null) {
                    Arrays.fill(encoded, (byte) 0);
                }
            }
        } catch (NoSuchAlgorithmException e) {
            // Android 7.x 走等价的手写实现
        } finally {
            Arrays.fill(chars, (char) 0);
            if (spec != null) {
                spec.clearPassword();
            }
        }
        return deriveKeyFallback(password, salt);
    }

    private static SecretKeySpec deriveKeyFallback(String password, byte[] salt)
            throws GeneralSecurityException {
        byte[] passwordBytes = password.getBytes(StandardCharsets.UTF_8);
        byte[] initial = new byte[salt.length + 4];
        byte[] u = null;
        byte[] result = null;
        try {
            System.arraycopy(salt, 0, initial, 0, salt.length);
            initial[initial.length - 1] = 1;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(passwordBytes, "HmacSHA256"));
            u = mac.doFinal(initial);
            result = u.clone();
            for (int iteration = 1; iteration < PBKDF2_ITERATIONS; iteration++) {
                u = mac.doFinal(u);
                for (int i = 0; i < result.length; i++) {
                    result[i] ^= u[i];
                }
            }
            return new SecretKeySpec(result, "AES");
        } finally {
            Arrays.fill(passwordBytes, (byte) 0);
            if (u != null) {
                Arrays.fill(u, (byte) 0);
            }
            if (result != null) {
                Arrays.fill(result, (byte) 0);
            }
        }
    }

    private static void readFully(InputStream input, byte[] target) throws Exception {
        int offset = 0;
        while (offset < target.length) {
            int count = input.read(target, offset, target.length - offset);
            if (count < 0) {
                throw new EOFException();
            }
            offset += count;
        }
    }
}
