package com.tradescreener.app;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowManager;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private long lastBackPressedMs = 0L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.show(WindowInsetsCompat.Type.systemBars());
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(Color.BLACK);
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars()
                                | WindowInsetsCompat.Type.displayCutout()
                                | WindowInsetsCompat.Type.ime()
                );
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            android.webkit.WebView.setWebContentsDebuggingEnabled(false);
            getBridge().getWebView().clearCache(true);
            getBridge().getWebView().getSettings().setTextZoom(100);
            getBridge().getWebView().getSettings().setUseWideViewPort(true);
            getBridge().getWebView().getSettings().setLoadWithOverviewMode(true);
            getBridge().getWebView().addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public void syncWatchlists(String json) {
                    if (json == null || json.isEmpty()) return;
                    getSharedPreferences(TradeScreenerWidgetProvider.PREFS_NAME, MODE_PRIVATE)
                            .edit()
                            .putString(TradeScreenerWidgetProvider.KEY_SYNCED_JSON, json)
                            .apply();
                    TradeScreenerWidgetProvider.refreshAllWidgets(MainActivity.this);
                }
            }, "TradeScreenerWidget");
        }

        handleWidgetIntent(getIntent());

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                            "(function(){ return window.__tvHandleAndroidBack ? window.__tvHandleAndroidBack() : false; })()",
                            value -> {
                                if ("true".equals(value)) {
                                    return;
                                }
                                long now = System.currentTimeMillis();
                                if (now - lastBackPressedMs < 2000L) {
                                    setEnabled(false);
                                    getOnBackPressedDispatcher().onBackPressed();
                                    setEnabled(true);
                                } else {
                                    lastBackPressedMs = now;
                                    Toast.makeText(MainActivity.this, "Press back again to exit", Toast.LENGTH_SHORT).show();
                                }
                            }
                    );
                } else {
                    long now = System.currentTimeMillis();
                    if (now - lastBackPressedMs < 2000L) {
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                        setEnabled(true);
                    } else {
                        lastBackPressedMs = now;
                        Toast.makeText(MainActivity.this, "Press back again to exit", Toast.LENGTH_SHORT).show();
                    }
                }
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript(
                    "if (window.__tvPullCloudSync) { window.__tvPullCloudSync(); }",
                    null
            );
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWidgetIntent(intent);
    }

    private void handleWidgetIntent(Intent intent) {
        if (intent == null) return;
        android.net.Uri data = intent.getData();
        if (data != null && "tradescreener".equals(data.getScheme()) && "auth".equals(data.getHost())) {
            String fragment = data.getEncodedFragment();
            if (fragment != null && !fragment.isEmpty()) {
                final String safeFragment = fragment.replace("'", "").replace("\\", "");
                Handler authHandler = new Handler(Looper.getMainLooper());
                Runnable tryCompleteOAuth = new Runnable() {
                    int attempts = 0;
                    @Override
                    public void run() {
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            getBridge().getWebView().evaluateJavascript(
                                    "(function(){ if (window.__tvCompleteOAuth) { window.__tvCompleteOAuth('" + safeFragment + "'); return 'ok'; } return 'wait'; })()",
                                    val -> {
                                        if (!"\"ok\"".equals(val) && attempts < 25) {
                                            attempts++;
                                            authHandler.postDelayed(this, 300L);
                                        }
                                    }
                            );
                        } else if (attempts < 25) {
                            attempts++;
                            authHandler.postDelayed(this, 300L);
                        }
                    }
                };
                authHandler.postDelayed(tryCompleteOAuth, 200L);
            }
            return;
        }
        String sym = intent.getStringExtra("widget_symbol");
        if (sym == null || sym.isEmpty()) return;
        String safeSym = sym.replace("'", "");
        Handler h = new Handler(Looper.getMainLooper());
        Runnable tryOpen = new Runnable() {
            int attempts = 0;
            @Override
            public void run() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                            "(function(){ if (window.__tvOpenSymbol) { window.__tvOpenSymbol('" + safeSym + "'); return 'ok'; } return 'wait'; })()",
                            val -> {
                                if (!"\"ok\"".equals(val) && attempts < 20) {
                                    attempts++;
                                    h.postDelayed(this, 350L);
                                }
                            }
                    );
                }
            }
        };
        h.postDelayed(tryOpen, 250L);
    }
}
