import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useAuth } from "./context/AuthContext";
import { useAppPermissions } from "./hooks/useAppPermissions";
import logoImg from "./assets/traigo-logo-transparent.png";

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

  // 1. Pantalla de Carga Inicial
  if (isLoading) {
    return (
      <div className="relative min-h-screen bg-white flex flex-col items-center justify-center text-slate-900 select-none px-6">
        <div className="flex flex-col items-center max-w-[320px] w-full text-center">
          {/* Logo grandecito en su proporción natural */}
          <img
            src={logoImg}
            alt="Traigo"
            className="w-64 max-w-[78vw] h-auto object-contain mb-8"
          />
          {/* Loader circular justo abajo del logo */}
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
          <p className="text-xs text-slate-400 font-semibold tracking-wide">
            Cargando Traigo...
          </p>
        </div>

        {/* Footer: Creado por Leapcol */}
        <div className="absolute bottom-8 inset-x-0 text-center text-[11px] text-slate-400 font-medium px-4">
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

