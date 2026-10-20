import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { adminService, DEFAULT_SETTINGS } from "../../lib/adminService";
import type {
  SystemSettings,
  Guild,
  Banner,
  Restaurant,
  Product,
  Promotion,
  Profile,
} from "../../types/database.types";
import logoImg from "../../assets/traigo-logo-transparent.png";
import {
  Power,
  Users,
  CarFront,
  UtensilsCrossed,
  Award,
  TicketPercent,
  Sliders,
  Database,
  RefreshCw,
  LogOut,
  Plus,
  Trash2,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  Phone,
  Image as ImageIcon,
  Star,
  Copy,
  Search,
  Menu,
  LayoutGrid,
} from "lucide-react";

type AdminTab =
  | "modules"
  | "guilds"
  | "restaurants"
  | "banners"
  | "promos_points"
  | "users_messages"
  | "database";

export const AdminDashboard: React.FC = () => {
  const { user, profile, signOut } = useAuth();

  // Estados principales
  const [activeTab, setActiveTab] = useState<AdminTab>("modules");
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [usersList, setUsersList] = useState<Profile[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [dbHealth, setDbHealth] = useState<any[]>([]);

  // Estados de control y carga
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCollageOpen, setIsCollageOpen] = useState(false);

  // Modales
  const [guildModalOpen, setGuildModalOpen] = useState(false);
  const [editingGuild, setEditingGuild] = useState<Partial<Guild> | null>(null);

  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Partial<Banner> | null>(null);

  const [restaurantModalOpen, setRestaurantModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Partial<Restaurant> | null>(null);

  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Partial<Promotion> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Cargar todos los datos
  const loadAllData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [
        s,
        g,
        b,
        r,
        p,
        pr,
        u,
        m,
        health,
      ] = await Promise.all([
        adminService.getSettings(),
        adminService.getGuilds(),
        adminService.getBanners(),
        adminService.getRestaurants(),
        adminService.getProducts(),
        adminService.getPromotions(),
        adminService.getUsers(),
        adminService.getMetrics(),
        adminService.checkTablesHealth(),
      ]);

      setSettings(s);
      setGuilds(g);
      setBanners(b);
      setRestaurants(r);
      setProducts(p);
      setPromotions(pr);
      setUsersList(u);
      setMetrics(m);
      setDbHealth(health);
    } catch (e) {
      console.error("Error cargando datos de administración:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Actualizar settings
  const handleToggleSetting = async (key: keyof SystemSettings, val: any) => {
    try {
      const updated = await adminService.updateSettings({ [key]: val });
      setSettings(updated);
      showToast("Configuración guardada correctamente");
    } catch {
      showToast("Error al actualizar ajuste");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans select-none antialiased">
      {/* ============================================================== */}
      {/* BARRA SUPERIOR (HEADER DEL PANEL ADMIN - FONDO BLANCO LIMPIO)   */}
      {/* ============================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 md:px-8 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3.5">
          <img src={logoImg} alt="Traigo" className="h-8 w-auto object-contain" />
          <div className="h-5 w-[1px] bg-slate-200" />
          <span className="text-base font-bold text-slate-800 tracking-tight">
            Administración
          </span>
        </div>

        {/* Acciones de cabecera */}
        <div className="flex items-center gap-2 md:gap-3">
          {/* Indicador KillSwitch */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              settings.app_active
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700 animate-pulse"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                settings.app_active ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
            <span className="hidden md:inline">
              {settings.app_active ? "App En Línea" : "En Mantenimiento"}
            </span>
          </div>

          {/* Botón Refrescar */}
          <button
            onClick={loadAllData}
            disabled={isLoading}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer border border-slate-200"
            title="Recargar datos"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          {/* Perfil & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="hidden lg:block text-right">
              <p className="text-xs font-bold text-slate-900 leading-tight">
                {profile?.full_name || user?.email || "Administrador"}
              </p>
              <p className="text-[10px] text-emerald-600 font-mono font-bold">{user?.email || "admin@traigo.app"}</p>
            </div>

            <button
              onClick={() => signOut()}
              className="tap p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer border border-rose-200"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================== */}
      {/* TABS DE NAVEGACIÓN PRINCIPAL (MINIMALISTA CLARO)                 */}
      {/* ============================================================== */}
      <nav className="bg-white border-b border-slate-200 px-4 md:px-8 py-2.5 overflow-x-auto no-scrollbar flex items-center gap-2">
        {/* Botón 3 rayas para abrir el Panel Collage de Vistas */}
        <button
          onClick={() => setIsCollageOpen(true)}
          className="tap flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all cursor-pointer shadow-xs shrink-0"
          title="Abrir panel collage de vistas"
        >
          <Menu className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
          <span>Vistas (Collage)</span>
        </button>

        <div className="h-5 w-[1px] bg-slate-200 shrink-0 mx-1" />

        {[
          { id: "modules", label: "Módulos & KillSwitch", icon: Sliders },
          { id: "guilds", label: "Gremios", icon: Award },
          { id: "restaurants", label: "Comidas & Menú", icon: UtensilsCrossed },
          { id: "banners", label: "Banners Carrusel", icon: ImageIcon },
          { id: "promos_points", label: "Tiquetes & Puntos", icon: TicketPercent },
          { id: "users_messages", label: "Personas & Métricas", icon: Users },
          { id: "database", label: "Base de Datos Supabase", icon: Database },
        ].map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`tap flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? "bg-slate-100 text-slate-900 border border-slate-300/80 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? "text-emerald-600" : "text-slate-400"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ============================================================== */}
      {/* PANEL COLLAGE DE MÓDULOS / VISTAS (MODAL MOSAICO VISUAL)        */}
      {/* ============================================================== */}
      {isCollageOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsCollageOpen(false)}
        >
          <div 
            className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl p-6 md:p-8 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center border border-emerald-100 text-emerald-600">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">Panel Collage de Vistas</h2>
                  <p className="text-xs text-slate-500 font-medium">Acceso directo a todos los módulos y pantallas del sistema</p>
                </div>
              </div>
              <button
                onClick={() => setIsCollageOpen(false)}
                className="p-2.5 rounded-2xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-6">
              {[
                {
                  id: "modules",
                  title: "Módulos & KillSwitch",
                  desc: "Activa o desactiva la app completa, motocarros, clientes y gremios.",
                  icon: Sliders,
                  badge: settings.app_active ? "En Línea" : "En Pausa",
                  badgeColor: settings.app_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
                },
                {
                  id: "guilds",
                  title: "Gestión de Gremios",
                  desc: "Control de gremios de motocarro, miembros, ratings y ranking.",
                  icon: Award,
                  badge: `${guilds.length} Registrados`,
                  badgeColor: "bg-amber-50 text-amber-700",
                },
                {
                  id: "restaurants",
                  title: "Comidas & Menú",
                  desc: "Restaurantes, productos de comida rápida, gourmet y precios.",
                  icon: UtensilsCrossed,
                  badge: `${restaurants.length} Restaurantes`,
                  badgeColor: "bg-indigo-50 text-indigo-700",
                },
                {
                  id: "banners",
                  title: "Banners Carrusel",
                  desc: "Banners promocionales visibles para clientes en la pantalla principal.",
                  icon: ImageIcon,
                  badge: `${banners.length} Activos`,
                  badgeColor: "bg-blue-50 text-blue-700",
                },
                {
                  id: "promos_points",
                  title: "Tiquetes & Puntos",
                  desc: "Gestión del valor de puntos por precio, promociones y canjes.",
                  icon: TicketPercent,
                  badge: `${promotions.length} Promos`,
                  badgeColor: "bg-purple-50 text-purple-700",
                },
                {
                  id: "users_messages",
                  title: "Personas & Métricas",
                  desc: "Supervisión de clientes, conductores, repartidores y mensajes.",
                  icon: Users,
                  badge: `${usersList.length} Personas`,
                  badgeColor: "bg-slate-100 text-slate-800",
                },
                {
                  id: "database",
                  title: "Base de Datos Supabase",
                  desc: "Diagnóstico de tablas en tiempo real y conectividad con la nube.",
                  icon: Database,
                  badge: "Nube Activa",
                  badgeColor: "bg-emerald-50 text-emerald-700",
                },
              ].map((item) => {
                const Icon = item.icon;
                const isCurrent = activeTab === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as AdminTab);
                      setIsCollageOpen(false);
                    }}
                    className={`p-5 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between group hover:shadow-md ${
                      isCurrent
                        ? "bg-slate-900 text-white border-slate-800"
                        : "bg-white hover:bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                            isCurrent ? "bg-white/10 text-emerald-400" : "bg-slate-100 text-slate-700 group-hover:bg-emerald-50 group-hover:text-emerald-600"
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isCurrent ? "bg-white/20 text-white" : item.badgeColor}`}>
                          {item.badge}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm mb-1">{item.title}</h3>
                      <p className={`text-xs ${isCurrent ? "text-slate-300" : "text-slate-500"}`}>{item.desc}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100/20 flex items-center justify-between text-xs font-semibold">
                      <span className={isCurrent ? "text-emerald-400" : "text-slate-400 group-hover:text-emerald-600"}>
                        {isCurrent ? "Vista Actual" : "Abrir vista →"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white font-bold px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs border border-slate-800 animate-in slide-in-from-bottom-3">
          <Check className="w-4 h-4 stroke-[3] text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* CONTENIDO PRINCIPAL                                            */}
      {/* ============================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* ============================================================ */}
        {/* TAB 1: MÓDULOS DEL SISTEMA Y KILL SWITCH                     */}
        {/* ============================================================ */}
        {activeTab === "modules" && (
          <div className="space-y-6">
            {/* Banner Kill Switch Global */}
            <div
              className={`p-6 rounded-3xl border transition-all ${
                settings.app_active
                  ? "bg-white border-slate-200 shadow-soft"
                  : "bg-rose-50/70 border-rose-200"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <Power
                      className={`w-6 h-6 ${
                        settings.app_active ? "text-emerald-600" : "text-rose-600"
                      }`}
                    />
                    <h2 className="text-base sm:text-lg font-black text-slate-900">
                      Interruptor General de la Aplicación (Kill Switch)
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
                    Si desactivas la aplicación, todos los clientes y conductores verán una
                    pantalla de mantenimiento temporal impidiendo nuevas solicitudes y
                    protegiendo el sistema.
                  </p>
                </div>

                <button
                  onClick={() =>
                    handleToggleSetting("app_active", !settings.app_active)
                  }
                  className={`tap px-6 py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md ${
                    settings.app_active
                      ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
                  }`}
                >
                  <Power className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {settings.app_active
                      ? "Desactivar Aplicación (Pausar Todo)"
                      : "Activar Aplicación (Reanudar Todo)"}
                  </span>
                </button>
              </div>

              {/* Mensaje de mantenimiento configurable */}
              {!settings.app_active && (
                <div className="mt-4 pt-4 border-t border-rose-200">
                  <label className="block text-[11px] font-bold text-rose-800 mb-1">
                    Mensaje visible para los usuarios durante la pausa:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.maintenance_message}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          maintenance_message: e.target.value,
                        }))
                      }
                      className="flex-1 bg-white border border-rose-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <button
                      onClick={() =>
                        handleToggleSetting(
                          "maintenance_message",
                          settings.maintenance_message
                        )
                      }
                      className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl hover:bg-rose-700 cursor-pointer"
                    >
                      Guardar Mensaje
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Cuadrícula de Módulos Específicos */}
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 mb-3">
                Interruptores de Módulos Individuales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 1. Módulo Motocarro */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-600">
                        <CarFront className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">Módulo Motocarro</h4>
                        <p className="text-[10px] text-slate-400 font-semibold">Viajes y carreras locales</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.motocarro_module_enabled}
                        onChange={(e) =>
                          handleToggleSetting(
                            "motocarro_module_enabled",
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Habilita o suspende la solicitud de motocarros por parte de los clientes y
                    la recepción de carreras para conductores.
                  </p>
                </div>

                {/* 2. Módulo Personas / Usuarios */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/60 flex items-center justify-center text-blue-600">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">Módulo Personas</h4>
                        <p className="text-[10px] text-slate-400 font-semibold">Registro de usuarios</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.persons_module_enabled}
                        onChange={(e) =>
                          handleToggleSetting(
                            "persons_module_enabled",
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Permite o bloquea el registro de nuevas cuentas de clientes y postulantes
                    a conductores.
                  </p>
                </div>

                {/* 3. Módulo Comidas & Domicilios */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/60 flex items-center justify-center text-rose-600">
                        <UtensilsCrossed className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">Módulo Comidas</h4>
                        <p className="text-[10px] text-slate-400 font-semibold">Restaurantes y pedidos</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.food_module_enabled}
                        onChange={(e) =>
                          handleToggleSetting("food_module_enabled", e.target.checked)
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Controla el catálogo de restaurantes, menús y la creación de órdenes de
                    domicilios.
                  </p>
                </div>

                {/* 4. Módulo Gremios */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200/60 flex items-center justify-center text-purple-600">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">Módulo Gremios</h4>
                        <p className="text-[10px] text-slate-400 font-semibold">Sindicatos y asociaciones</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.guilds_module_enabled}
                        onChange={(e) =>
                          handleToggleSetting(
                            "guilds_module_enabled",
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Activa la integración de gremios dentro de la vista del conductor de
                    motocarro y repartidores.
                  </p>
                </div>

                {/* 5. Módulo Promociones & Tiquetes */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600">
                        <TicketPercent className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">Módulo Promociones</h4>
                        <p className="text-[10px] text-slate-400 font-semibold">Cupones y tiquetes</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.promos_module_enabled}
                        onChange={(e) =>
                          handleToggleSetting(
                            "promos_module_enabled",
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Permite canjear cupones y ver promociones en el drawer lateral de los
                    clientes.
                  </p>
                </div>

                {/* 6. Teléfono de Soporte */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900">Línea de Soporte</h4>
                      <p className="text-[10px] text-slate-400 font-semibold">WhatsApp oficial</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.support_phone}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          support_phone: e.target.value,
                        }))
                      }
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      onClick={() =>
                        handleToggleSetting("support_phone", settings.support_phone)
                      }
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: GESTIÓN DE GREMIOS                                    */}
        {/* ============================================================ */}
        {activeTab === "guilds" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Gremios y Sindicatos</h3>
                <p className="text-xs text-slate-500">
                  Organizaciones de motocarristas registradas en la base de datos
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingGuild({
                    code: "",
                    name: "",
                    city: "Sincelejo",
                    member_count: 0,
                    rating: 5.0,
                    ranking_position: guilds.length + 1,
                    is_active: true,
                  });
                  setGuildModalOpen(true);
                }}
                className="tap px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Crear Nuevo Gremio</span>
              </button>
            </div>

            {/* Listado de Gremios */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guilds.map((g) => (
                <div
                  key={g.id}
                  className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                          {g.code}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          #{g.ranking_position} en Ranking
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900 mt-1">{g.name}</h4>
                      <p className="text-[11px] text-slate-500">Zona: {g.city}</p>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        g.is_active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {g.is_active ? "Activo" : "Inactivo"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <p className="text-xs font-black text-slate-900">{g.member_count}</p>
                      <p className="text-[9px] text-slate-400 uppercase font-bold">Miembros</p>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <p className="text-xs font-black text-amber-500 flex items-center justify-center gap-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {g.rating}
                      </p>
                      <p className="text-[9px] text-slate-400 uppercase font-bold">Rating</p>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <p className="text-xs font-black text-emerald-600">#{g.ranking_position}</p>
                      <p className="text-[9px] text-slate-400 uppercase font-bold">Ranking</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      onClick={() => {
                        setEditingGuild(g);
                        setGuildModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm(`¿Eliminar el gremio ${g.name}?`)) {
                          await adminService.deleteGuild(g.id);
                          setGuilds((prev) => prev.filter((item) => item.id !== g.id));
                          showToast("Gremio eliminado");
                        }
                      }}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer border border-rose-100"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: RESTAURANTES, CATEGORÍAS Y MENÚS                       */}
        {/* ============================================================ */}
        {activeTab === "restaurants" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Comidas, Restaurantes y Menús</h3>
                <p className="text-xs text-slate-500">
                  {restaurants.length} comercios registrados · {products.length} platos y comidas
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingRestaurant({
                    name: "",
                    kind: "Hamburguesas gourmet & papas",
                    category: "comida_rapida",
                    rating: 4.8,
                    delivery_time: "20-30",
                    delivery_fee: 0,
                    min_price: 15000,
                    image_url:
                      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=75",
                    is_featured: true,
                  });
                  setRestaurantModalOpen(true);
                }}
                className="tap px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Agregar Restaurante</span>
              </button>
            </div>

            {/* Listado de Restaurantes */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {restaurants.map((r) => (
                <div
                  key={r.id}
                  className="rounded-3xl bg-white border border-slate-200 overflow-hidden space-y-3 shadow-2xs"
                >
                  <div className="relative h-32 w-full bg-slate-100">
                    <img
                      src={r.image_url}
                      alt={r.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20" />
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-xs text-[10px] font-extrabold text-white uppercase">
                      {r.category.replace("_", " ")}
                    </span>
                    <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-white">
                      <div>
                        <h4 className="text-sm font-black leading-tight drop-shadow-sm">
                          {r.name}
                        </h4>
                        <p className="text-[10px] text-slate-200 drop-shadow-sm">{r.kind}</p>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-black text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{r.rating}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-0 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span>Tiempo: {r.delivery_time} min</span>
                      <span>
                        Envío:{" "}
                        {r.delivery_fee === 0
                          ? "Gratis"
                          : `$${r.delivery_fee.toLocaleString("es-CO")}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => {
                          setEditingRestaurant(r);
                          setRestaurantModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`¿Eliminar ${r.name}?`)) {
                            await adminService.deleteRestaurant(r.id);
                            setRestaurants((prev) => prev.filter((item) => item.id !== r.id));
                            showToast("Restaurante eliminado");
                          }
                        }}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer border border-rose-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: BANNERS PUBLICITARIOS                                 */}
        {/* ============================================================ */}
        {activeTab === "banners" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Banners del Carrusel</h3>
                <p className="text-xs text-slate-500">
                  Imágenes y ofertas destacadas en la parte superior de la vista de comidas
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingBanner({
                    title: "",
                    subtitle: "",
                    tag: "PROMO",
                    image_url:
                      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=70",
                    accent_color: "#e0e7ff",
                    is_active: true,
                    sort_order: banners.length + 1,
                  });
                  setBannerModalOpen(true);
                }}
                className="tap px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Nuevo Banner</span>
              </button>
            </div>

            {/* Listado de Banners */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3"
                >
                  <div
                    className="relative h-28 w-full rounded-2xl overflow-hidden p-3 flex flex-col justify-between shadow-2xs"
                    style={{ backgroundColor: b.accent_color }}
                  >
                    <div className="flex items-center justify-between relative z-10">
                      <span className="px-2 py-0.5 rounded-md bg-black/80 text-white text-[9px] font-black uppercase">
                        {b.tag}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                          b.is_active
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-600 text-slate-200"
                        }`}
                      >
                        {b.is_active ? "Activo" : "Pausado"}
                      </span>
                    </div>

                    <div className="relative z-10 text-slate-900 max-w-[65%]">
                      <h4 className="text-xs font-black leading-tight line-clamp-2">
                        {b.title}
                      </h4>
                      <p className="text-[10px] text-slate-700 font-semibold line-clamp-1">
                        {b.subtitle}
                      </p>
                    </div>

                    <img
                      src={b.image_url}
                      alt={b.title}
                      className="absolute right-0 bottom-0 top-0 w-28 h-full object-cover rounded-l-2xl shadow-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400 font-mono font-bold">
                      Orden: #{b.sort_order}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingBanner(b);
                          setBannerModalOpen(true);
                        }}
                        className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`¿Eliminar este banner?`)) {
                            await adminService.deleteBanner(b.id);
                            setBanners((prev) => prev.filter((item) => item.id !== b.id));
                            showToast("Banner eliminado");
                          }
                        }}
                        className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer border border-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: TIQUETES, CUPONES Y PUNTOS ABO PASS                   */}
        {/* ============================================================ */}
        {activeTab === "promos_points" && (
          <div className="space-y-6">
            {/* Tarjeta de Configuración de Puntos Abo Pass */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-6 h-6 text-amber-500" />
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Configuración de Puntos Abo Pass
                  </h3>
                  <p className="text-xs text-slate-500">
                    Regula la recompensa en puntos que acumulan clientes por sus carreras y
                    pedidos
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700">
                    Puntos acumulados por cada $1.000 COP
                  </label>
                  <input
                    type="number"
                    value={settings.points_per_thousand_cop}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        points_per_thousand_cop: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-black text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 font-semibold">
                    Ej: $20.000 gastados ={" "}
                    {20 * (settings.points_per_thousand_cop || 10)} puntos
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700">
                    Valor en $COP por cada punto canjeado
                  </label>
                  <input
                    type="number"
                    value={settings.point_exchange_value_cop}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        point_exchange_value_cop: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-black text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 font-semibold">
                    Ej: 1.000 pts = $
                    {(
                      1000 * (settings.point_exchange_value_cop || 10)
                    ).toLocaleString("es-CO")}{" "}
                    COP de descuento
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700">
                    Mínimo de puntos requeridos para canje
                  </label>
                  <input
                    type="number"
                    value={settings.min_points_redemption}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        min_points_redemption: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-black text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 font-semibold">
                    El usuario debe alcanzar esta cantidad antes de canjear
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={async () => {
                    await adminService.updateSettings({
                      points_per_thousand_cop: settings.points_per_thousand_cop,
                      point_exchange_value_cop: settings.point_exchange_value_cop,
                      min_points_redemption: settings.min_points_redemption,
                    });
                    showToast("Configuración de puntos guardada");
                  }}
                  className="tap px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-black text-xs cursor-pointer shadow-sm"
                >
                  Guardar Parámetros de Puntos
                </button>
              </div>
            </div>

            {/* Listado y Gestión de Tiquetes / Cupones */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900">Tiquetes y Cupones</h3>
                  <p className="text-xs text-slate-500">
                    Códigos de descuento disponibles para clientes en el drawer
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPromo({
                      code: "",
                      title: "",
                      description: "",
                      discount_percent: 20,
                      service_type: "all",
                      is_active: true,
                    });
                    setPromoModalOpen(true);
                  }}
                  className="tap px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Nuevo Tiquete</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {promotions.map((p) => (
                  <div
                    key={p.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-mono text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        {p.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600 uppercase">
                        {p.service_type}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-black text-slate-900">{p.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {p.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-black text-amber-600">
                        {p.discount_percent
                          ? `${p.discount_percent}% DCTO`
                          : `$${(p.discount_amount || 0).toLocaleString("es-CO")} COP`}
                      </span>
                      <button
                        onClick={async () => {
                          if (confirm(`¿Eliminar el tiquete ${p.code}?`)) {
                            await adminService.deletePromotion(p.id);
                            setPromotions((prev) => prev.filter((item) => item.id !== p.id));
                            showToast("Tiquete eliminado");
                          }
                        }}
                        className="text-rose-600 hover:text-rose-700 text-[11px] font-bold cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 6: PERSONAS, MENSAJES Y MÉTRICAS                         */}
        {/* ============================================================ */}
        {activeTab === "users_messages" && (
          <div className="space-y-6">
            {/* Resumen de Métricas */}
            {metrics && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                  <p className="text-xl font-black text-slate-900">{metrics.totalUsers}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">
                    Usuarios Totales
                  </p>
                </div>
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                  <p className="text-xl font-black text-emerald-600">{metrics.totalClients}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">Clientes</p>
                </div>
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                  <p className="text-xl font-black text-amber-500">{metrics.totalDrivers}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">
                    Motocarristas
                  </p>
                </div>
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                  <p className="text-xl font-black text-blue-600">{metrics.totalCouriers}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">
                    Repartidores
                  </p>
                </div>
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                  <p className="text-xl font-black text-purple-600">{metrics.totalOrders}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">
                    Órdenes y Viajes
                  </p>
                </div>
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                  <p className="text-xl font-black text-rose-500">
                    {metrics.totalMessagesCount}
                  </p>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">
                    Mensajes Soporte
                  </p>
                </div>
              </div>
            )}

            {/* Listado de Usuarios */}
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Directorio de Personas</h3>
                  <p className="text-[11px] text-slate-500">
                    Cambia roles, bloquea o reactiva disponibilidad
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nombre, correo o teléfono..."
                    className="pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-extrabold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Correo</th>
                      <th className="px-4 py-3">Teléfono</th>
                      <th className="px-4 py-3">Rol Actual</th>
                      <th className="px-4 py-3">Vehículo / Gremio</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList
                      .filter(
                        (u) =>
                          u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.phone?.includes(searchQuery)
                      )
                      .map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-3 font-bold text-slate-900">
                            {u.full_name || "Sin nombre"}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                            {u.email || "—"}
                          </td>
                          <td className="px-4 py-3 font-mono">{u.phone || "Sin teléfono"}</td>
                          <td className="px-4 py-3">
                            <select
                              value={u.role}
                              onChange={async (e) => {
                                const newRole = e.target.value as any;
                                await adminService.updateUserRole(u.id, newRole);
                                setUsersList((prev) =>
                                  prev.map((item) =>
                                    item.id === u.id ? { ...item, role: newRole } : item
                                  )
                                );
                                showToast(`Rol actualizado a ${newRole}`);
                              }}
                              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800 focus:outline-none"
                            >
                              <option value="cliente">cliente</option>
                              <option value="conductor_motocarro">conductor_motocarro</option>
                              <option value="repartidor">repartidor</option>
                              <option value="comercio">comercio</option>
                              <option value="administrador">administrador</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-[11px] text-slate-500">
                            {u.vehicle_plate || u.guild_code ? (
                              <span>
                                {u.vehicle_plate && `Placa: ${u.vehicle_plate}`}
                                {u.guild_code && ` · ${u.guild_code}`}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                u.is_available
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {u.is_available ? "Disponible" : "Inactivo"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={async () => {
                                await adminService.toggleUserAvailability(
                                  u.id,
                                  !u.is_available
                                );
                                setUsersList((prev) =>
                                  prev.map((item) =>
                                    item.id === u.id
                                      ? { ...item, is_available: !item.is_available }
                                      : item
                                  )
                                );
                                showToast("Estado actualizado");
                              }}
                              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                            >
                              {u.is_available ? "Pausar" : "Reactivar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 7: DIAGNÓSTICO EN VIVO DE SUPABASE                       */}
        {/* ============================================================ */}
        {activeTab === "database" && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Database className="w-6 h-6 text-emerald-600" />
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Auditoría de Tablas en Supabase
                    </h3>
                    <p className="text-xs text-slate-500">
                      Verificación en tiempo real de cada módulo contra la base de datos
                    </p>
                  </div>
                </div>

                <button
                  onClick={async () => {
                    const health = await adminService.checkTablesHealth();
                    setDbHealth(health);
                    showToast("Diagnóstico actualizado");
                  }}
                  className="tap px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer border border-slate-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-escanear Base de Datos</span>
                </button>
              </div>

              {/* Grid de Estado de Tablas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {dbHealth.map((t) => (
                  <div
                    key={t.table}
                    className={`p-4 rounded-2xl border transition-all ${
                      t.isFunctional
                        ? "bg-slate-50/70 border-slate-200"
                        : "bg-amber-50/50 border-amber-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-slate-900">
                          public.{t.table}
                        </span>
                        {t.isFunctional ? (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <Check className="w-3 h-3 stroke-[3]" /> Conectada y Funcional
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            <AlertTriangle className="w-3 h-3" /> Falta Ejecutar SQL
                          </span>
                        )}
                      </div>

                      {t.recordsCount !== undefined && (
                        <span className="text-[11px] font-mono text-slate-500 font-bold">
                          {t.recordsCount} registros
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {t.details}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Script SQL de Reparación */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Reparación de Autenticación de Supabase (auth.identities)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Si te aparece &quot;Database error querying schema&quot;, ejecuta el script de reparación de auth.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const sql = `-- Script de reparación de Auth en Supabase
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Arreglar índice único de teléfono para que no falle en registros vacíos
DROP INDEX IF EXISTS public.idx_profiles_phone;
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone) 
  WHERE phone IS NOT NULL AND phone != '';

-- 2. Asegurar que phone en profiles no impida el registro inicial
ALTER TABLE public.profiles ALTER COLUMN phone DROP NOT NULL;

-- 3. Vincular identidad de email para admin@traigo.app si ya existía en auth.users
INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  id,
  id,
  json_build_object('sub', id::text, 'email', email),
  'email',
  email,
  now(),
  now(),
  now()
FROM auth.users
WHERE email = 'admin@traigo.app'
ON CONFLICT (provider, provider_id) DO NOTHING;`;
                    navigator.clipboard.writeText(sql);
                    showToast("Script SQL copiado al portapapeles");
                  }}
                  className="tap px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar SQL Reparador</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR GREMIO                                   */}
      {/* ============================================================== */}
      {guildModalOpen && editingGuild && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-base font-black text-slate-900">
                {editingGuild.id ? "Editar Gremio" : "Crear Nuevo Gremio"}
              </h4>
              <button
                onClick={() => setGuildModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Código Único (Ej: MOTO-SINCELEJO)
                </label>
                <input
                  type="text"
                  value={editingGuild.code || ""}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nombre de la Organización
                </label>
                <input
                  type="text"
                  value={editingGuild.name || ""}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Ej: Asociación Motocarristas del Norte"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Ciudad / Zona
                  </label>
                  <input
                    type="text"
                    value={editingGuild.city || "Sincelejo"}
                    onChange={(e) =>
                      setEditingGuild((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Miembros Iniciales
                  </label>
                  <input
                    type="number"
                    value={editingGuild.member_count || 0}
                    onChange={(e) =>
                      setEditingGuild((prev) => ({
                        ...prev,
                        member_count: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="guild_active"
                  checked={editingGuild.is_active ?? true}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                  className="w-4 h-4 rounded text-emerald-600"
                />
                <label htmlFor="guild_active" className="text-xs font-bold text-slate-700">
                  Gremio activo y visible para conductores
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setGuildModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!editingGuild.name || !editingGuild.code) {
                    alert("Completa el nombre y código del gremio");
                    return;
                  }
                  const saved = await adminService.saveGuild(editingGuild);
                  setGuilds((prev) => {
                    const idx = prev.findIndex((g) => g.id === saved.id);
                    if (idx !== -1) {
                      const updated = [...prev];
                      updated[idx] = saved;
                      return updated;
                    }
                    return [...prev, saved];
                  });
                  setGuildModalOpen(false);
                  showToast("Gremio guardado exitosamente");
                }}
                className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black cursor-pointer"
              >
                Guardar Gremio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR BANNER                                    */}
      {/* ============================================================== */}
      {bannerModalOpen && editingBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-base font-black text-slate-900">
                {editingBanner.id ? "Editar Banner" : "Nuevo Banner Promocional"}
              </h4>
              <button
                onClick={() => setBannerModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Título Principal
                </label>
                <input
                  type="text"
                  value={editingBanner.title || ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Ej: 30% DCTO en Alitas BBQ"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Subtítulo / Descripción Corta
                </label>
                <input
                  type="text"
                  value={editingBanner.subtitle || ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Ej: Válido los jueves después de las 6:00 PM"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  URL de la Foto / Imagen
                </label>
                <input
                  type="text"
                  value={editingBanner.image_url || ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, image_url: e.target.value }))
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Etiqueta (Tag)
                  </label>
                  <input
                    type="text"
                    value={editingBanner.tag || "PROMO"}
                    onChange={(e) =>
                      setEditingBanner((prev) => ({ ...prev, tag: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Color Fondo (Hex)
                  </label>
                  <input
                    type="text"
                    value={editingBanner.accent_color || "#fef08a"}
                    onChange={(e) =>
                      setEditingBanner((prev) => ({
                        ...prev,
                        accent_color: e.target.value,
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setBannerModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!editingBanner.title) {
                    alert("Ingresa un título para el banner");
                    return;
                  }
                  const saved = await adminService.saveBanner(editingBanner);
                  setBanners((prev) => {
                    const idx = prev.findIndex((b) => b.id === saved.id);
                    if (idx !== -1) {
                      const updated = [...prev];
                      updated[idx] = saved;
                      return updated;
                    }
                    return [...prev, saved];
                  });
                  setBannerModalOpen(false);
                  showToast("Banner guardado exitosamente");
                }}
                className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black"
              >
                Guardar Banner
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR RESTAURANTE                               */}
      {/* ============================================================== */}
      {restaurantModalOpen && editingRestaurant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-base font-black text-slate-900">
                {editingRestaurant.id ? "Editar Comercio" : "Agregar Nuevo Comercio"}
              </h4>
              <button
                onClick={() => setRestaurantModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nombre del Restaurante / Comercio
                </label>
                <input
                  type="text"
                  value={editingRestaurant.name || ""}
                  onChange={(e) =>
                    setEditingRestaurant((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Ej: Brasas & Sabor"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Especialidad / Tipo de Comida
                </label>
                <input
                  type="text"
                  value={editingRestaurant.kind || ""}
                  onChange={(e) =>
                    setEditingRestaurant((prev) => ({ ...prev, kind: e.target.value }))
                  }
                  placeholder="Ej: Parrilla & Cortes de Carne"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Categoría
                  </label>
                  <select
                    value={editingRestaurant.category || "comida_rapida"}
                    onChange={(e) =>
                      setEditingRestaurant((prev) => ({
                        ...prev,
                        category: e.target.value as any,
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  >
                    <option value="comida_rapida">Comida rápida</option>
                    <option value="gourmet">Gourmet</option>
                    <option value="tradicional">Tradicional</option>
                    <option value="postres_bebidas">Postres y bebidas</option>
                    <option value="saludable">Saludable</option>
                    <option value="tiendas">Tiendas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tiempo de Entrega
                  </label>
                  <input
                    type="text"
                    value={editingRestaurant.delivery_time || "25-35"}
                    onChange={(e) =>
                      setEditingRestaurant((prev) => ({
                        ...prev,
                        delivery_time: e.target.value,
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  URL de la Foto / Fachada
                </label>
                <input
                  type="text"
                  value={editingRestaurant.image_url || ""}
                  onChange={(e) =>
                    setEditingRestaurant((prev) => ({
                      ...prev,
                      image_url: e.target.value,
                    }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setRestaurantModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!editingRestaurant.name) {
                    alert("Ingresa el nombre del restaurante");
                    return;
                  }
                  const saved = await adminService.saveRestaurant(editingRestaurant);
                  setRestaurants((prev) => {
                    const idx = prev.findIndex((r) => r.id === saved.id);
                    if (idx !== -1) {
                      const updated = [...prev];
                      updated[idx] = saved;
                      return updated;
                    }
                    return [...prev, saved];
                  });
                  setRestaurantModalOpen(false);
                  showToast("Restaurante guardado con éxito");
                }}
                className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black"
              >
                Guardar Restaurante
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR PROMOCIÓN                                 */}
      {/* ============================================================== */}
      {promoModalOpen && editingPromo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-base font-black text-slate-900">
                {editingPromo.id ? "Editar Tiquete" : "Nuevo Tiquete / Cupón"}
              </h4>
              <button
                onClick={() => setPromoModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Código de Canje (Ej: PROMO50)
                </label>
                <input
                  type="text"
                  value={editingPromo.code || ""}
                  onChange={(e) =>
                    setEditingPromo((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Título
                </label>
                <input
                  type="text"
                  value={editingPromo.title || ""}
                  onChange={(e) =>
                    setEditingPromo((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Ej: 50% DCTO en tu próximo viaje"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Descripción
                </label>
                <input
                  type="text"
                  value={editingPromo.description || ""}
                  onChange={(e) =>
                    setEditingPromo((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Ej: Válido en viajes de motocarro dentro de la ciudad"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    % Descuento
                  </label>
                  <input
                    type="number"
                    value={editingPromo.discount_percent || 0}
                    onChange={(e) =>
                      setEditingPromo((prev) => ({
                        ...prev,
                        discount_percent: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Aplica a
                  </label>
                  <select
                    value={editingPromo.service_type || "all"}
                    onChange={(e) =>
                      setEditingPromo((prev) => ({
                        ...prev,
                        service_type: e.target.value as any,
                      }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  >
                    <option value="all">Todos los servicios</option>
                    <option value="viajes">Sólo viajes</option>
                    <option value="comida">Sólo comidas</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setPromoModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!editingPromo.code || !editingPromo.title) {
                    alert("Completa el código y título del tiquete");
                    return;
                  }
                  const saved = await adminService.savePromotion(editingPromo);
                  setPromotions((prev) => {
                    const idx = prev.findIndex((p) => p.id === saved.id);
                    if (idx !== -1) {
                      const updated = [...prev];
                      updated[idx] = saved;
                      return updated;
                    }
                    return [...prev, saved];
                  });
                  setPromoModalOpen(false);
                  showToast("Tiquete guardado");
                }}
                className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black"
              >
                Guardar Tiquete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
