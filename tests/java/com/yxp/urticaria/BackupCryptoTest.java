package com.yxp.urticaria;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * BackupCrypto 的桌面 JDK 单元测试（不依赖 Android / JUnit）。
 * 覆盖：加密包不含明文口令、正确口令可还原、错误口令失败、头不完整报错、随机盐。
 */
public final class BackupCryptoTest {

    private static int passed = 0;
    private static int failed = 0;

    public static void main(String[] args) throws Exception {
        testEncryptedBytesHidePassword();
        testRoundTripLargePayload();
        testRoundTripEmptyPayload();
        testWrongPasswordFails();
        testTruncatedHeaderFails();
        testMagicDetection();
        testRandomSaltPerEncryption();

        System.out.println("\n" + passed + " passed, " + failed + " failed");
        if (failed > 0) {
            System.exit(1);
        }
    }

    private static void testEncryptedBytesHidePassword() throws Exception {
        String password = "S3cret-Urticaria-2026";
        byte[] payload = "{\"attacks\":[],\"settings\":{\"backupEncrypted\":true}}"
                .getBytes(StandardCharsets.UTF_8);
        byte[] encrypted = encrypt(payload, password);

        ok(!contains(encrypted, password.getBytes(StandardCharsets.UTF_8)),
                "加密包字节中不含明文口令");
        ok(!contains(encrypted, payload), "加密包字节中不含明文数据");
    }

    private static void testRoundTripLargePayload() throws Exception {
        String password = "correct-horse-battery";
        byte[] payload = new byte[40000];
        for (int i = 0; i < payload.length; i++) {
            payload[i] = (byte) (i * 31 % 251);
        }
        byte[] decrypted = decrypt(encrypt(payload, password), password);
        ok(Arrays.equals(payload, decrypted), "正确口令可完整还原跨缓冲区的大数据");
    }

    private static void testRoundTripEmptyPayload() throws Exception {
        String password = "empty-payload-pass";
        byte[] decrypted = decrypt(encrypt(new byte[0], password), password);
        ok(decrypted.length == 0, "空数据可正确往返");
    }

    private static void testWrongPasswordFails() throws Exception {
        String password = "right-password-123";
        byte[] encrypted = encrypt("hello".getBytes(StandardCharsets.UTF_8), password);
        String message = null;
        try {
            decrypt(encrypted, "wrong-password-456");
        } catch (Exception e) {
            message = e.getMessage();
        }
        ok(message != null && message.contains("密码错误"), "错误口令解密失败并提示密码错误");
    }

    private static void testTruncatedHeaderFails() throws Exception {
        byte[] header = new byte[BackupCrypto.MAGIC.length + 2 + 5];
        System.arraycopy(BackupCrypto.MAGIC, 0, header, 0, BackupCrypto.MAGIC.length);
        header[BackupCrypto.MAGIC.length] = (byte) BackupCrypto.FORMAT_VERSION;
        header[BackupCrypto.MAGIC.length + 1] = (byte) BackupCrypto.SALT_LENGTH;
        String message = null;
        try {
            decrypt(header, "any-password");
        } catch (Exception e) {
            message = e.getMessage();
        }
        ok(message != null && message.contains("头不完整"), "加密头被截断时报错");
    }

    private static void testMagicDetection() {
        ok(BackupCrypto.hasMagic(BackupCrypto.MAGIC), "完整 MAGIC 可识别");
        ok(!BackupCrypto.hasMagic(new byte[]{'X', 'Q', 'J'}), "过短前缀不识别为加密包");
        byte[] other = BackupCrypto.MAGIC.clone();
        other[0] = 'Z';
        ok(!BackupCrypto.hasMagic(other), "错误 MAGIC 不识别");
    }

    private static void testRandomSaltPerEncryption() throws Exception {
        byte[] payload = "same-input".getBytes(StandardCharsets.UTF_8);
        byte[] first = encrypt(payload, "same-password");
        byte[] second = encrypt(payload, "same-password");
        ok(!Arrays.equals(first, second), "每次加密使用随机 salt/iv，密文不同");
        ok(Arrays.equals(decrypt(first, "same-password"), payload), "第一次密文仍可还原");
        ok(Arrays.equals(decrypt(second, "same-password"), payload), "第二次密文仍可还原");
    }

    private static byte[] encrypt(byte[] payload, String password) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        BackupCrypto.encrypt(new ByteArrayInputStream(payload), output, password);
        return output.toByteArray();
    }

    private static byte[] decrypt(byte[] encrypted, String password) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        BackupCrypto.decrypt(new ByteArrayInputStream(encrypted), output, password);
        return output.toByteArray();
    }

    private static boolean contains(byte[] haystack, byte[] needle) {
        if (needle.length == 0 || haystack.length < needle.length) {
            return false;
        }
        outer:
        for (int i = 0; i <= haystack.length - needle.length; i++) {
            for (int j = 0; j < needle.length; j++) {
                if (haystack[i + j] != needle[j]) {
                    continue outer;
                }
            }
            return true;
        }
        return false;
    }

    private static void ok(boolean condition, String name) {
        if (condition) {
            passed++;
            System.out.println("PASS " + name);
        } else {
            failed++;
            System.out.println("FAIL " + name);
        }
    }
}
