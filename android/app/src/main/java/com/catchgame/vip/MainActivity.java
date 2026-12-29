package com.catchgame.vip;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String GAME_ORIGIN = "https://ca-tch-production.up.railway.app";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        openInviteFromIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        openInviteFromIntent(intent);
    }

    /**
     * Room invite links (catch://join/CODE or https://.../join/CODE) land
     * here. The WebView normally loads the game root from capacitor.config,
     * so point it at /?room=CODE and the web app joins that table.
     */
    private void openInviteFromIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;

        String code = null;
        String path = data.getPath();
        if (path != null) {
            String[] parts = path.split("/");
            for (int i = 0; i < parts.length; i++) {
                if ("join".equals(parts[i]) && i + 1 < parts.length) {
                    code = parts[i + 1];
                    break;
                }
            }
            // catch://join/CODE puts CODE as the only path segment.
            if (code == null && "catch".equals(data.getScheme()) && parts.length > 1) {
                code = parts[parts.length - 1];
            }
        }
        if (code == null) code = data.getQueryParameter("room");
        if (code == null) return;

        code = code.toUpperCase().replaceAll("[^A-Z0-9]", "");
        if (code.length() < 4 || code.length() > 6) return;

        final String url = GAME_ORIGIN + "/?room=" + code;
        try {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                webView.post(() -> webView.loadUrl(url));
            }
        } catch (Exception ignored) {
            // Bridge not ready yet: the normal root load still happens and
            // the player can type the code manually.
        }
    }
}
