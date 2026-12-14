package com.yxp.urticaria;

import android.content.ContentValues;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import org.json.JSONArray;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class ExportUtil {

    private static final int PAGE_WIDTH = 595;
    private static final int PAGE_HEIGHT = 842;
    private static final int MARGIN = 42;
    private static final int TITLE_SIZE = 20;
    private static final int BODY_SIZE = 11;
    private static final int LINE_HEIGHT = 17;
    private static final int MAX_UNITS = 44;
    private static final int LINES_PER_PAGE = 38;

    static String save(Context c, String name, String mime, String content) throws Exception {
        return write(c, name, mime, content.getBytes(StandardCharsets.UTF_8));
    }

    static String saveBase64(Context c, String name, String mime, String base64) throws Exception {
        byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
        return write(c, name, mime, bytes);
    }

    /**
     * 生成真正的文本 PDF：标题、正文、量表与急诊提示都用系统字体绘制，
     * 趋势图用矢量矩形绘制，不再把整页报告当作位图切片。
     */
    static String saveTextPdf(Context c, String name, String title, String body,
                              String chartJson) throws Exception {
        String pdfName = normalizePdfName(name);
        List<String> wrapped = ReportText.wrap(body == null ? "" : body, MAX_UNITS);
        List<List<String>> pages = ReportText.paginate(wrapped, LINES_PER_PAGE);
        if (pages.isEmpty()) {
            pages.add(new ArrayList<String>());
        }

        Paint titlePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        titlePaint.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        titlePaint.setTextSize(TITLE_SIZE);
        titlePaint.setColor(Color.parseColor("#183B38"));

        Paint bodyPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        bodyPaint.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        bodyPaint.setTextSize(BODY_SIZE);
        bodyPaint.setColor(Color.parseColor("#243B38"));

        Paint rulePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        rulePaint.setColor(Color.parseColor("#2FA79E"));
        rulePaint.setStrokeWidth(2f);

        Paint footerPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        footerPaint.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        footerPaint.setTextSize(8.5f);
        footerPaint.setColor(Color.parseColor("#7A8E8B"));

        PdfDocument document = new PdfDocument();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try {
            int pageNumber = 1;
            for (List<String> lines : pages) {
                PdfDocument.PageInfo info = new PdfDocument.PageInfo.Builder(
                        PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create();
                PdfDocument.Page page = document.startPage(info);
                Canvas canvas = page.getCanvas();
                canvas.drawColor(Color.WHITE);
                float y = MARGIN + TITLE_SIZE;
                if (pageNumber == 1) {
                    canvas.drawText(title == null ? "荨情记" : title, MARGIN, y, titlePaint);
                    y += 10;
                    canvas.drawLine(MARGIN, y, PAGE_WIDTH - MARGIN, y, rulePaint);
                    y += LINE_HEIGHT + 4;
                }
                float bottom = PAGE_HEIGHT - MARGIN - 22;
                for (String line : lines) {
                    if (y > bottom) {
                        break;
                    }
                    canvas.drawText(line, MARGIN, y, bodyPaint);
                    y += LINE_HEIGHT;
                }
                drawFooter(canvas, pageNumber, footerPaint);
                document.finishPage(page);
                pageNumber++;
            }

            if (chartJson != null && chartJson.trim().length() > 2) {
                PdfDocument.PageInfo info = new PdfDocument.PageInfo.Builder(
                        PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create();
                PdfDocument.Page page = document.startPage(info);
                Canvas canvas = page.getCanvas();
                canvas.drawColor(Color.WHITE);
                drawChart(canvas, chartJson);
                drawFooter(canvas, pageNumber, footerPaint);
                document.finishPage(page);
            }
            document.writeTo(output);
        } finally {
            document.close();
        }
        return write(c, pdfName, "application/pdf", output.toByteArray());
    }

    private static void drawFooter(Canvas canvas, int pageNumber, Paint paint) {
        canvas.drawText("仅供就诊沟通 / For visit discussion only", MARGIN,
                PAGE_HEIGHT - MARGIN + 8, paint);
        String page = "P" + pageNumber;
        canvas.drawText(page, PAGE_WIDTH - MARGIN - paint.measureText(page),
                PAGE_HEIGHT - MARGIN + 8, paint);
    }

    /** 用矢量矩形绘制近 14 天 UAS 趋势，值为 -1 表示当天无记录。 */
    private static void drawChart(Canvas canvas, String chartJson) {
        JSONArray data;
        try {
            data = new JSONArray(chartJson);
        } catch (Exception e) {
            return;
        }
        if (data.length() == 0) {
            return;
        }

        Paint titlePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        titlePaint.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        titlePaint.setTextSize(15);
        titlePaint.setColor(Color.parseColor("#183B38"));
        canvas.drawText("UAS 趋势 · UAS trend", MARGIN, MARGIN + 18, titlePaint);

        Paint axisPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        axisPaint.setColor(Color.parseColor("#D6E2DF"));
        axisPaint.setStrokeWidth(1f);

        Paint barPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        barPaint.setColor(Color.parseColor("#2FA79E"));

        Paint emptyPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        emptyPaint.setColor(Color.parseColor("#DCE7E4"));

        Paint labelPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        labelPaint.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        labelPaint.setTextSize(7.5f);
        labelPaint.setColor(Color.parseColor("#7A8E8B"));

        Paint valuePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        valuePaint.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        valuePaint.setTextSize(8f);
        valuePaint.setColor(Color.parseColor("#183B38"));

        float left = MARGIN + 14;
        float right = PAGE_WIDTH - MARGIN - 8;
        float top = MARGIN + 70;
        float bottom = 520;
        float maxValue = 6f;
        float slot = (right - left) / data.length();
        float barWidth = Math.max(6f, Math.min(26f, slot - 6f));

        canvas.drawLine(left - 4, bottom, right, bottom, axisPaint);
        for (int level = 2; level <= 6; level += 2) {
            float y = bottom - (bottom - top) * level / maxValue;
            canvas.drawLine(left - 4, y, right, y, axisPaint);
            canvas.drawText(String.valueOf(level), MARGIN - 4, y + 3, labelPaint);
        }

        for (int i = 0; i < data.length(); i++) {
            JSONArray item = data.optJSONArray(i);
            if (item == null) {
                continue;
            }
            String label = item.optString(0, "");
            int value = item.optInt(1, -1);
            float centerX = left + slot * i + slot / 2f;
            float barLeft = centerX - barWidth / 2f;
            if (value < 0) {
                canvas.drawRect(barLeft, bottom - 3, barLeft + barWidth, bottom, emptyPaint);
            } else {
                float height = (bottom - top) * Math.min(value, 6) / maxValue;
                canvas.drawRect(barLeft, bottom - height, barLeft + barWidth, bottom, barPaint);
                String text = String.valueOf(value);
                canvas.drawText(text, centerX - valuePaint.measureText(text) / 2f,
                        bottom - height - 4, valuePaint);
            }
            if (label.length() > 0) {
                canvas.drawText(label, centerX - labelPaint.measureText(label) / 2f,
                        bottom + 12, labelPaint);
            }
        }

        Paint notePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        notePaint.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        notePaint.setTextSize(9);
        notePaint.setColor(Color.parseColor("#7A8E8B"));
        canvas.drawText("柱高为当日 UAS 总分（0-6），空白表示当天无记录 / Bar height = daily UAS (0-6); blank = no entry.",
                MARGIN, bottom + 44, notePaint);
    }

    private static String normalizePdfName(String name) {
        String pdfName = name == null || name.trim().length() == 0
                ? "urticaria-report.pdf" : name;
        if (!pdfName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            pdfName += ".pdf";
        }
        return pdfName;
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
