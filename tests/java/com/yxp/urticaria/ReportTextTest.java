package com.yxp.urticaria;

import java.util.List;

/**
 * ReportText 的桌面 JDK 单元测试：折行、中英文宽度、分页。
 */
public final class ReportTextTest {

    private static int passed = 0;
    private static int failed = 0;

    public static void main(String[] args) {
        testWidthUnits();
        testWrapAscii();
        testWrapCjk();
        testWrapKeepsBlankLines();
        testWrapLongToken();
        testPaginate();
        testEmptyInput();

        System.out.println("\n" + passed + " passed, " + failed + " failed");
        if (failed > 0) {
            System.exit(1);
        }
    }

    private static void testWidthUnits() {
        eq(ReportText.widthUnits('a'), 1, "ASCII 宽度为 1");
        eq(ReportText.widthUnits('1'), 1, "数字宽度为 1");
        eq(ReportText.widthUnits('胸'), 2, "中文宽度为 2");
        eq(ReportText.widthUnits('，'), 2, "中文标点宽度为 2");
    }

    private static void testWrapAscii() {
        List<String> lines = ReportText.wrap("abcdef", 3);
        eq(lines.size(), 2, "ASCII 按 3 折成 2 行");
        eq(lines.get(0), "abc", "第一行 abc");
        eq(lines.get(1), "def", "第二行 def");
    }

    private static void testWrapCjk() {
        List<String> lines = ReportText.wrap("胸闷气短", 4);
        eq(lines.size(), 2, "中文按 4 宽度折成 2 行");
        eq(lines.get(0), "胸闷", "第一行 胸闷");
        eq(lines.get(1), "气短", "第二行 气短");
    }

    private static void testWrapKeepsBlankLines() {
        List<String> lines = ReportText.wrap("第一段\n\n第二段", 44);
        eq(lines.size(), 3, "空行保留");
        eq(lines.get(1), "", "中间为空行");
        eq(lines.get(2), "第二段", "第三行为第二段");
    }

    private static void testWrapLongToken() {
        List<String> lines = ReportText.wrap("https://example.com/very/long/path", 6);
        ok(lines.size() > 1, "超长英文串会被拆分");
        eq(join(lines), "https://example.com/very/long/path", "拆分后内容不丢失");
    }

    private static void testPaginate() {
        List<String> lines = ReportText.wrap("a\nb\nc\nd\ne", 10);
        List<List<String>> pages = ReportText.paginate(lines, 2);
        eq(pages.size(), 3, "5 行按每页 2 行分成 3 页");
        eq(pages.get(0).size(), 2, "第一页 2 行");
        eq(pages.get(2).size(), 1, "最后一页 1 行");
        eq(pages.get(1).get(1), "d", "第二页第二行为 d");
    }

    private static void testEmptyInput() {
        eq(ReportText.wrap(null, 10).size(), 0, "null 返回空列表");
        eq(ReportText.wrap("", 10).size(), 0, "空串返回空列表");
        eq(ReportText.paginate(ReportText.wrap("", 10), 5).size(), 0, "空内容无分页");
    }

    private static String join(List<String> lines) {
        StringBuilder out = new StringBuilder();
        for (String line : lines) {
            out.append(line);
        }
        return out.toString();
    }

    private static void eq(Object actual, Object expected, String name) {
        boolean same = actual == null ? expected == null : actual.equals(expected);
        report(same, name + "（期望 " + expected + "，实际 " + actual + "）");
    }

    private static void ok(boolean condition, String name) {
        report(condition, name);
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
