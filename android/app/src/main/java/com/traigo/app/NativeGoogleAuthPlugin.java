package com.traigo.app;

import android.accounts.AccountManager;
import android.app.Activity;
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
            Intent intent = new Intent("com.google.android.gms.common.account.CHOOSE_ACCOUNT");
            intent.setPackage("com.google.android.gms");
            intent.putExtra("allowableAccountTypes", new String[] { "com.google" });
            intent.putExtra("alwaysPromptForAccount", true);
            // Forzar el diseño moderno oficial de Google (Material 2/3 Account Chip Picker con logo de Google,
            // avatares y selección con un solo toque, sin radio buttons de Cancelar/Aceptar)
            intent.putExtra("overrideTheme", 1);
            intent.putExtra("overrideCustomTheme", 2);
            startActivityForResult(call, intent, "handleAccountPickResult");
        } catch (Exception e) {
            try {
                Intent fallbackIntent = AccountManager.newChooseAccountIntent(
                    null,
                    null,
                    new String[] { "com.google" },
                    null,
                    null,
                    null,
                    null
                );
                startActivityForResult(call, fallbackIntent, "handleAccountPickResult");
            } catch (Exception ex) {
                call.reject("Error al abrir el selector nativo de cuentas de Google: " + ex.getMessage());
            }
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
