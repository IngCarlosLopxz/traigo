import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

function cleanupLegacyThemeKeys(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("traigo_theme");
    localStorage.removeItem("traigo_theme_manual");
    localStorage.removeItem("traigo_theme_active_uid");
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith("traigo_theme_user_")) {
        localStorage.removeItem(key);
      }
    }
  } catch {}
}

/**
 * Traigo opera en modo oscuro global por defecto.
 */
export const getSavedThemeIsDark = (_userId?: string | null): boolean => {
  cleanupLegacyThemeKeys();
  return true;
};

/**
 * Mantenido por retrocompatibilidad; limpia cualquier clave legada de tema.
 */
export const setSavedThemeIsDark = (_isDark?: boolean, _userId?: string | null): void => {
  cleanupLegacyThemeKeys();
};

/**
 * Aplica siempre el modo oscuro global a nivel DOM (HTML .dark, meta theme-color y StatusBar de Capacitor).
 */
export const applyAppTheme = (_isDark?: boolean, _userId?: string | null): boolean => {
  if (typeof document === "undefined") return true;
  cleanupLegacyThemeKeys();

  document.documentElement.classList.add("dark");

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", "#0c0c0e");
  }

  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  }

  return true;
};

/**
 * Aplica el modo oscuro también en las pantallas de autenticación.
 */
export const forceLightForAuth = () => {
  applyAppTheme(true);
};
