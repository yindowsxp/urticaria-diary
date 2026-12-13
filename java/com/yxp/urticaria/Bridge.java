package com.yxp.urticaria;

import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;

public class Bridge {

    private final MainActivity act;

    Bridge(MainActivity activity) {
        this.act = activity;
    }

    private SharedPreferences sp() {
        return act.getSharedPreferences("urticaria", Context.MODE_PRIVATE);
    }

    @JavascriptInterface
    public String loadData() {
        return sp().getString("data", "");
    }

    @JavascriptInterface
    public void saveData(String json) {
        if (json == null) {
            return;
        }
        sp().edit().putString("data", json).apply();
    }

    @JavascriptInterface
    public void setReminders(String json) {
        ReminderScheduler.apply(act, json == null ? "[]" : json);
    }

    @JavascriptInterface
    public String notifPermission() {
        return act.hasNotifPermission() ? "granted" : "prompt";
    }

    @JavascriptInterface
    public void requestNotifPermission() {
        act.requestNotif();
    }

    @JavascriptInterface
    public String deviceInfo() {
        return "Android " + android.os.Build.VERSION.RELEASE + " · " + android.os.Build.MANUFACTURER
                + " " + android.os.Build.MODEL + " · v1.10.0";
    }

    @JavascriptInterface
    public void takePhoto(String cb) {
        act.startCamera(cb);
    }

    @JavascriptInterface
    public void pickPhoto(String cb) {
        act.startPick(cb);
    }

    @JavascriptInterface
    public String photoData(String name, int maxWidth) {
        try {
            return PhotoStore.readAsDataUrl(act, name, maxWidth);
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void deletePhotos(String jsonNames) {
        try {
            JSONArray arr = new JSONArray(jsonNames);
            for (int i = 0; i < arr.length(); i++) {
                PhotoStore.delete(act, arr.optString(i));
            }
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public String exportFile(String name, String mime, String content) {
        try {
            return ExportUtil.save(act, name, mime, content);
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public String exportImage(String name, String base64) {
        try {
            return ExportUtil.saveBase64(act, name, "image/png", base64);
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void toast(String msg) {
        act.toastOnUi(msg);
    }

    @JavascriptInterface
    public String scheduledCount() {
        return String.valueOf(ReminderScheduler.countScheduled(act));
    }
}
