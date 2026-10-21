import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useAuth } from "./context/AuthContext";
import { useAppPermissions } from "./hooks/useAppPermissions";
import faviconImg from "./assets/logo-light.png";

// Importación modular por dominios de negocio (Feature-Driven Architecture)
import { AuthScreen, CompleteProfileModal } from "./features/auth";
import { CustomerView } from "./features/client";
import { RepartidorDashboard, MotocarroDashboard } from "./features/driver";
import { AdminDashboard } from "./features/admin";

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
    if (!isLoading) {
      if (Capacitor.isNativePlatform()) {
        SplashScreen.hide().catch(() => {});
      }
    }
  }, [isLoading]);

  // 1. Pantalla de Carga Inicial: Favicon centrado y footer Leapcol
  if (isLoading) {
    return (
      <div className="relative min-h-screen bg-white flex flex-col items-center justify-center select-none px-6">
        {/* Favicon T un poco más pequeño */}
        <img
          src={faviconImg}
          alt="Traigo"
          className="w-14 h-14 object-contain animate-pulse"
        />

        {/* Footer: Creado por Leapcol */}
        <div className="absolute bottom-8 inset-x-0 text-center text-xs text-slate-400 font-medium px-4">
          <span>
            Creado por <strong className="text-slate-700 font-bold">Leapcol</strong>
          </span>
        </div>
      </div>
    );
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

  // 4. Si el usuario inició sesión con Google OAuth o aún no ha seleccionado su rol
  const hasSelectedRole = user
    ? localStorage.getItem(`traigo_role_selected_${user.id}`) === "true"
    : false;

  const isProfileIncomplete =
    !hasSelectedRole ||
    !profile?.phone ||
    profile.phone.trim() === "" ||
    !profile?.full_name ||
    profile.full_name.trim() === "" ||
    profile.full_name === "Usuario";

  if (isProfileIncomplete) {
    return <CompleteProfileModal />;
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

