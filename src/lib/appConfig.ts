// ==============================================================================
// CONFIGURACIÓN GLOBAL DE URL BASE (equivalente a base_url() en PHP para TS)
// Centraliza todas las redirecciones, OAuth callbacks y enlaces compartidos.
// ==============================================================================

const DEFAULT_PRODUCTION_URL = "https://traigo-app.vercel.app";

function normalizeBaseUrl(rawUrl: string | undefined): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

function resolveAppBaseUrl(): string {
  const fromEnv = normalizeBaseUrl(import.meta.env.VITE_APP_BASE_URL);
  if (fromEnv) return fromEnv;

  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = normalizeBaseUrl(window.location.origin);
    if (origin && !origin.startsWith("file:")) {
      return origin;
    }
  }

  return DEFAULT_PRODUCTION_URL;
}

/**
 * URL base global de la aplicación configurada en `.env` (`VITE_APP_BASE_URL`).
 */
export const APP_BASE_URL: string = resolveAppBaseUrl();

/**
 * Construye una URL absoluta a partir de `APP_BASE_URL` (similar a `base_url($path)` en PHP).
 * Ejemplos:
 * - `baseUrl()` -> `"http://192.168.110.180:5173"`
 * - `baseUrl("/?native_oauth=1")` -> `"http://192.168.110.180:5173/?native_oauth=1"`
 */
export function baseUrl(path = ""): string {
  if (!path) return APP_BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${APP_BASE_URL}${cleanPath}`;
}
