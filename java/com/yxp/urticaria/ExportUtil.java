package com.yxp.urticaria;

import android.content.ContentValues;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class ExportUtil {

    static String save(Context c, String name, String mime, String content) throws Exception {
        return write(c, name, mime, content.getBytes(StandardCharsets.UTF_8));
    }

    static String saveBase64(Context c, String name, String mime, String base64) throws Exception {
        byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
        return write(c, name, mime, bytes);
    }

    static String savePdfFromPng(Context c, String name, String base64) throws Exception {
        String encoded = base64 == null ? "" : base64;
        if (encoded.startsWith("data:")) {
            int comma = encoded.indexOf(',');
            if (comma >= 0) {
                encoded = encoded.substring(comma + 1);
            }
        }
        byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
        Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        if (bitmap == null) {
            throw new Exception("PNG 图片解析失败");
        }
        String pdfName = name == null || name.trim().length() == 0
                ? "urticaria-report.pdf" : name;
        if (!pdfName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            pdfName += ".pdf";
        }

        final int pageWidth = 595;
        final int pageHeight = 842;
        PdfDocument document = new PdfDocument();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try {
            int width = bitmap.getWidth();
            int height = bitmap.getHeight();
            int sourcePageHeight = Math.max(1,
                    (int) ((long) width * pageHeight / pageWidth));
            Paint paint = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
            int top = 0;
            int pageNumber = 1;
            while (top < height) {
                int cropHeight = Math.min(sourcePageHeight, height - top);
                PdfDocument.PageInfo info = new PdfDocument.PageInfo.Builder(
                        pageWidth, pageHeight, pageNumber).create();
                PdfDocument.Page page = document.startPage(info);
                Canvas canvas = page.getCanvas();
                canvas.drawColor(Color.WHITE);
                Rect source = new Rect(0, top, width, top + cropHeight);
                int targetHeight = Math.min(pageHeight, Math.max(1,
                        (int) Math.round((double) cropHeight * pageWidth / width)));
                Rect target = new Rect(0, 0, pageWidth, targetHeight);
                canvas.drawBitmap(bitmap, source, target, paint);
                document.finishPage(page);
                top += cropHeight;
                pageNumber++;
            }
            document.writeTo(output);
        } finally {
            document.close();
            bitmap.recycle();
        }
        return write(c, pdfName, "application/pdf", output.toByteArray());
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
