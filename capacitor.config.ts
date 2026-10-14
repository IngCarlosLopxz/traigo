import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.traigo.app",
  appName: "Traigo",
  webDir: "dist",
  server: {
    // URL exacta de tu despliegue en Vercel
    url: "https://delivery-ride-app.vercel.app",
    cleartext: true,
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
    CapacitorCookies: {
      enabled: true,
    },
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
