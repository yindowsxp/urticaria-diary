package com.yxp.urticaria;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Key;
import java.security.KeyStore;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipException;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;

import javax.crypto.BadPaddingException;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

public class BackupManager {

    private static final String SP = "urticaria";
    private static final String DATA = "data";
    private static final String KEY_DIR = "backup_dir";
    private static final String KEY_WRAPPED_PASSWORD = "backup_password_wrapped";
    private static final String KEY_WRAPPED_IV = "backup_password_iv";
    private static final String KEY_LAST_BACKUP = "backup_last";
    private static final String KEY_LAST_RESULT = "backup_result";
    private static final String KEY_ALIAS = "urticaria_backup_password_v1";

    private static final String ACTION_BACKUP = "com.yxp.urticaria.action.AUTO_BACKUP";
    private static final int ALARM_REQUEST_CODE = 31827;
    private static final String FILE_PREFIX = "XunQingJi-auto-";
    private static final String FILE_SUFFIX = ".xqjbackup";
    private static final String MIME = "application/zip";
    private static final int KEEP_BACKUPS = 7;

    private static final byte[] MAGIC = new byte[]{'X', 'Q', 'J', 'B', 'A', 'C', 'K', 'U', 'P'};
    private static final int FORMAT_VERSION = 1;
    private static final String MANIFEST_FORMAT = "XunQingJi";
    private static final int SALT_LENGTH = 16;
    private static final int IV_LENGTH = 12;
    private static final int PBKDF2_ITERATIONS = 120000;
    private static final int MAX_DATA_BYTES = 64 * 1024 * 1024;
    private static final int MAX_MANIFEST_BYTES = 1024 * 1024;
    private static final SecureRandom RANDOM = new SecureRandom();

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(SP, Context.MODE_PRIVATE);
    }

    private static Context app(Context context) {
        Context c = context.getApplicationContext();
        return c == null ? context : c;
    }

    public static synchronized String status(Context context) {
        Context c = app(context);
        try {
            SharedPreferences p = sp(c);
            JSONObject out = new JSONObject();
            out.put("dir", p.getString(KEY_DIR, ""));
            out.put("hasPassword", hasWrappedPassword(p));
            out.put("lastBackup", p.getLong(KEY_LAST_BACKUP, 0L));
            out.put("lastResult", p.getString(KEY_LAST_RESULT, ""));
            return out.toString();
        } catch (Exception e) {
            return "{\"dir\":\"\",\"hasPassword\":false,\"lastBackup\":0,\"lastResult\":\"\"}";
        }
    }

    public static synchronized void setDirectory(Context context, Uri treeUri) {
        Context c = app(context);
        SharedPreferences.Editor editor = sp(c).edit();
        if (treeUri == null) {
            editor.remove(KEY_DIR);
        } else {
            editor.putString(KEY_DIR, treeUri.toString());
        }
        editor.commit();
        schedule(c);
    }

    public static synchronized void configureEncryption(Context context, boolean enabled,
                                                         String password) throws Exception {
        Context c = app(context);
        if (!enabled) {
            boolean removed = sp(c).edit()
                    .remove(KEY_WRAPPED_PASSWORD)
                    .remove(KEY_WRAPPED_IV)
                    .commit();
            deleteWrappingKeyQuietly();
            updateEncryptionSetting(c, false);
            if (!removed) {
                throw new Exception("无法清除已保存的备份密码");
            }
            return;
        }
        if (password == null || password.length() == 0) {
            throw new Exception("启用加密备份需要非空密码");
        }

        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            if (store.containsAlias(KEY_ALIAS)) {
                store.deleteEntry(KEY_ALIAS);
            }

            KeyGenerator generator = KeyGenerator.getInstance(
                    KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(KEY_ALIAS,
                    KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setKeySize(256)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build();
            generator.init(spec);
            Key key = generator.generateKey();

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] plain = password.getBytes(StandardCharsets.UTF_8);
            byte[] wrapped;
            try {
                wrapped = cipher.doFinal(plain);
            } finally {
                Arrays.fill(plain, (byte) 0);
            }

            boolean saved = sp(c).edit()
                    .putString(KEY_WRAPPED_PASSWORD, Base64.encodeToString(wrapped, Base64.NO_WRAP))
                    .putString(KEY_WRAPPED_IV, Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP))
                    .commit();
            Arrays.fill(wrapped, (byte) 0);
            if (!saved) {
                throw new Exception("无法保存加密备份配置");
            }
            updateEncryptionSetting(c, true);
        } catch (Exception e) {
            sp(c).edit().remove(KEY_WRAPPED_PASSWORD).remove(KEY_WRAPPED_IV).commit();
            try {
                updateEncryptionSetting(c, false);
            } catch (Exception ignored) {
            }
            throw e;
        }
    }

    public static synchronized String runNow(Context context) throws Exception {
        Context c = app(context);
        File temporary = null;
        Uri created = null;
        boolean complete = false;
        try {
            String directory = sp(c).getString(KEY_DIR, "");
            if (directory.length() == 0) {
                throw new Exception("尚未选择备份目录");
            }
            Uri tree = Uri.parse(directory);
            if (!DocumentsContract.isTreeUri(tree)) {
                throw new Exception("备份目录不是有效的文档树授权");
            }

            String raw = sp(c).getString(DATA, "");
            JSONObject data = validateData(raw);
            boolean encrypted = isEncrypted(data);
            List<File> photos = photoFiles(c);
            long createdAt = System.currentTimeMillis();
            String requestedName = FILE_PREFIX
                    + new SimpleDateFormat("yyyy-MM-dd-HHmm", Locale.CHINA).format(new Date(createdAt))
                    + FILE_SUFFIX;

            temporary = File.createTempFile("xunqingji-backup-", ".zip", c.getCacheDir());
            writePackage(temporary, raw, data, photos, createdAt);

            String treeId = DocumentsContract.getTreeDocumentId(tree);
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, treeId);
            created = DocumentsContract.createDocument(c.getContentResolver(), parent, MIME, requestedName);
            if (created == null) {
                throw new Exception("无法在所选目录创建备份文件，请检查目录授权");
            }

            FileInputStream input = new FileInputStream(temporary);
            OutputStream output = c.getContentResolver().openOutputStream(created, "w");
            if (output == null) {
                input.close();
                throw new Exception("无法打开备份文件进行写入");
            }
            try {
                if (encrypted) {
                    encryptZip(input, output, requireSavedPassword(c));
                } else {
                    copy(input, output);
                    output.flush();
                }
            } finally {
                try {
                    input.close();
                } finally {
                    output.close();
                }
            }
            complete = true;

            String actualName = queryDisplayName(c, created);
            if (actualName.length() == 0) {
                actualName = requestedName;
            }
            cleanOldBackups(c, tree, created, createdAt);
            long finishedAt = System.currentTimeMillis();
            sp(c).edit()
                    .putLong(KEY_LAST_BACKUP, finishedAt)
                    .putString(KEY_LAST_RESULT, "已保存 " + actualName)
                    .commit();
            return actualName;
        } catch (Exception e) {
            if (created != null && !complete) {
                try {
                    c.getContentResolver().delete(created, null, null);
                } catch (Exception ignored) {
                }
            }
            String message = "备份失败：" + message(e);
            sp(c).edit().putString(KEY_LAST_RESULT, message).commit();
            throw new Exception(message, e);
        } finally {
            if (temporary != null && temporary.exists()) {
                temporary.delete();
            }
        }
    }

    public static synchronized int restore(Context context, Uri uri, String password) throws Exception {
        Context c = app(context);
        File temporary = null;
        try {
            if (uri == null) {
                throw new Exception("未选择备份文件");
            }
            InputStream opened = c.getContentResolver().openInputStream(uri);
            if (opened == null) {
                throw new Exception("无法打开备份文件");
            }
            BufferedInputStream input = new BufferedInputStream(opened);
            temporary = File.createTempFile("xunqingji-restore-", ".zip", c.getCacheDir());
            try {
                input.mark(MAGIC.length);
                byte[] prefix = new byte[MAGIC.length];
                int count = readUpTo(input, prefix);
                boolean encrypted = count == MAGIC.length && Arrays.equals(prefix, MAGIC);
                if (encrypted) {
                    if (password == null || password.length() == 0) {
                        throw new Exception("此备份已加密，请输入密码");
                    }
                    decryptZip(input, temporary, password);
                } else {
                    input.reset();
                    FileOutputStream output = new FileOutputStream(temporary);
                    try {
                        copy(input, output);
                    } finally {
                        output.close();
                    }
                }
            } finally {
                input.close();
            }

            int attacks = restorePackage(c, temporary);
            schedule(c);
            return attacks;
        } catch (Exception e) {
            if (e instanceof ZipException) {
                throw new Exception("恢复失败：备份 ZIP 已损坏或格式不正确", e);
            }
            throw new Exception("恢复失败：" + message(e), e);
        } finally {
            if (temporary != null && temporary.exists()) {
                temporary.delete();
            }
        }
    }

    public static synchronized void schedule(Context context) {
        Context c = app(context);
        AlarmManager alarms = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) {
            return;
        }
        Intent intent = new Intent(c, BackupReceiver.class);
        intent.setAction(ACTION_BACKUP);
        PendingIntent pending = PendingIntent.getBroadcast(c, ALARM_REQUEST_CODE, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(pending);

        String directory = sp(c).getString(KEY_DIR, "");
        if (directory.length() == 0) {
            pending.cancel();
            return;
        }
        try {
            JSONObject data = new JSONObject(sp(c).getString(DATA, "{}"));
            JSONObject settings = data.optJSONObject("settings");
            if (settings == null || !settings.optBoolean("backupEnabled", false)) {
                pending.cancel();
                return;
            }
            String time = settings.optString("backupTime", "03:00");
            int minutes = minutesOf(time);
            if (minutes < 0) {
                minutes = 180;
            }
            java.util.Calendar when = java.util.Calendar.getInstance();
            when.setTimeInMillis(System.currentTimeMillis());
            when.set(java.util.Calendar.HOUR_OF_DAY, minutes / 60);
            when.set(java.util.Calendar.MINUTE, minutes % 60);
            when.set(java.util.Calendar.SECOND, 0);
            when.set(java.util.Calendar.MILLISECOND, 0);
            if (when.getTimeInMillis() <= System.currentTimeMillis()) {
                when.add(java.util.Calendar.DAY_OF_YEAR, 1);
            }
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,
                    when.getTimeInMillis(), pending);
        } catch (Exception e) {
            alarms.cancel(pending);
            pending.cancel();
            sp(c).edit().putString(KEY_LAST_RESULT,
                    "自动备份调度失败：" + message(e)).commit();
        }
    }

    private static boolean hasWrappedPassword(SharedPreferences p) {
        return p.getString(KEY_WRAPPED_PASSWORD, "").length() > 0
                && p.getString(KEY_WRAPPED_IV, "").length() > 0;
    }

    private static void updateEncryptionSetting(Context c, boolean enabled) throws Exception {
        String raw = sp(c).getString(DATA, "{}");
        JSONObject data = new JSONObject(raw.length() == 0 ? "{}" : raw);
        JSONObject settings = data.optJSONObject("settings");
        if (settings == null) {
            settings = new JSONObject();
        }
        if (!settings.has("backupEnabled")) {
            settings.put("backupEnabled", false);
        }
        if (!settings.has("backupTime")) {
            settings.put("backupTime", "03:00");
        }
        settings.put("backupEncrypted", enabled);
        data.put("settings", settings);
        if (!sp(c).edit().putString(DATA, data.toString()).commit()) {
            throw new Exception("无法更新加密备份设置");
        }
    }

    private static JSONObject validateData(String raw) throws Exception {
        if (raw == null || raw.length() == 0) {
            throw new Exception("当前没有可备份的数据");
        }
        JSONObject data = new JSONObject(raw);
        if (data.optJSONArray("attacks") == null) {
            throw new Exception("数据格式不正确，缺少 attacks 数组");
        }
        return data;
    }

    private static boolean isEncrypted(JSONObject data) {
        JSONObject settings = data.optJSONObject("settings");
        return settings != null && settings.optBoolean("backupEncrypted", false);
    }

    private static List<File> photoFiles(Context c) throws Exception {
        File[] files = PhotoStore.dir(c).listFiles();
        if (files == null) {
            throw new Exception("无法读取照片目录");
        }
        List<File> photos = new ArrayList<File>();
        for (File file : files) {
            if (file.isFile()) {
                photos.add(file);
            }
        }
        Collections.sort(photos, new Comparator<File>() {
            @Override
            public int compare(File left, File right) {
                return left.getName().compareTo(right.getName());
            }
        });
        return photos;
    }

    private static void writePackage(File target, String raw, JSONObject data,
                                     List<File> photos, long createdAt) throws Exception {
        JSONObject manifest = new JSONObject();
        manifest.put("format", MANIFEST_FORMAT);
        manifest.put("version", FORMAT_VERSION);
        manifest.put("createdAt", createdAt);
        manifest.put("attackCount", data.optJSONArray("attacks").length());
        manifest.put("photoCount", photos.size());

        ZipOutputStream zip = new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(target)));
        try {
            writeBytes(zip, "data.json", raw.getBytes(StandardCharsets.UTF_8), createdAt);
            writeBytes(zip, "manifest.json", manifest.toString().getBytes(StandardCharsets.UTF_8), createdAt);
            ZipEntry directory = new ZipEntry("photos/");
            directory.setTime(createdAt);
            zip.putNextEntry(directory);
            zip.closeEntry();
            for (File photo : photos) {
                ZipEntry entry = new ZipEntry("photos/" + photo.getName());
                entry.setTime(photo.lastModified());
                zip.putNextEntry(entry);
                FileInputStream input = new FileInputStream(photo);
                try {
                    copy(input, zip);
                } finally {
                    input.close();
                }
                zip.closeEntry();
            }
            zip.finish();
        } finally {
            zip.close();
        }
    }

    private static void writeBytes(ZipOutputStream zip, String name, byte[] bytes,
                                   long time) throws Exception {
        ZipEntry entry = new ZipEntry(name);
        entry.setTime(time);
        zip.putNextEntry(entry);
        zip.write(bytes);
        zip.closeEntry();
    }

    private static void encryptZip(InputStream input, OutputStream output,
                                   String password) throws Exception {
        byte[] salt = new byte[SALT_LENGTH];
        byte[] iv = new byte[IV_LENGTH];
        RANDOM.nextBytes(salt);
        RANDOM.nextBytes(iv);
        SecretKeySpec key = deriveKey(password, salt);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));

        DataOutputStream header = new DataOutputStream(output);
        header.write(MAGIC);
        header.writeByte(FORMAT_VERSION);
        header.writeByte(salt.length);
        header.write(salt);
        header.writeByte(iv.length);
        header.write(iv);
        header.flush();

        byte[] buffer = new byte[16384];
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

    private static void decryptZip(InputStream input, File target,
                                   String password) throws Exception {
        try {
            DataInputStream header = new DataInputStream(input);
            int version = header.readUnsignedByte();
            if (version != FORMAT_VERSION) {
                throw new Exception("不支持此加密备份版本：" + version);
            }
            int saltLength = header.readUnsignedByte();
            int ivLength;
            if (saltLength != SALT_LENGTH) {
                throw new Exception("加密备份的 salt 长度无效");
            }
            byte[] salt = new byte[saltLength];
            header.readFully(salt);
            ivLength = header.readUnsignedByte();
            if (ivLength != IV_LENGTH) {
                throw new Exception("加密备份的 IV 长度无效");
            }
            byte[] iv = new byte[ivLength];
            header.readFully(iv);

            SecretKeySpec key = deriveKey(password, salt);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            FileOutputStream output = new FileOutputStream(target);
            try {
                byte[] buffer = new byte[16384];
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
            } finally {
                output.close();
            }
        } catch (EOFException e) {
            throw new Exception("加密备份头不完整", e);
        }
    }

    private static SecretKeySpec deriveKey(String password, byte[] salt) throws GeneralSecurityException {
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
            // Android 7.x needs the equivalent HmacSHA256 implementation below.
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

    private static String requireSavedPassword(Context c) throws Exception {
        SharedPreferences p = sp(c);
        String wrapped = p.getString(KEY_WRAPPED_PASSWORD, "");
        String iv = p.getString(KEY_WRAPPED_IV, "");
        if (wrapped.length() == 0 || iv.length() == 0) {
            throw new Exception("自动备份密码不可用，请重新设置加密备份");
        }
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            Key key = store.getKey(KEY_ALIAS, null);
            if (key == null) {
                throw new Exception("自动备份密钥已失效，请重新设置加密备份");
            }
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key,
                    new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
            byte[] plain = cipher.doFinal(Base64.decode(wrapped, Base64.NO_WRAP));
            try {
                return new String(plain, StandardCharsets.UTF_8);
            } finally {
                Arrays.fill(plain, (byte) 0);
            }
        } catch (GeneralSecurityException e) {
            throw new Exception("无法读取自动备份密码，请重新设置加密备份", e);
        } catch (IllegalArgumentException e) {
            throw new Exception("自动备份密码数据已损坏，请重新设置加密备份", e);
        }
    }

    private static void deleteWrappingKeyQuietly() {
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            if (store.containsAlias(KEY_ALIAS)) {
                store.deleteEntry(KEY_ALIAS);
            }
        } catch (Exception ignored) {
        }
    }

    private static int restorePackage(Context c, File file) throws Exception {
        ZipFile zip = new ZipFile(file);
        try {
            ZipEntry dataEntry = null;
            ZipEntry manifestEntry = null;
            List<PhotoEntry> photos = new ArrayList<PhotoEntry>();
            Set<String> photoNames = new HashSet<String>();
            Enumeration<? extends ZipEntry> entries = zip.entries();
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                String name = entry.getName();
                if (name == null || name.indexOf(0) >= 0) {
                    throw new Exception("备份包含无效条目名称");
                }
                name = name.replace('\\', '/');
                if (name.startsWith("/")) {
                    throw new Exception("备份包含绝对路径条目");
                }
                if (entry.isDirectory()) {
                    if (!"photos/".equals(name) && !"photos".equals(name)) {
                        throw new Exception("备份包含不支持的目录：" + name);
                    }
                    continue;
                }
                if ("data.json".equals(name)) {
                    if (dataEntry != null) {
                        throw new Exception("备份包含重复的 data.json");
                    }
                    dataEntry = entry;
                } else if ("manifest.json".equals(name)) {
                    if (manifestEntry != null) {
                        throw new Exception("备份包含重复的 manifest.json");
                    }
                    manifestEntry = entry;
                } else if (name.startsWith("photos/")) {
                    String photoName = fileName(name);
                    if (photoName.length() == 0 || ".".equals(photoName) || "..".equals(photoName)) {
                        throw new Exception("备份包含无效照片文件名");
                    }
                    if (!photoNames.add(photoName)) {
                        throw new Exception("备份包含重名照片：" + photoName);
                    }
                    photos.add(new PhotoEntry(entry, photoName));
                } else {
                    throw new Exception("备份包含不支持的条目：" + name);
                }
            }
            if (dataEntry == null) {
                throw new Exception("备份缺少 data.json");
            }
            if (manifestEntry == null) {
                throw new Exception("备份缺少 manifest.json");
            }

            byte[] manifestBytes = readEntry(zip, manifestEntry, MAX_MANIFEST_BYTES);
            JSONObject manifest = new JSONObject(new String(manifestBytes, StandardCharsets.UTF_8));
            if (!MANIFEST_FORMAT.equals(manifest.optString("format", ""))
                    || manifest.optInt("version", -1) != FORMAT_VERSION) {
                throw new Exception("备份 manifest 格式或版本不受支持");
            }

            byte[] dataBytes = readEntry(zip, dataEntry, MAX_DATA_BYTES);
            String raw = new String(dataBytes, StandardCharsets.UTF_8);
            JSONObject data = new JSONObject(raw);
            JSONArray attacks = data.optJSONArray("attacks");
            if (attacks == null) {
                throw new Exception("data.json 缺少有效的 attacks 数组");
            }

            for (PhotoEntry photo : photos) {
                InputStream input = zip.getInputStream(photo.entry);
                try {
                    writePhoto(c, photo.name, input);
                } finally {
                    input.close();
                }
            }
            if (!sp(c).edit().putString(DATA, raw).commit()) {
                throw new Exception("照片已恢复，但攻击记录无法写入本地存储");
            }
            return attacks.length();
        } finally {
            zip.close();
        }
    }

    private static final class PhotoEntry {
        final ZipEntry entry;
        final String name;

        PhotoEntry(ZipEntry entry, String name) {
            this.entry = entry;
            this.name = name;
        }
    }

    private static String fileName(String path) {
        int slash = path.lastIndexOf('/');
        String name = slash >= 0 ? path.substring(slash + 1) : path;
        if (name.indexOf('/') >= 0 || name.indexOf('\\') >= 0 || name.indexOf(0) >= 0) {
            return "";
        }
        return name;
    }

    private static byte[] readEntry(ZipFile zip, ZipEntry entry, int limit) throws Exception {
        if (entry.getSize() > limit) {
            throw new Exception("备份条目过大：" + entry.getName());
        }
        InputStream input = zip.getInputStream(entry);
        try {
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[16384];
            int total = 0;
            int count;
            while ((count = input.read(buffer)) != -1) {
                total += count;
                if (total > limit) {
                    throw new Exception("备份条目过大：" + entry.getName());
                }
                output.write(buffer, 0, count);
            }
            return output.toByteArray();
        } finally {
            input.close();
        }
    }

    private static void writePhoto(Context c, String name, InputStream input) throws Exception {
        File directory = PhotoStore.dir(c);
        File target = new File(directory, name);
        File temporary = File.createTempFile(".restore-", ".tmp", directory);
        boolean renamed = false;
        try {
            FileOutputStream output = new FileOutputStream(temporary);
            try {
                copy(input, output);
            } finally {
                output.close();
            }
            renamed = temporary.renameTo(target);
            if (!renamed) {
                throw new Exception("无法写入恢复照片：" + name);
            }
        } finally {
            if (!renamed && temporary.exists()) {
                temporary.delete();
            }
        }
    }

    private static String queryDisplayName(Context c, Uri document) {
        Cursor cursor = null;
        try {
            cursor = c.getContentResolver().query(document,
                    new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
            if (cursor != null && cursor.moveToFirst()) {
                int index = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME);
                if (index >= 0) {
                    String value = cursor.getString(index);
                    return value == null ? "" : value;
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (cursor != null) {
                cursor.close();
            }
        }
        return "";
    }

    private static void cleanOldBackups(Context c, Uri tree, Uri created,
                                        long createdAt) throws Exception {
        String treeId = DocumentsContract.getTreeDocumentId(tree);
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, treeId);
        String[] projection = new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_LAST_MODIFIED,
                DocumentsContract.Document.COLUMN_MIME_TYPE
        };
        Cursor cursor = c.getContentResolver().query(children, projection, null, null, null);
        if (cursor == null) {
            throw new Exception("备份已保存，但无法列出旧备份进行清理");
        }
        List<BackupItem> backups = new ArrayList<BackupItem>();
        try {
            while (cursor.moveToNext()) {
                String id = value(cursor, DocumentsContract.Document.COLUMN_DOCUMENT_ID);
                String name = value(cursor, DocumentsContract.Document.COLUMN_DISPLAY_NAME);
                String mime = value(cursor, DocumentsContract.Document.COLUMN_MIME_TYPE);
                if (id.length() == 0 || !isAutomaticBackup(name)
                        || DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    continue;
                }
                long modified = longValue(cursor, DocumentsContract.Document.COLUMN_LAST_MODIFIED);
                Uri uri = DocumentsContract.buildDocumentUriUsingTree(tree, id);
                if (created.equals(uri)) {
                    modified = Math.max(modified, createdAt);
                }
                backups.add(new BackupItem(uri, name, modified));
            }
        } finally {
            cursor.close();
        }
        Collections.sort(backups, new Comparator<BackupItem>() {
            @Override
            public int compare(BackupItem left, BackupItem right) {
                if (left.modified != right.modified && left.modified > 0 && right.modified > 0) {
                    return left.modified < right.modified ? 1 : -1;
                }
                int byName = right.name.compareTo(left.name);
                if (byName != 0) {
                    return byName;
                }
                if (left.modified == right.modified) {
                    return 0;
                }
                return left.modified < right.modified ? 1 : -1;
            }
        });
        for (int i = KEEP_BACKUPS; i < backups.size(); i++) {
            if (c.getContentResolver().delete(backups.get(i).uri, null, null) <= 0) {
                throw new Exception("备份已保存，但无法删除旧备份：" + backups.get(i).name);
            }
        }
    }

    private static boolean isAutomaticBackup(String name) {
        return name.startsWith(FILE_PREFIX) && name.endsWith(FILE_SUFFIX);
    }

    private static String value(Cursor cursor, String column) {
        int index = cursor.getColumnIndex(column);
        if (index < 0 || cursor.isNull(index)) {
            return "";
        }
        String value = cursor.getString(index);
        return value == null ? "" : value;
    }

    private static long longValue(Cursor cursor, String column) {
        int index = cursor.getColumnIndex(column);
        return index < 0 || cursor.isNull(index) ? 0L : cursor.getLong(index);
    }

    private static final class BackupItem {
        final Uri uri;
        final String name;
        final long modified;

        BackupItem(Uri uri, String name, long modified) {
            this.uri = uri;
            this.name = name;
            this.modified = modified;
        }
    }

    private static int minutesOf(String time) {
        try {
            String[] parts = time.split(":");
            if (parts.length != 2) {
                return -1;
            }
            int hour = Integer.parseInt(parts[0]);
            int minute = Integer.parseInt(parts[1]);
            if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
                return -1;
            }
            return hour * 60 + minute;
        } catch (Exception e) {
            return -1;
        }
    }

    private static int readUpTo(InputStream input, byte[] target) throws Exception {
        int total = 0;
        while (total < target.length) {
            int count = input.read(target, total, target.length - total);
            if (count == -1) {
                break;
            }
            if (count == 0) {
                int value = input.read();
                if (value == -1) {
                    break;
                }
                target[total] = (byte) value;
                total++;
                continue;
            }
            total += count;
        }
        return total;
    }

    private static void copy(InputStream input, OutputStream output) throws Exception {
        byte[] buffer = new byte[16384];
        int count;
        while ((count = input.read(buffer)) != -1) {
            if (count > 0) {
                output.write(buffer, 0, count);
            }
        }
    }

    private static String message(Exception e) {
        String message = e.getMessage();
        return message == null || message.length() == 0
                ? e.getClass().getSimpleName() : message;
    }
}
