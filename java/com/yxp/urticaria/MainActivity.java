package com.yxp.urticaria;

import android.Manifest;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final int REQ_CAMERA = 1001;
    private static final int REQ_PICK = 1002;
    private static final int REQ_NOTIF = 1003;
    private static final int REQ_STORAGE = 1004;
    private static final int REQ_BACKUP_DIRECTORY = 1005;
    private static final int REQ_RESTORE_BACKUP = 1006;
    private static final int REQ_DEVICE_CREDENTIAL = 1007;

    private static final String LOCK_PREFERENCES = "urticaria_native";
    private static final String KEY_APP_LOCK = "app_lock_enabled";

    private FrameLayout root;
    private WebView web;
    private View lockOverlay;
    private String pendingPhotoCb;
    private Uri pendingCameraUri;
    private File pendingCameraFile;
    private boolean pendingCamera;
    private boolean pageReady;
    private boolean pendingQuick;
    private String pendingRestorePassword;
    private boolean locked;
    private boolean externalActivity;
    private boolean authInProgress;
    private String authPurpose = "";
    private CancellationSignal authCancellation;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setupWindow();

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#F5F9F8"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F5F9F8"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageReady = true;
                showQuickIfReady();
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(this), "Android");

        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));
        locked = isAppLockEnabled();
        if (locked) {
            web.setVisibility(View.INVISIBLE);
            showLockOverlay();
        }
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");

        if (Build.VERSION.SDK_INT >= 33) {
            ReminderScheduler.ensureChannel(this);
        }
        handleOpenIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleOpenIntent(intent);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (externalActivity) {
            externalActivity = false;
            return;
        }
        if (locked) {
            showLockOverlay();
            startAuthentication("unlock");
        }
    }

    @Override
    protected void onStop() {
        if (isAppLockEnabled() && !locked && !externalActivity) {
            lockNow();
        }
        super.onStop();
    }

    private void handleOpenIntent(Intent intent) {
        if (intent != null && "quick".equals(intent.getStringExtra("target"))) {
            pendingQuick = true;
            showQuickIfReady();
        }
    }

    private void showQuickIfReady() {
        if (pendingQuick && pageReady && !locked && web != null) {
            pendingQuick = false;
            web.evaluateJavascript("window.__openQuick&&window.__openQuick()", null);
        }
    }

    private void setupWindow() {
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        w.setStatusBarColor(Color.parseColor("#F5F9F8"));
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            w.setNavigationBarColor(Color.WHITE);
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        if (Build.VERSION.SDK_INT >= 23) {
            w.getDecorView().setSystemUiVisibility(flags);
        }
    }

    @Override
    public void onBackPressed() {
        if (locked) {
            finish();
            return;
        }
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript("(window.__back?window.__back():false)", value -> {
            if (!"true".equals(value)) {
                finish();
            }
        });
    }

    // ---------- 原生应用锁 ----------

    boolean isAppLockEnabled() {
        return getSharedPreferences(LOCK_PREFERENCES, Context.MODE_PRIVATE)
                .getBoolean(KEY_APP_LOCK, false);
    }

    void enableAppLock() {
        runOnUiThread(() -> {
            if (locked) {
                deliverAppLockResult(false, "请先解锁应用");
                return;
            }
            if (isAppLockEnabled()) {
                deliverAppLockResult(true, "");
                return;
            }
            startAuthentication("enable");
        });
    }

    void disableAppLock() {
        runOnUiThread(() -> {
            if (locked) {
                deliverAppLockResult(false, "请先解锁应用");
                return;
            }
            if (!isAppLockEnabled()) {
                deliverAppLockResult(true, "");
                return;
            }
            startAuthentication("disable");
        });
    }

    String appVersionName() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            return info.versionName == null ? "1.12.0" : info.versionName;
        } catch (Exception e) {
            return "1.12.0";
        }
    }

    void openUrl(String url) {
        if (url == null || url.length() == 0) {
            return;
        }
        runOnUiThread(() -> {
            try {
                externalActivity = true;
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                startActivity(intent);
            } catch (ActivityNotFoundException e) {
                toastOnUi("无法打开链接");
            }
        });
    }

    void clearAllData() {
        if (PrivacyActions.shouldDeletePhotosOnWipe()) {
            PhotoStore.deleteAll(this);
        }
        if (PrivacyActions.shouldDisableLockOnWipe()) {
            getSharedPreferences(LOCK_PREFERENCES, Context.MODE_PRIVATE)
                    .edit().putBoolean(KEY_APP_LOCK, false).commit();
            locked = false;
            hideLockOverlay();
        }
    }

    private void lockNow() {
        locked = true;
        showLockOverlay();
    }

    private void showLockOverlay() {
        if (web != null) {
            web.setVisibility(View.INVISIBLE);
        }
        if (lockOverlay == null) {
            LinearLayout panel = new LinearLayout(this);
            panel.setOrientation(LinearLayout.VERTICAL);
            panel.setGravity(Gravity.CENTER);
            panel.setPadding(dp(32), dp(32), dp(32), dp(32));
            panel.setBackgroundColor(Color.parseColor("#F5F9F8"));
            panel.setClickable(true);
            panel.setFocusable(true);

            TextView title = new TextView(this);
            title.setText("应用已锁定");
            title.setTextColor(Color.parseColor("#183B38"));
            title.setTextSize(24);
            title.setGravity(Gravity.CENTER);
            panel.addView(title, new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT));

            TextView description = new TextView(this);
            description.setText("请验证设备身份以继续使用荨情记");
            description.setTextColor(Color.parseColor("#52706C"));
            description.setTextSize(15);
            description.setGravity(Gravity.CENTER);
            description.setPadding(0, dp(16), 0, dp(28));
            panel.addView(description, new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT));

            Button unlock = new Button(this);
            unlock.setText("解锁");
            unlock.setOnClickListener(v -> startAuthentication("unlock"));
            panel.addView(unlock, new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT));

            lockOverlay = panel;
            root.addView(lockOverlay, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT));
        }
        lockOverlay.setVisibility(View.VISIBLE);
        lockOverlay.bringToFront();
    }

    private void hideLockOverlay() {
        locked = false;
        if (lockOverlay != null) {
            lockOverlay.setVisibility(View.GONE);
        }
        if (web != null) {
            web.setVisibility(View.VISIBLE);
        }
        showQuickIfReady();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void startAuthentication(String purpose) {
        if (authInProgress || ("unlock".equals(purpose) && !locked)) {
            return;
        }
        authPurpose = purpose;
        authInProgress = true;
        if (Build.VERSION.SDK_INT >= 28) {
            startBiometricAuthentication();
        } else {
            startDeviceCredentialAuthentication();
        }
    }

    private String authSubtitle() {
        if ("enable".equals(authPurpose)) {
            return "验证身份后开启应用锁";
        }
        if ("disable".equals(authPurpose)) {
            return "验证身份后关闭应用锁";
        }
        return "验证身份后查看个人记录";
    }

    private String authCredentialSubtitle() {
        if ("enable".equals(authPurpose)) {
            return "验证设备凭据后开启应用锁";
        }
        if ("disable".equals(authPurpose)) {
            return "验证设备凭据后关闭应用锁";
        }
        return "验证设备凭据后查看个人记录";
    }

    private void startBiometricAuthentication() {
        try {
            BiometricPrompt.Builder builder = new BiometricPrompt.Builder(this)
                    .setTitle("荨情记应用锁")
                    .setSubtitle(authSubtitle());
            if (Build.VERSION.SDK_INT >= 29) {
                builder.setDeviceCredentialAllowed(true);
            } else {
                builder.setNegativeButton("取消", getMainExecutor(), (dialog, which) -> {
                });
            }
            CancellationSignal signal = new CancellationSignal();
            authCancellation = signal;
            BiometricPrompt prompt = builder.build();
            prompt.authenticate(signal, getMainExecutor(),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationError(int errorCode, CharSequence errString) {
                            finishAuthenticationError(errString == null
                                    ? "身份验证已取消" : errString.toString());
                        }

                        @Override
                        public void onAuthenticationSucceeded(
                                BiometricPrompt.AuthenticationResult result) {
                            finishAuthenticationSuccess();
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            // 系统继续保留当前验证窗口，允许用户重试。
                        }
                    });
        } catch (Exception e) {
            finishAuthenticationError(errorMessage(e));
        }
    }

    private void startDeviceCredentialAuthentication() {
        KeyguardManager keyguard = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        Intent intent = keyguard == null ? null : keyguard.createConfirmDeviceCredentialIntent(
                "荨情记应用锁", authCredentialSubtitle());
        if (intent == null) {
            finishAuthenticationError("请先在系统设置中启用锁屏密码、图案或 PIN");
            return;
        }
        try {
            markExternalActivity();
            startActivityForResult(intent, REQ_DEVICE_CREDENTIAL);
        } catch (Exception e) {
            externalActivity = false;
            finishAuthenticationError("无法打开设备凭据验证：" + errorMessage(e));
        }
    }

    private void finishAuthenticationSuccess() {
        String purpose = authPurpose;
        resetAuthentication();
        if ("enable".equals(purpose)) {
            boolean saved = getSharedPreferences(LOCK_PREFERENCES, Context.MODE_PRIVATE)
                    .edit().putBoolean(KEY_APP_LOCK, true).commit();
            deliverAppLockResult(saved, saved ? "" : "无法保存应用锁设置");
        } else if ("disable".equals(purpose)) {
            boolean saved = getSharedPreferences(LOCK_PREFERENCES, Context.MODE_PRIVATE)
                    .edit().putBoolean(KEY_APP_LOCK, false).commit();
            if (saved) {
                hideLockOverlay();
            }
            deliverAppLockResult(saved, saved ? "" : "无法保存应用锁设置");
        } else if ("unlock".equals(purpose)) {
            hideLockOverlay();
        }
    }

    private void finishAuthenticationError(String message) {
        String purpose = authPurpose;
        resetAuthentication();
        if ("enable".equals(purpose)) {
            deliverAppLockResult(false, message);
        } else if ("disable".equals(purpose)) {
            deliverAppLockResult(false, message);
        } else if (locked) {
            showLockOverlay();
        }
    }

    private void resetAuthentication() {
        authInProgress = false;
        authPurpose = "";
        authCancellation = null;
    }

    void deliverAppLockResult(boolean success, String message) {
        evaluateJs("window.__onAppLockResult&&window.__onAppLockResult("
                + success + "," + JSONObject.quote(message == null ? "" : message) + ")");
    }

    private void markExternalActivity() {
        externalActivity = true;
    }

    // ---------- 系统可靠性设置 ----------

    void openAutoStartSettings() {
        runOnUiThread(() -> {
            String manufacturer = Build.MANUFACTURER == null
                    ? "" : Build.MANUFACTURER.toLowerCase(Locale.ROOT);
            if (manufacturer.contains("xiaomi") || manufacturer.contains("redmi")) {
                if (tryStart(component("com.miui.securitycenter",
                        "com.miui.permcenter.autostart.AutoStartManagementActivity"))) {
                    return;
                }
            } else if (manufacturer.contains("huawei")) {
                if (tryStart(component("com.huawei.systemmanager",
                        "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"))
                        || tryStart(component("com.huawei.systemmanager",
                        "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity"))
                        || tryStart(component("com.huawei.systemmanager",
                        "com.huawei.systemmanager.optimize.process.ProtectActivity"))) {
                    return;
                }
            } else if (manufacturer.contains("honor")) {
                if (tryStart(component("com.hihonor.systemmanager",
                        "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"))
                        || tryStart(component("com.hihonor.systemmanager",
                        "com.hihonor.systemmanager.appcontrol.activity.StartupAppControlActivity"))
                        || tryStart(component("com.huawei.systemmanager",
                        "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"))) {
                    return;
                }
            } else if (manufacturer.contains("oppo") || manufacturer.contains("realme")) {
                if (tryStart(component("com.coloros.safecenter",
                        "com.coloros.safecenter.permission.startup.StartupAppListActivity"))
                        || tryStart(component("com.coloros.safecenter",
                        "com.coloros.safecenter.startupapp.StartupAppListActivity"))
                        || tryStart(component("com.oppo.safe",
                        "com.oppo.safe.permission.startup.StartupAppListActivity"))) {
                    return;
                }
            } else if (manufacturer.contains("vivo") || manufacturer.contains("iqoo")) {
                if (tryStart(component("com.vivo.permissionmanager",
                        "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"))
                        || tryStart(component("com.iqoo.secure",
                        "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"))) {
                    return;
                }
            } else if (manufacturer.contains("samsung")) {
                if (tryStart(component("com.samsung.android.sm_cn",
                        "com.samsung.android.sm.ui.ram.AutoRunActivity"))
                        || tryStart(component("com.samsung.android.sm",
                        "com.samsung.android.sm.ui.ram.AutoRunActivity"))
                        || tryStart(component("com.samsung.android.lool",
                        "com.samsung.android.sm.ui.ram.AutoRunActivity"))) {
                    return;
                }
            }
            openAppDetailsOrSettings();
        });
    }

    void openBatterySettings() {
        runOnUiThread(() -> {
            if (!tryStart(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))) {
                openAppDetailsOrSettings();
            }
        });
    }

    void openExactAlarmSettings() {
        runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 31) {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:" + getPackageName()));
                if (tryStart(intent)) {
                    return;
                }
            }
            openAppDetailsOrSettings();
        });
    }

    private Intent component(String packageName, String className) {
        return new Intent().setComponent(new ComponentName(packageName, className));
    }

    private boolean tryStart(Intent intent) {
        try {
            markExternalActivity();
            startActivity(intent);
            return true;
        } catch (Exception e) {
            externalActivity = false;
            return false;
        }
    }

    private void openAppDetailsOrSettings() {
        Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getPackageName()));
        if (!tryStart(details)) {
            tryStart(new Intent(Settings.ACTION_SETTINGS));
        }
    }

    // ---------- 完整备份 / 恢复 ----------

    void chooseBackupDirectory() {
        runOnUiThread(() -> {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                    | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            try {
                markExternalActivity();
                startActivityForResult(intent, REQ_BACKUP_DIRECTORY);
            } catch (Exception e) {
                externalActivity = false;
                deliverBackupDirectory(false, "无法打开目录选择器：" + errorMessage(e));
            }
        });
    }

    void chooseRestoreBackup(String password) {
        pendingRestorePassword = password == null ? "" : password;
        runOnUiThread(() -> {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                    "application/zip", "application/x-zip-compressed",
                    "application/octet-stream"
            });
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try {
                markExternalActivity();
                startActivityForResult(intent, REQ_RESTORE_BACKUP);
            } catch (Exception e) {
                externalActivity = false;
                pendingRestorePassword = null;
                deliverRestoreResult(false, "无法打开备份文件选择器：" + errorMessage(e));
            }
        });
    }

    private void restoreBackup(final Uri uri, final String password) {
        new Thread(() -> {
            try {
                int attacks = BackupManager.restore(MainActivity.this, uri, password);
                deliverRestoreResult(true, "已恢复 " + attacks + " 条记录");
            } catch (Exception e) {
                deliverRestoreResult(false, errorMessage(e));
            }
        }, "urticaria-restore-backup").start();
    }

    void deliverBackupDirectory(boolean success, String value) {
        evaluateJs("window.__onBackupDirectory&&window.__onBackupDirectory("
                + success + "," + JSONObject.quote(value == null ? "" : value) + ")");
    }

    void deliverBackupResult(boolean success, String value) {
        evaluateJs("window.__onBackupResult&&window.__onBackupResult("
                + success + "," + JSONObject.quote(value == null ? "" : value) + ")");
    }

    void deliverRestoreResult(boolean success, String value) {
        evaluateJs("window.__onRestoreResult&&window.__onRestoreResult("
                + success + "," + JSONObject.quote(value == null ? "" : value) + ")");
    }

    private void evaluateJs(final String javascript) {
        runOnUiThread(() -> {
            if (web != null) {
                web.evaluateJavascript(javascript, null);
            }
        });
    }

    // ---------- 拍照 / 选图 ----------

    void startCamera(final String cb) {
        runOnUiThread(() -> launchCamera(cb));
    }

    private void launchCamera(String cb) {
        try {
            File dir = new File(getCacheDir(), "camera_tmp");
            if (!dir.exists()) {
                dir.mkdirs();
            }
            File out = new File(dir, "urti_" + System.currentTimeMillis() + ".jpg");
            if (!out.createNewFile()) {
                deliverPhoto(cb, null, "无法创建照片文件");
                return;
            }
            Uri uri = CameraFileProvider.uriFor(out);
            pendingCameraUri = uri;
            pendingCameraFile = out;
            pendingPhotoCb = cb;
            pendingCamera = true;

            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try {
                List<android.content.pm.ResolveInfo> list = getPackageManager()
                        .queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY);
                for (android.content.pm.ResolveInfo ri : list) {
                    grantUriPermission(ri.activityInfo.packageName, uri,
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
            } catch (Exception ignored) {
            }
            markExternalActivity();
            startActivityForResult(intent, REQ_CAMERA);
        } catch (ActivityNotFoundException e) {
            externalActivity = false;
            deliverPhoto(cb, null, "未找到相机应用");
        } catch (Exception e) {
            externalActivity = false;
            deliverPhoto(cb, null, "打开相机失败：" + e.getMessage());
        }
    }

    void startPick(final String cb) {
        runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.setType("image/*");
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                pendingPhotoCb = cb;
                pendingCamera = false;
                markExternalActivity();
                startActivityForResult(Intent.createChooser(intent, "选择照片"), REQ_PICK);
            } catch (Exception e) {
                externalActivity = false;
                deliverPhoto(cb, null, "无法打开相册：" + e.getMessage());
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_CAMERA) {
            Uri uri = pendingCameraUri;
            pendingCameraUri = null;
            if (resultCode == RESULT_OK && uri != null) {
                savePhoto(uri, pendingPhotoCb, true);
            } else {
                File f = pendingCameraFile;
                pendingCameraFile = null;
                if (f != null && f.exists()) {
                    f.delete();
                }
                deliverPhoto(pendingPhotoCb, null, "");
            }
            pendingPhotoCb = null;
        } else if (requestCode == REQ_PICK) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                savePhoto(data.getData(), pendingPhotoCb, false);
            } else {
                deliverPhoto(pendingPhotoCb, null, "");
            }
            pendingPhotoCb = null;
        } else if (requestCode == REQ_BACKUP_DIRECTORY) {
            if (resultCode != RESULT_OK || data == null || data.getData() == null) {
                deliverBackupDirectory(false, "");
                return;
            }
            Uri tree = data.getData();
            try {
                int flags = data.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                if ((flags & Intent.FLAG_GRANT_READ_URI_PERMISSION) == 0
                        || (flags & Intent.FLAG_GRANT_WRITE_URI_PERMISSION) == 0) {
                    throw new Exception("所选目录未提供持久读写权限");
                }
                getContentResolver().takePersistableUriPermission(tree, flags);
                BackupManager.setDirectory(this, tree);
                deliverBackupDirectory(true, tree.toString());
            } catch (Exception e) {
                deliverBackupDirectory(false, "保存备份目录失败：" + errorMessage(e));
            }
        } else if (requestCode == REQ_RESTORE_BACKUP) {
            String password = pendingRestorePassword;
            pendingRestorePassword = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                restoreBackup(data.getData(), password);
            } else {
                deliverRestoreResult(false, "");
            }
        } else if (requestCode == REQ_DEVICE_CREDENTIAL) {
            if (resultCode == RESULT_OK) {
                finishAuthenticationSuccess();
            } else {
                finishAuthenticationError("身份验证已取消");
            }
        }
    }

    private void savePhoto(final Uri uri, final String cb, final boolean fromCamera) {
        final File camFile = pendingCameraFile;
        pendingCameraFile = null;
        final String target = cb;
        new Thread(() -> {
            String name = null;
            String err = null;
            try {
                name = PhotoStore.saveFromUri(MainActivity.this, uri);
            } catch (Exception e) {
                err = "照片保存失败：" + e.getMessage();
            }
            // 只删除本应用自己创建的相机临时文件；从相册选择的 URI 绝不删除
            if (PrivacyActions.shouldDeleteSourceUri(fromCamera) && camFile != null && camFile.exists()) {
                camFile.delete();
            }
            final String n = name;
            final String e2 = err;
            runOnUiThread(() -> deliverPhoto(target, n, e2));
        }).start();
    }

    private void deliverPhoto(String cb, String path, String error) {
        if (cb == null || web == null) {
            return;
        }
        String js = "window.__onPhoto&&window.__onPhoto("
                + JSONObject.quote(cb) + ","
                + JSONObject.quote(path == null ? "" : path) + ","
                + JSONObject.quote(error == null ? "" : error) + ")";
        evaluateJs(js);
    }

    // ---------- 通知权限 ----------

    void requestNotif() {
        runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
                    return;
                }
            }
            notifyPermissionState();
        });
    }

    private void notifyPermissionState() {
        String state = hasNotifPermission() ? "granted" : "denied";
        evaluateJs("window.__onPermission&&window.__onPermission(" + JSONObject.quote(state) + ")");
    }

    boolean hasNotifPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            return checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
        if (requestCode == REQ_NOTIF) {
            notifyPermissionState();
        } else if (requestCode == REQ_STORAGE) {
            if (pendingCamera && pendingPhotoCb != null) {
                String cb = pendingPhotoCb;
                pendingPhotoCb = null;
                if (granted) {
                    launchCamera(cb);
                } else {
                    deliverPhoto(cb, null, "需要存储权限才能保存照片");
                }
            }
        }
    }

    void toastOnUi(final String msg) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show());
    }

    private static String errorMessage(Exception e) {
        String message = e.getMessage();
        return message == null || message.length() == 0
                ? e.getClass().getSimpleName() : message;
    }

    @Override
    protected void onDestroy() {
        if (authCancellation != null) {
            authCancellation.cancel();
            authCancellation = null;
        }
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
