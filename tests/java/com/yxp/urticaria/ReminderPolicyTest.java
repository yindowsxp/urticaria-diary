package com.yxp.urticaria;

/**
 * ReminderPolicy 的桌面 JDK 单元测试（不依赖 Android / JUnit）。
 * 覆盖：跨日补提醒、注射日已过补报、每日药当天只补一次、去重键。
 */
public final class ReminderPolicyTest {

    private static int passed = 0;
    private static int failed = 0;

    public static void main(String[] args) {
        testFollowupCrossesMidnight();
        testMissedInjectionOncePerDate();
        testCatchUpDoseOnlyOnce();
        testPastOrNow();
        testCatchUpKeys();
        testCatchUpDayReset();

        System.out.println("\n" + passed + " passed, " + failed + " failed");
        if (failed > 0) {
            System.exit(1);
        }
    }

    private static void testFollowupCrossesMidnight() {
        eq(ReminderPolicy.followupTime("21:00"), "22:00", "21:00 补提醒为 22:00");
        eq(ReminderPolicy.followupTime("22:59"), "23:59", "22:59 补提醒不越天时为 23:59");
        eq(ReminderPolicy.followupTime("23:00"), "00:00", "23:00 补提醒跨到次日 00:00");
        eq(ReminderPolicy.followupTime("23:30"), "00:30", "23:30 补提醒跨到次日 00:30");
        eq(ReminderPolicy.followupTime("00:30"), "01:30", "凌晨补提醒正常顺延");
        eq(ReminderPolicy.followupTime(""), "", "非法时间返回空串");
        eq(ReminderPolicy.followupTime("24:00"), "", "越界小时返回空串");
        eq(ReminderPolicy.followupTime("12:60"), "", "越界分钟返回空串");
    }

    private static void testMissedInjectionOncePerDate() {
        // 已过注射日：补报一次
        eq(ReminderPolicy.shouldNotifyMissedInjection("2026-12-10", "2026-12-14", "", 600, 540),
                true, "注射日已过应补报");
        // 同一天重复开机不再补报
        eq(ReminderPolicy.shouldNotifyMissedInjection("2026-12-10", "2026-12-14", "2026-12-10", 600, 540),
                false, "同一注射日只补报一次");
        // 未来日期不补报
        eq(ReminderPolicy.shouldNotifyMissedInjection("2026-12-20", "2026-12-14", "", 600, 540),
                false, "未来注射日不补报");
        // 当天已过提醒点：补报
        eq(ReminderPolicy.shouldNotifyMissedInjection("2026-12-14", "2026-12-14", "", 600, 540),
                true, "当天已过提醒点应补报");
        // 当天未到提醒点：不补报
        eq(ReminderPolicy.shouldNotifyMissedInjection("2026-12-14", "2026-12-14", "", 480, 540),
                false, "当天未到提醒点不补报");
        // 非法日期不补报
        eq(ReminderPolicy.shouldNotifyMissedInjection("", "2026-12-14", "", 600, 540),
                false, "非法日期不补报");
    }

    private static void testCatchUpDoseOnlyOnce() {
        eq(ReminderPolicy.shouldCatchUpDose(false, false), true, "未服药且未补报时补报");
        eq(ReminderPolicy.shouldCatchUpDose(false, true), false, "当天已补报过不再补报");
        eq(ReminderPolicy.shouldCatchUpDose(true, false), false, "已服药不补报");
        eq(ReminderPolicy.shouldCatchUpDose(true, true), false, "已服药且已补报不补报");
    }

    private static void testPastOrNow() {
        eq(ReminderPolicy.isPastOrNow(600, 540), true, "当前时间已过提醒点");
        eq(ReminderPolicy.isPastOrNow(540, 540), true, "正好到点算到点");
        eq(ReminderPolicy.isPastOrNow(480, 540), false, "未到点不补报");
        eq(ReminderPolicy.isPastOrNow(600, -1), false, "非法提醒时间不补报");
    }

    private static void testCatchUpKeys() {
        String first = ReminderPolicy.medCatchUpKey("r1", "08:00");
        eq(first, ReminderPolicy.medCatchUpKey("r1", "08:00"), "同一提醒同一时间键稳定");
        ne(first, ReminderPolicy.medCatchUpKey("r1", "09:00"), "不同时间键不同");
        ne(first, ReminderPolicy.medCatchUpKey("r2", "08:00"), "不同提醒键不同");
    }

    private static void testCatchUpDayReset() {
        eq(ReminderPolicy.shouldResetCatchUpDay("", "2026-12-14"), true, "空记录需要重置");
        eq(ReminderPolicy.shouldResetCatchUpDay("2026-12-14", "2026-12-14"), false, "同一天不重置");
        eq(ReminderPolicy.shouldResetCatchUpDay("2026-12-13", "2026-12-14"), true, "跨天重置");
    }

    private static void eq(Object actual, Object expected, String name) {
        boolean same = actual == null ? expected == null : actual.equals(expected);
        report(same, name + "（期望 " + expected + "，实际 " + actual + "）");
    }

    private static void ne(Object left, Object right, String name) {
        boolean different = left == null ? right != null : !left.equals(right);
        report(different, name);
    }

    private static void report(boolean ok, String name) {
        if (ok) {
            passed++;
            System.out.println("PASS " + name);
        } else {
            failed++;
            System.out.println("FAIL " + name);
        }
    }
}
