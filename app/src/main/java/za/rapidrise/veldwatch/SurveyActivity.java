package za.rapidrise.veldwatch;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;

public final class SurveyActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME_URL = "https://" + HOST + "/index.html";
    private static final int PAPER = Color.rgb(255, 248, 242);
    private WebView web;
    private boolean resumed;
    private boolean windowFocused;
    private final ForegroundClock clock = new ForegroundClock();

    // Android can suspend the WebView before a queued JavaScript pause callback runs.
    // This read-only clock stops at the native lifecycle event itself.
    public static final class ForegroundClock {
        private long accumulated;
        private long started = -1;

        synchronized boolean setRunning(boolean running) {
            if (running == (started >= 0)) return false;
            long now = SystemClock.uptimeMillis();
            if (running) {
                started = now;
            } else {
                accumulated += now - started;
                started = -1;
            }
            return true;
        }

        @JavascriptInterface public synchronized long now() {
            return accumulated + (started < 0 ? 0 : SystemClock.uptimeMillis() - started);
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(PAPER);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override public WindowInsets onApplyWindowInsets(View view, WindowInsets insets) {
                    Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                    return insets;
                }
            });
        }

        web = new WebView(this);
        web.setBackgroundColor(PAPER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(clock, "DogDokuClock");
        web.setWebViewClient(new LocalAssets());
        frame.addView(web);
        setContentView(frame);
        web.loadUrl(HOME_URL);
    }

    private final class LocalAssets extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !HOME_URL.equals(request.getUrl().toString());
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) ||
                    path == null || !path.matches("/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*\\.[a-z0-9]+")) {
                return missing();
            }
            try {
                InputStream resource = getAssets().open(path.substring(1));
                String type = mimeType(path);
                String encoding = type.startsWith("text/") || type.equals("application/javascript") ? "UTF-8" : null;
                return new WebResourceResponse(type, encoding, resource);
            } catch (IOException ignored) {
                return missing();
            }
        }

        private String mimeType(String path) {
            if (path.endsWith(".html")) return "text/html";
            if (path.endsWith(".css")) return "text/css";
            if (path.endsWith(".js")) return "application/javascript";
            if (path.endsWith(".webp")) return "image/webp";
            if (path.endsWith(".woff")) return "font/woff";
            return "application/octet-stream";
        }

        private WebResourceResponse missing() {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found", null,
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    private void updateForegroundClock() {
        boolean running = resumed && windowFocused;
        if (clock.setRunning(running) && web != null) {
            web.evaluateJavascript("window.dogDokuLifecycle && window.dogDokuLifecycle(" + running + ")", null);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        windowFocused = focused;
        updateForegroundClock();
    }

    @Override protected void onPause() {
        resumed = false;
        updateForegroundClock();
        web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        resumed = true;
        updateForegroundClock();
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("Boolean(window.dogDokuBack && window.dogDokuBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) {
                if (!"true".equals(handled) && !isFinishing()) finish();
            }
        });
    }

    @Override protected void onDestroy() {
        if (web.getParent() instanceof ViewGroup) {
            ((ViewGroup) web.getParent()).removeView(web);
        }
        web.destroy();
        super.onDestroy();
    }
}
