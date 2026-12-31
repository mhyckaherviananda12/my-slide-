package app.myslide;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * My Slide. Isi aplikasi berupa halaman web di folder assets yang dilayani
 * lewat alamat https palsu, jadi aplikasi berjalan penuh tanpa internet.
 * Jembatan "Android" memberi halaman akses ke berkas, bagikan, cetak, getar dan papan klip.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/assets/index.html";

    private static final int REQ_OPEN = 3001;
    private static final int REQ_SAVE = 3002;
    private static final int REQ_CHOOSER = 3003;
    private static final int REQ_PERM = 3004;
    private static final long MAX_FILE = 200L * 1024 * 1024;

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Handler ui = new Handler(Looper.getMainLooper());

    private WebView web;
    private ValueCallback<Uri[]> chooserCallback;
    private PermissionRequest pendingPerm;

    private volatile byte[] toSave;
    private volatile String opened;      // JSON {name, mime, b64} berkas terakhir yang dibuka
    private volatile String sharedIn;    // JSON berkas yang dikirim aplikasi lain lewat VIEW atau SEND

    // Layar penuh sampai ke tepi atas dan bawah (status bar dan tombol navigasi disembunyikan, geser dari tepi untuk memunculkan)
    private void penuhLayar() {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 28) {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            }
            getWindow().getDecorView().setSystemUiVisibility(
                android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN
                | android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        } catch (Throwable t) { }
    }

    // Dalam layar penuh Android tidak mengecilkan jendela saat papan ketik muncul,
    // jadi halaman diangkat sendiri setinggi papan ketik supaya teks yang diketik tidak tertutup.
    private void papanKetik(final android.widget.FrameLayout akar) {
        akar.getViewTreeObserver().addOnGlobalLayoutListener(new android.view.ViewTreeObserver.OnGlobalLayoutListener() {
            @Override
            public void onGlobalLayout() { angkat(akar); }
        });
        akar.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener() {
            @Override
            public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets insets) {
                akar.post(new Runnable() { @Override public void run() { angkat(akar); } });
                return insets;
            }
        });
    }

    private void angkat(android.widget.FrameLayout akar) {
        try {
            int tinggi = akar.getRootView().getHeight(), batas = tinggi;
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.view.WindowInsets wi = akar.getRootWindowInsets();
                if (wi != null && wi.isVisible(android.view.WindowInsets.Type.ime())) batas = tinggi - wi.getInsets(android.view.WindowInsets.Type.ime()).bottom;
            } else {
                android.graphics.Rect r = new android.graphics.Rect();
                akar.getWindowVisibleDisplayFrame(r);
                if (tinggi - r.bottom > tinggi * 0.15) batas = r.bottom;
            }
            int[] xy = new int[2];
            akar.getLocationInWindow(xy);
            int tutup = Math.max(0, xy[1] + akar.getHeight() - batas);
            android.widget.FrameLayout.LayoutParams lp = (android.widget.FrameLayout.LayoutParams) web.getLayoutParams();
            if (lp.bottomMargin != tutup) { lp.bottomMargin = tutup; web.setLayoutParams(lp); }
        } catch (Throwable t) { }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) penuhLayar();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Bisa diperiksa lewat DevTools hanya pada build debug (dipakai uji emulator)
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFF1C1C1C);
        final android.widget.FrameLayout akar = new android.widget.FrameLayout(this);
        akar.setBackgroundColor(0xFF1C1C1C);
        akar.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        setContentView(akar);
        papanKetik(akar);
        penuhLayar();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.addJavascriptInterface(new Bridge(), "Android");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return serveAsset(u);
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                openExternal(u.toString());
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooserCallback != null) chooserCallback.onReceiveValue(null);
                chooserCallback = callback;
                try {
                    Intent i = params.createIntent();
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(i, REQ_CHOOSER);
                } catch (ActivityNotFoundException e) {
                    chooserCallback = null;
                    return false;
                }
                return true;
            }

            // Kamera atau mikrofon untuk getUserMedia. Izin Android diminta dulu bila perlu.
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                List<String> need = new ArrayList<>();
                for (String r : request.getResources()) {
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) need.add(android.Manifest.permission.CAMERA);
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) need.add(android.Manifest.permission.RECORD_AUDIO);
                }
                List<String> missing = new ArrayList<>();
                for (String p : need) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
                if (missing.isEmpty()) { request.grant(request.getResources()); return; }
                pendingPerm = request;
                requestPermissions(missing.toArray(new String[0]), REQ_PERM);
            }
        });

        handleIntent(getIntent());
        web.loadUrl(START_URL);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code != REQ_PERM || pendingPerm == null) return;
        boolean ok = true;
        for (int r : results) ok &= r == PackageManager.PERMISSION_GRANTED;
        if (ok) pendingPerm.grant(pendingPerm.getResources()); else pendingPerm.deny();
        pendingPerm = null;
    }

    /* ---------------- Penyajian assets ---------------- */

    private WebResourceResponse serveAsset(Uri uri) {
        String path = uri.getPath();
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "no-cache");
        if (path == null || !path.startsWith("/assets/") || path.contains("..")) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers, new ByteArrayInputStream(new byte[0]));
        }
        String rel = path.substring("/assets/".length());
        try {
            InputStream in = getAssets().open(rel);
            return new WebResourceResponse(mimeFor(rel), "UTF-8", 200, "OK", headers, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers, new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String mimeFor(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js") || n.endsWith(".mjs")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.endsWith(".gif")) return "image/gif";
        if (n.endsWith(".woff2")) return "font/woff2";
        if (n.endsWith(".woff")) return "font/woff";
        if (n.endsWith(".ttf")) return "font/ttf";
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.endsWith(".ogg")) return "audio/ogg";
        if (n.endsWith(".wav")) return "audio/wav";
        if (n.endsWith(".mp4")) return "video/mp4";
        if (n.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    /* ---------------- Berkas ---------------- */

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        Uri u = null;
        if (Intent.ACTION_VIEW.equals(intent.getAction()) || Intent.ACTION_EDIT.equals(intent.getAction())) u = intent.getData();
        if (Intent.ACTION_SEND.equals(intent.getAction())) u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (u == null) return;
        final Uri src = u;
        io.execute(() -> {
            String json = readAsJson(src);
            if (json == null) return;
            sharedIn = json;
            ui.post(() -> callJs("window.onAndroidIncoming && window.onAndroidIncoming()"));
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
    }

    private String nameOf(Uri u) {
        String name = "file";
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                String n = c.getString(0);
                if (n != null) name = n;
            }
        } catch (Exception ignored) { }
        return name;
    }

    private String readAsJson(Uri u) {
        try (InputStream in = getContentResolver().openInputStream(u)) {
            if (in == null) return null;
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            long total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAX_FILE) throw new IOException("file too large");
                bo.write(buf, 0, n);
            }
            JSONObject o = new JSONObject();
            o.put("name", nameOf(u));
            o.put("uri", u.toString());
            String mime = getContentResolver().getType(u);
            o.put("mime", mime == null ? "" : mime);
            o.put("b64", Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP));
            return o.toString();
        } catch (Exception e) {
            ui.post(() -> toast("Could not read the file"));
            return null;
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_CHOOSER) {
            if (chooserCallback != null) {
                Uri[] r = null;
                if (res == RESULT_OK && data != null) {
                    if (data.getClipData() != null) {
                        ClipData cd = data.getClipData();
                        r = new Uri[cd.getItemCount()];
                        for (int i = 0; i < r.length; i++) r[i] = cd.getItemAt(i).getUri();
                    } else if (data.getData() != null) {
                        r = new Uri[]{data.getData()};
                    }
                }
                chooserCallback.onReceiveValue(r);
                chooserCallback = null;
            }
            return;
        }
        if (req == REQ_OPEN) {
            if (res != RESULT_OK || data == null || data.getData() == null) { callJs("window.onAndroidOpen && window.onAndroidOpen(false)"); return; }
            final Uri u = data.getData();
            try { getContentResolver().takePersistableUriPermission(u, data.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION)); } catch (Exception ignored) { }
            io.execute(() -> {
                opened = readAsJson(u);
                final boolean ok = opened != null;
                ui.post(() -> callJs("window.onAndroidOpen && window.onAndroidOpen(" + ok + ")"));
            });
            return;
        }
        if (req == REQ_SAVE) {
            final byte[] bytes = toSave;
            toSave = null;
            if (res != RESULT_OK || data == null || data.getData() == null || bytes == null) { callJs("window.onAndroidSave && window.onAndroidSave(false)"); return; }
            final Uri u = data.getData();
            try { getContentResolver().takePersistableUriPermission(u, data.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION)); } catch (Exception ignored) { }
            io.execute(() -> {
                boolean ok = false;
                try (OutputStream os = getContentResolver().openOutputStream(u, "wt")) {
                    if (os != null) { os.write(bytes); ok = true; }
                } catch (Exception ignored) { }
                final boolean fin = ok;
                final String nm = JSONObject.quote(nameOf(u));
                final String us = JSONObject.quote(u.toString());
                ui.post(() -> {
                    toast(fin ? "Saved" : "Could not save");
                    callJs("window.onAndroidSave && window.onAndroidSave(" + fin + "," + nm + "," + us + ")");
                });
            });
        }
    }

    /* ---------------- Lain-lain ---------------- */

    private void callJsUi(String code) { ui.post(() -> callJs(code)); }
    private void callJs(String code) {
        if (web != null) web.evaluateJavascript(code, null);
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    private void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception e) {
            toast("No app can open this link");
        }
    }

    // Tombol kembali ditanyakan dulu ke halaman. Kalau halaman menjawab true, aplikasi tidak ditutup.
    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(function(){try{return !!(window.onAndroidBack && window.onAndroidBack())}catch(e){return false}})()", v -> {
            if (!"true".equals(v)) finish();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        callJs("window.onAndroidPause && window.onAndroidPause()");
    }

    @Override
    protected void onDestroy() {
        io.shutdown();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    /** Fungsi yang bisa dipanggil halaman lewat window.Android */
    private class Bridge {
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }

        @JavascriptInterface public void toast(String msg) { ui.post(() -> MainActivity.this.toast(msg)); }

        /** Buka pemilih berkas Android. mimeCsv contoh "application/json,text/plain" atau "*\/*". Hasil lewat onAndroidOpen lalu takeOpened(). */
        @JavascriptInterface public void openFile(String mimeCsv) {
            ui.post(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                String[] types = (mimeCsv == null || mimeCsv.isEmpty() ? "*/*" : mimeCsv).split(",");
                i.setType(types.length == 1 ? types[0].trim() : "*/*");
                if (types.length > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types);
                try { startActivityForResult(i, REQ_OPEN); } catch (ActivityNotFoundException e) { MainActivity.this.toast("No file manager found"); }
            });
        }

        /** JSON {name, mime, b64} dari berkas yang terakhir dibuka, lalu dikosongkan. */
        @JavascriptInterface public String takeOpened() { String s = opened; opened = null; return s; }

        /** JSON berkas kiriman aplikasi lain (VIEW atau SEND), lalu dikosongkan. */
        @JavascriptInterface public String takeIncoming() { String s = sharedIn; sharedIn = null; return s; }

        /** Simpan berkas lewat dialog Android. Hasil lewat onAndroidSave(ok, nama). */
        @JavascriptInterface public void saveFile(String name, String mime, String b64) {
            try { toSave = Base64.decode(b64, Base64.DEFAULT); } catch (Exception e) { toSave = null; return; }
            ui.post(() -> {
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, REQ_SAVE); } catch (ActivityNotFoundException e) { MainActivity.this.toast("No file manager found"); }
            });
        }

        /** Bagikan teks ke aplikasi lain (WhatsApp, Gmail, dan lain-lain). */
        @JavascriptInterface public void shareText(String subject, String text) {
            ui.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, subject);
                i.putExtra(Intent.EXTRA_TEXT, text);
                try { startActivity(Intent.createChooser(i, "Share")); } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface public void copyText(String text) {
            ui.post(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("teks", text));
            });
        }

        @JavascriptInterface public void openUrl(String url) { ui.post(() -> openExternal(url)); }

        @JavascriptInterface public void vibrate(int ms) {
            ui.post(() -> {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null) return;
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(Math.max(1, ms), VibrationEffect.DEFAULT_AMPLITUDE));
            });
        }

        /** Layar tetap menyala selama on true (misalnya timer, presentasi, pemutar). */
        @JavascriptInterface public void keepScreenOn(boolean on) {
            ui.post(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /** Cetak halaman atau simpan sebagai PDF lewat dialog cetak Android. */
        @JavascriptInterface public void print(String jobName) {
            ui.post(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                if (pm == null) return;
                String job = jobName == null || jobName.isEmpty() ? getString(R.string.app_name) : jobName;
                PrintDocumentAdapter ad = web.createPrintDocumentAdapter(job);
                pm.print(job, ad, new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            });
        }

        @JavascriptInterface public void exitApp() { ui.post(MainActivity.this::finish); }

        /** Tulis ulang berkas asal (Save). Hasil lewat onAndroidWrite(ok). */
        @JavascriptInterface public void writeUri(String uri, String b64) {
            final byte[] bytes;
            try { bytes = Base64.decode(b64, Base64.DEFAULT); } catch (Exception e) { callJsUi("window.onAndroidWrite && window.onAndroidWrite(false)"); return; }
            io.execute(() -> {
                boolean ok = false;
                Uri u = Uri.parse(uri);
                for (String mode : new String[]{"wt", "rwt"}) {
                    try (OutputStream os = getContentResolver().openOutputStream(u, mode)) {
                        if (os != null) { os.write(bytes); os.flush(); ok = true; break; }
                    } catch (Exception ignored) { }
                }
                final boolean fin = ok;
                ui.post(() -> callJs("window.onAndroidWrite && window.onAndroidWrite(" + fin + ")"));
            });
        }

        /** Bagikan berkas (pptx, pdf, png) ke aplikasi lain lewat ShareProvider. */
        @JavascriptInterface public void shareFile(String name, String mime, String b64) {
            final byte[] bytes;
            try { bytes = Base64.decode(b64, Base64.DEFAULT); } catch (Exception e) { return; }
            io.execute(() -> {
                try {
                    java.io.File dir = new java.io.File(getCacheDir(), "share");
                    if (!dir.exists()) dir.mkdirs();
                    File[] old = dir.listFiles(); if (old != null) for (File f : old) f.delete();
                    String safe = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                    File f = new File(dir, safe);
                    try (java.io.FileOutputStream fo = new java.io.FileOutputStream(f)) { fo.write(bytes); }
                    final Uri cu = Uri.parse("content://" + getPackageName() + ".share/" + Uri.encode(safe));
                    ui.post(() -> {
                        Intent i = new Intent(Intent.ACTION_SEND);
                        i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                        i.putExtra(Intent.EXTRA_STREAM, cu);
                        i.putExtra(Intent.EXTRA_SUBJECT, safe);
                        i.setClipData(ClipData.newRawUri(safe, cu));
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        try { startActivity(Intent.createChooser(i, "Share")); } catch (Exception e) { toast("No app can receive this file"); }
                    });
                } catch (Exception e) { ui.post(() -> toast("Could not share the file")); }
            });
        }
    }
}
