package com.traigo.app;

import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {

    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeGoogleAuthPlugin.class);
        super.onCreate(savedInstanceState);
        getWindow().setBackgroundDrawableResource(R.drawable.splash);

        if (bridge != null) {
            bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
                @Override
                public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (request != null && request.isForMainFrame()) {
                        String errorUrl = bridge.getErrorUrl();
                        if (errorUrl != null) {
                            view.loadUrl(errorUrl);
                        } else {
                            view.loadUrl("file:///android_asset/public/offline.html");
                        }
                        return;
                    }
                    super.onReceivedError(view, request, error);
                }

                @SuppressWarnings("deprecation")
                @Override
                public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                    String errorUrl = bridge.getErrorUrl();
                    if (errorUrl != null) {
                        view.loadUrl(errorUrl);
                    } else {
                        view.loadUrl("file:///android_asset/public/offline.html");
                    }
                }
            });
        }
    }
}
