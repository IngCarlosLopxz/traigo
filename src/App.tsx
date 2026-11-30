import { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useAuth, KNOWN_ADMIN_EMAILS } from "./context/AuthContext";
import { useAppPermissions } from "./hooks/useAppPermissions";
import { applyAppTheme } from "./lib/theme";
import faviconImg from "./assets/logo-dark.png";
import { MaintenanceView } from "./components/MaintenanceView";
import { adminService } from "./lib/adminService";
import type { SystemSettings } from "./types/database.types";

// Importación modular por dominios de negocio (Feature-Driven Architecture)
import { AuthScreen, CompleteProfileModal } from "./features/auth";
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
  const { user, profile, role, isLoading, signOut } = useAuth();
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => adminService.getLocalSettings());
  const [adminWantsDashboard, setAdminWantsDashboard] = useState<boolean>(false);
  const [showAuthWhileMaintenance, setShowAuthWhileMaintenance] = useState<boolean>(false);
  const [maintenanceDeniedNotice, setMaintenanceDeniedNotice] = useState<string | null>(null);

  // Auto-limpiar el aviso de acceso denegado tras 5 segundos
  useEffect(() => {
    if (maintenanceDeniedNotice) {
      const t = setTimeout(() => setMaintenanceDeniedNotice(null), 5000);
      return () => clearTimeout(t);
    }
  }, [maintenanceDeniedNotice]);

  // Cargar configuración del sistema por HTTP (con caché de 5 min en sessionStorage)
  // sin abrir ningún canal Realtime mientras el usuario no esté autenticado (pantalla de Login).
  useEffect(() => {
    let isMounted = true;
    const applySettings = (s: SystemSettings | null) => {
      if (!isMounted || !s) return;
      setSystemSettings(s);
      if (s.app_active === false) {
        setAdminWantsDashboard(false);
      }
    };

    adminService.getSettings().then(applySettings);

    const handleCustomSettings = (e: Event) => {
      const detail = (e as CustomEvent<SystemSettings>).detail;
      if (detail) applySettings(detail);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        adminService.getSettings().then(applySettings);
      }
    };

    window.addEventListener("traigo_settings_updated", handleCustomSettings);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      window.removeEventListener("traigo_settings_updated", handleCustomSettings);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Suscribirse a Realtime de system_settings únicamente cuando existe sesión autenticada
  useEffect(() => {
    if (!user?.id) return;

    const unsubscribe = adminService.subscribeToSettings((s) => {
      if (s) {
        setSystemSettings(s);
        if (s.app_active === false) {
          // Si el sistema se desactiva, enviar a la pantalla de mantenimiento inmediatamente
          setAdminWantsDashboard(false);
        }
      }
    });
    return () => {
      unsubscribe();
    };
  }, [user?.id]);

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

  // Modo oscuro global permanente en toda la aplicación
  useEffect(() => {
    applyAppTheme(true);
  }, [user]);

  // Comprobar si el usuario actual tiene privilegios de administrador
  const currentEmail = (user?.email || "").toLowerCase();
  const isAdmin =
    role === "administrador" ||
    profile?.role === "administrador" ||
    KNOWN_ADMIN_EMAILS.includes(currentEmail) ||
    user?.user_metadata?.role === "administrador";

  // Control de Mantenimiento Global (Kill Switch)
  const isSystemMaintenance = systemSettings.app_active === false;

  // RESTRICCIÓN ESTRICTA DE MANTENIMIENTO:
  // Si un usuario que NO es administrador intenta iniciar sesión durante mantenimiento,
  // se cierra su sesión de inmediato y se le redirige a la vista de mantenimiento.
  // Todos los hooks se declaran SIEMPRE antes de cualquier retorno condicional (Reglas de Hooks).
  useEffect(() => {
    if (isSystemMaintenance && user && !isLoading) {
      if (!isAdmin) {
        signOut().then(() => {
          setShowAuthWhileMaintenance(false);
          setMaintenanceDeniedNotice("Acceso no permitido: La plataforma se encuentra en mantenimiento. Solo el administrador puede ingresar.");
        });
      } else {
        setShowAuthWhileMaintenance(false);
        setMaintenanceDeniedNotice(null);
      }
    }
  }, [isSystemMaintenance, user, isAdmin, isLoading, signOut]);

  if (isLoading) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100dvh",
          margin: 0,
          padding: 0,
          boxSizing: "border-box",
          background: "#0c0c0e",
          color: "#f8fafc",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div className="w-[26px] h-[26px] rounded-full border-[2.5px] border-emerald-500/20 border-t-emerald-500 animate-spin mb-2.5" />
          <div className="text-xs font-semibold text-slate-300 tracking-wide">
            Cargando Traigo...
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: "max(24px, env(safe-area-inset-bottom))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <img
            src="/leapcolplash.png"
            alt="From leapcol"
            style={{ height: 28, width: "auto", maxWidth: 92, objectFit: "contain", opacity: 0.9 }}
          />
        </div>
      </div>
    );
  }

  if (isSystemMaintenance && !(isAdmin && adminWantsDashboard)) {
    // Si solicitó abrir el formulario para identificarse como administrador
    if (showAuthWhileMaintenance) {
      return (
        <div className="relative w-full h-[100dvh] bg-slate-950 flex flex-col overflow-hidden text-slate-100">
          {/* Barra superior con respeto absoluto del notch / safe-area en Capacitor */}
          <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 pt-[max(env(safe-area-inset-top,44px),44px)] pb-3 flex items-center justify-between shadow-sm">
            <button
              type="button"
              onClick={() => setShowAuthWhileMaintenance(false)}
              className="tap px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-black flex items-center gap-1.5 border border-slate-700 shadow-xs cursor-pointer active:scale-95 transition-all"
            >
              ← Volver
            </button>
            <span className="text-xs font-black text-slate-200">Acceso Administrativo</span>
            <div className="w-16" />
          </div>
          <div className="flex-1 overflow-y-auto">
            <AuthScreen />
          </div>
        </div>
      );
    }

    return (
      <MaintenanceView
        message={systemSettings.maintenance_message}
        isAdmin={isAdmin}
        deniedNotice={maintenanceDeniedNotice}
        onOpenAdmin={() => setAdminWantsDashboard(true)}
        onOpenLogin={async () => {
          if (isAdmin) {
            setAdminWantsDashboard(true);
            return;
          }
          if (user && !isAdmin) {
            await signOut();
          }
          setShowAuthWhileMaintenance(true);
        }}
        onActivateSuccess={() => {
          setShowAuthWhileMaintenance(false);
          setAdminWantsDashboard(false);
        }}
      />
    );
  }

  // 3. Si no está autenticado, muestra la pantalla de Login / Registro
  if (!user) {
    return <AuthScreen />;
  }

  // 4. Administrador central: Acceso directo al panel
  if (isAdmin) {
    return <AdminDashboard onExitToMaintenance={() => setAdminWantsDashboard(false)} />;
  }

  // 4. Si el perfil no está completo (ej. primer inicio con Google donde falta rol, teléfono o cédula)
  const hasCompletedInDb = Boolean(
    profile?.phone &&
    profile.phone.trim().length >= 7 &&
    profile?.id_number &&
    profile.id_number.trim().length >= 5
  );

  const isRoleSelectedLocally = localStorage.getItem(`traigo_role_selected_${user.id}`) === "true";

  if (hasCompletedInDb && !isRoleSelectedLocally) {
    try {
      localStorage.setItem(`traigo_role_selected_${user.id}`, "true");
    } catch {}
  }

  const isProfileComplete = hasCompletedInDb && (isRoleSelectedLocally || hasCompletedInDb);

  if (!isProfileComplete) {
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
