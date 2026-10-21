import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.traigo.app",
  appName: "Traigo",
  webDir: "dist",
  server: {
    // URL exacta de tu despliegue en Vercel
    url: "https://delivery-ride-app.vercel.app",
    cleartext: true,
    errorPath: "offline.html",
    // Permite que la app navegue dentro del dominio y flujo de autenticación de Google y Supabase sin abrir navegador externo
    allowNavigation: [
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
      // launchAutoHide: false garantiza que el splash nativo permanezca hasta que
      // la aplicación web termine de cargar y monte la vista de login, eliminando
      // cualquier pantalla en blanco o parpadeo intermedio.
      launchShowDuration: 15000,
      launchAutoHide: false,
      launchFadeOutDuration: 300,
      backgroundColor: "#ffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
  },
};

export default config;
