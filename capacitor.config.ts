import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.traigo.app",
  appName: "Traigo",
  webDir: "dist",
  server: {
    // URL exacta de tu nuevo despliegue en Vercel
    url: "https://traigo-app.vercel.app",
    cleartext: true,
    errorPath: "offline.html",
    // Permite que la app navegue dentro del dominio y flujo de autenticación de Google y Supabase sin abrir navegador externo
    allowNavigation: [
      "traigo-app.vercel.app",
      "traigo-leapcol.vercel.app",
      "delivery-ride-app.vercel.app",
      "*.vercel.app",
      "*.supabase.co",
      "accounts.google.com",
      "*.google.com",
      "*.googleusercontent.com"
    ],
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    // Desactiva el rebote/overScroll en WebView de Android
    overScrollMode: "never",
    backgroundColor: "#ffffff",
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
      backgroundColor: "#ffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: true,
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
