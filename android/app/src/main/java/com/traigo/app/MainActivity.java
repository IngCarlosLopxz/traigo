package com.traigo.app;

import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {

    private static final int BG_DARK = Color.parseColor("#0c0c0e");
    private static final int EMERALD = Color.parseColor("#10b981");
    private static final int TEXT_LIGHT = Color.parseColor("#e2e8f0");

    private FrameLayout loadingOverlay;

    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeGoogleAuthPlugin.class);
        super.onCreate(savedInstanceState);
        getWindow().setBackgroundDrawableResource(R.drawable.splash);

        if (bridge != null) {
            WebView webView = bridge.getWebView();
            if (webView != null) {
                webView.setBackgroundColor(BG_DARK);
                attachLoadingOverlay(webView);
            }

            bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
                @Override
                public void onPageStarted(WebView view, String url, Bitmap favicon) {
                    if (url != null && !url.contains("offline.html")) {
                        showLoadingOverlay();
                    }
                    super.onPageStarted(view, url, favicon);
                }

                @Override
                public void onPageFinished(WebView view, String url) {
                    hideLoadingOverlay();
                    super.onPageFinished(view, url);
                }

                @Override
                public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (request != null && request.isForMainFrame()) {
                        String url = request.getUrl() != null ? request.getUrl().toString() : "";
                        if (!url.contains("offline.html")) {
                            int code = error != null ? error.getErrorCode() : WebViewClient.ERROR_CONNECT;
                            loadOfflineScreen(view, mapErrorType(code));
                        }
                        return;
                    }
                    super.onReceivedError(view, request, error);
                }

                @Override
                public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                    if (request != null && request.isForMainFrame() && errorResponse != null && errorResponse.getStatusCode() >= 500) {
                        String url = request.getUrl() != null ? request.getUrl().toString() : "";
                        if (!url.contains("offline.html")) {
                            loadOfflineScreen(view, "server_error");
                        }
                        return;
                    }
                    super.onReceivedHttpError(view, request, errorResponse);
                }

                @Override
                public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                    if (handler != null) {
                        handler.cancel();
                    }
                    if (view != null) {
                        loadOfflineScreen(view, "ssl");
                    }
                }

                @SuppressWarnings("deprecation")
                @Override
                public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                    if (failingUrl == null || !failingUrl.contains("offline.html")) {
                        loadOfflineScreen(view, mapErrorType(errorCode));
                    }
                }
            });
        }
    }

    private void attachLoadingOverlay(WebView webView) {
        if (loadingOverlay != null || !(webView.getParent() instanceof ViewGroup)) {
            return;
        }
        ViewGroup parent = (ViewGroup) webView.getParent();

        FrameLayout overlay = new FrameLayout(this);
        overlay.setBackgroundColor(BG_DARK);
        overlay.setClickable(false);
        overlay.setFocusable(false);

        LinearLayout stack = new LinearLayout(this);
        stack.setOrientation(LinearLayout.VERTICAL);
        stack.setGravity(Gravity.CENTER);

        ProgressBar spinner = new ProgressBar(this);
        spinner.setIndeterminate(true);
        spinner.setIndeterminateTintList(ColorStateList.valueOf(EMERALD));

        int spinnerSize = (int) TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP, 40, getResources().getDisplayMetrics()
        );
        LinearLayout.LayoutParams spinnerParams = new LinearLayout.LayoutParams(spinnerSize, spinnerSize);
        spinnerParams.bottomMargin = (int) TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP, 14, getResources().getDisplayMetrics()
        );
        stack.addView(spinner, spinnerParams);

        TextView label = new TextView(this);
        label.setText("Cargando Traigo...");
        label.setTextColor(TEXT_LIGHT);
        label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        stack.addView(label);

        FrameLayout.LayoutParams stackParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER
        );
        overlay.addView(stack, stackParams);

        parent.addView(
            overlay,
            new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        loadingOverlay = overlay;
    }

    private void showLoadingOverlay() {
        if (loadingOverlay != null) {
            runOnUiThread(() -> {
                loadingOverlay.setAlpha(1f);
                loadingOverlay.setVisibility(View.VISIBLE);
            });
        }
    }

    private void hideLoadingOverlay() {
        if (loadingOverlay != null && loadingOverlay.getVisibility() == View.VISIBLE) {
            runOnUiThread(() ->
                loadingOverlay.animate()
                    .alpha(0f)
                    .setDuration(180)
                    .withEndAction(() -> loadingOverlay.setVisibility(View.GONE))
                    .start()
            );
        }
    }

    private String mapErrorType(int errorCode) {
        if (errorCode == WebViewClient.ERROR_TIMEOUT) {
            return "timeout";
        }
        if (errorCode == WebViewClient.ERROR_FAILED_SSL_HANDSHAKE) {
            return "ssl";
        }
        if (errorCode == WebViewClient.ERROR_CONNECT) {
            return "server_unreachable";
        }
        return "offline";
    }

    private void loadOfflineScreen(WebView view, String errorType) {
        hideLoadingOverlay();
        if (view == null) return;
        String targetUrl = bridge != null ? bridge.getServerUrl() : "";
        StringBuilder offlineUrl = new StringBuilder("file:///android_asset/public/offline.html?type=");
        offlineUrl.append(Uri.encode(errorType));
        if (targetUrl != null && !targetUrl.isEmpty()) {
            offlineUrl.append("&target=").append(Uri.encode(targetUrl));
        }
        String finalUrl = offlineUrl.toString();
        runOnUiThread(() -> view.loadUrl(finalUrl));
    }
}
