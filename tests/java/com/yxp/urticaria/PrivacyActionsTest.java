package com.yxp.urticaria;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.file.Files;

/**
 * PrivacyActions 的桌面 JDK 单元测试：
 * 相册 URI 不被删除、清空时删除私有照片并关闭应用锁。
 */
public final class PrivacyActionsTest {

    private static int passed = 0;
    private static int failed = 0;

    public static void main(String[] args) throws Exception {
        testGalleryUriNeverDeleted();
        testCameraTempFileDeletable();
        testWipeDecisions();
        testDeleteAllFiles();
        testDeleteAllFilesEdgeCases();

        System.out.println("\n" + passed + " passed, " + failed + " failed");
        if (failed > 0) {
            System.exit(1);
        }
    }

    private static void testGalleryUriNeverDeleted() {
        eq(PrivacyActions.shouldDeleteSourceUri(false), false,
                "相册选择的 URI 绝不删除");
    }

    private static void testCameraTempFileDeletable() {
        eq(PrivacyActions.shouldDeleteSourceUri(true), true,
                "相机自建的临时文件允许删除");
    }

    private static void testWipeDecisions() {
        eq(PrivacyActions.shouldDeletePhotosOnWipe(), true,
                "清空全部数据时删除私有照片");
        eq(PrivacyActions.shouldDisableLockOnWipe(), true,
                "清空全部数据时关闭原生应用锁");
    }

    private static void testDeleteAllFiles() throws Exception {
        File dir = Files.createTempDirectory("urti-photos-").toFile();
        File first = write(dir, "p_1.jpg");
        File second = write(dir, "p_2.jpg");
        File sub = new File(dir, "keep");
        ok(sub.mkdirs(), "测试子目录创建成功");

        int deleted = PrivacyActions.deleteAllFiles(dir);
        eq(deleted, 2, "删除 2 个私有照片文件");
        ok(!first.exists(), "第一张照片已删除");
        ok(!second.exists(), "第二张照片已删除");
        ok(sub.exists(), "子目录不被当作照片删除");

        sub.delete();
        dir.delete();
    }

    private static void testDeleteAllFilesEdgeCases() {
        eq(PrivacyActions.deleteAllFiles(null), 0, "null 目录返回 0");
        File missing = new File(System.getProperty("java.io.tmpdir"),
                "urti-missing-" + System.nanoTime());
        eq(PrivacyActions.deleteAllFiles(missing), 0, "不存在的目录返回 0");
    }

    private static File write(File dir, String name) throws Exception {
        File file = new File(dir, name);
        FileOutputStream out = new FileOutputStream(file);
        try {
            out.write(new byte[]{1, 2, 3});
        } finally {
            out.close();
        }
        return file;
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
