package com.yxp.urticaria;

import java.io.File;

/**
 * 隐私相关判定的纯逻辑，不依赖 Android API，便于桌面 JDK 单元测试。
 * 生产代码（MainActivity / PhotoStore）直接调用，避免"测试函数与真实逻辑脱节"。
 */
final class PrivacyActions {

    private PrivacyActions() {
    }

    /**
     * 只有本应用相机创建的临时文件才允许删除；
     * 从系统相册选择的 URI 属于用户原始照片，绝不删除。
     */
    static boolean shouldDeleteSourceUri(boolean fromCamera) {
        return fromCamera;
    }

    /** 清空全部数据时必须删除应用私有照片。 */
    static boolean shouldDeletePhotosOnWipe() {
        return true;
    }

    /** 清空全部数据时必须关闭原生应用锁。 */
    static boolean shouldDisableLockOnWipe() {
        return true;
    }

    /**
     * 删除目录下的全部普通文件（跳过子目录），返回实际删除的文件数。
     * 用于清空数据时清理私有照片目录。
     */
    static int deleteAllFiles(File dir) {
        File[] files = dir == null ? null : dir.listFiles();
        if (files == null) {
            return 0;
        }
        int count = 0;
        for (File file : files) {
            if (file != null && file.isFile() && file.delete()) {
                count++;
            }
        }
        return count;
    }
}
