package com.yxp.urticaria;

/**
 * 提醒补报的纯逻辑策略。不依赖 Android API，便于桌面 JDK 单元测试。
 */
final class ReminderPolicy {

    static final int DAY_MINUTES = 24 * 60;

    private ReminderPolicy() {
    }

    static int minutesOf(String hhmm) {
        if (hhmm == null) {
            return -1;
        }
        try {
            String[] hm = hhmm.split(":");
            if (hm.length != 2) {
                return -1;
            }
            int hour = Integer.parseInt(hm[0].trim());
            int minute = Integer.parseInt(hm[1].trim());
            if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
                return -1;
            }
            return hour * 60 + minute;
        } catch (Exception e) {
            return -1;
        }
    }

    static String formatMinutes(int minutes) {
        int normalized = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
        return String.format(java.util.Locale.CHINA, "%02d:%02d",
                normalized / 60, normalized % 60);
    }

    /**
     * 主提醒之后的补提醒时间：延后 60 分钟，允许跨到次日 00:00 之后
     * （例如 23:30 → 00:30）。无法解析时返回空串。
     */
    static String followupTime(String hhmm) {
        int minutes = minutesOf(hhmm);
        if (minutes < 0) {
            return "";
        }
        return formatMinutes(minutes + 60);
    }

    /** 补提醒是否已到点（含正好到点）。 */
    static boolean isPastOrNow(int nowMinutes, int targetMinutes) {
        return nowMinutes >= 0 && targetMinutes >= 0 && nowMinutes >= targetMinutes;
    }

    /**
     * 开机补报：注射日已过（或当天提醒点已过）且尚未针对该日期提醒过。
     *
     * @param injectionDate    计划注射日 yyyy-MM-dd
     * @param today            今天 yyyy-MM-dd
     * @param notifiedDate     已补报过「注射日已过」的日期，空串表示没有
     * @param nowMinutes       当前时间（当天分钟数）
     * @param injectionMinutes 注射提醒时间（当天分钟数，通常 9:00）
     */
    static boolean shouldNotifyMissedInjection(String injectionDate, String today,
                                               String notifiedDate, int nowMinutes,
                                               int injectionMinutes) {
        if (injectionDate == null || injectionDate.length() < 10
                || today == null || today.length() < 10) {
            return false;
        }
        if (notifiedDate != null && injectionDate.equals(notifiedDate)) {
            return false;
        }
        if (injectionDate.compareTo(today) < 0) {
            return true;
        }
        return injectionDate.equals(today) && isPastOrNow(nowMinutes, injectionMinutes);
    }

    /** 每日药当天补报：未服药且当天还未补报过。 */
    static boolean shouldCatchUpDose(boolean takenToday, boolean notifiedToday) {
        return !takenToday && !notifiedToday;
    }

    /** 同一天内区分不同提醒与时间点的去重键。 */
    static String medCatchUpKey(String reminderId, String hhmm) {
        String id = reminderId == null ? "" : reminderId;
        String time = hhmm == null ? "" : hhmm;
        return id + "|" + time;
    }

    /** 跨天后应清空上一天的补报去重记录。 */
    static boolean shouldResetCatchUpDay(String storedDay, String today) {
        return storedDay == null || storedDay.length() == 0
                || today == null || !storedDay.equals(today);
    }
}
