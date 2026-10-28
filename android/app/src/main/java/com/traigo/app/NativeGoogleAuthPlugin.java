package com.traigo.app;

import android.accounts.AccountManager;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativeGoogleAuth")
public class NativeGoogleAuthPlugin extends Plugin {

    @PluginMethod
    public void pickAccount(PluginCall call) {
        try {
            // CHOOSE_ACCOUNT_USERTILE abre AccountPickerActivity (la tarjeta flotante moderna de Google
            // con el logo de Google, avatares circulares y selección en 1 toque), en lugar de
            // SimpleDialogAccountPickerActivity (el diálogo gris básico con radio buttons).
            Intent intent = new Intent("com.google.android.gms.common.account.CHOOSE_ACCOUNT_USERTILE");
            intent.setPackage("com.google.android.gms");
            intent.setComponent(
                new ComponentName(
                    "com.google.android.gms",
                    "com.google.android.gms.common.account.AccountPickerActivity"
                )
            );
            intent.putExtra("allowableAccountTypes", new String[] { "com.google" });
            intent.putExtra("alwaysPromptForAccount", true);
            intent.putExtra("overrideTheme", 1);
            intent.putExtra("overrideCustomTheme", 2);
            startActivityForResult(call, intent, "handleAccountPickResult");
        } catch (Exception e) {
            call.reject("Error al abrir el selector de cuentas de Google: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void handleAccountPickResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }

        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            String email = result.getData().getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (email != null && !email.trim().isEmpty()) {
                JSObject ret = new JSObject();
                ret.put("email", email.trim().toLowerCase());
                call.resolve(ret);
                return;
            }
        }

        call.reject("Google Sign-In cancelled by user", "USER_CANCELLED");
    }
}
