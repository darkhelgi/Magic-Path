package com.magicpath.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.ColorStateList;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Set;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The game is one page (assets/index.html). This window shows it full screen and gives it what a page inside an app does
 * not have: the "back" gesture, the voice of the device, saving to a file, letters and links. The page's half of the
 * bridge is src/js/082_app.js.
 */
public class MainActivity extends Activity {
    /** A name that Google keeps for pages inside apps: nothing on the internet answers there. The saves are tied to it, so it must not change. */
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int PICK_FILE = 1, SAVE_FILE = 2;

    private FrameLayout root;
    private WebView web;
    private View cover;
    private boolean ready;
    private TextToSpeech tts;
    private volatile boolean ttsReady;
    private ValueCallback<Uri[]> picking;
    private byte[] saving;
    private String savingId;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.spruce));
        setContentView(root);
        fitKeyboardAndCutout();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        openPage();
        tts = new TextToSpeech(getApplicationContext(), status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            if (ttsReady) call("voices");
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { call("spoke", id, true); }
            @Override public void onError(String id) { call("spoke", id, false); }
            @Override public void onError(String id, int code) { call("spoke", id, false); }
        });
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void openPage() {
        ready = false;
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.spruce));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings set = web.getSettings();
        set.setJavaScriptEnabled(true);
        set.setDomStorageEnabled(true);
        set.setMediaPlaybackRequiresUserGesture(false);
        set.setAllowFileAccess(false);
        set.setAllowContentAccess(false);
        set.setSupportMultipleWindows(false);
        set.setTextZoom(100);
        /* a browser hides the model of the device, a page in an app would send it to the server with every request */
        set.setUserAgentString(set.getUserAgentString().replaceFirst("\\(Linux;[^)]*\\)", "(Linux; Android " + Build.VERSION.RELEASE + "; K; wv)"));
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.addJavascriptInterface(new Bridge(), "TropinkaApp");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> done, FileChooserParams params) {
                if (picking != null) picking.onReceiveValue(null);
                picking = done;
                /* many file managers do not know the type of .json, so every file is shown; the game checks what it was given */
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                if (!start(pick, PICK_FILE)) { picking = null; return false; }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        cover();
        web.loadUrl(HOME);
    }

    /** The page is big and takes a few seconds: meanwhile the girl from the icon and a turning circle, not an empty window. */
    private void cover() {
        if (cover != null) root.removeView(cover);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(getColor(R.color.spruce));
        ImageView girl = new ImageView(this);
        girl.setImageResource(R.mipmap.ic_launcher);
        int side = Math.round(160 * getResources().getDisplayMetrics().density);
        box.addView(girl, side, side);
        ProgressBar circle = new ProgressBar(this);
        circle.setIndeterminateTintList(ColorStateList.valueOf(getColor(R.color.icon_back)));
        circle.setPadding(0, side / 8, 0, 0);
        box.addView(circle);
        cover = box;
        root.addView(box, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) return null;
            if ("/index.html".equals(url.getPath())) {
                try {
                    return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                } catch (IOException e) { /* falls through to "not found" */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }

        /** The window shows only the game. Letters and links go to the apps that handle them. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) return false;
            String scheme = url.getScheme() == null ? "" : url.getScheme().toLowerCase(Locale.ROOT);
            if (scheme.equals("mailto")) start(new Intent(Intent.ACTION_SENDTO, url), 0);
            else if (scheme.equals("https")) start(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE), 0);
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            ready = true;
            if (cover != null) root.removeView(cover);
            cover = null;
        }

        /** The system took the page's memory away: open the game again instead of closing the app. */
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == web) {
                root.removeView(web);
                web.destroy();
                openPage();
            }
            return true;
        }
    }

    /** What the page can ask for. These methods run on a thread of the WebView. */
    private class Bridge {
        @JavascriptInterface
        public String voices() {
            JSONArray list = new JSONArray();
            if (!ttsReady) return list.toString();
            try {
                Set<Voice> all = tts.getVoices();
                if (all != null) for (Voice v : all) {
                    Set<String> has = v.getFeatures();
                    if (has != null && has.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    list.put(new JSONObject().put("name", v.getName()).put("lang", v.getLocale().toLanguageTag())
                            .put("localService", !v.isNetworkConnectionRequired()));
                }
            } catch (Exception e) { /* some engines fail here: the game goes on without a synthesizer */ }
            return list.toString();
        }

        @JavascriptInterface
        public void speak(String id, String text, String lang, String voice, float rate, float pitch) {
            boolean ok = false;
            try {
                if (ttsReady && tts.setLanguage(Locale.forLanguageTag(lang)) >= TextToSpeech.LANG_AVAILABLE) {
                    Set<Voice> all = voice.isEmpty() ? null : tts.getVoices();
                    if (all != null) for (Voice v : all) if (v.getName().equals(voice)) { tts.setVoice(v); break; }
                    tts.setSpeechRate(rate);
                    tts.setPitch(pitch);
                    ok = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) == TextToSpeech.SUCCESS;
                }
            } catch (Exception e) { /* reported below */ }
            if (!ok) call("spoke", id, false);
        }

        @JavascriptInterface
        public void hush() { if (ttsReady) tts.stop(); }

        /** Opens the system window "save as"; the answer comes to AppCalls.saved. */
        @JavascriptInterface
        public void save(String id, String name, String type, String base64) {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                if (saving != null) call("saved", savingId, "declined");
                saving = data;
                savingId = id;
                Intent as = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type)
                        .putExtra(Intent.EXTRA_TITLE, name);
                if (!start(as, SAVE_FILE)) saved("failed");
            });
        }

        @JavascriptInterface
        public void exit() { runOnUiThread(MainActivity.this::finishAndRemoveTask); }
    }

    private void saved(String how) {
        String id = savingId;
        saving = null;
        savingId = null;
        if (id != null) call("saved", id, how);
    }

    private boolean start(Intent what, int code) {
        try {
            if (code == 0) startActivity(what); else startActivityForResult(what, code);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, R.string.no_app, Toast.LENGTH_LONG).show();
            return false;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Uri url = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == PICK_FILE && picking != null) {
            picking.onReceiveValue(url == null ? null : new Uri[]{url});
            picking = null;
        }
        if (code == SAVE_FILE && saving != null) {
            if (url == null) { saved("declined"); return; }
            try (OutputStream out = getContentResolver().openOutputStream(url, "wt")) {
                if (out == null) throw new IOException("no stream");
                out.write(saving);
            } catch (IOException | SecurityException e) { saved("failed"); return; }
            saved("ok");
        }
    }

    /** AppCalls.name(…) on the page; strings are quoted as JSON, so nothing in them can become code. */
    private void call(String name, Object... args) {
        StringBuilder js = new StringBuilder("window.AppCalls&&AppCalls.").append(name).append('(');
        for (int i = 0; i < args.length; i++) {
            if (i > 0) js.append(',');
            js.append(args[i] instanceof String ? JSONObject.quote((String) args[i]) : String.valueOf(args[i]));
        }
        String code = js.append(')').toString();
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    /** "Back" first closes what is open in the game, then the game asks whether to leave. */
    private void goBack() {
        if (ready) call("back"); else finish();
    }

    @Override
    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation") /* only Android 12 and older come here */
    public void onBackPressed() { goBack(); }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullScreen();
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** An app for Android 15 and newer is drawn under everything, so the room for the keyboard and the camera is left here. */
    @SuppressWarnings("deprecation")
    private void fitKeyboardAndCutout() {
        root.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets a = in.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(a.left, a.top, a.right, a.bottom);
                return WindowInsets.CONSUMED; /* or the page would leave the same room once more */
            }
            v.setPadding(0, 0, 0, in.getSystemWindowInsetBottom());
            return in.consumeSystemWindowInsets();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (ttsReady) tts.stop();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
