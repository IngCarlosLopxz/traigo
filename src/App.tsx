import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useAuth } from "./context/AuthContext";
import { useAppPermissions } from "./hooks/useAppPermissions";
import faviconImg from "./assets/logo-light.png";

// Importación modular por dominios de negocio (Feature-Driven Architecture)
import { AuthScreen } from "./features/auth";
import { CustomerView } from "./features/client";
import { RepartidorDashboard, MotocarroDashboard } from "./features/driver";
import { AdminDashboard } from "./features/admin";
import { RestaurantOnboardingView } from "./features/auth/RestaurantOnboardingView";

// Re-exportación de tipos para retrocompatibilidad con componentes existentes
export type {
  Dish,
  Merchant,
  ActiveFoodOrder,
  FoodCategory,
  Mode,
  MenuItem,
} from "./features/client";
export { FOOD_FILTER_TYPES } from "./features/client";

/**
 * Componente Raíz de la Aplicación: Enrutador y Orquestador Principal por Roles.
 * Toda la lógica de negocio y pantallas reside en `src/features/`:
 *  - `src/features/auth/`        -> Inicio de sesión, registro y completar perfil
 *  - `src/features/client/`      -> Vista completa de clientes (pedidos, viajes, menús)
 *  - `src/features/driver/`      -> Dashboards de motocarro y repartidor
 *  - `src/features/admin/`       -> Consola central de administración
 */
export default function App() {
  const { user, profile, role, isLoading } = useAuth();

  // Gestión global de permisos nativos (Ubicación y Notificaciones con canal de alta prioridad)
  useAppPermissions();

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    }
  }, []);

  // Transición fluida y directa: el Splash Screen nativo se oculta solo cuando la vista está montada
  useEffect(() => {
    if (!isLoading && Capacitor.isNativePlatform()) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          SplashScreen.hide({ fadeOutDuration: 300 }).catch(() => {});
        }, 60);
      });
    }
  }, [isLoading]);

  // 1. No mostrar una segunda pantalla de carga (solo la nativa principal al tocar el icono)
  // El Login SIEMPRE debe estar en modo blanco: forzar modo claro si no hay usuario autenticado
  useEffect(() => {
    if (!user && typeof document !== "undefined") {
      document.documentElement.classList.remove("dark");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", "#ffffff");
      if (Capacitor.isNativePlatform()) {
        StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      }
    }
  }, [user]);

  if (isLoading) {
    return null;
  }

  // 2. Si no está autenticado, muestra la pantalla de Login / Registro
  if (!user) {
    return <AuthScreen />;
  }

  // 3. Administrador central: Acceso directo sin selección de rol
  const isAdmin =
    role === "administrador" ||
    profile?.role === "administrador" ||
    user?.email?.toLowerCase() === "admin@traigo.app" ||
    user?.user_metadata?.role === "administrador";

  if (isAdmin) {
    return <AdminDashboard />;
  }

  // 5. Redirección por roles detectados en la base de datos

  if (role === "repartidor") {
    return <RepartidorDashboard />;
  }

  if (role === "conductor_motocarro") {
    return <MotocarroDashboard />;
  }

  // 5. Si es cliente (o rol por defecto), muestra la vista del cliente completa
  return <CustomerView />;
}

