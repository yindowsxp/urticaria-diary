package com.yxp.urticaria;

import android.Manifest;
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
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public class ReminderScheduler {

    private static final String SP = "urticaria";
    private static final String CHANNEL = "urticaria_reminder";

    static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(SP, Context.MODE_PRIVATE);
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "记录与用药提醒 · Daily & med reminders",
                        NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("荨情记的每日记录、服药与生物制剂注射提醒 · Daily log, medication & biologic reminders");
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
        }
    }

    static void apply(Context c, String json) {
        apply(c, json, false);
    }

    /**
     * @param catchUp 是否为开机 / 应用更新后的重注册；为 true 时补报已错过的提醒。
     */
    static void apply(Context c, String json, boolean catchUp) {
        cancelAll(c);
        sp(c).edit().putString("reminders", json).commit();
        scheduleAll(c, json);
        if (catchUp) {
            catchUpMissed(c, json);
        }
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

        Set<String> times = dailyTimes(arr);
        for (String hhmm : times) {
            JSONArray days = dailyDays(arr, hhmm);
            if (days == null) {
                continue;
            }
            long when = nextTrigger(days, hhmm, now + 2000);
            if (when > 0) {
                int cd = code("daily|" + hhmm);
                schedule(c, cd, when, "", "daily", hhmm, "daily", "main");
                append(codes, cd);
            }
        }

        for (int i = 0; i < arr.length(); i++) {
            JSONObject r = arr.optJSONObject(i);
            if (r == null || !r.optBoolean("enabled", true) || !"bio".equals(r.optString("type", ""))) {
                continue;
            }
            String rid = r.optString("id", "");
            String label = r.optString("label", "用药提醒");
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
        }
        sp(c).edit().putString("codes", codes.toString()).commit();
    }

    /**
     * 开机 / 应用更新后补报：已过注射日的生物制剂提醒，以及当天已到点但未记录的每日用药。
     * 通过 SharedPreferences 去重，保证同一提醒同一天只补报一次。
     */
    private static void catchUpMissed(Context c, String json) {
        JSONArray arr;
        try {
            arr = new JSONArray(json == null ? "[]" : json);
        } catch (Exception e) {
            return;
        }
        Calendar now = Calendar.getInstance();
        int nowMinutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        String today = todayDate();
        String notifiedBio = sp(c).getString("bio_missed_notified", "");

        for (int i = 0; i < arr.length(); i++) {
            JSONObject r = arr.optJSONObject(i);
            if (r == null || !r.optBoolean("enabled", true) || !"bio".equals(r.optString("type", ""))) {
                continue;
            }
            String date = r.optString("date", "");
            if (!ReminderPolicy.shouldNotifyMissedInjection(date, today, notifiedBio, nowMinutes, 9 * 60)) {
                continue;
            }
            boolean pastDay = date.compareTo(today) < 0;
            String label = r.optString("label", "用药提醒");
            sp(c).edit().putString("bio_missed_notified", date).commit();
            notifyMissedInjection(c, label, date, pastDay, code("bio|missed|" + date));
        }

        String catchDay = sp(c).getString("med_catchup_day", "");
        Set<String> done = new HashSet<>();
        if (ReminderPolicy.shouldResetCatchUpDay(catchDay, today)) {
            sp(c).edit().putString("med_catchup_day", today)
                    .putString("med_catchup_keys", "").commit();
        } else {
            String stored = sp(c).getString("med_catchup_keys", "");
            if (stored.length() > 0) {
                for (String key : stored.split("\n")) {
                    if (key.length() > 0) {
                        done.add(key);
                    }
                }
            }
        }

        List<String> labels = new ArrayList<>();
        int iso = todayIso();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject r = arr.optJSONObject(i);
            if (r == null || !r.optBoolean("enabled", true)
                    || !"med".equals(r.optString("type", ""))
                    || !dayAllowed(r.optJSONArray("days"), iso)) {
                continue;
            }
            JSONArray times = r.optJSONArray("times");
            if (times == null) {
                continue;
            }
            String rid = r.optString("id", "");
            for (int t = 0; t < times.length(); t++) {
                String hhmm = normalizeTime(times.optString(t, ""));
                int minutes = minutesOf(hhmm);
                if (minutes < 0 || !ReminderPolicy.isPastOrNow(nowMinutes, minutes)) {
                    continue;
                }
                String key = ReminderPolicy.medCatchUpKey(rid, hhmm);
                if (!ReminderPolicy.shouldCatchUpDose(isDoseLogged(c, rid, minutes), done.contains(key))) {
                    continue;
                }
                done.add(key);
                labels.add(r.optString("label", isEnglish(c) ? "Medication" : "用药提醒"));
            }
        }
        if (!labels.isEmpty()) {
            StringBuilder stored = new StringBuilder();
            for (String key : done) {
                if (stored.length() > 0) {
                    stored.append('\n');
                }
                stored.append(key);
            }
            sp(c).edit().putString("med_catchup_keys", stored.toString()).commit();
            notifyMissedDose(c, labels, code("med|catchup"));
        }
    }

    private static void notifyMissedInjection(Context c, String label, String date,
                                              boolean pastDay, int id) {
        boolean english = isEnglish(c);
        String title;
        String text;
        if (pastDay) {
            title = english ? "Injection day has passed" : "注射日已过";
            text = english
                    ? "Planned injection on " + date + " was not logged (" + label
                    + "). Log it or update your plan when convenient."
                    : "计划在 " + date + " 的注射还没有记录（" + label + "），方便时补记或调整计划。";
        } else {
            title = english ? "Injection reminder time has passed" : "今天的注射提醒已过点";
            text = english
                    ? "Today (" + date + ") is your injection day (" + label
                    + "). Log it when you have a moment."
                    : "今天是 " + date + " 注射日（" + label + "），方便时补记一下。";
        }
        post(c, title, text, id, false);
    }

    private static void notifyMissedDose(Context c, List<String> labels, int id) {
        boolean english = isEnglish(c);
        String title = english ? "Medication not logged yet" : "还有药没有记录";
        String text = english
                ? "Not logged today: " + join(labels, ", ") + ". Log it when you have a moment."
                : "今天还未记录：" + join(labels, "、") + "。方便时补记一下。";
        post(c, title, text, id, false);
    }

    static void rescheduleDailyAfterFire(Context c, String hhmm) {
        String time = normalizeTime(hhmm);
        if (time.length() == 0) {
            return;
        }
        try {
            JSONArray arr = new JSONArray(sp(c).getString("reminders", "[]"));
            JSONArray days = dailyDays(arr, time);
            if (days == null) {
                return;
            }
            long when = nextTrigger(days, time, System.currentTimeMillis() + 2000);
            if (when > 0) {
                int cd = code("daily|" + time);
                schedule(c, cd, when, "", "daily", time, "daily", "main");
            }
        } catch (Exception ignored) {
        }
    }

    private static Set<String> dailyTimes(JSONArray arr) {
        Set<String> out = new HashSet<>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject r = arr.optJSONObject(i);
            if (r == null || !r.optBoolean("enabled", true)) {
                continue;
            }
            String type = r.optString("type", "med");
            if ("bio".equals(type)) {
                continue;
            }
            if ("record".equals(type)) {
                String main = normalizeTime(r.optString("time", "21:00"));
                if (main.length() > 0) {
                    out.add(main);
                    String follow = followupTime(main);
                    if (follow.length() > 0) {
                        out.add(follow);
                    }
                }
                continue;
            }
            JSONArray times = r.optJSONArray("times");
            if (times == null) {
                continue;
            }
            for (int t = 0; t < times.length(); t++) {
                String hhmm = normalizeTime(times.optString(t, ""));
                if (hhmm.length() > 0) {
                    out.add(hhmm);
                }
            }
        }
        return out;
    }

    private static JSONArray dailyDays(JSONArray arr, String hhmm) {
        int target = minutesOf(hhmm);
        if (target < 0) {
            return null;
        }
        boolean found = false;
        boolean allDays = false;
        Set<Integer> selected = new HashSet<>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject r = arr.optJSONObject(i);
            if (r == null || !r.optBoolean("enabled", true)) {
                continue;
            }
            String type = r.optString("type", "med");
            if ("bio".equals(type)) {
                continue;
            }
            if ("record".equals(type)) {
                int main = minutesOf(r.optString("time", "21:00"));
                int follow = minutesOf(followupTime(r.optString("time", "21:00")));
                if (target == main || target == follow) {
                    found = true;
                    allDays = true;
                }
                continue;
            }
            if (!hasTime(r.optJSONArray("times"), target)) {
                continue;
            }
            found = true;
            JSONArray days = r.optJSONArray("days");
            if (days == null || days.length() == 0) {
                allDays = true;
            } else {
                for (int d = 0; d < days.length(); d++) {
                    selected.add(days.optInt(d, -1));
                }
            }
        }
        if (!found) {
            return null;
        }
        JSONArray out = new JSONArray();
        if (!allDays) {
            for (Integer day : selected) {
                out.put(day);
            }
        }
        return out;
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
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } catch (Exception ignored) {
            }
        }
    }

    static void notifyDaily(Context c, String hhmm, int id) {
        boolean english = isEnglish(c);
        int target = minutesOf(hhmm);
        if (target < 0) {
            return;
        }
        JSONObject record = findRecord(c);
        boolean recordDue = false;
        boolean followup = false;
        boolean followupNextDay = false;
        if (record != null && record.optBoolean("enabled", true)) {
            String primary = record.optString("time", "21:00");
            int mainMinutes = minutesOf(primary);
            int followMinutes = minutesOf(followupTime(primary));
            followupNextDay = mainMinutes >= 0 && followMinutes >= 0 && followMinutes < mainMinutes;
            String recordDate = followupNextDay ? previousDate() : todayDate();
            recordDue = !isRecordedOn(c, recordDate)
                    && (target == mainMinutes || target == followMinutes);
            followup = target == followMinutes && target != mainMinutes;
        }
        List<String> meds = dueMedicationLabels(c, hhmm);
        if (!recordDue && meds.isEmpty()) {
            return;
        }

        String recordText = english
                ? (followupNextDay ? "If you have a moment, log yesterday's wheals and itch"
                        : followup ? "If you have a moment, log today's wheals and itch"
                        : "Log today's wheals and itch when you have a moment")
                : (followupNextDay ? "如果方便，补记一下昨天的风团和瘙痒情况"
                        : followup ? "如果方便，补记一下今天的风团和瘙痒情况"
                        : "今天的风团和瘙痒情况记一下吧");

        String title;
        String text;
        String medText = join(meds, english ? ", " : "、");
        if (recordDue && !meds.isEmpty()) {
            title = english ? "Daily log & medication" : "今日记录与用药";
            text = recordText + (english ? "; medication: " : "；服药：") + medText;
        } else if (recordDue) {
            title = english ? "Log today's wheals and itch" : "记一下今天的情况";
            text = recordText;
        } else {
            title = english ? "Time for your medication" : "该吃药了";
            text = medText;
        }
        post(c, title, text, id, true);
    }

    static void scheduleSelfTest(Context c) {
        int code = 1907318;
        schedule(c, code, System.currentTimeMillis() + 10000L,
                "", "selftest", "", "selftest", "main");
    }

    static void notifySelfTest(Context c, int id) {
        post(c, "提醒自检成功", "Self-test reminder", id, false);
    }

    static void notifyNow(Context c, String label, String type, String kind, int id) {
        boolean bio = "bio".equals(type);
        boolean pre = "pre".equals(kind);
        String title = bio ? (pre ? "明天是生物制剂注射日 · Biologic injection tomorrow"
                : "今天是生物制剂注射日 · Biologic injection today")
                : "该吃药了 · Time for your medication";
        post(c, title, label, id, false);
    }

    private static void post(Context c, String title, String text, int id, boolean quick) {
        if (Build.VERSION.SDK_INT >= 33
                && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            return;
        }
        ensureChannel(c);
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (quick) {
            open.putExtra("target", "quick");
        }
        PendingIntent pi = PendingIntent.getActivity(c, id, open,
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

    private static List<String> dueMedicationLabels(Context c, String hhmm) {
        List<String> out = new ArrayList<>();
        int target = minutesOf(hhmm);
        if (target < 0) {
            return out;
        }
        try {
            JSONArray arr = new JSONArray(sp(c).getString("reminders", "[]"));
            int iso = todayIso();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject r = arr.optJSONObject(i);
                if (r == null || !r.optBoolean("enabled", true)) {
                    continue;
                }
                String type = r.optString("type", "med");
                if (!"med".equals(type) || !dayAllowed(r.optJSONArray("days"), iso)
                        || !hasTime(r.optJSONArray("times"), target)) {
                    continue;
                }
                String rid = r.optString("id", "");
                if (!isDoseLogged(c, rid, target)) {
                    out.add(r.optString("label", isEnglish(c) ? "Medication" : "用药提醒"));
                }
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    private static JSONObject findRecord(Context c) {
        try {
            JSONArray arr = new JSONArray(sp(c).getString("reminders", "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject r = arr.optJSONObject(i);
                if (r != null && "record".equals(r.optString("type", ""))) {
                    return r;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static JSONObject appData(Context c) {
        try {
            return new JSONObject(sp(c).getString("data", "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private static boolean isRecordedOn(Context c, String date) {
        JSONArray attacks = appData(c).optJSONArray("attacks");
        if (attacks == null) {
            return false;
        }
        for (int i = 0; i < attacks.length(); i++) {
            JSONObject a = attacks.optJSONObject(i);
            if (a != null && date.equals(a.optString("date", ""))) {
                return true;
            }
        }
        return false;
    }

    private static String todayDate() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.CHINA).format(Calendar.getInstance().getTime());
    }

    private static String previousDate() {
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.DAY_OF_YEAR, -1);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.CHINA).format(cal.getTime());
    }

    private static boolean isDoseLogged(Context c, String rid, int target) {
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.CHINA).format(Calendar.getInstance().getTime());
        JSONArray logs = appData(c).optJSONArray("medLogs");
        if (logs == null) {
            return false;
        }
        for (int i = 0; i < logs.length(); i++) {
            JSONObject m = logs.optJSONObject(i);
            if (m == null || !today.equals(m.optString("date", ""))
                    || !rid.equals(m.optString("reminderId", ""))) {
                continue;
            }
            String loggedTime = m.optString("reminderTime", "");
            if (loggedTime.length() == 0 || minutesOf(loggedTime) == target) {
                return true;
            }
        }
        return false;
    }

    private static boolean isEnglish(Context c) {
        JSONObject settings = appData(c).optJSONObject("settings");
        String lang = settings == null ? "" : settings.optString("lang", "");
        if (lang.length() > 0) {
            return "en".equals(lang);
        }
        return "en".equals(Locale.getDefault().getLanguage());
    }

    private static String join(List<String> items, String separator) {
        StringBuilder out = new StringBuilder();
        for (String item : items) {
            if (out.length() > 0) {
                out.append(separator);
            }
            out.append(item);
        }
        return out.toString();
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

    private static boolean hasTime(JSONArray times, int target) {
        if (times == null) {
            return false;
        }
        for (int i = 0; i < times.length(); i++) {
            if (minutesOf(times.optString(i, "")) == target) {
                return true;
            }
        }
        return false;
    }

    private static int minutesOf(String hhmm) {
        try {
            String[] hm = hhmm.split(":");
            int h = Integer.parseInt(hm[0].trim());
            int m = Integer.parseInt(hm[1].trim());
            if (h < 0 || h > 23 || m < 0 || m > 59) {
                return -1;
            }
            return h * 60 + m;
        } catch (Exception e) {
            return -1;
        }
    }

    private static String normalizeTime(String hhmm) {
        int minutes = minutesOf(hhmm);
        return minutes < 0 ? "" : formatMinutes(minutes);
    }

    private static String formatMinutes(int minutes) {
        return String.format(Locale.CHINA, "%02d:%02d", minutes / 60, minutes % 60);
    }

    private static String followupTime(String hhmm) {
        return ReminderPolicy.followupTime(hhmm);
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

    private static int todayIso() {
        int dow = Calendar.getInstance().get(Calendar.DAY_OF_WEEK);
        return dow == Calendar.SUNDAY ? 7 : dow - 1;
    }

    private static long nextTrigger(JSONArray days, String hhmm, long from) {
        int minutes = minutesOf(hhmm);
        if (minutes < 0) {
            return -1;
        }
        Calendar base = Calendar.getInstance();
        for (int i = 0; i < 8; i++) {
            Calendar t = (Calendar) base.clone();
            t.add(Calendar.DAY_OF_YEAR, i);
            t.set(Calendar.HOUR_OF_DAY, minutes / 60);
            t.set(Calendar.MINUTE, minutes % 60);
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
        return -1;
    }
}
