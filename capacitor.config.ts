import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.traigo.app",
  appName: "Traigo",
  webDir: "dist",
  server: {
    // URL local para pruebas con tu IP (para producción usar: "https://traigo-app.vercel.app")
    url: "http://192.168.1.14:5173",
    cleartext: true,
    errorPath: "offline.html",
    allowNavigation: [
      "192.168.1.14",
      "traigo-app.vercel.app",
      "traigo-leapcol.vercel.app",
      "delivery-ride-app.vercel.app",
      "*.vercel.app",
      "*.supabase.co",
    ],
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
      backgroundColor: "#000000",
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
