import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { baseUrl } from "../../lib/appConfig";
import {
  adminService,
  DEFAULT_SETTINGS,
  DEFAULT_RESTAURANT_CATEGORIES,
  DEFAULT_DELIVERY_FEE_CATEGORIES,
  getActiveDeliveryFee,
  type MediaFolder,
} from "../../lib/adminService";
import type {
  SystemSettings,
  DeliveryFeeCategory,
  Guild,
  Banner,
  AppEvent,
  Restaurant,
  Product,
  Promotion,
  Profile,
} from "../../types/database.types";
import { eventsService } from "../../lib/eventsService";
import { AdminEventsSection } from "./AdminEventsSection";
import { FullScreenModal } from "./FullScreenModal";
import logoImg from "../../assets/traigo-logo-transparent.png";
import {
  Power,
  Users,
  CarFront,
  UtensilsCrossed,
  Award,
  TicketPercent,
  Sliders,
  RefreshCw,
  LogOut,
  Plus,
  Trash2,
  Check,
  Phone,
  Image as ImageIcon,
  Star,
  Copy,
  Search,
  User,
  LayoutDashboard,
  DollarSign,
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
  Tag,
  Edit3,
  ArrowLeft,
  Store,
  KeyRound,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Mail,
  X,
  Sparkles,
} from "lucide-react";

type AdminTab =
  | "overview"
  | "modules"
  | "delivery_fees"
  | "guilds"
  | "restaurants"
  | "banners"
  | "events"
  | "promos_points"
  | "users_messages"
  | "database"
  | "settings_hub";

type AdminMetrics = Awaited<ReturnType<typeof adminService.getMetrics>>;
type DbHealthRow = Awaited<ReturnType<typeof adminService.checkTablesHealth>>[number];

const ACCENT_PALETTE = [
  { label: "Esmeralda", hex: "#10B981" },
  { label: "Esmeralda oscuro", hex: "#059669" },
  { label: "Negro", hex: "#0F172A" },
  { label: "Ámbar", hex: "#F59E0B" },
  { label: "Rojo", hex: "#EF4444" },
  { label: "Azul", hex: "#0EA5E9" },
  { label: "Blanco", hex: "#FFFFFF" },
];

const FALLBACK_FOOD_IMG =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=70";

const cleanImg = (url: string | null | undefined): string => {
  if (!url) return FALLBACK_FOOD_IMG;
  const cleaned = url.replace(/[\r\n\s]+/g, "");
  return cleaned || FALLBACK_FOOD_IMG;
};

const RESTAURANTS_PER_PAGE = 12;

const INPUT_CLASS =
  "w-full bg-slate-950/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors";

const LABEL_CLASS = "block text-xs font-semibold text-slate-300 mb-1.5";

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
      checked ? "bg-emerald-500" : "bg-slate-700"
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
        checked ? "translate-x-5" : "translate-x-1"
      }`}
    />
  </button>
);

interface AdminDashboardProps {
  onExitToMaintenance?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onExitToMaintenance,
}) => {
  const { user, profile, signOut, updateProfile, refreshProfile } = useAuth();

  // Navegación
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [foodSubTab, setFoodSubTab] = useState<"restaurants" | "banners">("restaurants");
  const [configSubTab, setConfigSubTab] = useState<
    "modules" | "delivery_fees" | "promos_points" | "users_messages" | "database"
  >("modules");

  // Cuenta admin
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [adminFullName, setAdminFullName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [isUpdatingAccount, setIsUpdatingAccount] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Datos reales desde Supabase
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [usersList, setUsersList] = useState<Profile[]>([]);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [orderReports, setOrderReports] = useState<Awaited<ReturnType<typeof adminService.getOrderReports>>>([]);
  const [dbHealth, setDbHealth] = useState<DbHealthRow[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; label: string }>>(
    DEFAULT_RESTAURANT_CATEGORIES
  );

  // UI y filtros
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [restaurantSearch, setRestaurantSearch] = useState("");
  const [restaurantCategoryFilter, setRestaurantCategoryFilter] = useState("all");
  const [restaurantPage, setRestaurantPage] = useState(1);
  const [moduleSwitching, setModuleSwitching] = useState(false);
  const moduleSwitchTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [dishSearch, setDishSearch] = useState("");
  const [copyLinkSuccess, setCopyLinkSuccess] = useState(false);

  // Modales full-screen
  const [guildModalOpen, setGuildModalOpen] = useState(false);
  const [editingGuild, setEditingGuild] = useState<Partial<Guild> | null>(null);
  const guildFileInputRef = useRef<HTMLInputElement>(null);

  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Partial<Banner> | null>(null);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  const [restaurantModalOpen, setRestaurantModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Partial<Restaurant> | null>(null);
  const restaurantFileInputRef = useRef<HTMLInputElement>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const productFileInputRef = useRef<HTMLInputElement>(null);

  const [uploadingFolder, setUploadingFolder] = useState<MediaFolder | null>(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryLabel, setEditingCategoryLabel] = useState("");
  const [newFeeLabel, setNewFeeLabel] = useState("");
  const [newFeeAmount, setNewFeeAmount] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Partial<Promotion> | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 1900);
  }, []);

  const triggerModuleSkeleton = useCallback(() => {
    setModuleSwitching(true);
    if (moduleSwitchTimerRef.current) window.clearTimeout(moduleSwitchTimerRef.current);
    moduleSwitchTimerRef.current = window.setTimeout(() => setModuleSwitching(false), 180);
  }, []);

  const navigateTab = useCallback(
    (next: AdminTab) => {
      setActiveTab((prev) => {
        if (prev === next) return prev;
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        return next;
      });
    },
    []
  );

  useEffect(() => {
    setRestaurantPage(1);
  }, [restaurantSearch, restaurantCategoryFilter]);

  useEffect(() => {
    return () => {
      if (moduleSwitchTimerRef.current) window.clearTimeout(moduleSwitchTimerRef.current);
    };
  }, []);

  const loadAllData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [s, g, b, ev, r, p, pr, u, m, cats, health, reports] = await Promise.all([
        adminService.getSettings(),
        adminService.getGuilds(),
        adminService.getBanners(),
        eventsService.getAllEventsAdmin({ force: true }),
        adminService.getRestaurants(),
        adminService.getProducts(),
        adminService.getPromotions(),
        adminService.getUsers(),
        adminService.getMetrics(),
        adminService.getCategories(),
        adminService.checkTablesHealth(),
        adminService.getOrderReports(),
      ]);

      setSettings(s);
      setGuilds(g);
      setBanners([...b].sort((a, x) => (a.sort_order || 0) - (x.sort_order || 0)));
      setEvents(ev);
      setRestaurants(r);
      setProducts(p);
      setPromotions(pr);
      setUsersList(u);
      setMetrics(m);
      setDbHealth(health);
      setOrderReports(reports);
      if (cats) setCategories(cats);
    } catch (e) {
      console.error("Error cargando datos de administración:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();

    let metricsHealthTimer: number | null = null;
    const scheduleMetricsAndHealth = () => {
      if (metricsHealthTimer) window.clearTimeout(metricsHealthTimer);
      metricsHealthTimer = window.setTimeout(() => {
        adminService.getMetrics().then(setMetrics);
        adminService.checkTablesHealth().then(setDbHealth);
        adminService.getOrderReports().then(setOrderReports);
      }, 250);
    };

    const unsubSettings = adminService.subscribeToSettings((next) => {
      setSettings(next);
      if (Array.isArray(next.restaurant_categories) && next.restaurant_categories.length > 0) {
        setCategories(next.restaurant_categories);
      }
    });

    const unsubRealtime = adminService.subscribeToAdminRealtime((table) => {
      switch (table) {
        case "restaurants":
          adminService.getRestaurants().then(setRestaurants);
          scheduleMetricsAndHealth();
          break;
        case "products":
        case "product_ratings":
        case "product_likes":
          adminService.getProducts().then(setProducts);
          scheduleMetricsAndHealth();
          break;
        case "banners":
          adminService
            .getBanners()
            .then((b) =>
              setBanners([...b].sort((a, x) => (a.sort_order || 0) - (x.sort_order || 0)))
            );
          scheduleMetricsAndHealth();
          break;
        case "guilds":
          adminService.getGuilds().then(setGuilds);
          scheduleMetricsAndHealth();
          break;
        case "promotions":
          adminService.getPromotions().then(setPromotions);
          scheduleMetricsAndHealth();
          break;
        case "profiles":
          adminService.getUsers().then(setUsersList);
          scheduleMetricsAndHealth();
          break;
        case "system_settings":
          adminService.getSettings(true).then(setSettings);
          adminService.getCategories().then((cats) => {
            if (cats) setCategories(cats);
          });
          scheduleMetricsAndHealth();
          break;
        case "orders":
          adminService.getProducts().then(setProducts);
          scheduleMetricsAndHealth();
          break;
        case "messages":
        case "chat_messages":
          scheduleMetricsAndHealth();
          break;
      }
    });

    return () => {
      unsubSettings();
      unsubRealtime();
      if (metricsHealthTimer) window.clearTimeout(metricsHealthTimer);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [loadAllData]);

  const handleToggleSetting = async (key: keyof SystemSettings, val: any) => {
    try {
      const updated = await adminService.updateSettings({ [key]: val });
      setSettings(updated);
      showToast("Guardado");
    } catch {
      showToast("Error al guardar");
    }
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: MediaFolder,
    onUploaded: (publicUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingFolder(folder);
    try {
      const { url, sizeKb } = await adminService.uploadMediaImage(file, folder);
      onUploaded(url);
      showToast(`Imagen guardada (${sizeKb} KB)`);
    } catch (err: any) {
      showToast(err?.message || "No se pudo subir la imagen");
    } finally {
      setUploadingFolder(null);
    }
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = await adminService.reorderBanners(next);
    setBanners(reordered);
    showToast("Orden actualizado");
  };

  const currentConfigTab =
    activeTab === "settings_hub"
      ? configSubTab
      : activeTab === "modules" ||
        activeTab === "delivery_fees" ||
        activeTab === "promos_points" ||
        activeTab === "users_messages" ||
        activeTab === "database"
      ? activeTab
      : null;

  const isConfigArea = currentConfigTab !== null;
  const isFoodArea = activeTab === "restaurants" || activeTab === "banners";

  const selectedRestaurant = restaurants.find((r) => r.id === selectedRestaurantId) || null;
  const filteredRestaurants = restaurants.filter((r) => {
    const q = restaurantSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      (r.kind || "").toLowerCase().includes(q);
    const matchesCat =
      restaurantCategoryFilter === "all" || r.category === restaurantCategoryFilter;
    return matchesSearch && matchesCat;
  });

  const totalRestaurantPages = Math.max(
    1,
    Math.ceil(filteredRestaurants.length / RESTAURANTS_PER_PAGE)
  );
  const safeRestaurantPage = Math.min(restaurantPage, totalRestaurantPages);
  const restaurantStartIdx = (safeRestaurantPage - 1) * RESTAURANTS_PER_PAGE;
  const paginatedRestaurants = filteredRestaurants.slice(
    restaurantStartIdx,
    restaurantStartIdx + RESTAURANTS_PER_PAGE
  );
  const showSkeleton = isLoading || moduleSwitching;

  const restaurantProducts = selectedRestaurant
    ? products.filter(
        (p) =>
          p.restaurant_id === selectedRestaurant.id &&
          (!dishSearch.trim() ||
            p.name.toLowerCase().includes(dishSearch.trim().toLowerCase()))
      )
    : [];

  const registrationUrl = baseUrl("/?registro_comercio=1");
  const isRegActive = settings.restaurant_registration_enabled !== false;
  const healthyTables = dbHealth.filter((t) => t.isFunctional).length;

  const openEditRestaurant = (r: Restaurant) => {
    setEditingRestaurant({ ...r });
    setRestaurantModalOpen(true);
  };

  const openNewRestaurant = () => {
    setEditingRestaurant({
      name: "",
      kind: "",
      category: categories[0]?.id || "comida_rapida",
      rating: 0,
      delivery_time: "25-35",
      delivery_fee: 0,
      min_price: 0,
      image_url: "",
      promo_text: "",
      is_featured: false,
      accent_color: "#10B981",
    });
    setRestaurantModalOpen(true);
  };

  return (
    <div
      ref={scrollContainerRef}
      className="fixed inset-0 w-full h-full overflow-y-auto overflow-x-hidden bg-slate-950 text-white flex flex-col font-sans antialiased touch-pan-y overscroll-contain"
    >
      {/* ============================================================== */}
      {/* HEADER MINIMALISTA                                             */}
      {/* ============================================================== */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 pt-[max(env(safe-area-inset-top,12px),12px)] pb-2.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between w-full h-9">
          <div className="w-9" aria-hidden="true" />
          <img
            src={logoImg}
            alt="Traigo"
            className="h-7 w-auto object-contain"
          />
          <button
            type="button"
            onClick={() => {
              setAdminFullName(profile?.full_name || "");
              setAdminEmail(user?.email || profile?.email || "");
              setNewAdminPassword("");
              setProfileModalOpen(true);
            }}
            className="tap h-9 w-9 rounded-full bg-slate-800 hover:bg-slate-800 text-slate-200 grid place-items-center transition-colors cursor-pointer"
            aria-label="Cuenta de administrador"
          >
            <User className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* TOAST MINIMALISTA CLARO Y DISCRETO */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="fixed top-[calc(max(env(safe-area-inset-top,12px),12px)+52px)] left-1/2 -translate-x-1/2 z-[10001] pointer-events-none"
          >
            <div className="bg-slate-900/95 backdrop-blur-md text-slate-100 border border-slate-800 shadow-md shadow-slate-900/5 text-[11px] font-medium px-3 py-1.5 rounded-full flex items-center gap-2 whitespace-nowrap max-w-[calc(100vw-32px)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="truncate">{toastMessage}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DIÁLOGO DE CONFIRMACIÓN MINIMALISTA CLARO */}
      <AnimatePresence>
        {confirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => !isConfirming && setConfirmDialog(null)}
            className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-5"
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[300px] bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl shadow-slate-900/10 space-y-4"
            >
              <p className="text-xs font-semibold text-white leading-relaxed">
                {confirmDialog.title}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={() => setConfirmDialog(null)}
                  className="tap px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={async () => {
                    setIsConfirming(true);
                    try {
                      await confirmDialog.onConfirm();
                    } finally {
                      setIsConfirming(false);
                      setConfirmDialog(null);
                    }
                  }}
                  className={`tap px-3 py-1.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    confirmDialog.destructive === false
                      ? "bg-emerald-500 hover:bg-emerald-400"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {isConfirming ? "..." : confirmDialog.confirmLabel || "Eliminar"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* CONTENIDO PRINCIPAL                                            */}
      {/* ============================================================== */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-5 pt-4 pb-28 space-y-4">
        {/* SUB-TABS UNIFORMES DE CONFIGURACIÓN */}
        {isConfigArea && (
          <div className="grid grid-cols-5 p-1 bg-slate-900 rounded-xl gap-1">
            {[
              { id: "modules" as const, label: "Módulos" },
              { id: "delivery_fees" as const, label: "Tarifas" },
              { id: "promos_points" as const, label: "Tiquetes" },
              { id: "users_messages" as const, label: "Personas" },
              { id: "database" as const, label: "Datos" },
            ].map((sub) => {
              const selected = currentConfigTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    if (currentConfigTab !== sub.id) {
                      setConfigSubTab(sub.id);
                      setActiveTab("settings_hub");
                      triggerModuleSkeleton();
                    }
                  }}
                  className={`tap py-2 px-2 rounded-lg text-xs font-semibold truncate transition-all cursor-pointer ${
                    selected
                      ? "bg-slate-900 text-white shadow-2xs"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}

        {/* ============================================================ */}
        {/* VISTA 1: INICIO                                              */}
        {/* ============================================================ */}
        {activeTab === "overview" && (
          showSkeleton && !metrics ? (
            <div className="space-y-3.5 animate-pulse" aria-busy="true" aria-label="Cargando inicio">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-3 w-20 bg-slate-800 rounded" />
                      <div className="h-4 w-4 bg-slate-800 rounded" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-6 w-24 bg-slate-800 rounded-md" />
                      <div className="h-2.5 w-16 bg-slate-800 rounded" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 h-48 rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between">
                  <div className="h-3.5 w-36 bg-slate-800 rounded" />
                  <div className="flex items-end gap-3 h-24">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <div key={i} className="flex-1 bg-slate-800 rounded-t-sm" style={{ height: `${30 + ((i * 19) % 60)}%` }} />
                    ))}
                  </div>
                </div>
                <div className="h-48 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                  <div className="h-3.5 w-24 bg-slate-800 rounded" />
                  <div className="h-2 w-full bg-slate-800 rounded-full" />
                  <div className="space-y-2 pt-2">
                    <div className="h-3 w-full bg-slate-800 rounded" />
                    <div className="h-3 w-5/6 bg-slate-800 rounded" />
                    <div className="h-3 w-4/6 bg-slate-800 rounded" />
                  </div>
                </div>
              </div>
            </div>
          ) : moduleSwitching ? (
            <div className="space-y-3.5 animate-pulse" aria-busy="true">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-3">
                    <div className="h-3 w-20 bg-slate-800 rounded" />
                    <div className="h-6 w-24 bg-slate-800 rounded" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 h-48 rounded-2xl bg-slate-900 border border-slate-800" />
                <div className="h-48 rounded-2xl bg-slate-900 border border-slate-800" />
              </div>
            </div>
          ) : (
          <div className="space-y-3.5">
            {/* 4 KPIs reales de Supabase */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 font-medium truncate">
                    Volumen bruto
                  </span>
                  <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-bold text-white tabular-nums truncate">
                    ${(metrics?.totalGrossCop ?? 0).toLocaleString("es-CO")}
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                    {metrics?.completedOrders ?? 0} finalizados
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 font-medium truncate">
                    Motocarro
                  </span>
                  <Bike className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-bold text-white tabular-nums truncate">
                    {metrics?.totalRides ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                    {metrics?.connectedDrivers ?? 0} en línea
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 font-medium truncate">
                    Comidas
                  </span>
                  <UtensilsCrossed className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-bold text-white tabular-nums truncate">
                    {metrics?.totalOrders ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                    {restaurants.length} locales
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 font-medium truncate">
                    Usuarios
                  </span>
                  <Users className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-bold text-white tabular-nums truncate">
                    {metrics?.totalUsers ?? usersList.length}
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                    {metrics?.activeOrders ?? 0} activas
                  </p>
                </div>
              </div>
            </div>

            {/* Gráficas reales en colores del sistema */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2 bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-xs font-bold text-white">
                    Actividad últimos 7 días
                  </h2>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Motocarro
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Comidas
                    </span>
                  </div>
                </div>

                <div className="h-28 w-full flex items-end justify-between gap-2 pt-2 pb-1 border-b border-slate-800">
                  {(
                    metrics?.weeklyData || [
                      { day: "Lun", motos: 0, food: 0, hM: "0%", hF: "0%" },
                      { day: "Mar", motos: 0, food: 0, hM: "0%", hF: "0%" },
                      { day: "Mié", motos: 0, food: 0, hM: "0%", hF: "0%" },
                      { day: "Jue", motos: 0, food: 0, hM: "0%", hF: "0%" },
                      { day: "Vie", motos: 0, food: 0, hM: "0%", hF: "0%" },
                      { day: "Sáb", motos: 0, food: 0, hM: "0%", hF: "0%" },
                      { day: "Dom", motos: 0, food: 0, hM: "0%", hF: "0%" },
                    ]
                  ).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center h-full justify-end"
                    >
                      <div className="w-full flex items-end justify-center gap-1 h-full">
                        <div
                          style={{ height: item.hM }}
                          className="w-full max-w-[12px] bg-emerald-500 rounded-t-sm transition-all"
                        />
                        <div
                          style={{ height: item.hF }}
                          className="w-full max-w-[12px] bg-emerald-500 rounded-t-sm transition-all"
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1.5">
                        {item.day}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>Total semana</span>
                  <span className="font-semibold text-slate-100">
                    {(metrics?.weeklyData || []).reduce((s, d) => s + d.motos, 0)} viajes ·{" "}
                    {(metrics?.weeklyData || []).reduce((s, d) => s + d.food, 0)} pedidos
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold text-white">
                    Distribución
                  </h2>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Prom. ${(metrics?.avgRideCop ?? 0).toLocaleString("es-CO")}
                  </span>
                </div>

                <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-800">
                  <div
                    style={{ width: `${metrics?.distribution?.motocarroPct ?? 0}%` }}
                    className="bg-emerald-500 h-full"
                  />
                  <div
                    style={{ width: `${metrics?.distribution?.foodPct ?? 0}%` }}
                    className="bg-emerald-500 h-full"
                  />
                  <div
                    style={{ width: `${metrics?.distribution?.deliveryPct ?? 0}%` }}
                    className="bg-slate-300 h-full"
                  />
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between py-1">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Motocarro
                    </span>
                    <span className="font-semibold text-white tabular-nums">
                      {metrics?.distribution?.motocarroPct ?? 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Comidas
                    </span>
                    <span className="font-semibold text-white tabular-nums">
                      {metrics?.distribution?.foodPct ?? 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      Otros
                    </span>
                    <span className="font-semibold text-white tabular-nums">
                      {metrics?.distribution?.deliveryPct ?? 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Accesos rápidos */}
            <div className="bg-slate-900 p-3.5 rounded-2xl border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-white">Accesos</h2>
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      dbHealth.length > 0 && healthyTables === dbHealth.length
                        ? "bg-emerald-500"
                        : "bg-slate-400"
                    }`}
                  />
                  Supabase {healthyTables}/{dbHealth.length || 8}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  {
                    label: "Restaurantes",
                    icon: UtensilsCrossed,
                    onClick: () => {
                      setFoodSubTab("restaurants");
                      setActiveTab("restaurants");
                    },
                  },
                  {
                    label: "Banners",
                    icon: ImageIcon,
                    onClick: () => {
                      setFoodSubTab("banners");
                      setActiveTab("restaurants");
                    },
                  },
                  {
                    label: "Eventos",
                    icon: Sparkles,
                    onClick: () => setActiveTab("events"),
                  },
                  {
                    label: "Gremios",
                    icon: Award,
                    onClick: () => setActiveTab("guilds"),
                  },
                  {
                    label: "Módulos",
                    icon: Sliders,
                    onClick: () => {
                      setConfigSubTab("modules");
                      setActiveTab("settings_hub");
                    },
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="tap px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          )
        )}

        {/* ============================================================ */}
        {/* VISTA 2: COMIDAS (RESTAURANTES + MENÚ + BANNERS)             */}
        {/* ============================================================ */}
        {isFoodArea && (
          <div className="space-y-3.5">
            {/* Sub-tabs uniformes */}
            <div className="grid grid-cols-2 p-1 bg-slate-900 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => {
                  if (foodSubTab !== "restaurants" || activeTab === "banners") {
                    setFoodSubTab("restaurants");
                    setActiveTab("restaurants");
                    triggerModuleSkeleton();
                  }
                }}
                className={`tap py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  foodSubTab === "restaurants" && activeTab !== "banners"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span>Restaurantes ({restaurants.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (foodSubTab !== "banners") {
                    setFoodSubTab("banners");
                    setActiveTab("restaurants");
                    triggerModuleSkeleton();
                  }
                }}
                className={`tap py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  foodSubTab === "banners" || activeTab === "banners"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Banners ({banners.length})</span>
              </button>
            </div>

            {/* SUB-VISTA RESTAURANTES */}
            {foodSubTab === "restaurants" && activeTab !== "banners" && (
              <>
                {!selectedRestaurant ? (
                  <div className="space-y-3">
                    {/* Enlace de registro ultra compacto (1 fila) */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-xs font-semibold text-slate-100 truncate">
                          Enlace registro
                        </span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isRegActive ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(registrationUrl);
                            setCopyLinkSuccess(true);
                            showToast("Enlace copiado");
                            setTimeout(() => setCopyLinkSuccess(false), 1800);
                          }}
                          className="tap px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-800 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          {copyLinkSuccess ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copyLinkSuccess ? "Copiado" : "Copiar"}</span>
                        </button>

                        <ToggleSwitch
                          checked={isRegActive}
                          onChange={(next) =>
                            handleToggleSetting("restaurant_registration_enabled", next)
                          }
                          ariaLabel="Activar o desactivar enlace de registro"
                        />
                      </div>
                    </div>

                    {/* Acciones compactas + buscador */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={restaurantSearch}
                          onChange={(e) => setRestaurantSearch(e.target.value)}
                          placeholder="Buscar restaurante..."
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setCategoryModalOpen(true)}
                        className="tap h-9 px-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-950 text-slate-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                        title="Categorías"
                      >
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        <span className="hidden sm:inline">Categorías</span>
                      </button>
                      <button
                        type="button"
                        onClick={openNewRestaurant}
                        className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Nuevo</span>
                      </button>
                    </div>

                    {/* Filtro categorías */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setRestaurantCategoryFilter("all")}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          restaurantCategoryFilter === "all"
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        Todos ({restaurants.length})
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setRestaurantCategoryFilter(cat.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            restaurantCategoryFilter === cat.id
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* GRILLA 2 COLUMNAS EN MÓVIL + PAGINACIÓN */}
                    {showSkeleton ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3 animate-pulse" aria-busy="true">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <div
                            key={i}
                            className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden"
                          >
                            <div className="h-24 sm:h-28 bg-slate-900" />
                            <div className="p-2.5 space-y-2">
                              <div className="h-3.5 w-3/4 bg-slate-800 rounded" />
                              <div className="h-2.5 w-1/2 bg-slate-800 rounded" />
                              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                                <div className="h-2.5 w-12 bg-slate-800 rounded" />
                                <div className="h-5 w-12 bg-slate-800 rounded" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : filteredRestaurants.length === 0 ? (
                      <div className="py-12 text-center bg-slate-900 rounded-2xl border border-slate-800">
                        <Store className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs font-semibold text-slate-300">
                          Sin restaurantes
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                          {paginatedRestaurants.map((r) => {
                          const dishCount = products.filter(
                            (p) => p.restaurant_id === r.id
                          ).length;
                          return (
                            <div
                              key={r.id}
                              onClick={() => {
                                setDishSearch("");
                                setSelectedRestaurantId(r.id);
                              }}
                              className="group bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer transition-colors"
                            >
                              <div>
                                <div className="relative h-24 sm:h-28 w-full bg-slate-800 overflow-hidden">
                                  <img
                                    src={cleanImg(r.image_url)}
                                    alt={r.name}
                                    loading="lazy"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        FALLBACK_FOOD_IMG;
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                  {Number(r.rating) > 0 && (
                                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold flex items-center gap-0.5 tabular-nums">
                                      <Star className="w-2.5 h-2.5 fill-current" />
                                      {Number(r.rating).toFixed(1)}
                                    </span>
                                  )}
                                </div>

                                <div className="p-2.5 space-y-1">
                                  <h3 className="text-xs font-bold text-white line-clamp-1">
                                    {r.name}
                                  </h3>
                                  <p className="text-[11px] text-slate-400 line-clamp-1">
                                    {r.kind || r.category.replace("_", " ")}
                                  </p>
                                </div>
                              </div>

                              <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-800 flex items-center justify-between gap-1">
                                <span className="text-[11px] text-slate-400 tabular-nums truncate">
                                  {dishCount} platos
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditRestaurant(r);
                                    }}
                                    aria-label={`Editar ${r.name}`}
                                    className="h-7 w-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white grid place-items-center cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setConfirmDialog({
                                        title: `¿Eliminar "${r.name}" y sus platos?`,
                                        onConfirm: async () => {
                                          await adminService.deleteRestaurant(r.id);
                                          setRestaurants((prev) =>
                                            prev.filter((item) => item.id !== r.id)
                                          );
                                          showToast("Restaurante eliminado");
                                        },
                                      });
                                    }}
                                    aria-label={`Eliminar ${r.name}`}
                                    className="h-7 w-7 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 grid place-items-center cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        </div>

                        {/* PAGINACIÓN DE RESTAURANTES */}
                        {totalRestaurantPages > 1 && (
                          <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                              {restaurantStartIdx + 1}–
                              {Math.min(
                                restaurantStartIdx + RESTAURANTS_PER_PAGE,
                                filteredRestaurants.length
                              )}{" "}
                              de {filteredRestaurants.length}
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={safeRestaurantPage <= 1}
                                onClick={() => {
                                  setRestaurantPage((p) => Math.max(1, p - 1));
                                  scrollContainerRef.current?.scrollTo({
                                    top: 0,
                                    behavior: "smooth",
                                  });
                                }}
                                aria-label="Página anterior"
                                className="tap h-7 w-7 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-35 grid place-items-center cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>

                              {Array.from({ length: totalRestaurantPages }, (_, i) => i + 1)
                                .filter(
                                  (p) =>
                                    p === 1 ||
                                    p === totalRestaurantPages ||
                                    Math.abs(p - safeRestaurantPage) <= 1
                                )
                                .reduce<Array<number | "dots">>((acc, p, idx, arr) => {
                                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push("dots");
                                  acc.push(p);
                                  return acc;
                                }, [])
                                .map((item, idx) =>
                                  item === "dots" ? (
                                    <span
                                      key={`dots-${idx}`}
                                      className="px-1 text-[11px] text-slate-400"
                                    >
                                      …
                                    </span>
                                  ) : (
                                    <button
                                      key={item}
                                      type="button"
                                      onClick={() => {
                                        setRestaurantPage(item);
                                        scrollContainerRef.current?.scrollTo({
                                          top: 0,
                                          behavior: "smooth",
                                        });
                                      }}
                                      className={`tap h-7 min-w-[28px] px-1.5 rounded-lg text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                                        safeRestaurantPage === item
                                          ? "bg-emerald-500 text-slate-950"
                                          : "text-slate-300 hover:bg-slate-800"
                                      }`}
                                    >
                                      {item}
                                    </button>
                                  )
                                )}

                              <button
                                type="button"
                                disabled={safeRestaurantPage >= totalRestaurantPages}
                                onClick={() => {
                                  setRestaurantPage((p) =>
                                    Math.min(totalRestaurantPages, p + 1)
                                  );
                                  scrollContainerRef.current?.scrollTo({
                                    top: 0,
                                    behavior: "smooth",
                                  });
                                }}
                                aria-label="Página siguiente"
                                className="tap h-7 w-7 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-35 grid place-items-center cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  /* ======================================================== */
                  /* DETALLE RESTAURANTE + MENÚ (2 POR FILA EN MÓVIL)         */
                  /* ======================================================== */
                  <div className="space-y-3.5">
                    {/* Barra superior del comercio */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedRestaurantId(null)}
                          aria-label="Volver a restaurantes"
                          className="tap h-8 w-8 rounded-full bg-slate-800 hover:bg-slate-800 text-slate-200 grid place-items-center shrink-0 cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <img
                          src={cleanImg(selectedRestaurant.image_url)}
                          alt={selectedRestaurant.name}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                          }}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 bg-slate-800"
                        />
                        <div className="min-w-0">
                          <h2 className="text-sm font-bold text-white truncate">
                            {selectedRestaurant.name}
                          </h2>
                          <p className="text-[11px] text-slate-400 truncate tabular-nums">
                            {restaurantProducts.length}{" "}
                            {restaurantProducts.length === 1 ? "plato" : "platos"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditRestaurant(selectedRestaurant)}
                          className="tap h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-800 text-slate-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDialog({
                              title: `¿Eliminar "${selectedRestaurant.name}"?`,
                              onConfirm: async () => {
                                await adminService.deleteRestaurant(
                                  selectedRestaurant.id
                                );
                                setRestaurants((prev) =>
                                  prev.filter((item) => item.id !== selectedRestaurant.id)
                                );
                                setSelectedRestaurantId(null);
                                showToast("Restaurante eliminado");
                              },
                            });
                          }}
                          aria-label="Eliminar comercio"
                          className="tap h-8 w-8 rounded-lg bg-rose-500/15 hover:bg-rose-500/20 text-rose-400 grid place-items-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Barra menú: buscador + Nuevo plato */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={dishSearch}
                          onChange={(e) => setDishSearch(e.target.value)}
                          placeholder={`Buscar en menú (${restaurantProducts.length})...`}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct({
                            restaurant_id: selectedRestaurant.id,
                            name: "",
                            description: "",
                            price: 0,
                            category: selectedRestaurant.category,
                            image_url: "",
                            is_bestseller: false,
                            is_trending: false,
                          });
                          setProductModalOpen(true);
                        }}
                        className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Plato</span>
                      </button>
                    </div>

                    {/* GRILLA MENÚ: 2 POR FILA EN MÓVIL */}
                    {restaurantProducts.length === 0 ? (
                      <div className="py-12 text-center bg-slate-900 rounded-2xl border border-slate-800 space-y-2">
                        <p className="text-xs font-semibold text-slate-300">
                          Sin platos en el menú
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                        {restaurantProducts.map((dish) => (
                          <div
                            key={dish.id}
                            className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                          >
                            <div>
                              <div className="relative h-24 sm:h-28 w-full bg-slate-800 overflow-hidden">
                                <img
                                  src={cleanImg(dish.image_url)}
                                  alt={dish.name}
                                  loading="lazy"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src =
                                      FALLBACK_FOOD_IMG;
                                  }}
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[11px] font-bold tabular-nums">
                                  ${Number(dish.price).toLocaleString("es-CO")}
                                </span>
                              </div>

                              <div className="p-2.5 space-y-0.5">
                                <h3 className="text-xs font-bold text-white line-clamp-1">
                                  {dish.name}
                                </h3>
                                {dish.description && (
                                  <p className="text-[11px] text-slate-400 line-clamp-1">
                                    {dish.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-800 flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(dish);
                                  setProductModalOpen(true);
                                }}
                                aria-label={`Editar ${dish.name}`}
                                className="h-7 w-7 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white grid place-items-center cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDialog({
                                    title: `¿Eliminar "${dish.name}"?`,
                                    onConfirm: async () => {
                                      await adminService.deleteProduct(dish.id);
                                      setProducts((prev) =>
                                        prev.filter((p) => p.id !== dish.id)
                                      );
                                      showToast("Plato eliminado");
                                    },
                                  });
                                }}
                                aria-label={`Eliminar ${dish.name}`}
                                className="h-7 w-7 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 grid place-items-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* SUB-VISTA BANNERS (CARRUSEL CON ORDEN Y MODAL COMPLETO) */}
            {(foodSubTab === "banners" || activeTab === "banners") && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-white">
                    Carrusel ({banners.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBanner({
                        title: "",
                        subtitle: "",
                        tag: "",
                        image_url: FALLBACK_FOOD_IMG,
                        accent_color: "#10B981",
                        link_url: "",
                        is_active: true,
                        sort_order: banners.length + 1,
                      });
                      setBannerModalOpen(true);
                    }}
                    className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nuevo</span>
                  </button>
                </div>

                {showSkeleton ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-pulse" aria-busy="true">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-2.5 space-y-2.5">
                        <div className="h-32 w-full rounded-xl bg-slate-900" />
                        <div className="flex items-center justify-between px-1">
                          <div className="h-6 w-24 bg-slate-800 rounded-lg" />
                          <div className="h-6 w-14 bg-slate-800 rounded-lg" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : banners.length === 0 ? (
                  <div className="py-12 text-center bg-slate-900 rounded-2xl border border-slate-800">
                    <ImageIcon className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-300">
                      Sin banners registrados
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {banners.map((b, idx) => (
                      <div
                        key={b.id}
                        className="bg-slate-900 border border-slate-800 rounded-2xl p-2.5 space-y-2.5"
                      >
                        <div className="relative h-32 w-full rounded-xl overflow-hidden bg-slate-900 flex flex-col justify-between p-3">
                          <img
                            src={cleanImg(b.image_url)}
                            alt={b.title}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                FALLBACK_FOOD_IMG;
                            }}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            {b.tag?.trim() ? (
                              <span
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                                style={{
                                  backgroundColor: b.accent_color || "#10B981",
                                  color: "#0F172A",
                                }}
                              >
                                {b.tag}
                              </span>
                            ) : (
                              <span />
                            )}
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-950/70 text-white text-[10px] font-mono tabular-nums">
                              #{idx + 1}
                            </span>
                          </div>

                          <div className="relative z-10 text-white">
                            <h3 className="text-xs font-bold line-clamp-1">
                              {b.title}
                            </h3>
                            {b.subtitle && (
                              <p className="text-[11px] text-slate-200 line-clamp-1">
                                {b.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center border border-slate-800 rounded-lg overflow-hidden">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveBanner(idx, -1)}
                                aria-label="Subir orden"
                                className="h-7 w-7 grid place-items-center text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === banners.length - 1}
                                onClick={() => handleMoveBanner(idx, 1)}
                                aria-label="Bajar orden"
                                className="h-7 w-7 grid place-items-center text-slate-300 hover:bg-slate-800 disabled:opacity-30 border-l border-slate-800 cursor-pointer"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <ToggleSwitch
                              checked={b.is_active}
                              onChange={async (next) => {
                                const saved = await adminService.saveBanner({
                                  ...b,
                                  is_active: next,
                                });
                                setBanners((prev) =>
                                  prev.map((item) =>
                                    item.id === saved.id ? saved : item
                                  )
                                );
                                showToast(next ? "Banner activo" : "Banner pausado");
                              }}
                              ariaLabel={`Activar o pausar ${b.title}`}
                            />
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBanner(b);
                                setBannerModalOpen(true);
                              }}
                              aria-label={`Editar ${b.title}`}
                              className="h-8 w-8 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white grid place-items-center cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDialog({
                                  title: `¿Eliminar "${b.title}"?`,
                                  onConfirm: async () => {
                                    await adminService.deleteBanner(b.id);
                                    setBanners((prev) =>
                                      prev.filter((item) => item.id !== b.id)
                                    );
                                    showToast("Banner eliminado");
                                  },
                                });
                              }}
                              aria-label={`Eliminar ${b.title}`}
                              className="h-8 w-8 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 grid place-items-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* VISTA 2.5: EVENTOS Y ANUNCIOS                                */}
        {/* ============================================================ */}
        {activeTab === "events" && (
          <AdminEventsSection
            events={events}
            setEvents={setEvents}
            restaurants={restaurants}
            products={products}
            setProducts={setProducts}
            showSkeleton={showSkeleton}
            uploadingFolder={uploadingFolder}
            onUploadImage={handleUploadImage}
            showToast={showToast}
            onRequestConfirm={setConfirmDialog}
          />
        )}

        {/* ============================================================ */}
        {/* VISTA 3: GREMIOS                                             */}
        {/* ============================================================ */}
        {activeTab === "guilds" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                Gremios ({guilds.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingGuild({
                    code: "",
                    name: "",
                    city: "Sincelejo",
                    leader_name: "",
                    image_url: "",
                    member_count: 0,
                    rating: 0,
                    ranking_position: guilds.length + 1,
                    is_active: true,
                  });
                  setGuildModalOpen(true);
                }}
                className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo</span>
              </button>
            </div>

            {showSkeleton ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 animate-pulse" aria-busy="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-16 bg-slate-800 rounded" />
                      <div className="h-3 w-6 bg-slate-800 rounded" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-3/4 bg-slate-800 rounded" />
                        <div className="h-2.5 w-1/2 bg-slate-800 rounded" />
                      </div>
                    </div>
                    <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between">
                      <div className="h-3 w-12 bg-slate-800 rounded" />
                      <div className="h-5 w-12 bg-slate-800 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : guilds.length === 0 ? (
              <div className="py-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-xs text-slate-400">
                Sin gremios registrados
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {guilds.map((g) => (
                  <div
                    key={g.id}
                    className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 px-1.5 py-0.5 rounded-md truncate">
                          {g.code}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 shrink-0 tabular-nums">
                          #{g.ranking_position}
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              g.is_active ? "bg-emerald-500" : "bg-slate-300"
                            }`}
                          />
                        </span>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        {g.image_url ? (
                          <img
                            src={cleanImg(g.image_url)}
                            alt={g.name}
                            className="w-8 h-8 rounded-lg object-cover shrink-0 bg-slate-800"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-400 grid place-items-center shrink-0">
                            <Award className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-white line-clamp-1">
                            {g.name}
                          </h3>
                          <p className="text-[11px] text-slate-400 truncate">
                            {g.city}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-1">
                      <span className="text-[11px] text-slate-400 tabular-nums truncate flex items-center gap-1">
                        <span>{g.member_count}</span>
                        <span>·</span>
                        <Star className="w-2.5 h-2.5 text-slate-400 fill-slate-400 shrink-0" />
                        <span>{Number(g.rating).toFixed(1)}</span>
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGuild(g);
                            setGuildModalOpen(true);
                          }}
                          aria-label={`Editar ${g.name}`}
                          className="h-7 w-7 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white grid place-items-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDialog({
                              title: `¿Eliminar "${g.name}"?`,
                              onConfirm: async () => {
                                await adminService.deleteGuild(g.id);
                                setGuilds((prev) =>
                                  prev.filter((item) => item.id !== g.id)
                                );
                                showToast("Gremio eliminado");
                              },
                            });
                          }}
                          aria-label={`Eliminar ${g.name}`}
                          className="h-7 w-7 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 grid place-items-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* CONFIG 1: MÓDULOS Y ESTADO DE LA APP                         */}
        {/* ============================================================ */}
        {currentConfigTab === "modules" && (
          showSkeleton ? (
            <div className="space-y-3.5 animate-pulse" aria-busy="true">
              <div className="h-16 rounded-2xl bg-slate-900 border border-slate-800" />
              <div className="bg-slate-900 rounded-2xl border border-slate-800 divide-y divide-slate-800">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="px-3.5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-800" />
                      <div className="h-3 w-28 bg-slate-800 rounded" />
                    </div>
                    <div className="h-6 w-10 rounded-full bg-slate-800" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
          <div className="space-y-3.5">
            {/* Estado general */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      settings.app_active ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">
                      Estado del sistema
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {settings.app_active ? "En línea" : "Mantenimiento"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!settings.app_active && onExitToMaintenance && (
                    <button
                      type="button"
                      onClick={onExitToMaintenance}
                      className="tap px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Ver vista
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !settings.app_active;
                      handleToggleSetting("app_active", next);
                      if (!next && onExitToMaintenance) onExitToMaintenance();
                    }}
                    className={`tap px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                      settings.app_active
                        ? "bg-slate-900 border-rose-500/30 text-rose-400 hover:bg-rose-500/15"
                        : "bg-emerald-500 border-emerald-500 text-slate-950 hover:bg-emerald-400"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{settings.app_active ? "Pausar" : "Activar"}</span>
                  </button>
                </div>
              </div>

              {!settings.app_active && (
                <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={settings.maintenance_message}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        maintenance_message: e.target.value,
                      }))
                    }
                    placeholder="Mensaje de mantenimiento"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleSetting(
                        "maintenance_message",
                        settings.maintenance_message ||
                          "La plataforma se encuentra en mantenimiento."
                      )
                    }
                    className="tap h-9 px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              )}
            </div>

            {/* Servicios principales */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-400 px-1">
                Servicios
              </p>
              <div className="bg-slate-900 rounded-2xl border border-slate-800 divide-y divide-slate-800">
                {[
                  { key: "motocarro_module_enabled" as keyof SystemSettings, name: "Motocarros", icon: Bike },
                  { key: "food_module_enabled" as keyof SystemSettings, name: "Comidas", icon: UtensilsCrossed },
                  { key: "cars_module_enabled" as keyof SystemSettings, name: "Carros", icon: CarFront },
                  { key: "delivery_module_enabled" as keyof SystemSettings, name: "Envíos", icon: Package },
                ].map((item) => {
                  const Icon = item.icon;
                  const checked = settings[item.key] !== false;
                  return (
                    <div
                      key={item.key}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 grid place-items-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-semibold text-white truncate">
                          {item.name}
                        </span>
                      </div>
                      <ToggleSwitch
                        checked={checked}
                        onChange={(next) => handleToggleSetting(item.key, next)}
                        ariaLabel={item.name}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Módulos del menú */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-400 px-1">
                Opciones de la app
              </p>
              <div className="bg-slate-900 rounded-2xl border border-slate-800 divide-y divide-slate-800">
                {[
                  { key: "points_module_enabled" as keyof SystemSettings, name: "Puntos", icon: Award },
                  { key: "trips_module_enabled" as keyof SystemSettings, name: "Viajes", icon: History },
                  { key: "orders_module_enabled" as keyof SystemSettings, name: "Pedidos", icon: Receipt },
                  { key: "promos_module_enabled" as keyof SystemSettings, name: "Promociones", icon: TicketPercent },
                  { key: "chat_module_enabled" as keyof SystemSettings, name: "Chat y llamadas", icon: MessageSquare },
                  { key: "streak_module_enabled" as keyof SystemSettings, name: "Racha de pedidos", icon: Flame },
                  { key: "permissions_module_enabled" as keyof SystemSettings, name: "Permisos", icon: ShieldCheck },
                  { key: "support_module_enabled" as keyof SystemSettings, name: "Soporte", icon: LifeBuoy },
                  { key: "settings_module_enabled" as keyof SystemSettings, name: "Ajustes", icon: SettingsIcon },
                ].map((item) => {
                  const Icon = item.icon;
                  const checked = settings[item.key] !== false;
                  return (
                    <div
                      key={item.key}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 grid place-items-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-semibold text-white truncate">
                          {item.name}
                        </span>
                      </div>
                      <ToggleSwitch
                        checked={checked}
                        onChange={(next) => handleToggleSetting(item.key, next)}
                        ariaLabel={item.name}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Soporte WhatsApp */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 grid place-items-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-white">
                  WhatsApp soporte
                </span>
              </div>
              <div className="flex items-center gap-2 sm:w-72">
                <input
                  type="text"
                  value={settings.support_phone}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      support_phone: e.target.value,
                    }))
                  }
                  placeholder="+57 300 000 0000"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() =>
                    handleToggleSetting("support_phone", settings.support_phone)
                  }
                  className="tap h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
          )
        )}

        {/* ============================================================ */}
        {/* CONFIG 1.5: TARIFAS DE ENTREGA / ENVÍOS (TIEMPO REAL)        */}
        {/* ============================================================ */}
        {currentConfigTab === "delivery_fees" && (() => {
          const feeCategories: DeliveryFeeCategory[] =
            Array.isArray(settings.delivery_fee_categories) &&
            settings.delivery_fee_categories.length > 0
              ? settings.delivery_fee_categories
              : DEFAULT_DELIVERY_FEE_CATEGORIES;
          const activeFee = getActiveDeliveryFee(settings);

          const persistDeliveryFees = async (
            nextCategories: DeliveryFeeCategory[],
            nextActiveId: string,
            toastText = "Tarifas de envío actualizadas"
          ) => {
            try {
              const updated = await adminService.updateSettings({
                delivery_fee_categories: nextCategories,
                active_delivery_fee_id: nextActiveId,
              });
              setSettings(updated);
              showToast(toastText);
            } catch {
              showToast("Error al guardar tarifas");
            }
          };

          return (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 grid place-items-center shrink-0">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-white">
                        Tarifas de entrega / envíos
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Activa ahora:{" "}
                        <strong className="text-emerald-400">
                          {activeFee.label} ·{" "}
                          {activeFee.amount === 0
                            ? "Gratis"
                            : `$${Number(activeFee.amount).toLocaleString("es-CO")}`}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      persistDeliveryFees(
                        feeCategories,
                        activeFee.id,
                        "Tarifas guardadas en tiempo real"
                      )
                    }
                    className="tap h-8 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Guardar tarifas
                  </button>
                </div>

                {/* Lista de categorías de tarifas con selección activa en 1 toque y precio editable */}
                <div className="space-y-2">
                  {feeCategories.map((cat) => {
                    const isActive = cat.id === activeFee.id;
                    return (
                      <div
                        key={cat.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                          isActive
                            ? "bg-emerald-500/15 border-emerald-400"
                            : "bg-slate-950/70 border-slate-800"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            persistDeliveryFees(
                              feeCategories,
                              cat.id,
                              `Tarifa activa: ${cat.label}`
                            )
                          }
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border grid place-items-center shrink-0 transition-colors ${
                              isActive
                                ? "bg-emerald-500 border-emerald-500 text-white"
                                : "bg-slate-900 border-slate-700 text-transparent"
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">
                                {cat.label}
                              </span>
                              {isActive && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500 text-white shrink-0">
                                  Activa
                                </span>
                              )}
                            </div>
                            {cat.description && (
                              <p className="text-[10px] text-slate-400 truncate">
                                {cat.description}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-semibold text-slate-400">$</span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={cat.amount}
                            onChange={(e) => {
                              const nextVal = Math.max(0, Number(e.target.value) || 0);
                              const nextList = feeCategories.map((item) =>
                                item.id === cat.id ? { ...item, amount: nextVal } : item
                              );
                              setSettings((prev) => ({
                                ...prev,
                                delivery_fee_categories: nextList,
                              }));
                            }}
                            className="w-22 h-8 px-2 rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-white tabular-nums outline-none focus:border-emerald-500"
                            aria-label={`Precio de ${cat.label}`}
                          />
                          {feeCategories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextList = feeCategories.filter((item) => item.id !== cat.id);
                                const nextActive =
                                  cat.id === activeFee.id
                                    ? nextList[0].id
                                    : activeFee.id;
                                persistDeliveryFees(
                                  nextList,
                                  nextActive,
                                  `Categoría "${cat.label}" eliminada`
                                );
                              }}
                              className="tap p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                              title="Eliminar tarifa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Agregar nueva categoría de tarifa */}
                <div className="pt-2.5 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newFeeLabel}
                    onChange={(e) => setNewFeeLabel(e.target.value)}
                    placeholder="Nueva categoría (ej. Festivo, Lluvia fuerte)"
                    className={`${INPUT_CLASS} flex-1`}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={newFeeAmount}
                      onChange={(e) => setNewFeeAmount(e.target.value)}
                      placeholder="Valor ($)"
                      className={`${INPUT_CLASS} w-28 tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const label = newFeeLabel.trim();
                        if (!label) {
                          showToast("Escribe el nombre de la categoría");
                          return;
                        }
                        const amount = Math.max(0, Number(newFeeAmount) || 0);
                        const id =
                          label
                            .toLowerCase()
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, "")
                            .replace(/[^a-z0-9]+/g, "_")
                            .replace(/^_|_$/g, "") || `tarifa_${Date.now()}`;
                        const uniqueId = feeCategories.some((c) => c.id === id)
                          ? `${id}_${Date.now().toString().slice(-3)}`
                          : id;
                        const nextList: DeliveryFeeCategory[] = [
                          ...feeCategories,
                          { id: uniqueId, label, amount },
                        ];
                        setNewFeeLabel("");
                        setNewFeeAmount("");
                        persistDeliveryFees(
                          nextList,
                          uniqueId,
                          `Tarifa "${label}" creada y activada`
                        );
                      }}
                      className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ============================================================ */}
        {/* CONFIG 2: TIQUETES Y PUNTOS                                  */}
        {/* ============================================================ */}
        {currentConfigTab === "promos_points" && (
          <div className="space-y-4">
            {/* Reglas de puntos */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-white">
                  Parámetros de puntos
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    await adminService.updateSettings({
                      points_per_thousand_cop: settings.points_per_thousand_cop,
                      point_exchange_value_cop: settings.point_exchange_value_cop,
                      min_points_redemption: settings.min_points_redemption,
                    });
                    showToast("Puntos actualizados");
                  }}
                  className="tap h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Guardar
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 truncate">
                    Pts / $1.000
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
                    className={`${INPUT_CLASS} font-semibold tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 truncate">
                    Valor punto ($)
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
                    className={`${INPUT_CLASS} font-semibold tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 truncate">
                    Mínimo canje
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
                    className={`${INPUT_CLASS} font-semibold tabular-nums`}
                  />
                </div>
              </div>
            </div>

            {/* Tiquetes */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">
                  Tiquetes ({promotions.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPromo({
                      code: "",
                      title: "",
                      description: "",
                      discount_percent: 10,
                      service_type: "all",
                      is_active: true,
                    });
                    setPromoModalOpen(true);
                  }}
                  className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo</span>
                </button>
              </div>

              {showSkeleton ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 animate-pulse" aria-busy="true">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                      <div className="h-4 w-20 bg-slate-800 rounded" />
                      <div className="h-3 w-3/4 bg-slate-800 rounded" />
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                        <div className="h-3 w-10 bg-slate-800 rounded" />
                        <div className="h-5 w-12 bg-slate-800 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : promotions.length === 0 ? (
                <div className="py-10 text-center bg-slate-900 rounded-2xl border border-slate-800 text-xs text-slate-400">
                  Sin tiquetes registrados
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {promotions.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-md truncate">
                            {p.code}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {p.service_type === "all"
                              ? "Todos"
                              : p.service_type === "viajes"
                              ? "Viajes"
                              : "Comidas"}
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-white line-clamp-1">
                          {p.title}
                        </h3>
                        {p.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-2">
                            {p.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white tabular-nums">
                          {p.discount_percent
                            ? `${p.discount_percent}%`
                            : `$${(p.discount_amount || 0).toLocaleString("es-CO")}`}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPromo(p);
                              setPromoModalOpen(true);
                            }}
                            aria-label={`Editar ${p.code}`}
                            className="h-7 w-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white grid place-items-center cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDialog({
                                title: `¿Eliminar ${p.code}?`,
                                onConfirm: async () => {
                                  await adminService.deletePromotion(p.id);
                                  setPromotions((prev) =>
                                    prev.filter((item) => item.id !== p.id)
                                  );
                                  showToast("Tiquete eliminado");
                                },
                              });
                            }}
                            aria-label={`Eliminar ${p.code}`}
                            className="h-7 w-7 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 grid place-items-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* CONFIG 3: PERSONAS Y MÉTRICAS REALES                         */}
        {/* ============================================================ */}
        {currentConfigTab === "users_messages" && (
          showSkeleton ? (
            <div className="space-y-3.5 animate-pulse" aria-busy="true">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-slate-900 p-3 rounded-2xl border border-slate-800 space-y-2">
                    <div className="h-5 w-8 bg-slate-800 rounded" />
                    <div className="h-2.5 w-14 bg-slate-800 rounded" />
                  </div>
                ))}
              </div>
              <div className="bg-slate-900 rounded-2xl border border-slate-800 divide-y divide-slate-800">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-3 flex items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3 w-32 bg-slate-800 rounded" />
                      <div className="h-2.5 w-48 bg-slate-800 rounded" />
                    </div>
                    <div className="h-6 w-20 bg-slate-800 rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
          <div className="space-y-3.5">
            {metrics && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  { label: "Usuarios", value: metrics.totalUsers },
                  { label: "Clientes", value: metrics.totalClients },
                  { label: "Motocarro", value: metrics.totalDrivers },
                  { label: "Repartidores", value: metrics.totalCouriers },
                  { label: "Órdenes", value: metrics.totalAllOrders },
                  { label: "Mensajes", value: metrics.totalMessagesCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-slate-900 p-3 rounded-2xl border border-slate-800"
                  >
                    <p className="text-base font-bold text-white tabular-nums">
                      {stat.value}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Reporte de códigos de pedidos en tiempo real */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-white">
                  Reporte de Órdenes y Códigos ({orderReports.length})
                </h2>
                <span className="text-[11px] text-slate-400">Tiempo real</span>
              </div>
              {orderReports.length === 0 ? (
                <p className="p-4 text-xs text-slate-400 text-center">
                  No hay órdenes registradas aún.
                </p>
              ) : (
                <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
                  {orderReports.map((ord) => (
                    <div
                      key={ord.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            #{ord.trackingCode}
                          </span>
                          <span className="font-semibold text-slate-100 truncate">
                            {ord.pickup_address || ord.order_type}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {ord.description || "Sin descripción"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-white tabular-nums">
                          ${ord.amount.toLocaleString("es-CO")}
                        </p>
                        <span className="text-[10px] font-semibold uppercase text-slate-400">
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-white shrink-0">
                  Personas ({usersList.length})
                </h2>
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar persona..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-800">
                {usersList
                  .filter((u) => {
                    const q = searchQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (u.full_name || "").toLowerCase().includes(q) ||
                      (u.email || "").toLowerCase().includes(q) ||
                      (u.phone || "").includes(q)
                    );
                  })
                  .map((u) => (
                    <div
                      key={u.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {u.full_name || "Sin nombre"}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {[u.email, u.phone, u.vehicle_plate, u.guild_code]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                        <select
                          value={u.role}
                          onChange={async (e) => {
                            const newRole = e.target.value as Profile["role"];
                            await adminService.updateUserRole(u.id, newRole);
                            setUsersList((prev) =>
                              prev.map((item) =>
                                item.id === u.id ? { ...item, role: newRole } : item
                              )
                            );
                            showToast("Rol actualizado");
                          }}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
                        >
                          <option value="cliente">Cliente</option>
                          <option value="conductor_motocarro">Motocarro</option>
                          <option value="repartidor">Repartidor</option>
                          <option value="comercio">Comercio</option>
                          <option value="administrador">Admin</option>
                        </select>

                        <ToggleSwitch
                          checked={Boolean(u.is_available)}
                          onChange={async (next) => {
                            await adminService.toggleUserAvailability(u.id, next);
                            setUsersList((prev) =>
                              prev.map((item) =>
                                item.id === u.id
                                  ? { ...item, is_available: next }
                                  : item
                              )
                            );
                            showToast("Estado actualizado");
                          }}
                          ariaLabel={`Disponibilidad de ${u.full_name || "usuario"}`}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
          )
        )}

        {/* ============================================================ */}
        {/* CONFIG 4: BASE DE DATOS SUPABASE                             */}
        {/* ============================================================ */}
        {currentConfigTab === "database" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                Supabase ({healthyTables}/{dbHealth.length})
              </h2>
              <button
                type="button"
                onClick={async () => {
                  const health = await adminService.checkTablesHealth();
                  setDbHealth(health);
                  showToast("Verificado");
                }}
                className="tap h-8 px-3 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-950 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Verificar</span>
              </button>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 divide-y divide-slate-800">
              {showSkeleton ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="px-3.5 py-3 flex items-center justify-between gap-3 animate-pulse">
                    <div className="flex items-start gap-2.5 flex-1">
                      <div className="w-2 h-2 rounded-full bg-slate-800 mt-1.5 shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3 w-28 bg-slate-800 rounded" />
                        <div className="h-2.5 w-48 bg-slate-800 rounded" />
                      </div>
                    </div>
                    <div className="h-3 w-8 bg-slate-800 rounded" />
                  </div>
                ))
              ) : dbHealth.map((t) => (
                <div
                  key={t.table}
                  className="px-3.5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${
                        t.isFunctional ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {t.label}
                      </p>
                      <p className="text-[11px] text-slate-400 line-clamp-1">
                        {t.details}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-300 tabular-nums shrink-0">
                    {t.recordsCount !== undefined ? `${t.recordsCount}` : "Error"}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">
                  Reparar autenticación
                </p>
                <p className="text-[11px] text-slate-400">
                  Copia el script de mantenimiento para acceso y teléfonos
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const sql = `CREATE EXTENSION IF NOT EXISTS pgcrypto;
DROP INDEX IF EXISTS public.idx_profiles_phone;
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone) WHERE phone IS NOT NULL AND phone != '';
ALTER TABLE public.profiles ALTER COLUMN phone DROP NOT NULL;`;
                  navigator.clipboard.writeText(sql);
                  showToast("SQL copiado");
                }}
                className="tap h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-800 text-slate-100 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ============================================================== */}
      {/* MODAL 1 (PANTALLA COMPLETA): PERFIL DE ADMINISTRADOR           */}
      {/* ============================================================== */}
      <FullScreenModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Cuenta"
      >
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-slate-900 border border-slate-800 text-white grid place-items-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">
              {profile?.full_name || "Administrador"}
            </p>
            <p className="text-xs text-slate-400 truncate">
              {user?.email || profile?.email || "—"}
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300 shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                settings.app_active ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
            {settings.app_active ? "En línea" : "Pausa"}
          </span>
        </div>

        {/* Cambiar nombre y correo */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Mail className="w-4 h-4 text-slate-400" />
            <span>Datos de la cuenta</span>
          </div>

          <div>
            <label className={LABEL_CLASS}>Nombre</label>
            <input
              type="text"
              value={adminFullName}
              onChange={(e) => setAdminFullName(e.target.value)}
              placeholder="Nombre completo"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Correo electrónico</label>
            <input
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="correo@dominio.com"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isUpdatingAccount}
              onClick={async () => {
                const cleanName = adminFullName.trim();
                const cleanEmail = adminEmail.trim().toLowerCase();
                if (!cleanName) {
                  showToast("Ingresa un nombre");
                  return;
                }
                if (!cleanEmail || !cleanEmail.includes("@")) {
                  showToast("Ingresa un correo válido");
                  return;
                }

                setIsUpdatingAccount(true);
                try {
                  if (cleanName !== (profile?.full_name || "")) {
                    const res = await updateProfile({ full_name: cleanName });
                    if (res.error) throw new Error(res.error);
                    await supabase.auth.updateUser({
                      data: { full_name: cleanName },
                    });
                  }

                  const currentEmail = (user?.email || profile?.email || "").toLowerCase();
                  if (cleanEmail !== currentEmail) {
                    const { error: emailErr } = await supabase.auth.updateUser({
                      email: cleanEmail,
                    });
                    if (emailErr) throw emailErr;
                    if (user?.id) {
                      await supabase
                        .from("profiles")
                        .update({ email: cleanEmail })
                        .eq("id", user.id);
                    }
                  }

                  await refreshProfile();
                  showToast("Datos actualizados");
                } catch (err: any) {
                  showToast(err?.message || "No se pudo actualizar");
                } finally {
                  setIsUpdatingAccount(false);
                }
              }}
              className="tap h-9 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {isUpdatingAccount ? "Guardando..." : "Guardar datos"}
            </button>
          </div>
        </div>

        {/* Cambiar contraseña */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <KeyRound className="w-4 h-4 text-slate-400" />
            <span>Cambiar contraseña</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              placeholder="Nueva contraseña (mín. 6)"
              className={INPUT_CLASS}
            />
            <button
              type="button"
              disabled={isUpdatingPassword}
              onClick={async () => {
                if (!newAdminPassword || newAdminPassword.length < 6) {
                  showToast("Mínimo 6 caracteres");
                  return;
                }
                setIsUpdatingPassword(true);
                const { error } = await supabase.auth.updateUser({
                  password: newAdminPassword,
                });
                setIsUpdatingPassword(false);
                if (error) {
                  showToast(error.message);
                } else {
                  setNewAdminPassword("");
                  showToast("Contraseña actualizada");
                }
              }}
              className="tap h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isUpdatingPassword ? "..." : "Guardar"}
            </button>
          </div>
        </div>

        {/* Cerrar sesión */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={async () => {
              setProfileModalOpen(false);
              await signOut();
            }}
            className="w-full px-4 py-3.5 flex items-center justify-center gap-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/15 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </FullScreenModal>

      {/* ============================================================== */}
      {/* MODAL 2 (PANTALLA COMPLETA): CREAR / EDITAR GREMIO             */}
      {/* ============================================================== */}
      <FullScreenModal
        open={Boolean(guildModalOpen && editingGuild)}
        onClose={() => setGuildModalOpen(false)}
        title={editingGuild?.id ? "Editar gremio" : "Nuevo gremio"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setGuildModalOpen(false)}
              className="tap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!editingGuild?.name || !editingGuild?.code) {
                  showToast("Completa nombre y código");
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
                showToast("Gremio guardado");
              }}
              className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Guardar
            </button>
          </>
        }
      >
        {editingGuild && (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
            {/* Foto del gremio */}
            <div className="flex items-center gap-3 pb-2 border-b border-slate-800">
              {editingGuild.image_url ? (
                <img
                  src={cleanImg(editingGuild.image_url)}
                  alt={editingGuild.name || "Gremio"}
                  className="w-16 h-16 rounded-2xl object-cover bg-slate-800 border border-slate-800 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-slate-800 text-slate-400 grid place-items-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <input
                  type="file"
                  ref={guildFileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e, "guilds", (url) =>
                      setEditingGuild((prev) => (prev ? { ...prev, image_url: url } : null))
                    )
                  }
                />
                <button
                  type="button"
                  disabled={uploadingFolder === "guilds"}
                  onClick={() => guildFileInputRef.current?.click()}
                  className="tap h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingFolder === "guilds"
                      ? "Subiendo..."
                      : editingGuild.image_url
                      ? "Cambiar foto"
                      : "Subir foto"}
                  </span>
                </button>
                <p className="text-[11px] text-slate-400">
                  JPG, PNG o WebP · Optimizado automáticamente
                </p>
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Código</label>
              <input
                type="text"
                value={editingGuild.code || ""}
                onChange={(e) =>
                  setEditingGuild((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="GREMIO-SINCELEJO"
                className={`${INPUT_CLASS} font-mono font-semibold`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Nombre</label>
              <input
                type="text"
                value={editingGuild.name || ""}
                onChange={(e) =>
                  setEditingGuild((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Nombre del gremio"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Ciudad</label>
                <input
                  type="text"
                  value={editingGuild.city || ""}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({ ...prev, city: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Líder</label>
                <input
                  type="text"
                  value={editingGuild.leader_name || ""}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({
                      ...prev,
                      leader_name: e.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>Miembros</label>
                <input
                  type="number"
                  value={editingGuild.member_count ?? 0}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({
                      ...prev,
                      member_count: Number(e.target.value),
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Rating</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={editingGuild.rating ?? 0}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({
                      ...prev,
                      rating: Number(e.target.value),
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Posición</label>
                <input
                  type="number"
                  min="1"
                  value={editingGuild.ranking_position ?? 1}
                  onChange={(e) =>
                    setEditingGuild((prev) => ({
                      ...prev,
                      ranking_position: Number(e.target.value),
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs font-semibold text-slate-200">Activo</span>
              <ToggleSwitch
                checked={editingGuild.is_active ?? true}
                onChange={(next) =>
                  setEditingGuild((prev) => ({ ...prev, is_active: next }))
                }
                ariaLabel="Gremio activo"
              />
            </div>
          </div>
        )}
      </FullScreenModal>

      {/* ============================================================== */}
      {/* MODAL 3 (PANTALLA COMPLETA): CREAR / EDITAR BANNER             */}
      {/* ============================================================== */}
      <FullScreenModal
        open={Boolean(bannerModalOpen && editingBanner)}
        onClose={() => setBannerModalOpen(false)}
        title={editingBanner?.id ? "Editar banner" : "Nuevo banner"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setBannerModalOpen(false)}
              className="tap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!editingBanner?.title?.trim()) {
                  showToast("Ingresa un título");
                  return;
                }
                const saved = await adminService.saveBanner(editingBanner);
                setBanners((prev) => {
                  const next = prev.filter((b) => b.id !== saved.id);
                  next.push(saved);
                  return next.sort((a, x) => (a.sort_order || 0) - (x.sort_order || 0));
                });
                setBannerModalOpen(false);
                showToast("Banner guardado");
              }}
              className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Guardar
            </button>
          </>
        }
      >
        {editingBanner && (
          <>
            {/* Vista previa */}
            <div className="relative h-36 w-full rounded-2xl overflow-hidden bg-slate-900 p-3.5 flex flex-col justify-between">
              <img
                src={cleanImg(editingBanner.image_url)}
                alt={editingBanner.title || "Vista previa"}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
              <div className="relative z-10 flex items-center justify-between">
                {editingBanner.tag?.trim() ? (
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                    style={{
                      backgroundColor: editingBanner.accent_color || "#10B981",
                      color: "#0F172A",
                    }}
                  >
                    {editingBanner.tag}
                  </span>
                ) : (
                  <span />
                )}
              </div>
              <div className="relative z-10 text-white">
                <p className="text-sm font-bold line-clamp-1">
                  {editingBanner.title || "Título"}
                </p>
                <p className="text-xs text-slate-200 line-clamp-1">
                  {editingBanner.subtitle || "Subtítulo"}
                </p>
              </div>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
              {/* Imagen (solo subir archivo, sin URL manual) */}
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Imagen del banner</label>
                <input
                  type="file"
                  ref={bannerFileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e, "banners", (url) =>
                      setEditingBanner((prev) => (prev ? { ...prev, image_url: url } : null))
                    )
                  }
                />
                <button
                  type="button"
                  disabled={uploadingFolder === "banners"}
                  onClick={() => bannerFileInputRef.current?.click()}
                  className="tap w-full h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadingFolder === "banners"
                      ? "Optimizando y subiendo..."
                      : "Seleccionar imagen"}
                  </span>
                </button>
                <p className="text-[11px] text-slate-400">
                  Máx. 8 MB · Se optimiza y guarda en carpeta banners
                </p>
              </div>

              <div>
                <label className={LABEL_CLASS}>Título</label>
                <input
                  type="text"
                  value={editingBanner.title || ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Título del banner"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Subtítulo</label>
                <input
                  type="text"
                  value={editingBanner.subtitle || ""}
                  onChange={(e) =>
                    setEditingBanner((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Descripción breve"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Etiqueta</label>
                  <input
                    type="text"
                    value={editingBanner.tag ?? ""}
                    onChange={(e) =>
                      setEditingBanner((prev) => ({ ...prev, tag: e.target.value }))
                    }
                    placeholder="Opcional"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Orden</label>
                  <input
                    type="number"
                    min="1"
                    value={editingBanner.sort_order ?? banners.length + 1}
                    onChange={(e) =>
                      setEditingBanner((prev) => ({
                        ...prev,
                        sort_order: Number(e.target.value),
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Destino al tocar</label>
                <select
                  value={
                    editingBanner.link_url?.startsWith("restaurant:")
                      ? editingBanner.link_url
                      : ""
                  }
                  onChange={(e) =>
                    setEditingBanner((prev) => ({
                      ...prev,
                      link_url: e.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="">Automático por texto</option>
                  {restaurants.map((r) => (
                    <option key={r.id} value={`restaurant:${r.id}`}>
                      Restaurante: {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Color etiqueta</label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PALETTE.map((c) => {
                    const selected =
                      (editingBanner.accent_color || "").toLowerCase() ===
                      c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() =>
                          setEditingBanner((prev) => ({
                            ...prev,
                            accent_color: c.hex,
                          }))
                        }
                        title={c.label}
                        className={`w-7 h-7 rounded-full border border-slate-800 grid place-items-center cursor-pointer ${
                          selected ? "ring-2 ring-slate-900 ring-offset-2" : ""
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {selected && (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              c.hex === "#FFFFFF" || c.hex === "#F59E0B"
                                ? "text-white"
                                : "text-white"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-200">Activo</span>
                <ToggleSwitch
                  checked={editingBanner.is_active ?? true}
                  onChange={(next) =>
                    setEditingBanner((prev) => ({ ...prev, is_active: next }))
                  }
                  ariaLabel="Banner activo"
                />
              </div>
            </div>
          </>
        )}
      </FullScreenModal>

      {/* ============================================================== */}
      {/* MODAL 4 (PANTALLA COMPLETA): CREAR / EDITAR RESTAURANTE        */}
      {/* ============================================================== */}
      <FullScreenModal
        open={Boolean(restaurantModalOpen && editingRestaurant)}
        onClose={() => setRestaurantModalOpen(false)}
        title={editingRestaurant?.id ? "Editar restaurante" : "Nuevo restaurante"}
        headerRight={
          editingRestaurant?.id ? (
            <button
              type="button"
              onClick={() => {
                setConfirmDialog({
                  title: `¿Eliminar "${editingRestaurant.name}"?`,
                  onConfirm: async () => {
                    await adminService.deleteRestaurant(editingRestaurant.id!);
                    setRestaurants((prev) =>
                      prev.filter((item) => item.id !== editingRestaurant.id)
                    );
                    if (selectedRestaurantId === editingRestaurant.id) {
                      setSelectedRestaurantId(null);
                    }
                    setRestaurantModalOpen(false);
                    showToast("Restaurante eliminado");
                  },
                });
              }}
              aria-label="Eliminar restaurante"
              className="h-9 w-9 rounded-full bg-rose-500/15 hover:bg-rose-500/20 text-rose-400 grid place-items-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : null
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setRestaurantModalOpen(false)}
              className="tap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!editingRestaurant?.name?.trim()) {
                  showToast("Ingresa el nombre");
                  return;
                }
                const catId =
                  editingRestaurant.category || categories[0]?.id || "comida_rapida";
                const catLabel =
                  categories.find((c) => c.id === catId)?.label || catId;
                const payload: Partial<Restaurant> = {
                  ...editingRestaurant,
                  name: editingRestaurant.name.trim(),
                  category: catId,
                  kind: editingRestaurant.kind?.trim() || catLabel,
                  delivery_time: editingRestaurant.delivery_time || "25-35",
                  delivery_fee: editingRestaurant.delivery_fee ?? 0,
                  min_price: editingRestaurant.min_price ?? 0,
                  rating: editingRestaurant.rating ?? 0,
                  image_url: editingRestaurant.image_url || FALLBACK_FOOD_IMG,
                };
                const saved = await adminService.saveRestaurant(payload);
                setRestaurants((prev) => {
                  const idx = prev.findIndex((r) => r.id === saved.id);
                  if (idx !== -1) {
                    const updated = [...prev];
                    updated[idx] = saved;
                    return updated;
                  }
                  return [...prev, saved].sort((a, b) =>
                    a.name.localeCompare(b.name)
                  );
                });
                setRestaurantModalOpen(false);
                showToast("Restaurante guardado");
              }}
              className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Guardar
            </button>
          </>
        }
      >
        {editingRestaurant && (
          <>
            <div className="relative h-40 w-full rounded-2xl overflow-hidden bg-slate-800 border border-slate-800">
              <img
                src={cleanImg(editingRestaurant.image_url)}
                alt={editingRestaurant.name || "Portada"}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Foto del restaurante</label>
                <input
                  type="file"
                  ref={restaurantFileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e, "restaurants", (url) =>
                      setEditingRestaurant((prev) =>
                        prev ? { ...prev, image_url: url } : null
                      )
                    )
                  }
                />
                <button
                  type="button"
                  disabled={uploadingFolder === "restaurants"}
                  onClick={() => restaurantFileInputRef.current?.click()}
                  className="tap w-full h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadingFolder === "restaurants"
                      ? "Optimizando y subiendo..."
                      : "Seleccionar foto"}
                  </span>
                </button>
                <p className="text-[11px] text-slate-400">
                  Máx. 8 MB · Se optimiza y guarda en carpeta restaurants
                </p>
              </div>

              <div>
                <label className={LABEL_CLASS}>Nombre</label>
                <input
                  type="text"
                  value={editingRestaurant.name || ""}
                  onChange={(e) =>
                    setEditingRestaurant((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Nombre del restaurante"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Categoría</label>
                <select
                  value={
                    editingRestaurant.category || categories[0]?.id || "comida_rapida"
                  }
                  onChange={(e) =>
                    setEditingRestaurant((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Color de marca</label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PALETTE.slice(0, 6).map((c) => {
                    const selected =
                      (editingRestaurant.accent_color || "#10B981").toLowerCase() ===
                      c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() =>
                          setEditingRestaurant((prev) => ({
                            ...prev,
                            accent_color: c.hex,
                          }))
                        }
                        title={c.label}
                        className={`w-7 h-7 rounded-full border border-slate-800 grid place-items-center cursor-pointer ${
                          selected ? "ring-2 ring-slate-900 ring-offset-2" : ""
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </FullScreenModal>

      {/* ============================================================== */}
      {/* MODAL 5 (PANTALLA COMPLETA): CREAR / EDITAR PLATO              */}
      {/* ============================================================== */}
      <FullScreenModal
        open={Boolean(productModalOpen && editingProduct)}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct?.id ? "Editar plato" : "Nuevo plato"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="tap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!editingProduct?.name?.trim() || !editingProduct.restaurant_id) {
                  showToast("Completa el nombre del plato");
                  return;
                }
                const saved = await adminService.saveProduct({
                  ...editingProduct,
                  image_url: editingProduct.image_url || FALLBACK_FOOD_IMG,
                });
                setProducts((prev) => {
                  const idx = prev.findIndex((p) => p.id === saved.id);
                  if (idx !== -1) {
                    const updated = [...prev];
                    updated[idx] = saved;
                    return updated;
                  }
                  return [saved, ...prev];
                });
                setProductModalOpen(false);
                showToast("Plato guardado");
              }}
              className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Guardar
            </button>
          </>
        }
      >
        {editingProduct && (
          <>
            <div className="relative h-36 w-full rounded-2xl overflow-hidden bg-slate-800 border border-slate-800">
              <img
                src={cleanImg(editingProduct.image_url)}
                alt={editingProduct.name || "Plato"}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
              <div>
                <label className={LABEL_CLASS}>Nombre</label>
                <input
                  type="text"
                  value={editingProduct.name || ""}
                  onChange={(e) =>
                    setEditingProduct((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Nombre del plato"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Descripción</label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ""}
                  onChange={(e) =>
                    setEditingProduct((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Ingredientes o detalles"
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Precio ($)</label>
                  <input
                    type="number"
                    value={editingProduct.price ?? 0}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        price: Number(e.target.value),
                      }))
                    }
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Categoría</label>
                  <select
                    value={
                      editingProduct.category || categories[0]?.id || "comida_rapida"
                    }
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Foto del plato</label>
                <input
                  type="file"
                  ref={productFileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e, "products", (url) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, image_url: url } : null
                      )
                    )
                  }
                />
                <button
                  type="button"
                  disabled={uploadingFolder === "products"}
                  onClick={() => productFileInputRef.current?.click()}
                  className="tap w-full h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadingFolder === "products"
                      ? "Optimizando y subiendo..."
                      : "Seleccionar foto"}
                  </span>
                </button>
                <p className="text-[11px] text-slate-400">
                  Máx. 8 MB · Se optimiza y guarda en carpeta products
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100">
                      Más vendido
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Manual o automático · {editingProduct.sales_count ?? 0} ventas ·{" "}
                      {editingProduct.rating_count ?? 0} reseñas
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(editingProduct.is_bestseller)}
                    onChange={(next) =>
                      setEditingProduct((prev) => ({ ...prev, is_bestseller: next }))
                    }
                    ariaLabel="Más vendido"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100">
                      Tendencia
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Manual o automático · {editingProduct.likes_count ?? 0} me gusta
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(editingProduct.is_trending)}
                    onChange={(next) =>
                      setEditingProduct((prev) => ({ ...prev, is_trending: next }))
                    }
                    ariaLabel="Tendencia"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </FullScreenModal>

      {/* ============================================================== */}
      {/* MODAL 6 (PANTALLA COMPLETA): CATEGORÍAS                        */}
      {/* ============================================================== */}
      <FullScreenModal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Categorías"
      >
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3">
          <label className={LABEL_CLASS}>Nueva categoría</label>
          <div className="flex items-center gap-2">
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
              placeholder="Ej: Pizzería, Asados..."
              className={INPUT_CLASS}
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
              className="tap h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer"
            >
              Agregar
            </button>
          </div>
        </div>

        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Activas ({categories.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setConfirmDialog({
                  title: "¿Restablecer categorías predeterminadas?",
                  confirmLabel: "Restablecer",
                  destructive: false,
                  onConfirm: async () => {
                    const reset = await adminService.resetDefaultCategories();
                    setCategories(reset);
                    showToast("Categorías restablecidas");
                  },
                });
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Restablecer
            </button>
          </div>

          <div className="divide-y divide-slate-800">
            {categories.map((c) => {
              const count = restaurants.filter((r) => r.category === c.id).length;
              const isEditing = editingCategoryId === c.id;
              const hasLocals = count > 0;

              const handleSaveEdit = async () => {
                const trimmed = editingCategoryLabel.trim();
                if (!trimmed || isSavingCategory) return;
                setIsSavingCategory(true);
                const updated = await adminService.updateCategory(c.id, trimmed);
                setCategories(updated);
                setEditingCategoryId(null);
                setEditingCategoryLabel("");
                setIsSavingCategory(false);
                showToast("Categoría actualizada");
              };

              return (
                <div
                  key={c.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-2"
                >
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <input
                        type="text"
                        value={editingCategoryLabel}
                        onChange={(e) => setEditingCategoryLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleSaveEdit();
                          } else if (e.key === "Escape") {
                            setEditingCategoryId(null);
                            setEditingCategoryLabel("");
                          }
                        }}
                        autoFocus
                        className={INPUT_CLASS}
                      />
                      <button
                        type="button"
                        disabled={!editingCategoryLabel.trim() || isSavingCategory}
                        onClick={() => void handleSaveEdit()}
                        aria-label={`Guardar ${c.label}`}
                        className="h-8 w-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white grid place-items-center shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(null);
                          setEditingCategoryLabel("");
                        }}
                        aria-label="Cancelar edición"
                        className="h-8 w-8 rounded-lg bg-slate-800 hover:bg-slate-800 text-slate-300 grid place-items-center shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {c.label}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {count} {count === 1 ? "local" : "locales"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryId(c.id);
                            setEditingCategoryLabel(c.label);
                          }}
                          aria-label={`Editar ${c.label}`}
                          className="h-8 w-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white grid place-items-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (hasLocals) {
                              showToast(
                                `No puedes eliminar "${c.label}" porque tiene ${count} ${
                                  count === 1 ? "local asociado" : "locales asociados"
                                }`
                              );
                              return;
                            }
                            setConfirmDialog({
                              title: `¿Eliminar "${c.label}"?`,
                              onConfirm: async () => {
                                const updated = await adminService.deleteCategory(c.id);
                                setCategories(updated);
                                if (restaurantCategoryFilter === c.id) {
                                  setRestaurantCategoryFilter("all");
                                }
                                showToast("Categoría eliminada");
                              },
                            });
                          }}
                          aria-label={`Eliminar ${c.label}`}
                          title={
                            hasLocals
                              ? `Tiene ${count} ${count === 1 ? "local" : "locales"} asociados`
                              : `Eliminar ${c.label}`
                          }
                          className={`h-8 w-8 rounded-lg grid place-items-center ${
                            hasLocals
                              ? "text-slate-300 cursor-not-allowed opacity-60"
                              : "hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </FullScreenModal>

      {/* ============================================================== */}
      {/* MODAL 7 (PANTALLA COMPLETA): CREAR / EDITAR TIQUETE            */}
      {/* ============================================================== */}
      <FullScreenModal
        open={Boolean(promoModalOpen && editingPromo)}
        onClose={() => setPromoModalOpen(false)}
        title={editingPromo?.id ? "Editar tiquete" : "Nuevo tiquete"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPromoModalOpen(false)}
              className="tap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!editingPromo?.code?.trim() || !editingPromo?.title?.trim()) {
                  showToast("Completa código y título");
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
                  return [saved, ...prev];
                });
                setPromoModalOpen(false);
                showToast("Tiquete guardado");
              }}
              className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Guardar
            </button>
          </>
        }
      >
        {editingPromo && (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
            <div>
              <label className={LABEL_CLASS}>Código</label>
              <input
                type="text"
                value={editingPromo.code || ""}
                onChange={(e) =>
                  setEditingPromo((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="PROMO20"
                className={`${INPUT_CLASS} font-mono font-semibold`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Título</label>
              <input
                type="text"
                value={editingPromo.title || ""}
                onChange={(e) =>
                  setEditingPromo((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Título del cupón"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Descripción</label>
              <input
                type="text"
                value={editingPromo.description || ""}
                onChange={(e) =>
                  setEditingPromo((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Condiciones"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Descuento (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editingPromo.discount_percent ?? 0}
                  onChange={(e) =>
                    setEditingPromo((prev) => ({
                      ...prev,
                      discount_percent: Number(e.target.value),
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Servicio</label>
                <select
                  value={editingPromo.service_type || "all"}
                  onChange={(e) =>
                    setEditingPromo((prev) => ({
                      ...prev,
                      service_type: e.target.value as Promotion["service_type"],
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="all">Todos</option>
                  <option value="viajes">Viajes</option>
                  <option value="comida">Comidas</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs font-semibold text-slate-200">Activo</span>
              <ToggleSwitch
                checked={editingPromo.is_active ?? true}
                onChange={(next) =>
                  setEditingPromo((prev) => ({ ...prev, is_active: next }))
                }
                ariaLabel="Tiquete activo"
              />
            </div>
          </div>
        )}
      </FullScreenModal>

      {/* ============================================================== */}
      {/* BARRA DE NAVEGACIÓN INFERIOR FLOTANTE (ESTILO CLIENTE + BLUR)  */}
      {/* ============================================================== */}
      <div
        aria-hidden="true"
        style={{
          left: 0,
          right: 0,
          bottom: 0,
          width: "100vw",
          height: "76px",
          zIndex: 49,
          background: "rgba(255, 255, 255, 0.15)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.35) 28%, black 65%, black 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.35) 28%, black 65%, black 100%)",
        }}
        className="fixed inset-x-0 bottom-0 pointer-events-none select-none transition-colors duration-200"
      />
      <AdminBottomNavBar
        activeKey={
          isConfigArea
            ? "settings_hub"
            : isFoodArea
            ? "restaurants"
            : activeTab === "events"
            ? "events"
            : activeTab === "guilds"
            ? "guilds"
            : "overview"
        }
        onNavigate={navigateTab}
      />
    </div>
  );
};

interface AdminBottomNavBarProps {
  activeKey: "overview" | "restaurants" | "events" | "guilds" | "settings_hub";
  onNavigate: (tab: AdminTab) => void;
}

const ADMIN_NAV_ITEMS: Array<{
  id: "overview" | "restaurants" | "events" | "guilds" | "settings_hub";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Inicio", icon: LayoutDashboard },
  { id: "restaurants", label: "Comidas", icon: UtensilsCrossed },
  { id: "events", label: "Eventos", icon: Sparkles },
  { id: "guilds", label: "Gremios", icon: Award },
  { id: "settings_hub", label: "Config", icon: SettingsIcon },
];

const AdminBottomNavBar: React.FC<AdminBottomNavBarProps> = React.memo(({ activeKey, onNavigate }) => {
  const [optimisticKey, setOptimisticKey] = useState(activeKey);

  useEffect(() => {
    setOptimisticKey(activeKey);
  }, [activeKey]);

  const handleSelect = (id: "overview" | "restaurants" | "events" | "guilds" | "settings_hub") => {
    setOptimisticKey(id);
    React.startTransition(() => {
      onNavigate(id);
    });
  };

  const count = ADMIN_NAV_ITEMS.length;
  const activeIndex = Math.max(
    0,
    ADMIN_NAV_ITEMS.findIndex((item) => item.id === optimisticKey)
  );
  const leftPct = (activeIndex * 100) / count;
  const rightPct = ((count - 1 - activeIndex) * 100) / count;
  const clipPathValue = `inset(0% ${rightPct.toFixed(4)}% 0% ${leftPct.toFixed(4)}% round 9999px)`;
  const gridColsStyle = { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` };

  return (
    <nav
      role="tablist"
      aria-label="Navegación de administrador"
      style={{
        transform: "translate3d(-50%, 0, 0)",
        willChange: "transform",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
      }}
      className="fixed bottom-6 left-1/2 z-50 select-none pointer-events-auto"
    >
      <div className="w-[376px] max-w-[calc(100vw-24px)] bg-slate-900/95 backdrop-blur-md border border-slate-800 shadow-2xl shadow-black/10 rounded-full px-1.5 py-1.5">
        <div className="relative w-full">
          {/* Capa base: Botones interactivos con íconos y texto en gris */}
          <div className="relative z-10 grid w-full items-center" style={gridColsStyle}>
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = item.id === optimisticKey;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onPointerDown={(e) => {
                    if (e.button === 0 || e.pointerType === "touch") {
                      handleSelect(item.id);
                    }
                  }}
                  onClick={() => handleSelect(item.id)}
                  className="group relative h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer text-slate-400 hover:text-white focus:outline-none"
                >
                  <div className="flex items-center justify-center shrink-0 pointer-events-none mb-0.5">
                    <Icon className="w-5 h-5 shrink-0 stroke-[1.8]" />
                  </div>
                  <span className="text-[10px] leading-tight py-0.5 font-medium truncate max-w-full px-1 pointer-events-none">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Capa superior recortada por clip-path: píldora negra de ancho constante que invierte a blanco el texto/ícono al cruzar */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ clipPath: clipPathValue }}
            transition={{
              type: "spring",
              stiffness: 460,
              damping: 38,
              mass: 0.75,
            }}
            style={{
              ...gridColsStyle,
              willChange: "clip-path",
            }}
            className="pointer-events-none absolute inset-0 z-20 grid w-full items-center bg-white text-slate-950 shadow-sm"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={`active-overlay-${item.id}`}
                  className="h-[52px] min-w-0 flex flex-col items-center justify-center"
                >
                  <div className="flex items-center justify-center shrink-0 mb-0.5">
                    <Icon className="w-5 h-5 shrink-0 stroke-[2.2]" />
                  </div>
                  <span className="text-[10px] leading-tight py-0.5 font-bold truncate max-w-full px-1">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </nav>
  );
});

AdminBottomNavBar.displayName = "AdminBottomNavBar";
