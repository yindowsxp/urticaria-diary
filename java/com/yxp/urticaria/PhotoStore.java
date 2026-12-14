package com.yxp.urticaria;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.util.Base64;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

public class PhotoStore {

    static File dir(Context c) {
        File d = new File(c.getFilesDir(), "photos");
        if (!d.exists()) {
            d.mkdirs();
        }
        return d;
    }

    private static byte[] readAll(InputStream in) throws Exception {
        try {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) {
                bos.write(buf, 0, n);
            }
            return bos.toByteArray();
        } finally {
            if (in != null) {
                in.close();
            }
        }
    }

    static String saveFromUri(Context c, Uri uri) throws Exception {
        byte[] raw = readAll(c.getContentResolver().openInputStream(uri));

        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(raw, 0, raw.length, bounds);

        int sample = 1;
        int maxSide = Math.max(bounds.outWidth, bounds.outHeight);
        while (maxSide / sample > 2000) {
            sample *= 2;
        }

        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bmp = BitmapFactory.decodeByteArray(raw, 0, raw.length, opts);
        if (bmp == null) {
            throw new Exception("照片解析失败");
        }

        int rotate = 0;
        try {
            ExifInterface exif = new ExifInterface(new ByteArrayInputStream(raw));
            int o = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            if (o == ExifInterface.ORIENTATION_ROTATE_90) {
                rotate = 90;
            } else if (o == ExifInterface.ORIENTATION_ROTATE_180) {
                rotate = 180;
            } else if (o == ExifInterface.ORIENTATION_ROTATE_270) {
                rotate = 270;
            }
        } catch (Exception ignored) {
        }

        if (rotate != 0) {
            Matrix m = new Matrix();
            m.postRotate(rotate);
            Bitmap rotated = Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
            if (rotated != bmp) {
                bmp.recycle();
            }
            bmp = rotated;
        }

        int w = bmp.getWidth();
        int h = bmp.getHeight();
        int longSide = Math.max(w, h);
        if (longSide > 1600) {
            float scale = 1600f / longSide;
            Bitmap scaled = Bitmap.createScaledBitmap(bmp, Math.round(w * scale), Math.round(h * scale), true);
            if (scaled != bmp) {
                bmp.recycle();
            }
            bmp = scaled;
        }

        String name = "p_" + System.currentTimeMillis() + "_" + (int) (Math.random() * 900 + 100) + ".jpg";
        File out = new File(dir(c), name);
        FileOutputStream fos = new FileOutputStream(out);
        bmp.compress(Bitmap.CompressFormat.JPEG, 88, fos);
        fos.close();
        bmp.recycle();
        return name;
    }

    static String readAsDataUrl(Context c, String name, int maxWidth) throws Exception {
        if (name == null || name.length() == 0) {
            return "";
        }
        File f = new File(dir(c), new File(name).getName());
        if (!f.exists()) {
            return "";
        }
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getAbsolutePath(), bounds);
        int sample = 1;
        if (maxWidth > 0) {
            while (bounds.outWidth / sample > maxWidth) {
                sample *= 2;
            }
        }
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bmp = BitmapFactory.decodeFile(f.getAbsolutePath(), opts);
        if (bmp == null) {
            return "";
        }
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        bmp.compress(Bitmap.CompressFormat.JPEG, 82, bos);
        bmp.recycle();
        String b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
        return "data:image/jpeg;base64," + b64;
    }

    static void delete(Context c, String name) {
        if (name == null || name.length() == 0) {
            return;
        }
        File f = new File(dir(c), new File(name).getName());
        if (f.exists()) {
            f.delete();
        }
    }

    static void deleteAll(Context c) {
        PrivacyActions.deleteAllFiles(dir(c));
    }
}
