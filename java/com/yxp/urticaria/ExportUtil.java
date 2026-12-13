package com.yxp.urticaria;

import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class ExportUtil {

    static String save(Context c, String name, String mime, String content) throws Exception {
        return write(c, name, mime, content.getBytes(StandardCharsets.UTF_8));
    }

    static String saveBase64(Context c, String name, String mime, String base64) throws Exception {
        byte[] bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);
        return write(c, name, mime, bytes);
    }

    private static String write(Context c, String name, String mime, byte[] bytes) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri uri = c.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) {
                return "";
            }
            OutputStream os = c.getContentResolver().openOutputStream(uri);
            if (os == null) {
                return "";
            }
            os.write(bytes);
            os.close();
            return "下载/" + name;
        }
        File dir = c.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) {
            dir = c.getFilesDir();
        }
        if (!dir.exists()) {
            dir.mkdirs();
        }
        File f = new File(dir, name);
        FileOutputStream fos = new FileOutputStream(f);
        fos.write(bytes);
        fos.close();
        return f.getAbsolutePath();
    }
}
