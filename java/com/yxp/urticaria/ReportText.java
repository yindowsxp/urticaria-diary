package com.yxp.urticaria;

import java.util.ArrayList;
import java.util.List;

/**
 * PDF 报告的纯文本排版逻辑：按显示宽度折行并分页。
 * 不依赖 Android API，便于桌面 JDK 单元测试。
 */
final class ReportText {

    private ReportText() {
    }

    /** 中文字符按 2 个宽度单位计，ASCII 按 1 个。 */
    static int widthUnits(char c) {
        return isWide(c) ? 2 : 1;
    }

    private static boolean isWide(char c) {
        Character.UnicodeBlock block = Character.UnicodeBlock.of(c);
        return block == Character.UnicodeBlock.CJK_UNIFIED_IDEOGRAPHS
                || block == Character.UnicodeBlock.CJK_UNIFIED_IDEOGRAPHS_EXTENSION_A
                || block == Character.UnicodeBlock.CJK_COMPATIBILITY_IDEOGRAPHS
                || block == Character.UnicodeBlock.CJK_SYMBOLS_AND_PUNCTUATION
                || block == Character.UnicodeBlock.HALFWIDTH_AND_FULLWIDTH_FORMS
                || block == Character.UnicodeBlock.HIRAGANA
                || block == Character.UnicodeBlock.KATAKANA
                || block == Character.UnicodeBlock.HANGUL_SYLLABLES;
    }

    /** 按最大宽度单位折行，保留空行与原有换行。 */
    static List<String> wrap(String text, int maxUnits) {
        List<String> out = new ArrayList<String>();
        if (text == null || text.length() == 0) {
            return out;
        }
        int limit = maxUnits < 1 ? 1 : maxUnits;
        String normalized = text.replace("\r\n", "\n").replace('\r', '\n');
        String[] rawLines = normalized.split("\n", -1);
        for (String raw : rawLines) {
            if (raw.length() == 0) {
                out.add("");
                continue;
            }
            StringBuilder line = new StringBuilder();
            int units = 0;
            for (int i = 0; i < raw.length(); i++) {
                char ch = raw.charAt(i);
                int width = widthUnits(ch);
                if (units + width > limit && line.length() > 0) {
                    out.add(line.toString());
                    line.setLength(0);
                    units = 0;
                }
                line.append(ch);
                units += width;
            }
            out.add(line.toString());
        }
        return out;
    }

    /** 每页固定行数分页；空输入返回空列表。 */
    static List<List<String>> paginate(List<String> lines, int linesPerPage) {
        List<List<String>> pages = new ArrayList<List<String>>();
        if (lines == null || lines.isEmpty()) {
            return pages;
        }
        int perPage = linesPerPage < 1 ? 1 : linesPerPage;
        for (int i = 0; i < lines.size(); i += perPage) {
            pages.add(new ArrayList<String>(lines.subList(i,
                    Math.min(lines.size(), i + perPage))));
        }
        return pages;
    }
}
