package com.yxp.urticaria;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.PowerManager;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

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
        sp().edit().putString("data", json).commit();
    }

    @JavascriptInterface
    public void setReminders(String json) {
        ReminderScheduler.apply(act, json == null ? "[]" : json);
        BackupManager.schedule(act);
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
    public String systemCheck() {
        try {
            NotificationManager notifications = (NotificationManager) act.getSystemService(Context.NOTIFICATION_SERVICE);
            AlarmManager alarms = (AlarmManager) act.getSystemService(Context.ALARM_SERVICE);
            PowerManager power = (PowerManager) act.getSystemService(Context.POWER_SERVICE);
            boolean notif = notifications != null && notifications.areNotificationsEnabled();
            boolean exact = Build.VERSION.SDK_INT < 31
                    || alarms != null && alarms.canScheduleExactAlarms();
            boolean unrestricted = power != null
                    && power.isIgnoringBatteryOptimizations(act.getPackageName());
            JSONObject out = new JSONObject();
            out.put("notif", notif);
            out.put("exact", exact);
            out.put("batteryUnrestricted", unrestricted);
            out.put("manufacturer", Build.MANUFACTURER);
            out.put("scheduled", ReminderScheduler.countScheduled(act));
            return out.toString();
        } catch (Exception e) {
            JSONObject out = new JSONObject();
            try {
                out.put("notif", act.hasNotifPermission());
                out.put("exact", Build.VERSION.SDK_INT < 31);
                out.put("batteryUnrestricted", false);
                out.put("manufacturer", Build.MANUFACTURER);
                out.put("scheduled", ReminderScheduler.countScheduled(act));
            } catch (Exception ignored) {
            }
            return out.toString();
        }
    }

    @JavascriptInterface
    public void openAutoStartSettings() {
        act.openAutoStartSettings();
    }

    @JavascriptInterface
    public void openBatterySettings() {
        act.openBatterySettings();
    }

    @JavascriptInterface
    public void openExactAlarmSettings() {
        act.openExactAlarmSettings();
    }

    @JavascriptInterface
    public void reminderSelfTest() {
        ReminderScheduler.scheduleSelfTest(act);
    }

    @JavascriptInterface
    public String deviceInfo() {
        return "Android " + Build.VERSION.RELEASE + " · " + Build.MANUFACTURER
                + " " + Build.MODEL + " · v" + appVersion();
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
    public void clearAllData() {
        act.clearAllData();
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
    public String exportTextPdf(String name, String title, String body, String chartJson) {
        try {
            return ExportUtil.saveTextPdf(act, name, title, body, chartJson);
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void chooseBackupDirectory() {
        act.chooseBackupDirectory();
    }

    @JavascriptInterface
    public String backupStatus() {
        return BackupManager.status(act);
    }

    @JavascriptInterface
    public String configureBackupEncryption(boolean enabled, String password) {
        try {
            BackupManager.configureEncryption(act, enabled, password);
            return "";
        } catch (Exception e) {
            return errorMessage(e);
        }
    }

    @JavascriptInterface
    public void runBackupNow() {
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    String name = BackupManager.runNow(act);
                    act.deliverBackupResult(true, name);
                } catch (Exception e) {
                    act.deliverBackupResult(false, errorMessage(e));
                }
            }
        }, "urticaria-manual-backup").start();
    }

    @JavascriptInterface
    public void chooseRestoreBackup(String password) {
        act.chooseRestoreBackup(password);
    }

    @JavascriptInterface
    public boolean appLockEnabled() {
        return act.isAppLockEnabled();
    }

    @JavascriptInterface
    public void enableAppLock() {
        act.enableAppLock();
    }

    @JavascriptInterface
    public void disableAppLock() {
        act.disableAppLock();
    }

    @JavascriptInterface
    public String appVersion() {
        return act.appVersionName();
    }

    @JavascriptInterface
    public void openUrl(String url) {
        act.openUrl(url);
    }

    @JavascriptInterface
    public void toast(String msg) {
        act.toastOnUi(msg);
    }

    @JavascriptInterface
    public String scheduledCount() {
        return String.valueOf(ReminderScheduler.countScheduled(act));
    }

    private static String errorMessage(Exception e) {
        String message = e.getMessage();
        return message == null || message.length() == 0
                ? e.getClass().getSimpleName() : message;
    }
}
