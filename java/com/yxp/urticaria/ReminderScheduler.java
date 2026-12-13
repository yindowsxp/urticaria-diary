package com.yxp.urticaria;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class ReminderScheduler {

    private static final String SP = "urticaria";
    private static final String CHANNEL = "urticaria_reminder";

    static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(SP, Context.MODE_PRIVATE);
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "用药与注射提醒 · Med reminders",
                        NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("荨情记的服药、生物制剂注射提醒 · Medication & biologic reminders");
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
        }
    }

    static void apply(Context c, String json) {
        cancelAll(c);
        sp(c).edit().putString("reminders", json).commit();
        scheduleAll(c, json);
    }

    static void cancelAll(Context c) {
        String codes = sp(c).getString("codes", "");
        if (codes.length() > 0) {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            for (String s : codes.split(",")) {
                try {
                    int code = Integer.parseInt(s.trim());
                    Intent i = new Intent(c, ReminderReceiver.class);
                    i.setAction("com.yxp.urticaria.REMIND");
                    PendingIntent pi = PendingIntent.getBroadcast(c, code, i,
                            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                    if (pi != null && am != null) {
                        am.cancel(pi);
                        pi.cancel();
                    }
                } catch (Exception ignored) {
                }
            }
        }
        sp(c).edit().putString("codes", "").commit();
    }

    static void scheduleAll(Context c, String json) {
        JSONArray arr;
        try {
            arr = new JSONArray(json == null ? "[]" : json);
        } catch (Exception e) {
            return;
        }
        StringBuilder codes = new StringBuilder();
        long now = System.currentTimeMillis();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject r = arr.optJSONObject(i);
            if (r == null || !r.optBoolean("enabled", true)) {
                continue;
            }
            String rid = r.optString("id", "");
            String label = r.optString("label", "用药提醒");
            String type = r.optString("type", "med");
            if ("bio".equals(type)) {
                String date = r.optString("date", "");
                if (date.length() < 10) {
                    continue;
                }
                long main = parse(date + " 09:00");
                int cMain = code(rid + "|main");
                if (main > now) {
                    schedule(c, cMain, main, label, rid, "", "bio", "main");
                    append(codes, cMain);
                }
                if (r.optBoolean("preAlert", true)) {
                    long pre = parse(date + " 20:00") - 86400000L;
                    int cPre = code(rid + "|pre");
                    if (pre > now) {
                        schedule(c, cPre, pre, label, rid, "", "bio", "pre");
                        append(codes, cPre);
                    }
                }
            } else {
                JSONArray times = r.optJSONArray("times");
                JSONArray days = r.optJSONArray("days");
                if (times == null) {
                    continue;
                }
                for (int t = 0; t < times.length(); t++) {
                    String hhmm = times.optString(t, "");
                    if (hhmm.indexOf(':') < 0) {
                        continue;
                    }
                    long when = nextTrigger(days, hhmm, now + 2000);
                    if (when > 0) {
                        int cd = code(rid + "|" + hhmm);
                        schedule(c, cd, when, label, rid, hhmm, "med", "main");
                        append(codes, cd);
                    }
                }
            }
        }
        sp(c).edit().putString("codes", codes.toString()).commit();
    }

    static void rescheduleAfterFire(Context c, String rid, String hhmm) {
        try {
            JSONArray arr = new JSONArray(sp(c).getString("reminders", "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject r = arr.optJSONObject(i);
                if (r == null || !r.optString("id", "").equals(rid)) {
                    continue;
                }
                if (!r.optBoolean("enabled", true)) {
                    return;
                }
                long when = nextTrigger(r.optJSONArray("days"), hhmm, System.currentTimeMillis() + 2000);
                if (when > 0) {
                    int cd = code(rid + "|" + hhmm);
                    schedule(c, cd, when, r.optString("label", "用药提醒"), rid, hhmm, "med", "main");
                }
                return;
            }
        } catch (Exception ignored) {
        }
    }

    private static void schedule(Context c, int code, long when, String label, String rid,
                                 String hhmm, String type, String kind) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) {
            return;
        }
        Intent i = new Intent(c, ReminderReceiver.class);
        i.setAction("com.yxp.urticaria.REMIND");
        i.putExtra("label", label);
        i.putExtra("rid", rid);
        i.putExtra("time", hhmm);
        i.putExtra("type", type);
        i.putExtra("kind", kind);
        i.putExtra("code", code);
        PendingIntent pi = PendingIntent.getBroadcast(c, code, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            }
        } catch (Exception e) {
            try {
                am.set(AlarmManager.RTC_WAKEUP, when, pi);
            } catch (Exception ignored) {
            }
        }
    }

    static void notifyNow(Context c, String label, String type, String kind, int id) {
        ensureChannel(c);
        boolean bio = "bio".equals(type);
        boolean pre = "pre".equals(kind);
        String title = bio ? (pre ? "明天是生物制剂注射日 · Biologic injection tomorrow"
                : "今天是生物制剂注射日 · Biologic injection today")
                : "该吃药了 · Time for your medication";
        String text = bio ? label : label;
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            b = new Notification.Builder(c, CHANNEL);
        } else {
            b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH);
        }
        b.setSmallIcon(R.drawable.ic_stat_reminder)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true)
                .setContentIntent(pi)
                .setDefaults(Notification.DEFAULT_ALL);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(id, b.build());
        }
    }

    static int countScheduled(Context c) {
        String codes = sp(c).getString("codes", "");
        if (codes.trim().length() == 0) {
            return 0;
        }
        return codes.split(",").length;
    }

    private static void append(StringBuilder sb, int code) {
        if (sb.length() > 0) {
            sb.append(',');
        }
        sb.append(code);
    }

    private static int code(String key) {
        return (key.hashCode() & 0x7fffffff) % 1000000;
    }

    private static long parse(String s) {
        try {
            return new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.CHINA).parse(s).getTime();
        } catch (Exception e) {
            return -1;
        }
    }

    private static boolean dayAllowed(JSONArray days, int iso) {
        if (days == null || days.length() == 0) {
            return true;
        }
        for (int i = 0; i < days.length(); i++) {
            if (days.optInt(i, -1) == iso) {
                return true;
            }
        }
        return false;
    }

    private static long nextTrigger(JSONArray days, String hhmm, long from) {
        try {
            String[] hm = hhmm.split(":");
            int h = Integer.parseInt(hm[0].trim());
            int m = Integer.parseInt(hm[1].trim());
            Calendar base = Calendar.getInstance();
            for (int i = 0; i < 8; i++) {
                Calendar t = (Calendar) base.clone();
                t.add(Calendar.DAY_OF_YEAR, i);
                t.set(Calendar.HOUR_OF_DAY, h);
                t.set(Calendar.MINUTE, m);
                t.set(Calendar.SECOND, 0);
                t.set(Calendar.MILLISECOND, 0);
                int dow = t.get(Calendar.DAY_OF_WEEK);
                int iso = dow == Calendar.SUNDAY ? 7 : dow - 1;
                if (!dayAllowed(days, iso)) {
                    continue;
                }
                if (t.getTimeInMillis() >= from) {
                    return t.getTimeInMillis();
                }
            }
        } catch (Exception ignored) {
        }
        return -1;
    }
}
