package com.cuoyobe.fanfan;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private Updates updates;
    static boolean visible;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        KitchenAlarm.init(this);
        web = new WebView(this);
        updates = new Updates(this);
        web.setBackgroundColor(0xfffffcf6);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true; // no navigation, including subframes
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                Uri u = request.getUrl();
                String p = u.getPath();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getAuthority()) && p != null &&
                        p.matches("/[a-z0-9_-]+[.](html|css|js|webp|json|woff2)")) {
                    boolean font = p.endsWith(".woff2");
                    String type = font ? "font/woff2" : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "application/javascript"
                            : p.endsWith(".webp") ? "image/webp" : p.endsWith(".json") ? "application/json" : "text/html";
                    try {
                        WebResourceResponse response = new WebResourceResponse(type,
                                (font || p.endsWith(".webp")) ? null : "UTF-8", getAssets().open(p.substring(1)));
                        response.setResponseHeaders(java.util.Collections.singletonMap("Cache-Control", "no-store"));
                        return response;
                    } catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        null, new ByteArrayInputStream(new byte[0]));
            }
        });
        web.addJavascriptInterface(new KitchenBridge(), "Kitchen");
        FrameLayout root = new FrameLayout(this);
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, w) -> {
                Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override protected void onResume() {
        super.onResume();
        visible = true;
        web.onResume();
        KitchenAlarm.resume(this);
        updates.resume();
        web.evaluateJavascript("window.onKitchenResume && onKitchenResume()", null);
    }
    @Override protected void onPause() {
        visible = false;
        web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        updates.close();
        web.removeJavascriptInterface("Kitchen");
        web.destroy();
        super.onDestroy();
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.appBack && appBack()", value -> {
            if (!"true".equals(value)) moveTaskToBack(true);
        });
    }
    void openLink(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (RuntimeException error) {
            android.widget.Toast.makeText(this, "请先安装浏览器", android.widget.Toast.LENGTH_SHORT).show();
        }
    }

    // The bridge is available exclusively to assets compiled into the signed app.
    private final class KitchenBridge {
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (PackageManager.NameNotFoundException e) { return ""; }
        }
        @JavascriptInterface public void keepAwake(boolean value) {
            runOnUiThread(() -> {
                if (value) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public void startTimer(long deadline, String name) {
            runOnUiThread(() -> {
                KitchenAlarm.start(MainActivity.this, deadline, name);
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED && !getPreferences(0).getBoolean("asked", false)) {
                    getPreferences(0).edit().putBoolean("asked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 100);
                }
            });
        }
        @JavascriptInterface public void stopTimer() {
            runOnUiThread(() -> KitchenAlarm.stop(MainActivity.this));
        }
        @JavascriptInterface public void elapsed(long until) {
            runOnUiThread(() -> KitchenAlarm.fire(MainActivity.this, until));
        }
        @JavascriptInterface public void stepFeedback() {
            runOnUiThread(() -> web.performHapticFeedback(
                    android.view.HapticFeedbackConstants.KEYBOARD_TAP));
        }
        @JavascriptInterface public void celebrate() {
            runOnUiThread(() -> KitchenAlarm.chime(MainActivity.this, true));
        }
        @JavascriptInterface public void checkUpdate() { runOnUiThread(() -> updates.check()); }
        @JavascriptInterface public void visit(String link) {
            if (link == null || link.length() > 2048) return;
            if (link.startsWith("https://github.com/Anduin2017/HowToCook/") ||
                    link.startsWith("https://github.com/Gar-b-age/CookLikeHOC/") ||
                    link.startsWith("https://github.com/Cuoyobe/fanfan/")) {
                runOnUiThread(() -> openLink(link));
            }
        }
    }
}
