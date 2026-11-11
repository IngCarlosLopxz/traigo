import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { adminService, DEFAULT_SETTINGS, DEFAULT_RESTAURANT_CATEGORIES } from "../../lib/adminService";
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
  User,
  Shield,
  LayoutDashboard,
  TrendingUp,
  DollarSign,
  Activity,
  ArrowUpRight,
  Bike,
  Package,
  History,
  Receipt,
  ShieldCheck,
  MessageSquare,
  Flame,
  LifeBuoy,
  Settings as SettingsIcon,
  Upload,
  Link2,
  ExternalLink,
  Tag,
  Edit3,
  ArrowLeft,
  Clock,
  Store,
  Palette,
  Eye,
} from "lucide-react";

type AdminTab =
  | "overview"
  | "modules"
  | "guilds"
  | "restaurants"
  | "banners"
  | "promos_points"
  | "users_messages"
  | "database";


const RESTAURANT_PHOTO_PRESETS = [
  { label: "Hamburguesas & Grill", url: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=75" },
  { label: "Pizzería Artesanal", url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=75" },
  { label: "Sushi & Asiático", url: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=75" },
  { label: "Parrilla & Carnes", url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=75" },
  { label: "Tacos & Mexicano", url: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=75" },
  { label: "Postres & Café", url: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=75" },
  { label: "Saludable & Bowls", url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=75" },
  { label: "Tiendas & Mercado", url: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=75" },
];


const BANNER_TAG_COLORS = [
  { label: "Verde Esmeralda", hex: "#10B981" },
  { label: "Amarillo Dorado", hex: "#F59E0B" },
  { label: "Rojo Rubí", hex: "#EF4444" },
  { label: "Azul Eléctrico", hex: "#0EA5E9" },
  { label: "Morado", hex: "#8B5CF6" },
  { label: "Naranja", hex: "#F97316" },
  { label: "Rosa Neón", hex: "#EC4899" },
  { label: "Lima Neón", hex: "#84CC16" },
  { label: "Blanco Puro", hex: "#FFFFFF" },
  { label: "Gris Oscuro", hex: "#1E293B" },
];

const DISH_PHOTO_PRESETS = [
  { label: "Hamburguesa Doble", url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=70" },
  { label: "Pizza Especial", url: "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=600&q=70" },
  { label: "Roll de Sushi", url: "https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=600&q=70" },
  { label: "Tacos al Pastor", url: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=600&q=70" },
  { label: "Costillas BBQ", url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=70" },
  { label: "Salchipapas", url: "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=70" },
  { label: "Postre Gourmet", url: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=70" },
  { label: "Bebida Refrescante", url: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=70" },
];

const FALLBACK_FOOD_IMG = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=70";

const cleanImg = (url: string | null | undefined): string => {
  if (!url) return FALLBACK_FOOD_IMG;
  const cleaned = url.replace(/[\r\n\s]+/g, "");
  return cleaned || FALLBACK_FOOD_IMG;
};

interface AdminDashboardProps {
  onExitToMaintenance?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onExitToMaintenance }) => {
  const { user, profile, signOut } = useAuth();

  // Estados principales
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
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
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Modales
  const [guildModalOpen, setGuildModalOpen] = useState(false);
  const [editingGuild, setEditingGuild] = useState<Partial<Guild> | null>(null);

  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Partial<Banner> | null>(null);
  const [savedBannerSuccess, setSavedBannerSuccess] = useState<Banner | null>(null);

  const [categories, setCategories] = useState<Array<{ id: string; label: string }>>(DEFAULT_RESTAURANT_CATEGORIES);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [restaurantForm, setRestaurantForm] = useState<Partial<Restaurant>>({});
  const [isSavingRestaurantForm, setIsSavingRestaurantForm] = useState(false);
  const [restaurantModalOpen, setRestaurantModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Partial<Restaurant> | null>(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [restaurantSearch, setRestaurantSearch] = useState("");
  const [restaurantCategoryFilter, setRestaurantCategoryFilter] = useState("all");
  const [dishSearch, setDishSearch] = useState("");
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [copyLinkSuccess, setCopyLinkSuccess] = useState(false);

  
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingBannerImg, setIsUploadingBannerImg] = useState(false);

  const handleBannerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Por favor selecciona un archivo de imagen válido");
      return;
    }

    setIsUploadingBannerImg(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
            setEditingBanner((prev) => (prev ? { ...prev, image_url: compressedDataUrl } : null));
            showToast("Imagen cargada con éxito");
          }
        } catch (err) {
          console.error("Error optimizando imagen:", err);
          setEditingBanner((prev) => (prev ? { ...prev, image_url: event.target?.result as string } : null));
        } finally {
          setIsUploadingBannerImg(false);
        }
      };
      img.onerror = () => {
        setIsUploadingBannerImg(false);
        alert("No se pudo cargar la imagen seleccionada");
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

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
        cats,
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
        adminService.getCategories(),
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
      if (cats) setCategories(cats);
    } catch (e) {
      console.error("Error cargando datos de administración:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
    const unsubR = adminService.subscribeToRestaurants(() => {
      adminService.getRestaurants().then(setRestaurants);
    });
    const unsubP = adminService.subscribeToProducts(() => {
      adminService.getProducts().then(setProducts);
    });
    return () => {
      unsubR();
      unsubP();
    };
  }, [loadAllData]);

  // Actualizar settings
  useEffect(() => {
    if (selectedRestaurantId) {
      const found = restaurants.find((r) => r.id === selectedRestaurantId);
      if (found) setRestaurantForm({ ...found });
    }
  }, [selectedRestaurantId, restaurants]);

  const handleSaveRestaurantForm = async () => {
    if (!restaurantForm.name) {
      alert("Ingresa el nombre del restaurante");
      return;
    }
    setIsSavingRestaurantForm(true);
    const saved = await adminService.saveRestaurant(restaurantForm);
    setRestaurants((prev) => {
      const idx = prev.findIndex((r) => r.id === saved.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = saved;
        return updated;
      }
      return [...prev, saved];
    });
    setIsSavingRestaurantForm(false);
    showToast("¡Información del comercio guardada con éxito!");
  };

  const handleToggleSetting = async (key: keyof SystemSettings, val: any) => {
    try {
      const updated = await adminService.updateSettings({ [key]: val });
      setSettings(updated);
      showToast("Configuración guardada correctamente");
    } catch {
      showToast("Error al actualizar ajuste");
    }
  };

  // Definición centralizada de todos los módulos del sistema (Colores oficiales Traigo)
  const ALL_MODULES = [
    { id: "overview" as AdminTab, label: "Inicio / Dashboard", icon: LayoutDashboard },
    { id: "modules" as AdminTab, label: "Módulos", icon: Sliders },
    { id: "guilds" as AdminTab, label: "Gestión de Gremios", icon: Award },
    { id: "restaurants" as AdminTab, label: "Comidas & Menú", icon: UtensilsCrossed },
    { id: "banners" as AdminTab, label: "Banners Carrusel", icon: ImageIcon },
    { id: "promos_points" as AdminTab, label: "Tiquetes & Puntos", icon: TicketPercent },
    { id: "users_messages" as AdminTab, label: "Personas & Métricas", icon: Users },
    { id: "database" as AdminTab, label: "Base de Datos Supabase", icon: Database },
  ];

  const currentModule = ALL_MODULES.find((m) => m.id === activeTab) || ALL_MODULES[0];
  const CurrentIcon = currentModule.icon;

  // Cerrar collage con la tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  return (
    <div className="fixed inset-0 w-full h-full overflow-y-auto overflow-x-hidden bg-slate-50 text-slate-800 flex flex-col font-sans antialiased touch-pan-y overscroll-contain">
      {/* ============================================================== */}
      {/* BARRA SUPERIOR (HEADER ADAPTADO A TELÉFONOS Y SAFE AREA / NOTCH)*/}
      {/* ============================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-3.5 sm:px-6 pt-[max(env(safe-area-inset-top,32px),32px)] pb-2.5 shadow-2xs">
        <div className="relative flex items-center justify-between w-full h-11 sm:h-12">
          {/* Lado izquierdo: Botón de menú (3 rayas) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menú de navegación"
              className="tap w-10 h-10 sm:w-11 sm:h-11 aspect-square rounded-full border border-slate-200/90 shadow-[0_10px_28px_rgba(15,23,42,0.10)] flex items-center justify-center cursor-pointer active:scale-95 transition-colors bg-white text-slate-800 hover:bg-slate-50 shrink-0"
            >
              <Menu className="h-5 w-5 stroke-[2.2] shrink-0" />
            </button>
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-black text-slate-900 leading-tight">Consola Admin</span>
              <span className="text-[10px] font-bold text-slate-400">{currentModule.label}</span>
            </div>
          </div>

          {/* Centro absoluto: Logo de Traigo */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto flex items-center gap-1.5">
            <img 
              src={logoImg} 
              alt="Traigo" 
              className="h-7 sm:h-8 w-auto object-contain cursor-pointer transition-transform hover:scale-105" 
              onClick={() => setDrawerOpen(true)} 
            />
          </div>

          {/* Lado derecho: Estado del sistema y recarga */}
          <div className="flex items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
              settings.app_active 
                ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${settings.app_active ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
              <span className="hidden xs:inline">{settings.app_active ? "En Línea" : "En Pausa"}</span>
            </span>
            <button
              type="button"
              onClick={() => loadAllData()}
              disabled={isLoading}
              className="tap w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors shadow-2xs shrink-0"
              title="Recargar datos"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================== */}
      {/* MENÚ PANTALLA COMPLETA (DRAWER IDÉNTICO A LA VISTA DEL CLIENTE) */}
      {/* ============================================================== */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            {/* Fondo oscurecido con desenfoque idéntico al cliente */}
            <motion.div
              key="admin-drawer-backdrop"
              id="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="backdrop fixed inset-0 z-50 bg-slate-900/50 pointer-events-auto"
            />

            {/* Panel de Drawer a pantalla completa idéntico al cliente (Scroll fluido completo) */}
            <motion.aside
              key="admin-drawer-panel"
              id="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 32,
                mass: 0.7,
              }}
              className="drawer fixed inset-0 w-full h-full z-[60] flex flex-col p-6 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar gpu-layer shadow-2xl bg-white border-slate-100 text-slate-900"
            >
              {/* Cabecera usuario (Idéntica a la vista del cliente) */}
              <div className="flex items-start justify-between gap-3 pt-1 mb-3">
                <div className="flex items-center gap-3.5">
                  <div className="h-14 w-14 rounded-full bg-slate-900 grid place-items-center text-white shrink-0 shadow-soft">
                    <User className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <p className="font-extrabold text-base leading-tight text-slate-900">
                      {profile?.full_name || "Administrador Traigo"}
                    </p>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
                      <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />
                      <span className="font-mono text-brand-700 font-semibold">{user?.email || "admin@traigo.app"}</span>
                      <span className="text-slate-300">•</span>
                      <span className="font-semibold text-slate-500">Admin</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="tap p-2 rounded-full transition-colors cursor-pointer shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-600"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Tarjeta estado de la app en 1 sola línea (Limpia, sin relleno excesivo) */}
              <div className="w-full text-left mt-3 p-4 rounded-2xl border transition-all bg-brand-50/80 border-brand-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-600 flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" /> Estado de la App
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <span className={`w-2 h-2 rounded-full ${settings.app_active ? "bg-brand-500 animate-pulse" : "bg-rose-500"}`} />
                      <span>{settings.app_active ? "En Línea" : "En Pausa"}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => loadAllData()}
                      disabled={isLoading}
                      className="tap p-1 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer"
                      title="Recargar datos"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Título de sección de módulos */}
              <div className="mt-5 mb-1 px-1 flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Módulos
                </span>
                <span className="text-[10px] font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-100">
                  {ALL_MODULES.length} Vistas
                </span>
              </div>

              {/* Lista de navegación con colores oficiales Traigo (Idéntico a CustomerView) */}
              <nav className="mt-2 space-y-1">
                {ALL_MODULES.map((item) => {
                  const active = activeTab === item.id;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id as AdminTab);
                        setDrawerOpen(false);
                      }}
                      className={`tap w-full flex items-center gap-4 rounded-2xl px-3.5 py-3.5 font-semibold text-left cursor-pointer transition-colors ${
                        active
                          ? "text-brand-700 bg-brand-50 font-bold border border-brand-100"
                          : "text-slate-700 hover:bg-slate-100 active:bg-slate-200"
                      }`}
                    >
                      <Icon className="h-5 w-5 text-brand-500 shrink-0" />
                      <span className="flex-1 text-sm">{item.label}</span>
                      <span className="text-xs text-slate-400">›</span>
                    </button>
                  );
                })}
              </nav>

              {/* Botón cerrar sesión al final de la lista (fluye con el scroll, no estático) */}
              <button
                type="button"
                onClick={async () => {
                  setDrawerOpen(false);
                  await signOut();
                }}
                className="tap mt-6 mb-8 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700"
              >
                <LogOut className="h-5 w-5 text-rose-500" />
                <span>Cerrar sesión</span>
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed top-20 inset-x-4 max-w-sm mx-auto z-[9999] bg-slate-900/95 backdrop-blur-md text-white font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs border border-slate-700/80"
          >
            <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 stroke-[3]" />
            </div>
            <span className="flex-1">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* CONTENIDO PRINCIPAL                                            */}
      {/* ============================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 md:p-8 space-y-5 sm:space-y-6 pb-32 md:pb-20">
        {/* ============================================================ */}
        {/* TAB 1: MÓDULOS DEL SISTEMA Y KILL SWITCH                     */}
        {/* ============================================================ */}
        {/* ============================================================== */}
        {/* VISTA 0: INICIO / DASHBOARD GENERAL CON GRÁFICAS Y ANALÍTICA    */}
        {/* ============================================================== */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            

            {/* 4 CARDS ANALÍTICAS PRINCIPALES (KPIS) - 2 POR FILA EN MÓVIL Y TOTALMENTE RESPONSIVAS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              {/* Card 1: Ingresos / Ventas Totales */}
              <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0">
                <div className="flex items-center justify-between mb-2 sm:mb-3">
                  <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                    <DollarSign className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-0.5 sm:gap-1">
                    <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> +18%
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm xs:text-base sm:text-2xl font-black text-slate-900 tracking-tight leading-tight truncate">
                    ${((metrics?.totalGrossCop || 14850000)).toLocaleString("es-CO")}
                  </p>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                    Volumen bruto
                  </p>
                </div>
              </div>

              {/* Card 2: Carreras Motocarro */}
              <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0">
                <div className="flex items-center justify-between mb-2 sm:mb-3">
                  <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                    <Bike className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 truncate max-w-[75px] sm:max-w-none">
                    {metrics?.totalDrivers || 38} Conect.
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm xs:text-base sm:text-2xl font-black text-slate-900 tracking-tight leading-tight truncate">
                    {metrics?.totalRides || 284}
                  </p>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                    Carreras motocarro
                  </p>
                </div>
              </div>

              {/* Card 3: Órdenes Comidas & Domicilios */}
              <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0">
                <div className="flex items-center justify-between mb-2 sm:mb-3">
                  <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                    <UtensilsCrossed className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                    {restaurants.length} Rest.
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm xs:text-base sm:text-2xl font-black text-slate-900 tracking-tight leading-tight truncate">
                    {metrics?.totalOrders || 116}
                  </p>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                    Órdenes comidas
                  </p>
                </div>
              </div>

              {/* Card 4: Usuarios & Flota Total */}
              <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0">
                <div className="flex items-center justify-between mb-2 sm:mb-3">
                  <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                    <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    Activos
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm xs:text-base sm:text-2xl font-black text-slate-900 tracking-tight leading-tight truncate">
                    {usersList.length || 492}
                  </p>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                    Usuarios registrados
                  </p>
                </div>
              </div>
            </div>

            {/* SECCIÓN DE GRÁFICAS ANALÍTICAS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* GRÁFICA 1: Actividad y Volumen Semanal (2 columnas) */}
              <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        Volumen Semanal de Servicios
                      </h3>
                      <p className="text-xs text-slate-400">
                        Comparativa de carreras de motocarro vs pedidos de comida
                      </p>
                    </div>

                    {/* Leyenda */}
                    <div className="flex items-center gap-3 text-[11px] font-bold">
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Motocarro
                      </span>
                      <span className="flex items-center gap-1.5 text-amber-700">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Comidas
                      </span>
                    </div>
                  </div>

                  {/* Gráfica de Barras Interactiva */}
                  <div className="h-56 w-full flex items-end justify-between gap-2 pt-6 pb-2 px-1 border-b border-slate-100">
                    {[
                      { day: "Lun", motos: 38, food: 14, hM: "60%", hF: "25%" },
                      { day: "Mar", motos: 42, food: 18, hM: "68%", hF: "30%" },
                      { day: "Mié", motos: 49, food: 22, hM: "78%", hF: "36%" },
                      { day: "Jue", motos: 55, food: 28, hM: "86%", hF: "46%" },
                      { day: "Vie", motos: 68, food: 46, hM: "100%", hF: "72%" },
                      { day: "Sáb", motos: 62, food: 58, hM: "92%", hF: "90%" },
                      { day: "Dom", motos: 45, food: 64, hM: "70%", hF: "100%" },
                    ].map((item, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer">
                        <div className="w-full flex items-end justify-center gap-1.5 h-full">
                          {/* Barra Motocarro */}
                          <div
                            style={{ height: item.hM }}
                            className="w-full max-w-[18px] bg-emerald-500 rounded-t-lg group-hover:bg-emerald-600 transition-all shadow-xs relative"
                          >
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow pointer-events-none">
                              {item.motos}
                            </span>
                          </div>

                          {/* Barra Comidas */}
                          <div
                            style={{ height: item.hF }}
                            className="w-full max-w-[18px] bg-amber-400 rounded-t-lg group-hover:bg-amber-500 transition-all shadow-xs relative"
                          >
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow pointer-events-none">
                              {item.food}
                            </span>
                          </div>
                        </div>

                        {/* Etiqueta del día */}
                        <span className="text-[11px] font-bold text-slate-400 mt-2.5 group-hover:text-slate-800 transition-colors">
                          {item.day}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Pico semanal: Viernes y Sábado</span>
                  <span className="text-emerald-600 font-bold">Total semana: 359 carreras • 250 pedidos</span>
                </div>
              </div>

              {/* GRÁFICA 2: Distribución de Servicios (1 columna) */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 mb-1">
                    Distribución de Ingresos
                  </h3>
                  <p className="text-xs text-slate-400 mb-6">
                    Porcentaje de participación por unidad de negocio
                  </p>

                  {/* Barra Segmentada de Progreso */}
                  <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100 mb-6 p-0.5">
                    <div style={{ width: "62%" }} className="bg-emerald-500 h-full rounded-l-full" title="Motocarro 62%" />
                    <div style={{ width: "28%" }} className="bg-amber-400 h-full" title="Comidas 28%" />
                    <div style={{ width: "10%" }} className="bg-indigo-500 h-full rounded-r-full" title="Envíos 10%" />
                  </div>

                  {/* Desglose de Servicios */}
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">Motocarro (Viajes)</p>
                          <p className="text-[10px] text-slate-400 font-medium">Carreras urbanas y rurales</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900">62%</span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">Restaurantes & Comida</p>
                          <p className="text-[10px] text-slate-400 font-medium">Domicilios gastronómicos</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900">28%</span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">Paquetería & Encomiendas</p>
                          <p className="text-[10px] text-slate-400 font-medium">Mandados y paquetes</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900">10%</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 text-center">
                  <span className="text-[11px] font-bold text-slate-400">
                    Tarifa promedio motocarro: <strong className="text-slate-700">$4.500 COP</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* SECCIÓN 3: HORAS PICO Y ACCESOS RÁPIDOS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Horas Pico de Demanda */}
              <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Horas Pico de Mayor Demanda
                    </h3>
                    <p className="text-xs text-slate-400">
                      Franjas con mayor congestión de carreras en Sincelejo
                    </p>
                  </div>
                  <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                    Tarifas dinámicas inactivas
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pico Mañana</span>
                      <p className="text-sm font-black text-slate-900 mt-0.5">07:00 - 08:30</p>
                      <p className="text-[11px] text-slate-500 mt-1">Ingreso escolar y laboral centro</p>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-3 overflow-hidden">
                      <div className="bg-emerald-500 h-full w-[82%]" />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pico Mediodía</span>
                      <p className="text-sm font-black text-slate-900 mt-0.5">12:00 - 14:00</p>
                      <p className="text-[11px] text-slate-500 mt-1">Almuerzos y retornos a casa</p>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-3 overflow-hidden">
                      <div className="bg-amber-500 h-full w-[95%]" />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pico Noche</span>
                      <p className="text-sm font-black text-slate-900 mt-0.5">18:00 - 20:30</p>
                      <p className="text-[11px] text-slate-500 mt-1">Cierre comercial y domicilios</p>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-3 overflow-hidden">
                      <div className="bg-indigo-500 h-full w-[88%]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Accesos Directos a Módulos */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 mb-1">
                    Accesos Directos
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Ir a los paneles de configuración rápida
                  </p>

                  <div className="space-y-2">
                    <button
                      onClick={() => setActiveTab("restaurants")}
                      className="tap w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer border border-slate-100"
                    >
                      <span className="flex items-center gap-2">
                        <UtensilsCrossed className="w-4 h-4 text-emerald-600" /> Administrar Restaurantes
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab("guilds")}
                      className="tap w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer border border-slate-100"
                    >
                      <span className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-600" /> Gremios & Flota
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab("modules")}
                      className="tap w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer border border-slate-100"
                    >
                      <span className="flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-blue-600" /> Interruptores KillSwitch
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab("database")}
                      className="tap w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer border border-slate-100"
                    >
                      <span className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-purple-600" /> Base de Datos Supabase
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-400">
                  <span>Supabase: Conectado</span>
                  <span className="text-emerald-600 font-bold">● 100% Operativo</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "modules" && (
          <div className="space-y-6">
            {/* Control de Estado del Sistema */}
            <div
              className={`p-4 sm:p-5 rounded-2xl sm:rounded-3xl border transition-all ${
                settings.app_active
                  ? "bg-white border-slate-200 shadow-soft"
                  : "bg-rose-50/70 border-rose-200"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Power
                    className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 ${
                      settings.app_active ? "text-emerald-600" : "text-rose-600"
                    }`}
                  />
                  <h2 className="text-sm sm:text-base font-black text-slate-900">
                    Estado del Sistema
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {!settings.app_active && onExitToMaintenance && (
                    <button
                      type="button"
                      onClick={onExitToMaintenance}
                      className="tap px-3.5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer border border-slate-200 shrink-0"
                    >
                      Ver Vista de Mantenimiento
                    </button>
                  )}

                  <button
                    onClick={() => {
                      const next = !settings.app_active;
                      handleToggleSetting("app_active", next);
                      if (!next && onExitToMaintenance) {
                        onExitToMaintenance();
                      }
                    }}
                    className={`tap px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md shrink-0 ${
                      settings.app_active
                        ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
                    }`}
                  >
                    <Power className="w-4 h-4 stroke-[2.5]" />
                    <span>
                      {settings.app_active
                        ? "Desactivar Sistema"
                        : "Activar Sistema"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Mensaje de mantenimiento configurable */}
              {!settings.app_active && (
                <div className="mt-4 pt-4 border-t border-rose-200">
                  <label className="block text-[11px] font-bold text-rose-800 mb-1">
                    Mensaje visible para los usuarios:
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
                      placeholder="La plataforma se encuentra en mantenimiento."
                      className="flex-1 bg-white border border-rose-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <button
                      onClick={() =>
                        handleToggleSetting(
                          "maintenance_message",
                          settings.maintenance_message || "La plataforma se encuentra en mantenimiento."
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

            {/* SECCIÓN 1: SERVICIOS DE LA BARRA DE NAVEGACIÓN (LISTA DE BARRAS LARGAS) */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Servicios Principales
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                  Barra de Navegación
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {[
                  {
                    key: "motocarro_module_enabled" as keyof SystemSettings,
                    name: "Servicio de Motos & Motocarros",
                    icon: Bike,
                    color: "bg-amber-50 border-amber-200/60 text-amber-600",
                  },
                  {
                    key: "food_module_enabled" as keyof SystemSettings,
                    name: "Restaurantes & Comida a Domicilio",
                    icon: UtensilsCrossed,
                    color: "bg-rose-50 border-rose-200/60 text-rose-600",
                  },
                  {
                    key: "cars_module_enabled" as keyof SystemSettings,
                    name: "Servicio de Carros & Taxis",
                    icon: CarFront,
                    color: "bg-blue-50 border-blue-200/60 text-blue-600",
                  },
                  {
                    key: "delivery_module_enabled" as keyof SystemSettings,
                    name: "Envíos & Paquetería Local",
                    icon: Package,
                    color: "bg-purple-50 border-purple-200/60 text-purple-600",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isChecked = settings[item.key] !== false;
                  return (
                    <div
                      key={item.key}
                      className="w-full p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3 hover:border-slate-300 transition-all"
                    >
                      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.color}`}
                        >
                          <Icon className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <span className="text-xs sm:text-sm font-black text-slate-900">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                        <span
                          className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isChecked
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          {isChecked ? "Activo" : "Inactivo"}
                        </span>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              handleToggleSetting(item.key, e.target.checked)
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECCIÓN 2: MÓDULOS DEL MENÚ LATERAL (LISTA DE BARRAS LARGAS) */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Menú Lateral & Opciones
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                  Drawer
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {[
                  {
                    key: "points_module_enabled" as keyof SystemSettings,
                    name: "Puntos .go (Fidelización)",
                    icon: Award,
                    color: "bg-amber-50 border-amber-200/60 text-amber-600",
                  },
                  {
                    key: "trips_module_enabled" as keyof SystemSettings,
                    name: "Mis viajes (Historial de carreras)",
                    icon: History,
                    color: "bg-sky-50 border-sky-200/60 text-sky-600",
                  },
                  {
                    key: "orders_module_enabled" as keyof SystemSettings,
                    name: "Mis pedidos (Historial de comida)",
                    icon: Receipt,
                    color: "bg-emerald-50 border-emerald-200/60 text-emerald-600",
                  },
                  {
                    key: "promos_module_enabled" as keyof SystemSettings,
                    name: "Promociones y Tiquetes de descuento",
                    icon: TicketPercent,
                    color: "bg-pink-50 border-pink-200/60 text-pink-600",
                  },
                  {
                    key: "chat_module_enabled" as keyof SystemSettings,
                    name: "Chat y Llamadas (Mensajería en tiempo real)",
                    icon: MessageSquare,
                    color: "bg-teal-50 border-teal-200/60 text-teal-600",
                  },
                  {
                    key: "streak_module_enabled" as keyof SystemSettings,
                    name: "Racha de Pedidos (Botón flotante de racha)",
                    icon: Flame,
                    color: "bg-amber-50 border-amber-200/60 text-amber-600",
                  },
                  {
                    key: "permissions_module_enabled" as keyof SystemSettings,
                    name: "Permisos del Dispositivo (Ubicación, Cámara, etc.)",
                    icon: ShieldCheck,
                    color: "bg-indigo-50 border-indigo-200/60 text-indigo-600",
                  },
                  {
                    key: "support_module_enabled" as keyof SystemSettings,
                    name: "Ayuda y Soporte Técnico",
                    icon: LifeBuoy,
                    color: "bg-rose-50 border-rose-200/60 text-rose-600",
                  },
                  {
                    key: "settings_module_enabled" as keyof SystemSettings,
                    name: "Configuración General",
                    icon: SettingsIcon,
                    color: "bg-slate-100 border-slate-200 text-slate-700",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isChecked = settings[item.key] !== false;
                  return (
                    <div
                      key={item.key}
                      className="w-full p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3 hover:border-slate-300 transition-all"
                    >
                      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.color}`}
                        >
                          <Icon className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <span className="text-xs sm:text-sm font-black text-slate-900">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                        <span
                          className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isChecked
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          {isChecked ? "Activo" : "Inactivo"}
                        </span>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              handleToggleSetting(item.key, e.target.checked)
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Teléfono de WhatsApp de Soporte (Barra Larga) */}
              <div className="mt-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-black text-slate-900">
                    Línea de Soporte (WhatsApp)
                  </span>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    value={settings.support_phone}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        support_phone: e.target.value,
                      }))
                    }
                    className="flex-1 sm:w-56 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="+57 318 159 8293"
                  />
                  <button
                    onClick={() =>
                      handleToggleSetting("support_phone", settings.support_phone)
                    }
                    className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl cursor-pointer shrink-0 transition-colors"
                  >
                    Guardar
                  </button>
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
        {activeTab === "restaurants" && (() => {
          const selectedRestaurant = restaurants.find((r) => r.id === selectedRestaurantId);
          const filteredRestaurants = restaurants.filter((r) => {
            const matchesSearch =
              r.name.toLowerCase().includes(restaurantSearch.toLowerCase()) ||
              r.kind.toLowerCase().includes(restaurantSearch.toLowerCase());
            const matchesCat = restaurantCategoryFilter === "all" || r.category === restaurantCategoryFilter;
            return matchesSearch && matchesCat;
          });

          const restaurantProducts = selectedRestaurant
            ? products.filter((p) => p.restaurant_id === selectedRestaurant.id && p.name.toLowerCase().includes(dishSearch.toLowerCase()))
            : [];

          const registrationUrl = typeof window !== "undefined" ? `${window.location.origin}/?registro_comercio=1` : "";
          const isRegActive = settings.restaurant_registration_enabled !== false;

          return (
            <div className="space-y-6">
              {/* ENLACES RESTAURANTES */}
              <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                    <Link2 className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-900 tracking-tight">Enlaces Restaurantes</h4>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                      isRegActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}>
                      {isRegActive ? "ACTIVO" : "DESACTIVADO"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(registrationUrl);
                      setCopyLinkSuccess(true);
                      showToast("¡Enlace copiado!");
                      setTimeout(() => setCopyLinkSuccess(false), 2000);
                    }}
                    className="tap flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    {copyLinkSuccess ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copyLinkSuccess ? "¡Copiado!" : "Copiar Enlace"}</span>
                  </button>

                  <button
                    onClick={() => handleToggleSetting("restaurant_registration_enabled", !isRegActive)}
                    className={`tap flex-1 sm:flex-initial px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      isRegActive
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                        : "bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isRegActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                    <span>{isRegActive ? "Desactivar Enlace" : "Activar Enlace"}</span>
                  </button>
                </div>
              </div>

              {/* ============================================================== */}
              {/* CASO A: NO HAY RESTAURANTE SELECCIONADO -> GRILLA DE RESTAURANTES */}
              {/* ============================================================== */}
              {!selectedRestaurant ? (
                <div className="space-y-6">
                  {/* ENCABEZADO Y BOTONES */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-black text-slate-900 tracking-tight">Comidas y Restaurantes</h3>
                      <p className="text-xs text-slate-500 font-medium">
                        {restaurants.length} comercios registrados · Toca cualquier comercio para editar su vista, colores, banner de promo y carta
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setCategoryModalOpen(true)}
                        className="tap px-3.5 py-2.5 rounded-2xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Tag className="w-4 h-4 text-emerald-600" />
                        <span>Crear Categoría</span>
                      </button>

                      <button
                        onClick={() => {
                          setEditingRestaurant({
                            name: "",
                            kind: "Hamburguesas gourmet & papas",
                            category: categories[0]?.id || "comida_rapida",
                            rating: 5.0,
                            delivery_time: "20-30",
                            delivery_fee: 0,
                            min_price: 15000,
                            image_url: RESTAURANT_PHOTO_PRESETS[0].url,
                            is_featured: true,
                            accent_color: "#10B981",
                          });
                          setRestaurantModalOpen(true);
                        }}
                        className="tap px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-black text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
                      >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Crear Restaurante</span>
                      </button>
                    </div>
                  </div>

                  {/* BUSCADOR Y FILTROS POR CATEGORÍA */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-2xs space-y-3">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={restaurantSearch}
                        onChange={(e) => setRestaurantSearch(e.target.value)}
                        placeholder="Buscar restaurante por nombre o tipo de comida..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                      <button
                        onClick={() => setRestaurantCategoryFilter("all")}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          restaurantCategoryFilter === "all"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        Todos ({restaurants.length})
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setRestaurantCategoryFilter(cat.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                            restaurantCategoryFilter === cat.id
                              ? "bg-slate-900 text-white shadow-xs"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                      <button
                        onClick={() => setCategoryModalOpen(true)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center gap-1 cursor-pointer"
                        title="Gestionar Categorías"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Categoría</span>
                      </button>
                    </div>
                  </div>

                  {/* CUADRÍCULA AMPLIA DE RESTAURANTES */}
                  {filteredRestaurants.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-300 p-6 space-y-3 shadow-2xs">
                      <Store className="w-12 h-12 text-slate-300 mx-auto" />
                      <h4 className="text-base font-black text-slate-700">No se encontraron comercios</h4>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        Prueba cambiando el término de búsqueda o selecciona otra categoría.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {filteredRestaurants.map((r) => {
                        const dishCount = products.filter((p) => p.restaurant_id === r.id).length;
                        return (
                          <div
                            key={r.id}
                            onClick={() => setSelectedRestaurantId(r.id)}
                            className="group bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-2xs hover:shadow-lg hover:border-emerald-500/50 transition-all cursor-pointer flex flex-col justify-between"
                          >
                            <div>
                              {/* Foto de portada con badges */}
                              <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                                <img
                                  src={cleanImg(r.image_url)}
                                  alt={r.name}
                                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG; }}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20" />

                                {/* Rating */}
                                <div className="absolute top-3 left-3 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-md text-amber-400 text-xs font-black flex items-center gap-1 shadow-sm">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  <span>{r.rating}</span>
                                </div>

                                {/* Categoría */}
                                <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-lg bg-white/95 backdrop-blur-md text-slate-900 text-[10px] font-black uppercase shadow-sm">
                                  {r.category.replace("_", " ")}
                                </div>

                                {/* Promo Badge en foto si existe */}
                                {r.promo_text && (
                                  <div
                                    className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full text-slate-950 text-[10px] font-black uppercase shadow-md truncate max-w-[85%]"
                                    style={{ backgroundColor: r.accent_color || "#F59E0B" }}
                                  >
                                    {r.promo_text}
                                  </div>
                                )}
                              </div>

                              {/* Datos del comercio */}
                              <div className="p-4 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-base font-black text-slate-900 leading-snug group-hover:text-emerald-600 transition-colors line-clamp-1">
                                    {r.name}
                                  </h4>
                                  <button
                                    type="button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (confirm(`¿Eliminar definitivamente el comercio "${r.name}" y todos sus platos?`)) {
                                        await adminService.deleteRestaurant(r.id);
                                        setRestaurants((prev) => prev.filter((item) => item.id !== r.id));
                                        showToast("Restaurante eliminado");
                                      }
                                    }}
                                    className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer shrink-0"
                                    title="Eliminar comercio"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                                <p className="text-xs text-slate-500 line-clamp-1">{r.kind}</p>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500 font-medium">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{r.delivery_time} min</span>
                                  </span>
                                  <span className="font-bold text-slate-700">
                                    {r.delivery_fee === 0 ? "Envío Gratis" : `${r.delivery_fee.toLocaleString("es-CO")}`}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Botón Administrar Carta */}
                            <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                              <span className="text-emerald-700 font-extrabold text-[11px]">
                                {dishCount} {dishCount === 1 ? "plato" : "platos"} en carta
                              </span>
                              <span className="font-extrabold text-slate-900 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform text-xs">
                                Administrar Carta →
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* ============================================================== */
                /* CASO B: RESTAURANTE SELECCIONADO -> VISTA SEPARADA COMPLETA      */
                /* ============================================================== */
                <div className="space-y-6">
                  {/* BARRA SUPERIOR: BOTÓN VOLVER Y ACCIONES */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
                    <button
                      onClick={() => setSelectedRestaurantId(null)}
                      className="tap px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black flex items-center gap-2 cursor-pointer w-fit"
                    >
                      <ArrowLeft className="w-4 h-4 stroke-[3]" />
                      <span>Volver a Restaurantes</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          if (confirm(`¿Eliminar definitivamente el comercio "${selectedRestaurant.name}"?`)) {
                            await adminService.deleteRestaurant(selectedRestaurant.id);
                            setRestaurants((prev) => prev.filter((item) => item.id !== selectedRestaurant.id));
                            setSelectedRestaurantId(null);
                            showToast("Restaurante eliminado");
                          }
                        }}
                        className="tap px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar Comercio</span>
                      </button>
                    </div>
                  </div>

                  {/* ========================================================== */}
                  {/* EDITOR VISUAL DEL RESTAURANTE (COMO SE VE EN LA APP CLIENTE) */}
                  {/* ========================================================== */}
                  <div className="bg-slate-100/70 border border-slate-200 rounded-[32px] p-3 sm:p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between px-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Store className="w-5 h-5 text-emerald-600" />
                        <h4 className="text-sm font-black text-slate-900">
                          Diseño y Configuración de la Vista del Restaurante
                        </h4>
                      </div>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Editor en Vivo
                      </span>
                    </div>

                    {/* Portada grande con imagen de fondo */}
                    <div className="relative h-56 rounded-3xl overflow-hidden shadow-md bg-slate-900 border border-slate-200">
                      <img
                        src={cleanImg(restaurantForm.image_url || selectedRestaurant.image_url)}
                        alt={restaurantForm.name || "Portada"}
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG; }}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-black/30 to-transparent" />

                      {/* Botón flotante para cambiar foto */}
                      <div className="absolute top-3 right-3 flex items-center gap-2">
                        <div className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-amber-400 text-xs font-black flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{restaurantForm.rating ?? selectedRestaurant.rating}</span>
                        </div>
                      </div>

                      {/* Presets rápidos de fotos sobre la imagen */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <span className="text-[10px] font-black text-white/90 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg shrink-0">
                          Cambiar Foto:
                        </span>
                        {RESTAURANT_PHOTO_PRESETS.map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => setRestaurantForm((prev) => ({ ...prev, image_url: p.url }))}
                            className={`text-[10px] px-2.5 py-1 rounded-lg font-bold shrink-0 cursor-pointer shadow-xs transition-all ${
                              (restaurantForm.image_url || selectedRestaurant.image_url) === p.url
                                ? "bg-emerald-500 text-white"
                                : "bg-white/90 text-slate-800 hover:bg-white"
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* TARJETA BLANCA SUPERPUESTA (IDÉNTICA A LA VISTA DEL CLIENTE) */}
                    <div className="-mt-12 mx-2 sm:mx-6 relative z-20 rounded-3xl p-5 sm:p-6 bg-white border border-slate-200 shadow-xl space-y-4">
                      {/* Nombre y Especialidad editables */}
                      <div className="space-y-2">
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                            Nombre del Restaurante
                          </label>
                          <input
                            type="text"
                            value={restaurantForm.name ?? ""}
                            onChange={(e) => setRestaurantForm((prev) => ({ ...prev, name: e.target.value }))}
                            placeholder="Nombre del comercio"
                            className="text-xl sm:text-2xl font-black text-slate-900 w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                            Especialidad / Tipo de Comida
                          </label>
                          <input
                            type="text"
                            value={restaurantForm.kind ?? ""}
                            onChange={(e) => setRestaurantForm((prev) => ({ ...prev, kind: e.target.value }))}
                            placeholder="Ej: Típica Colombiana, Hamburguesas gourmet..."
                            className="text-xs font-semibold text-slate-600 w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Métricas clave editables: Rating, Tiempo, Costo de envío, Precio mínimo */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                        <div>
                          <label className="block text-[10px] font-extrabold text-slate-500 mb-1">
                            Calificación (Estrellas)
                          </label>
                          <div className="relative">
                            <Star className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-amber-500 fill-amber-400" />
                            <input
                              type="number"
                              step="0.1"
                              min="1"
                              max="5"
                              value={restaurantForm.rating ?? 5.0}
                              onChange={(e) => setRestaurantForm((prev) => ({ ...prev, rating: Number(e.target.value) }))}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-2 py-1.5 text-xs font-black text-slate-900 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-extrabold text-slate-500 mb-1">
                            Tiempo de Entrega
                          </label>
                          <div className="relative">
                            <Clock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={restaurantForm.delivery_time ?? "15-25"}
                              onChange={(e) => setRestaurantForm((prev) => ({ ...prev, delivery_time: e.target.value }))}
                              placeholder="Ej: 15-25 min"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-2 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-extrabold text-slate-500 mb-1">
                            Costo de Envío ($ COP)
                          </label>
                          <input
                            type="number"
                            step="500"
                            value={restaurantForm.delivery_fee ?? 0}
                            onChange={(e) => setRestaurantForm((prev) => ({ ...prev, delivery_fee: Number(e.target.value) }))}
                            placeholder="0 = Envío Gratis"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-extrabold text-slate-500 mb-1">
                            Categoría del Comercio
                          </label>
                          <select
                            value={restaurantForm.category || categories[0]?.id || "comida_rapida"}
                            onChange={(e) => setRestaurantForm((prev) => ({ ...prev, category: e.target.value as any }))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* BANNER DE PROMOCIONES Y AVISO CON SELECTOR DE COLOR */}
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] font-black text-slate-800">
                            Banner de Promoción o Aviso (Vista del Cliente)
                          </label>
                          <span className="text-[10px] text-slate-400 font-medium">
                            Aparece destacado arriba del menú
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="text"
                            value={restaurantForm.promo_text ?? ""}
                            onChange={(e) => setRestaurantForm((prev) => ({ ...prev, promo_text: e.target.value }))}
                            placeholder="Ej: ¡Abierto para domicilios! o 20% DCTO en combos"
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                          />

                          {/* Paleta de colores */}
                          <div className="flex items-center gap-1.5 p-1 bg-slate-50 border border-slate-200 rounded-xl shrink-0">
                            <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
                            {BANNER_TAG_COLORS.slice(0, 6).map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => setRestaurantForm((prev) => ({ ...prev, accent_color: c.hex }))}
                                className={`w-6 h-6 rounded-lg transition-transform cursor-pointer ${
                                  (restaurantForm.accent_color || "#10B981") === c.hex
                                    ? "scale-115 ring-2 ring-slate-900"
                                    : "opacity-80 hover:opacity-100"
                                }`}
                                style={{ backgroundColor: c.hex }}
                                title={c.label}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Vista previa en vivo del banner */}
                        <div
                          className="p-3 rounded-2xl flex items-center justify-between gap-3 text-xs font-black shadow-xs transition-all"
                          style={{
                            backgroundColor: (restaurantForm.accent_color || "#10B981") + "18",
                            borderColor: (restaurantForm.accent_color || "#10B981") + "50",
                            color: restaurantForm.accent_color || "#10B981",
                            borderWidth: 1,
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Clock className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                              {restaurantForm.promo_text && restaurantForm.promo_text.trim()
                                ? restaurantForm.promo_text
                                : "¡Abierto para domicilios! Horario: Abierto ahora"}
                            </span>
                          </div>
                          <span
                            className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full text-slate-950 shrink-0"
                            style={{ backgroundColor: restaurantForm.accent_color || "#10B981" }}
                          >
                            Vista en App
                          </span>
                        </div>
                      </div>

                      {/* URL personalizada de foto (opcional) */}
                      <div>
                        <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                          URL Personalizada de la Foto
                        </label>
                        <input
                          type="text"
                          value={restaurantForm.image_url ?? ""}
                          onChange={(e) => setRestaurantForm((prev) => ({ ...prev, image_url: e.target.value }))}
                          placeholder="https://..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-mono focus:outline-none"
                        />
                      </div>

                      {/* Botón de Guardado */}
                      <div className="pt-2">
                        <button
                          type="button"
                          disabled={isSavingRestaurantForm}
                          onClick={handleSaveRestaurantForm}
                          className="tap w-full py-3 rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
                        >
                          <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                          <span>{isSavingRestaurantForm ? "Guardando cambios..." : "Guardar Información del Comercio"}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ========================================================== */}
                  {/* MENÚ Y ESPECIALIDADES (CARTA DE PLATOS DEL RESTAURANTE)      */}
                  {/* ========================================================== */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <h4 className="text-base font-black text-slate-900 uppercase tracking-wider">
                          Menú y Especialidades
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          {restaurantProducts.length} platos disponibles para ordenar en este comercio
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          setEditingProduct({
                            restaurant_id: selectedRestaurant.id,
                            name: "",
                            description: "",
                            price: 18000,
                            category: selectedRestaurant.category,
                            image_url: DISH_PHOTO_PRESETS[0].url,
                            is_bestseller: false,
                            is_trending: false,
                          });
                          setProductModalOpen(true);
                        }}
                        className="tap px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
                      >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Agregar Nuevo Plato a la Carta</span>
                      </button>
                    </div>

                    {/* Buscador de platos */}
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={dishSearch}
                        onChange={(e) => setDishSearch(e.target.value)}
                        placeholder="Buscar en la carta por nombre de plato..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none"
                      />
                    </div>

                    {/* Lista / Grid de Platos */}
                    {restaurantProducts.length === 0 ? (
                      <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl p-6 space-y-3">
                        <Store className="w-10 h-10 text-slate-300 mx-auto" />
                        <h5 className="text-xs font-black text-slate-700">No hay platos registrados aún</h5>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto">
                          Agrega el primer plato a la carta para que los clientes puedan pedirlo desde la app.
                        </p>
                        <button
                          onClick={() => {
                            setEditingProduct({
                              restaurant_id: selectedRestaurant.id,
                              name: "",
                              description: "",
                              price: 18000,
                              category: selectedRestaurant.category,
                              image_url: DISH_PHOTO_PRESETS[0].url,
                              is_bestseller: false,
                              is_trending: false,
                            });
                            setProductModalOpen(true);
                          }}
                          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                        >
                          + Crear Primer Plato
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {restaurantProducts.map((dish) => (
                          <div
                            key={dish.id}
                            className="rounded-2xl border border-slate-200 bg-white overflow-hidden p-3 flex flex-col justify-between group shadow-2xs hover:shadow-sm transition-all"
                          >
                            <div className="space-y-2.5">
                              {/* Foto del plato con precio flotante */}
                              <div className="relative h-32 w-full rounded-xl overflow-hidden bg-slate-100">
                                <img
                                  src={cleanImg(dish.image_url)}
                                  alt={dish.name}
                                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG; }}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/80 text-emerald-400 text-xs font-black shadow-xs">
                                  ${dish.price.toLocaleString("es-CO")}
                                </span>
                                {dish.is_bestseller && (
                                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-black shadow-xs">
                                    MÁS VENDIDO ⭐
                                  </span>
                                )}
                                {dish.is_trending && (
                                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black shadow-xs">
                                    TENDENCIA 🔥
                                  </span>
                                )}
                              </div>

                              <div>
                                <h5 className="text-xs font-black text-slate-900 leading-tight mb-1">{dish.name}</h5>
                                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{dish.description}</p>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-1.5 pt-3 border-t border-slate-100 mt-3">
                              <button
                                onClick={() => {
                                  setEditingProduct(dish);
                                  setProductModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                              >
                                Editar Plato
                              </button>
                              <button
                                onClick={async () => {
                                  if (confirm(`¿Eliminar el plato "${dish.name}" de la carta?`)) {
                                    await adminService.deleteProduct(dish.id);
                                    setProducts((prev) => prev.filter((p) => p.id !== dish.id));
                                    showToast("Plato eliminado de la carta");
                                  }
                                }}
                                className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                                title="Eliminar plato"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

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
                    tag: "",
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
                  <div className="relative h-36 w-full rounded-2xl overflow-hidden p-3.5 flex flex-col justify-between shadow-xs bg-slate-900 border border-slate-200/50 group">
                    {/* Imagen de fondo completa al 100% */}
                    <img
                      src={b.image_url}
                      alt={b.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Gradientes oscuros para contraste */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/40 to-transparent pointer-events-none" />

                    <div className="flex items-center justify-between relative z-10">
                      {b.tag && b.tag.trim() ? (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase shadow-xs tracking-wider"
                          style={{
                            backgroundColor: b.accent_color || "#10b981",
                            color: "#0f172a",
                          }}
                        >
                          {b.tag}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                          b.is_active
                            ? "bg-emerald-500/90 text-white"
                            : "bg-slate-700/90 text-slate-200"
                        }`}
                      >
                        {b.is_active ? "Activo" : "Pausado"}
                      </span>
                    </div>

                    <div className="relative z-10 text-white">
                      <h4 className="text-xs font-black leading-tight line-clamp-1 drop-shadow-sm">
                        {b.title}
                      </h4>
                      <p className="text-[10px] text-slate-200 font-medium line-clamp-1 drop-shadow-sm">
                        {b.subtitle}
                      </p>
                    </div>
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
      <AnimatePresence>
        {guildModalOpen && editingGuild && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGuildModalOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs cursor-pointer z-0"
            />
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 300, mass: 0.8 }}
              className="relative w-full max-w-md bg-white border border-slate-200 rounded-t-[32px] sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto z-10"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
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
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR BANNER (CARGA DESDE ABAJO CON FLUIDEZ)    */}
      {/* ============================================================== */}
      <AnimatePresence>
        {bannerModalOpen && editingBanner && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setBannerModalOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs cursor-pointer z-0"
            />
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{
                type: "spring",
                damping: 28,
                stiffness: 300,
                mass: 0.8,
              }}
              className="relative w-full max-w-lg bg-white border border-slate-200 rounded-t-[32px] sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto z-10"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h4 className="text-base font-black text-slate-900">
                  {editingBanner.id ? "Editar Banner" : "Nuevo Banner Promocional"}
                </h4>
                <p className="text-[11px] text-slate-500">
                  La foto ocupará el 100% del fondo. Configura la etiqueta y textos.
                </p>
              </div>
              <button
                onClick={() => setBannerModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Vista previa en tiempo real */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Vista Previa en Vivo
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Así se verá para los clientes
                </span>
              </div>
              <div className="relative h-36 w-full rounded-2xl overflow-hidden p-4 flex flex-col justify-between shadow-md bg-slate-900 border border-slate-200">
                {editingBanner.image_url ? (
                  <img
                    src={editingBanner.image_url}
                    alt={editingBanner.title || "Preview"}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-slate-800 flex items-center justify-center text-slate-400 text-xs">
                    Sin imagen cargada
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />

                <div className="flex items-center justify-between relative z-10">
                  {editingBanner.tag && editingBanner.tag.trim() ? (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase shadow-xs transition-colors duration-200 tracking-wider"
                      style={{
                        backgroundColor: editingBanner.accent_color || "#10B981",
                        color: "#0f172a",
                      }}
                    >
                      {editingBanner.tag}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-black/60 text-white/90 backdrop-blur-xs">
                    {editingBanner.is_active ? "Activo" : "Pausado"}
                  </span>
                </div>

                <div className="relative z-10 text-white">
                  <h4 className="text-sm font-black leading-tight drop-shadow-sm line-clamp-1">
                    {editingBanner.title || "Título del banner aquí..."}
                  </h4>
                  <p className="text-[11px] text-slate-200 font-medium mt-0.5 line-clamp-1 drop-shadow-sm">
                    {editingBanner.subtitle || "Descripción o subtítulo complementario..."}
                  </p>
                </div>
              </div>
            </div>

            {/* SECCIÓN CARGA DE IMAGEN */}
            <div className="space-y-1.5 pt-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Foto del Banner (Galería / Archivos)
              </label>

              <input
                type="file"
                ref={bannerFileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleBannerFileUpload}
              />

              <button
                type="button"
                onClick={() => bannerFileInputRef.current?.click()}
                disabled={isUploadingBannerImg}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 hover:bg-black text-white rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>
                  {isUploadingBannerImg ? "Procesando imagen..." : "Cargar imagen desde tu dispositivo"}
                </span>
              </button>
              <p className="text-[10px] text-slate-500">
                Toca para subir una foto desde tu galería o cámara. Ocupará todo el fondo del banner.
              </p>
            </div>

            {/* SECCIÓN TÍTULOS */}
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
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Subtítulo / Descripción
                </label>
                <input
                  type="text"
                  value={editingBanner.subtitle || ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Ej: Válido los jueves después de las 6:00 PM"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            {/* SECCIÓN ETIQUETA Y SELECTOR DE COLOR DIRECTO (SIN CÍRCULO CROMÁTICO) */}
            <div className="space-y-2.5 pt-1 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Texto de la Etiqueta (Tag)
                </label>
                <input
                  type="text"
                  value={editingBanner.tag ?? ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, tag: e.target.value }))
                  }
                  placeholder="Ej: 2X1, NUEVO, DESCUENTO (o déjalo vacío)..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none uppercase font-bold tracking-wider"
                />
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {["DESTACADO", "PROMO", "NUEVO", "2X1", "DESCUENTO", "EXCLUSIVO"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditingBanner((prev) => ({ ...prev, tag: t }))}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                        editingBanner.tag?.toUpperCase() === t
                          ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  {editingBanner.tag && (
                    <button
                      type="button"
                      onClick={() => setEditingBanner((prev) => ({ ...prev, tag: "" }))}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                    >
                      ✕ Quitar etiqueta
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Color de la Etiqueta (Selecciona directamente el color que irá encima):
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {BANNER_TAG_COLORS.map((c) => {
                    const isSelected =
                      (editingBanner.accent_color || "").toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() =>
                          setEditingBanner((prev) => ({ ...prev, accent_color: c.hex }))
                        }
                        title={c.label}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                          isSelected
                            ? "ring-3 ring-slate-900 ring-offset-2 scale-110"
                            : "hover:scale-105 opacity-90 hover:opacity-100 border border-slate-200"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {isSelected && (
                          <Check
                            className={`w-4 h-4 stroke-[3] ${
                              c.hex === "#FFFFFF" || c.hex === "#F59E0B"
                                ? "text-slate-900"
                                : "text-white"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SECCIÓN ESTADO */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-700">Estado del banner</span>
              <button
                type="button"
                onClick={() =>
                  setEditingBanner((prev) => ({ ...prev, is_active: !prev?.is_active }))
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                  editingBanner.is_active
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : "bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                {editingBanner.is_active ? "✓ Activo en carrusel" : "Pausado"}
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setBannerModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl cursor-pointer hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editingBanner.title) {
                    alert("Ingresa un título para el banner");
                    return;
                  }
                  if (!editingBanner.title) {
                    showToast("⚠️ Ingresa un título para el banner");
                    return;
                  }
                  try {
                    const saved = await adminService.saveBanner(editingBanner);
                    setBanners((prev) => {
                      const idx = prev.findIndex((b) => b.id === saved.id);
                      if (idx !== -1) {
                        const updated = [...prev];
                        updated[idx] = saved;
                        return updated;
                      }
                      return [saved, ...prev];
                    });
                    setBannerModalOpen(false);
                    setSavedBannerSuccess(saved);
                    showToast("✅ ¡Banner guardado exitosamente en el sistema!");
                  } catch (e) {
                    showToast("❌ Error al guardar el banner");
                  }
                }}
                className="px-5 py-2.5 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black cursor-pointer shadow-sm"
              >
                Guardar Banner
              </button>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* MODAL DE ÉXITO AL CREAR BANNER (SLIDE DESDE ABAJO)             */}
      {/* ============================================================== */}
      <AnimatePresence>
        {savedBannerSuccess && (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSavedBannerSuccess(null)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs cursor-pointer z-0"
            />
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="relative w-full max-w-sm bg-white rounded-t-[32px] sm:rounded-3xl p-6 text-center space-y-4 shadow-2xl z-10 mx-auto"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-2 mb-2" />
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center shadow-soft">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  ¡Banner Publicado con Éxito!
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  El banner promocional <strong>"{savedBannerSuccess.title}"</strong> ya fue guardado en Supabase y ya se muestra en el carrusel de <strong>Comidas</strong>.
                </p>
              </div>

              {/* Vista previa miniatura */}
              <div className="relative h-24 w-full rounded-2xl overflow-hidden shadow-xs border border-slate-200">
                <img
                  src={savedBannerSuccess.image_url}
                  alt={savedBannerSuccess.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-2 left-3 right-3 text-left">
                  {savedBannerSuccess.tag && savedBannerSuccess.tag.trim() ? (
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-slate-900"
                      style={{ backgroundColor: savedBannerSuccess.accent_color || "#10B981" }}
                    >
                      {savedBannerSuccess.tag}
                    </span>
                  ) : null}
                  <p className="text-xs font-black text-white truncate mt-0.5">
                    {savedBannerSuccess.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSavedBannerSuccess(null)}
                className="w-full py-3 bg-slate-900 hover:bg-black text-white font-black text-xs rounded-xl shadow-md cursor-pointer transition-colors"
              >
                Aceptar y Continuar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR RESTAURANTE (OPTIMIZADO GPU SIN LAG)       */}
      {/* ============================================================== */}
      <AnimatePresence>
        {restaurantModalOpen && editingRestaurant && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setRestaurantModalOpen(false)}
              className="fixed inset-0 bg-slate-950/70 cursor-pointer z-0"
            />
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.98 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              style={{ willChange: "transform, opacity", transform: "translateZ(0)" }}
              className="relative w-full max-w-md bg-white border border-slate-200 rounded-t-[32px] sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto z-10 transform-gpu"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-base font-black text-slate-900">
                  {editingRestaurant.id ? "Editar Comercio" : "Agregar Nuevo Comercio"}
                </h4>
                <button
                  onClick={() => setRestaurantModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer p-1"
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
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Categoría
                      </label>
                      <button
                        type="button"
                        onClick={() => setCategoryModalOpen(true)}
                        className="text-[10px] text-emerald-600 font-bold hover:underline cursor-pointer"
                      >
                        + Nueva
                      </button>
                    </div>
                    <select
                      value={editingRestaurant.category || categories[0]?.id || "comida_rapida"}
                      onChange={(e) =>
                        setEditingRestaurant((prev) => ({
                          ...prev,
                          category: e.target.value as any,
                        }))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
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
                    URL de la Foto / Fachada (o elige un preset)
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
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none font-mono mb-2"
                  />

                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {RESTAURANT_PHOTO_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          setEditingRestaurant((prev) => ({ ...prev, image_url: p.url }))
                        }
                        className={"text-[10px] p-1.5 rounded-lg border text-center truncate cursor-pointer " + (
                          editingRestaurant.image_url === p.url
                            ? "border-emerald-500 bg-emerald-50 font-bold text-emerald-700"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                        )}
                        title={p.label}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {editingRestaurant.image_url && (
                    <div className="relative h-24 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={cleanImg(editingRestaurant.image_url)}
                        alt="Vista previa"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG; }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div>
                  {editingRestaurant.id && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (confirm(`¿Eliminar definitivamente el comercio "${editingRestaurant.name}"?`)) {
                          await adminService.deleteRestaurant(editingRestaurant.id!);
                          setRestaurants((prev) => prev.filter((item) => item.id !== editingRestaurant.id));
                          if (selectedRestaurantId === editingRestaurant.id) setSelectedRestaurantId(null);
                          setRestaurantModalOpen(false);
                          showToast("Restaurante eliminado");
                        }
                      }}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-extrabold text-xs rounded-xl cursor-pointer transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar Comercio</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRestaurantModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl cursor-pointer hover:bg-slate-200"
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
                    className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black cursor-pointer shadow-sm"
                  >
                    Guardar Restaurante
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR PROMOCIÓN                                 */}
      {/* ============================================================== */}
      <AnimatePresence>
        {promoModalOpen && editingPromo && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPromoModalOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs cursor-pointer z-0"
            />
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 300, mass: 0.8 }}
              className="relative w-full max-w-md bg-white border border-slate-200 rounded-t-[32px] sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto z-10"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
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
                className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black cursor-pointer shadow-sm"
              >
                Guardar Tiquete
              </button>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* ============================================================== */}
      {/* MODAL CREAR / EDITAR PLATO DE LA CARTA                        */}
      {/* ============================================================== */}
      <AnimatePresence>
        {productModalOpen && editingProduct && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductModalOpen(false)}
              className="fixed inset-0 bg-slate-950/70 cursor-pointer z-0"
            />
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 300, mass: 0.8 }}
              className="relative w-full max-w-md bg-white border border-slate-200 rounded-t-[32px] sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto z-10"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-base font-black text-slate-900">
                  {editingProduct.id ? "Editar Plato del Menú" : "Agregar Nuevo Plato"}
                </h4>
                <button
                  onClick={() => setProductModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nombre del Plato
                  </label>
                  <input
                    type="text"
                    value={editingProduct.name || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Ej: Hamburguesa Especial de la Casa"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Descripción / Ingredientes
                  </label>
                  <textarea
                    rows={2}
                    value={editingProduct.description || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Ej: 200g de carne angus, queso cheddar, tocineta ahumada..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Precio ($ COP)
                    </label>
                    <input
                      type="number"
                      value={editingProduct.price || 0}
                      onChange={(e) =>
                        setEditingProduct((prev) => ({
                          ...prev,
                          price: Number(e.target.value),
                        }))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Categoría
                    </label>
                    <select
                      value={editingProduct.category || categories[0]?.id || "comida_rapida"}
                      onChange={(e) =>
                        setEditingProduct((prev) => ({ ...prev, category: e.target.value as any }))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Foto del Plato (URL o Selecciona preset)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.image_url || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({ ...prev, image_url: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none font-mono mb-2"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {DISH_PHOTO_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          setEditingProduct((prev) => ({ ...prev, image_url: p.url }))
                        }
                        className={"text-[10px] p-1.5 rounded-lg border text-center truncate cursor-pointer " + (
                          editingProduct.image_url === p.url
                            ? "border-emerald-500 bg-emerald-50 font-bold text-emerald-700"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                        )}
                        title={p.label}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingProduct.is_bestseller ?? false}
                      onChange={(e) =>
                        setEditingProduct((prev) => ({
                          ...prev,
                          is_bestseller: e.target.checked,
                        }))
                      }
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <span>Más Vendido ⭐</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingProduct.is_trending ?? false}
                      onChange={(e) =>
                        setEditingProduct((prev) => ({
                          ...prev,
                          is_trending: e.target.checked,
                        }))
                      }
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <span>Tendencia 🔥</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl cursor-pointer hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  onClick={async () => {
                    if (!editingProduct.name || !editingProduct.restaurant_id) {
                      alert("Completa el nombre del plato");
                      return;
                    }
                    const saved = await adminService.saveProduct(editingProduct);
                    setProducts((prev) => {
                      const idx = prev.findIndex((p) => p.id === saved.id);
                      if (idx !== -1) {
                        const updated = [...prev];
                        updated[idx] = saved;
                        return updated;
                      }
                      return [...prev, saved];
                    });
                    setProductModalOpen(false);
                    showToast("Plato guardado en la carta");
                  }}
                  className="px-4 py-2 bg-slate-900 text-white font-black text-xs rounded-xl hover:bg-black cursor-pointer shadow-sm"
                >
                  Guardar Plato
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* ============================================================== */}
      {/* MODAL GESTIONAR / ELIMINAR CATEGORÍAS DE RESTAURANTES          */}
      {/* ============================================================== */}
      <AnimatePresence>
        {categoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setCategoryModalOpen(false)}
              className="fixed inset-0 bg-slate-950/70 cursor-pointer z-0"
            />
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.98 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              style={{ willChange: "transform, opacity", transform: "translateZ(0)" }}
              className="relative w-full max-w-md bg-white border border-slate-200 rounded-t-[32px] sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto z-10 transform-gpu"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-slate-900">Categorías de Restaurantes</h4>
                    <p className="text-[11px] text-slate-500">Crea o elimina categorías del catálogo</p>
                  </div>
                </div>
                <button
                  onClick={() => setCategoryModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Formulario Crear Nueva Categoría */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  Nueva Categoría
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && newCategoryName.trim() && !isSavingCategory) {
                        e.preventDefault();
                        setIsSavingCategory(true);
                        const updated = await adminService.addCategory(newCategoryName);
                        setCategories(updated);
                        setNewCategoryName("");
                        setIsSavingCategory(false);
                        showToast("Categoría agregada");
                      }
                    }}
                    placeholder="Ej: Parrilla & Asados, Pizzería, Mexicana..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!newCategoryName.trim() || isSavingCategory}
                    onClick={async () => {
                      if (!newCategoryName.trim()) return;
                      setIsSavingCategory(true);
                      const updated = await adminService.addCategory(newCategoryName);
                      setCategories(updated);
                      setNewCategoryName("");
                      setIsSavingCategory(false);
                      showToast("Categoría agregada");
                    }}
                    className="tap px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isSavingCategory ? "..." : "Agregar"}</span>
                  </button>
                </div>
              </div>

              {/* Lista de Categorías con opción de Eliminar */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Categorías Activas ({categories.length})
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm("¿Restablecer las categorías a las predeterminadas?")) {
                        const reset = await adminService.resetDefaultCategories();
                        setCategories(reset);
                        showToast("Categorías restablecidas");
                      }
                    }}
                    className="text-[10px] text-slate-400 hover:text-slate-600 hover:underline cursor-pointer"
                  >
                    Restablecer
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto no-scrollbar pr-1">
                  {categories.map((c) => {
                    const count = restaurants.filter((r) => r.category === c.id).length;

                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{c.label}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({c.id})</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                            {count} {count === 1 ? "comercio" : "comercios"}
                          </span>
                        </div>

                        {/* Botón Eliminar Categoría */}
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm(`¿Eliminar la categoría "${c.label}"?`)) {
                              const updated = await adminService.deleteCategory(c.id);
                              setCategories(updated);
                              if (restaurantCategoryFilter === c.id) {
                                setRestaurantCategoryFilter("all");
                              }
                              showToast(`Categoría "${c.label}" eliminada`);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer transition-colors"
                          title="Eliminar categoría"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="px-4 py-2 bg-slate-900 text-white font-extrabold text-xs rounded-xl hover:bg-black cursor-pointer shadow-xs"
                >
                  Listo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* BARRA DE NAVEGACIÓN INFERIOR PARA TELÉFONOS (MÓVILES / CAPACITOR) */}
      {/* ============================================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 px-2 pt-2 pb-[max(env(safe-area-inset-bottom,8px),8px)] shadow-[0_-8px_24px_rgba(0,0,0,0.06)] flex items-center justify-around">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`tap flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === "overview" ? "text-emerald-600 font-extrabold" : "text-slate-400 font-medium hover:text-slate-600"
          }`}
        >
          <LayoutDashboard className={`w-5 h-5 ${activeTab === "overview" ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">Inicio</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          className={`tap flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === "modules" ? "text-emerald-600 font-extrabold" : "text-slate-400 font-medium hover:text-slate-600"
          }`}
        >
          <Sliders className={`w-5 h-5 ${activeTab === "modules" ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">Módulos</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("restaurants")}
          className={`tap flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === "restaurants" ? "text-emerald-600 font-extrabold" : "text-slate-400 font-medium hover:text-slate-600"
          }`}
        >
          <UtensilsCrossed className={`w-5 h-5 ${activeTab === "restaurants" ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">Comidas</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("guilds")}
          className={`tap flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === "guilds" ? "text-emerald-600 font-extrabold" : "text-slate-400 font-medium hover:text-slate-600"
          }`}
        >
          <Award className={`w-5 h-5 ${activeTab === "guilds" ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">Gremios</span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="tap flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl text-slate-400 font-medium hover:text-slate-600 transition-all cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px]">Más</span>
        </button>
      </nav>

    </div>
  );
};
