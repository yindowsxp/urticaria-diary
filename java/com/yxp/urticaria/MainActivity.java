package com.yxp.urticaria;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.Window;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

public class MainActivity extends Activity {

    private static final int REQ_CAMERA = 1001;
    private static final int REQ_PICK = 1002;
    private static final int REQ_NOTIF = 1003;
    private static final int REQ_STORAGE = 1004;

    private WebView web;
    private String pendingPhotoCb;
    private Uri pendingCameraUri;
    private boolean pendingCamera;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setupWindow();

        FrameLayout root = new FrameLayout(this);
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

        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(this), "Android");
        web.loadUrl("file:///android_asset/index.html");

        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 33) {
            ReminderScheduler.ensureChannel(this);
        }
    }

    private void setupWindow() {
        Window w = getWindow();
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

    // ---------- 拍照 / 选图 ----------

    void startCamera(final String cb) {
        runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT < 29
                    && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                pendingPhotoCb = cb;
                pendingCamera = true;
                requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_STORAGE);
                return;
            }
            launchCamera(cb);
        });
    }

    private void launchCamera(String cb) {
        try {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Images.Media.DISPLAY_NAME, "urti_" + System.currentTimeMillis() + ".jpg");
            cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            if (Build.VERSION.SDK_INT >= 29) {
                cv.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/UrticariaDiary");
            }
            Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) {
                deliverPhoto(cb, null, "无法创建照片文件");
                return;
            }
            pendingCameraUri = uri;
            pendingPhotoCb = cb;
            pendingCamera = true;

            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(intent, REQ_CAMERA);
        } catch (ActivityNotFoundException e) {
            deliverPhoto(cb, null, "未找到相机应用");
        } catch (Exception e) {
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
                startActivityForResult(Intent.createChooser(intent, "选择照片"), REQ_PICK);
            } catch (Exception e) {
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
                savePhoto(uri, pendingPhotoCb);
            } else {
                if (uri != null) {
                    try {
                        getContentResolver().delete(uri, null, null);
                    } catch (Exception ignored) {
                    }
                }
                deliverPhoto(pendingPhotoCb, null, "");
            }
            pendingPhotoCb = null;
        } else if (requestCode == REQ_PICK) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                savePhoto(data.getData(), pendingPhotoCb);
            } else {
                deliverPhoto(pendingPhotoCb, null, "");
            }
            pendingPhotoCb = null;
        }
    }

    private void savePhoto(final Uri uri, final String cb) {
        final String target = cb;
        new Thread(() -> {
            String name = null;
            String err = null;
            try {
                name = PhotoStore.saveFromUri(MainActivity.this, uri);
            } catch (Exception e) {
                err = "照片保存失败：" + e.getMessage();
            }
            if (uri.toString().startsWith("content://media/")) {
                try {
                    getContentResolver().delete(uri, null, null);
                } catch (Exception ignored) {
                }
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
        runOnUiThread(() -> web.evaluateJavascript(js, null));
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
        web.evaluateJavascript("window.__onPermission&&window.__onPermission(" + JSONObject.quote(state) + ")", null);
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

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
