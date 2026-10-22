import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

/**
 * Determina si el tema activo debe ser oscuro basándose en:
 * 1. Preferencia manual del usuario en localStorage ('traigo_theme_manual' y 'traigo_theme')
 * 2. Fallback automático a la configuración del sistema operativo ('prefers-color-scheme: dark')
 */
export const getSavedThemeIsDark = (): boolean => {
  if (typeof window === "undefined") return false;
  const manual = localStorage.getItem("traigo_theme_manual") === "true";
  const savedTheme = localStorage.getItem("traigo_theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  if (manual && savedTheme) {
    return savedTheme === "dark";
  }
  return Boolean(prefersDark || savedTheme === "dark");
};

/**
 * Aplica el tema inmediatamente a nivel DOM (HTML .dark, meta theme-color y StatusBar de Capacitor)
 */
export const applyAppTheme = (isDark?: boolean): boolean => {
  if (typeof document === "undefined") return false;
  const resolvedIsDark = typeof isDark === "boolean" ? isDark : getSavedThemeIsDark();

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
 * Fuerza el modo claro para pantallas de autenticación (Login / Registro) sin borrar las preferencias guardadas del usuario
 */
export const forceLightForAuth = () => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.remove("dark");

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", "#ffffff");
  }

  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
  }
};
