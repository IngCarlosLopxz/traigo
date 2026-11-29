import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Sincroniza `VITE_APP_BASE_URL` dentro de `public/offline.html` para que la
 * pantalla de error de Android WebView nunca redirija a una URL desactualizada.
 */
function syncOfflineBaseUrlPlugin(baseUrl: string): Plugin {
  const cleanUrl = baseUrl.replace(/\/+$/, "");
  const syncFile = () => {
    try {
      const offlinePath = path.resolve(process.cwd(), "public/offline.html");
      if (!fs.existsSync(offlinePath)) return;
      const html = fs.readFileSync(offlinePath, "utf8");
      const updated = html.replace(
        /const DEFAULT_BASE_URL = "[^"]*";/,
        `const DEFAULT_BASE_URL = "${cleanUrl}";`
      );
      if (updated !== html) {
        fs.writeFileSync(offlinePath, updated, "utf8");
      }
    } catch {}
  };

  return {
    name: "traigo-sync-offline-base-url",
    buildStart: syncFile,
    configureServer: syncFile,
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const appBaseUrl = (env.VITE_APP_BASE_URL || "https://traigo-app.vercel.app").trim();

  return {
    plugins: [
      react(),
      tailwindcss(),
      syncOfflineBaseUrlPlugin(appBaseUrl),
    ],
    server: {
      host: true,
      allowedHosts: true,
    },
  };
});
