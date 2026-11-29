import fs from "node:fs";
import path from "node:path";
import type { CapacitorConfig } from "@capacitor/cli";

function readEnvVarFromDotEnv(key: string): string | undefined {
  if (process.env[key]) return process.env[key];
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) return undefined;
    const content = fs.readFileSync(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const k = trimmed.slice(0, eqIdx).trim();
      if (k === key) {
        return trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      }
    }
  } catch {}
  return undefined;
}

const rawBaseUrl =
  readEnvVarFromDotEnv("VITE_APP_BASE_URL") || "https://traigo-app.vercel.app";
const APP_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

let baseHost = "";
try {
  baseHost = new URL(APP_BASE_URL).hostname;
} catch {}

const allowNavigation = Array.from(
  new Set(
    [
      baseHost,
      "traigo-app.vercel.app",
      "traigo-leapcol.vercel.app",
      "delivery-ride-app.vercel.app",
      "*.vercel.app",
      "*.supabase.co",
    ].filter(Boolean)
  )
);

const config: CapacitorConfig = {
  appId: "com.traigo.app",
  appName: "Traigo",
  webDir: "dist",
  server: {
    // Controlado globalmente desde VITE_APP_BASE_URL en .env
    url: APP_BASE_URL,
    cleartext: APP_BASE_URL.startsWith("http://"),
    errorPath: "offline.html",
    allowNavigation,
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    // Desactiva el rebote/overScroll en WebView de Android
    overScrollMode: "never",
    backgroundColor: "#0c0c0e",
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: "DARK",
      backgroundColor: "#00000000",
    },
    CapacitorCookies: {
      enabled: true,
    },
    CapacitorHttp: {
      enabled: true,
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      launchFadeOutDuration: 400,
      backgroundColor: "#0c0c0e",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
      androidSpinnerStyle: "large",
      iosSpinnerStyle: "small",
      spinnerColor: "#10b981",
      splashFullScreen: true,
      splashImmersive: true,
    },
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: true,
        twitter: false,
      },
    },
  },
};

export default config;
