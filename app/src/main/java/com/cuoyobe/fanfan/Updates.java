package com.cuoyobe.fanfan;

import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

/** User initiated only. Never trust a release tag, filename or digest on its own. */
final class Updates {
    private static final String REPO = "https://github.com/Cuoyobe/fanfan";
    private static final String LATEST = "https://api.github.com/repos/Cuoyobe/fanfan/releases/latest";
    private static final int LIMIT = 100 * 1024 * 1024;
    private final MainActivity app;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private boolean busy, awaitingPermission;
    private final File verified;
    Updates(MainActivity app) {
        this.app = app;
        this.verified = new File(app.getCacheDir(), "verified.apk");
    }

    private static void get(String source, OutputStream out, long limit) throws IOException {
        URL url = new URL(source);
        for (int i = 0; i < 5; i++) {
            String host = url.getHost();
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null ||
                    (url.getPort() != -1 && url.getPort() != 443) ||
                    !(host.equals("api.github.com") || host.equals("github.com") ||
                      host.equals("release-assets.githubusercontent.com") || host.equals("objects.githubusercontent.com")))
                throw new IOException();
            HttpsURLConnection con = (HttpsURLConnection) url.openConnection();
            try {
                con.setInstanceFollowRedirects(false);
                con.setConnectTimeout(12000);
                con.setReadTimeout(25000);
                con.setRequestProperty("User-Agent", "FanFan-Android");
                int status = con.getResponseCode();
                if (status >= 300 && status < 400) {
                    url = new URL(url, con.getHeaderField("Location"));
                    continue;
                }
                if (status != 200 || con.getContentLengthLong() > limit) throw new IOException();
                try (InputStream in = con.getInputStream()) {
                    byte[] bytes = new byte[32768];
                    int n;
                    while ((n = in.read(bytes)) != -1) {
                        if ((limit -= n) < 0 || Thread.currentThread().isInterrupted()) throw new IOException();
                        out.write(bytes, 0, n);
                    }
                }
                return;
            } finally { con.disconnect(); }
        }
        throw new IOException();
    }

    static int compare(String a, String b) {
        String[] left = a.split("\\."), right = b.split("\\.");
        for (int i = 0; i < 3; i++) {
            int diff = Integer.compare(Integer.parseInt(left[i]), Integer.parseInt(right[i]));
            if (diff != 0) return diff;
        }
        return 0;
    }
    private void toast(String s) { Toast.makeText(app, s, Toast.LENGTH_LONG).show(); }
    private void done(Runnable action) {
        app.runOnUiThread(() -> {
            busy = false;
            if (!app.isFinishing() && !app.isDestroyed()) action.run();
        });
    }
    private void failure(String msg) {
        done(() -> new AlertDialog.Builder(app).setTitle("更新未完成").setMessage(msg)
                .setPositiveButton("查看发行页", (d, w) -> app.openLink(REPO + "/releases/latest"))
                .setNegativeButton("关闭", null).show());
    }
    private PackageInfo installed(int flags) throws Exception {
        return app.getPackageManager().getPackageInfo(app.getPackageName(), flags);
    }
    void check() {
        if (busy) { toast("正在处理更新，请稍候"); return; }
        busy = true;
        toast("正在连接 GitHub…");
        worker.execute(() -> {
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                get(LATEST, out, 1048576);
                JSONObject release = new JSONObject(out.toString("UTF-8"));
                String tag = release.getString("tag_name");
                if (!tag.matches("v\\d{1,8}\\.\\d{1,8}\\.\\d{1,8}") || release.getBoolean("prerelease")
                        || release.getBoolean("draft")) throw new IOException();
                String version = tag.substring(1);
                if (compare(version, installed(0).versionName) <= 0) {
                    done(() -> toast("已是最新版本"));
                    return;
                }
                String file = "fanfan-" + version + ".apk";
                String url = REPO + "/releases/download/" + tag + "/" + file;
                JSONArray assets = release.getJSONArray("assets");
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    if (!file.equals(a.getString("name")) || !url.equals(a.getString("browser_download_url"))) continue;
                    String hash = a.optString("digest");
                    long size = a.getLong("size");
                    if (!hash.matches("sha256:[a-f0-9]{64}") || size < 1 || size > LIMIT) throw new IOException();
                    done(() -> new AlertDialog.Builder(app).setTitle("饭饭 " + version + " 可用")
                            .setMessage(String.format(Locale.CHINA, "安装包 %.1f MB。下载后将核对文件和应用签名，再由系统确认安装。", size / 1048576.0))
                            .setPositiveButton("下载并更新", (d, w) -> download(url, hash, size, version))
                            .setNegativeButton("稍后", null).show());
                    return;
                }
                failure("发行页暂无匹配的 Android 安装包。");
            } catch (Exception e) { failure("无法读取正式版信息。请检查网络或稍后重试。"); }
        });
    }

    @SuppressWarnings("deprecation")
    private Signature[] signers(PackageInfo p) throws IOException {
        Signature[] result;
        if (Build.VERSION.SDK_INT >= 28) {
            if (p.signingInfo == null) throw new IOException();
            result = p.signingInfo.getApkContentsSigners();
        } else {
            result = p.signatures;
        }
        if (result == null || result.length == 0) throw new IOException();
        for (Signature signer : result) if (signer == null) throw new IOException();
        return result;
    }

    @SuppressWarnings("deprecation")
    private void verify(File apk, String expected, String version) throws Exception {
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(apk)) {
            byte[] buf = new byte[32768];
            int n;
            while ((n = in.read(buf)) != -1) hash.update(buf, 0, n);
        }
        StringBuilder hex = new StringBuilder("sha256:");
        for (byte b : hash.digest()) hex.append(String.format(Locale.ROOT, "%02x", b & 255));
        if (!expected.equals(hex.toString())) throw new IOException();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo now = installed(flags);
        // Android 10's archive parser collects certificates only with GET_SIGNATURES.
        // Still compare the current APK signers on API 28+, never a historical signer.
        PackageInfo next = app.getPackageManager().getPackageArchiveInfo(
                apk.getPath(), flags | PackageManager.GET_SIGNATURES);
        if (next == null || !app.getPackageName().equals(next.packageName) || !version.equals(next.versionName)
                || next.versionCode <= now.versionCode ||
                !Arrays.equals(signers(now), signers(next))) throw new IOException();
    }

    private void download(String url, String digest, long size, String version) {
        if (busy) return;
        busy = true;
        toast("下载中，请保持饭饭打开");
        worker.execute(() -> {
            File tmp = null;
            String error = "安装包下载未完成。请检查网络或稍后重试。";
            try {
                tmp = File.createTempFile("release", ".apk", app.getCacheDir());
                try (OutputStream out = new FileOutputStream(tmp)) { get(url, out, size); }
                if (tmp.length() != size) throw new IOException();
                error = "无法核实安装包的完整性、版本或签名，已停止更新。";
                verify(tmp, digest, version);
                error = "无法保存安装包，请检查可用空间。";
                if (!tmp.renameTo(verified)) throw new IOException();
                done(this::offer);
            } catch (Exception e) { failure(error); }
            finally { if (tmp != null) tmp.delete(); }
        });
    }
    private void offer() {
        if (app.getPackageManager().canRequestPackageInstalls()) { install(); return; }
        new AlertDialog.Builder(app).setTitle("安装包已验证").setMessage("需要你允许饭饭安装此来源的应用，再由系统确认更新。")
                .setNegativeButton("取消", null).setPositiveButton("打开系统设置", (d, w) -> {
                    try {
                        awaitingPermission = true;
                        app.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:" + app.getPackageName())));
                    } catch (RuntimeException e) { awaitingPermission = false; failure("无法打开系统设置。"); }
                }).show();
    }
    void resume() {
        if (!awaitingPermission) return;
        awaitingPermission = false;
        if (app.getPackageManager().canRequestPackageInstalls()) install();
        else toast("未授权安装，已取消更新");
    }
    private void install() {
        try {
            app.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateFile.URI, UpdateFile.TYPE)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        } catch (RuntimeException e) { failure("无法调起系统安装程序。"); }
    }
    void close() { worker.shutdownNow(); }
}
