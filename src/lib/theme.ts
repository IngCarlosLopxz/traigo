import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

const ACTIVE_THEME_UID_KEY = "traigo_theme_active_uid";
const USER_THEME_PREFIX = "traigo_theme_user_";

function cleanupLegacyGlobalThemeKeys(): void {
  try {
    localStorage.removeItem("traigo_theme");
    localStorage.removeItem("traigo_theme_manual");
  } catch {}
}

/**
 * Determina si el tema activo debe ser oscuro.
 * Por diseño, el modo claro predomina SIEMPRE por defecto (nunca usa 'prefers-color-scheme' del sistema).
 * Solo devuelve true si el usuario autenticado actual activó explícitamente el modo oscuro en su configuración.
 */
export const getSavedThemeIsDark = (userId?: string | null): boolean => {
  if (typeof window === "undefined") return false;
  cleanupLegacyGlobalThemeKeys();

  try {
    const resolvedUid = userId || localStorage.getItem(ACTIVE_THEME_UID_KEY);
    if (!resolvedUid) return false;
    return localStorage.getItem(`${USER_THEME_PREFIX}${resolvedUid}`) === "dark";
  } catch {
    return false;
  }
};

/**
 * Guarda explícitamente la preferencia de modo oscuro/claro para el usuario actual.
 */
export const setSavedThemeIsDark = (isDark: boolean, userId?: string | null): void => {
  if (typeof window === "undefined") return;
  cleanupLegacyGlobalThemeKeys();

  try {
    const resolvedUid = userId || localStorage.getItem(ACTIVE_THEME_UID_KEY);
    if (resolvedUid) {
      localStorage.setItem(ACTIVE_THEME_UID_KEY, resolvedUid);
      localStorage.setItem(`${USER_THEME_PREFIX}${resolvedUid}`, isDark ? "dark" : "light");
    }
  } catch {}
};

/**
 * Aplica el tema inmediatamente a nivel DOM (HTML .dark, meta theme-color y StatusBar de Capacitor).
 */
export const applyAppTheme = (isDark?: boolean, userId?: string | null): boolean => {
  if (typeof document === "undefined") return false;
  cleanupLegacyGlobalThemeKeys();

  if (typeof window !== "undefined" && userId) {
    try {
      localStorage.setItem(ACTIVE_THEME_UID_KEY, userId);
    } catch {}
  }

  const resolvedIsDark = typeof isDark === "boolean" ? isDark : getSavedThemeIsDark(userId);

  if (resolvedIsDark) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", resolvedIsDark ? "#0f172a" : "#ffffff");
  }

  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: resolvedIsDark ? Style.Dark : Style.Light }).catch(() => {});
  }

  return resolvedIsDark;
};

/**
 * Fuerza el modo claro para pantallas de autenticación (Login / Registro) sin borrar las preferencias guardadas de cada usuario.
 */
export const forceLightForAuth = () => {
  if (typeof document === "undefined") return;
  cleanupLegacyGlobalThemeKeys();
  document.documentElement.classList.remove("dark");

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", "#ffffff");
  }

  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
  }
};
