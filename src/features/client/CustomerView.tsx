"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, animate, type PanInfo } from "framer-motion";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import {
  addLaJagua3DLayers,
} from "../../lib/laJaguaMapLayer";

setWorkerUrl(workerUrl);

import Fuse from "fuse.js";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import type { Order, UserRole } from "../../types/database.types";
import { getStreetRoute } from "../../lib/routingService";
import logoImg from "../../assets/traigo-logo-transparent.png";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { LocalNotifications } from "@capacitor/local-notifications";
import { AlertService } from "../../lib/alertService";
import { BottomNavBar, type NavTab } from "../../components/BottomNavBar";
import { adminService, getActiveDeliveryFee } from "../../lib/adminService";
import type { SystemSettings, AppEvent } from "../../types/database.types";
import {
  eventsService,
  getPopupSignature,
} from "../../lib/eventsService";
import { DomiciliosView } from "../../components/DomiciliosView";
import { EventAnnouncementModal } from "../../components/EventAnnouncementModal";
import { EventsView } from "../../components/EventsView";
import { CarrosView } from "../../components/CarrosView";
import { EntregasView } from "../../components/EntregasView";
import { CustomerMessagesModal } from "../../components/CustomerMessagesModal";
import { OrderDetailsModal } from "../../components/OrderDetailsModal";
import { LocationPermissionModal } from "../../components/LocationPermissionModal";
import { TukTukIcon } from "../../components/TukTukIcon";
import { FloatingStreakBadge } from "../../components/FloatingStreakBadge";
import { recordTodayOrder, syncStreakFromOrders } from "../../lib/streakService";
import { applyAppTheme } from "../../lib/theme";
import {
  MAX_REVIEW_WORDS,
  MAX_REVIEW_CHARS,
  countReviewWords,
  validateProductReview,
  type ProductReviewItem,
} from "../../lib/reviewValidation";

import {
  Menu,
  CarFront,
  CarTaxiFront,
  UtensilsCrossed,
  Store,
  LocateFixed,
  Plus,
  Minus,
  User,
  Bike,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  History,
  Receipt,
  TicketPercent,
  LifeBuoy,
  LogOut,
  Search,
  Heart,
  Star,
  Clock,
  CircleCheck,
  Sparkles,
  Users,
  Phone,
  MessageSquare,
  Send,
  X,
  Trash2,
  Settings,
  Loader2,
  Sun,
  Moon,
  Copy,
  Check,
  MessageCircle,
  ShoppingBag,
  RefreshCw,
  Award,
  Camera,
  Upload,
  Mail,
  CreditCard,
  Lock,
  ArrowRight,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Volume2,
  Mic,
  Bell,
  Navigation,
  Calendar,
} from "lucide-react";

import type {
  Mode,
  FoodCategory,
  SheetSnap,
  ActiveFoodOrderItem,
  ActiveFoodOrder,
  MenuItem,
  Merchant,
  ChatMessage,
  PendingOrder,
  Dish,
} from "./types";

import {
  money,
  ImageWithSkeleton,
  MERCHANTS,
  FOOD_FILTER_TYPES,
  INITIAL_DISHES,
  DEFAULT_ORIGIN,
  getNearbyLocations,
} from "./data/mockData";

const MAP_STYLE_DARK = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

export function CustomerView() {
  const { user, profile, signOut, updateProfile } = useAuth();
  const [mode, setMode] = useState<Mode>("ride");
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => adminService.getLocalSettings());

  const dynamicFoodFilterTypes = useMemo(() => {
    const custom = Array.isArray(systemSettings?.restaurant_categories) ? systemSettings.restaurant_categories : [];
    const base = [...FOOD_FILTER_TYPES];
    custom.forEach((c: any) => {
      if (!base.some((b) => b.id === c.id)) {
        const guardadasIdx = base.findIndex((b) => b.id === "guardadas");
        if (guardadasIdx !== -1) {
          base.splice(guardadasIdx, 0, { id: c.id, label: c.label });
        } else {
          base.push({ id: c.id, label: c.label });
        }
      }
    });
    return base;
  }, [systemSettings?.restaurant_categories]);

  useEffect(() => {
    adminService.getSettings().then((s) => {
      if (s) setSystemSettings(s);
    });
    const unsubscribe = adminService.subscribeToSettings((s) => {
      if (s) setSystemSettings(s);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const isCurrentModeDisabled =
      (mode === "cars" && systemSettings.cars_module_enabled === false) ||
      (mode === "delivery" && systemSettings.delivery_module_enabled === false) ||
      (mode === "food" && systemSettings.food_module_enabled === false) ||
      (mode === "ride" && systemSettings.motocarro_module_enabled === false);

    if (isCurrentModeDisabled) {
      if (systemSettings.motocarro_module_enabled !== false) {
        setRideVehicle("moto");
        setMode("ride");
      } else if (systemSettings.food_module_enabled !== false) {
        setMode("food");
      } else if (systemSettings.cars_module_enabled !== false) {
        setMode("cars");
      } else if (systemSettings.delivery_module_enabled !== false) {
        setMode("delivery");
      }
    }
  }, [
    mode,
    systemSettings.cars_module_enabled,
    systemSettings.delivery_module_enabled,
    systemSettings.food_module_enabled,
    systemSettings.motocarro_module_enabled,
  ]);
  const [passengers, setPassengers] = useState<"1" | "2" | "more">("1");
  const [rideVehicle, setRideVehicle] = useState<"moto" | "carro">("moto");
  const [isSelectingPax, setIsSelectingPax] = useState<boolean>(false);
  const [hasIslandAnimated, setHasIslandAnimated] = useState<boolean>(false);
  const [driverSelectStep, setDriverSelectStep] = useState<"vehicle" | "prices">("vehicle");
  const paxSelectorRef = useRef<HTMLDivElement>(null);

  // Cerrar el selector de pasajeros al tocar afuera (Click Outside)
  useEffect(() => {
    if (!isSelectingPax) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      if (
        paxSelectorRef.current &&
        !paxSelectorRef.current.contains(event.target as Node)
      ) {
        setIsSelectingPax(false);
        setDriverSelectStep("vehicle");
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
    };
  }, [isSelectingPax]);
  const [selectedFoodType, setSelectedFoodType] = useState<string>("todas");
  const [merchants, setMerchants] = useState<Merchant[]>(MERCHANTS);
  const [dishes, setDishes] = useState<Dish[]>(INITIAL_DISHES);

  // ============================================================================
  // MÓDULO DE EVENTOS Y ANUNCIOS (Consultas ligeras con caché TTL, sin Realtime)
  // ============================================================================
  const [activeEvents, setActiveEvents] = useState<AppEvent[]>(() =>
    eventsService.getCachedActiveEventsSync()
  );
  const [eventsViewOpen, setEventsViewOpen] = useState<boolean>(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventsRefreshing, setEventsRefreshing] = useState<boolean>(false);
  // Estado en memoria por entrada a la app: siempre aparece de primero cada vez que entra el cliente,
  // pero al cerrarlo no vuelve a molestar mientras cambia de pestaña (salvo si se actualiza el anuncio).
  const [dismissedPopupSignature, setDismissedPopupSignature] = useState<string | null>(null);
  const [pendingEventRestaurantId, setPendingEventRestaurantId] = useState<string | null>(null);

  const loadActiveEvents = useCallback(async (force = false) => {
    if (force) setEventsRefreshing(true);
    try {
      const list = await eventsService.getActiveEvents({ force });
      setActiveEvents(list);
    } finally {
      if (force) setEventsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Al entrar a la vista del cliente, consultar siempre una vez los eventos activos vigentes
    // (sin Realtime; los cambios de visibilidad posteriores respetan el caché TTL)
    void loadActiveEvents(true);
    const unsubLocal = eventsService.subscribeLocalUpdates(() => {
      void loadActiveEvents(true);
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadActiveEvents(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unsubLocal();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadActiveEvents]);

  const popupEvent = useMemo(
    () => eventsService.getPopupEvent(activeEvents),
    [activeEvents]
  );

  const foodEvents = useMemo(
    () => eventsService.getFoodEvents(activeEvents),
    [activeEvents]
  );

  const handleCloseEventPopup = useCallback(() => {
    if (popupEvent) {
      setDismissedPopupSignature(getPopupSignature(popupEvent));
    }
  }, [popupEvent]);

  const handleOpenEventsView = useCallback((event?: AppEvent | null) => {
    if (event) {
      setSelectedEventId(event.id);
    } else if (activeEvents.length > 0) {
      setSelectedEventId((prev) => prev || activeEvents[0].id);
    }
    setEventsViewOpen(true);
  }, [activeEvents]);

  const handleOpenEventFromPopup = useCallback(
    (event: AppEvent) => {
      setDismissedPopupSignature(getPopupSignature(event));
      setSelectedEventId(event.id);
      setEventsViewOpen(true);
    },
    []
  );
  const [likedDishes, setLikedDishes] = useState<{ [id: string]: boolean }>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("traigo_liked_dishes");
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    }
    return {};
  });
  
  // Modo oscuro global permanente en toda la aplicación
  const isDarkMode = true;

  useEffect(() => {
    applyAppTheme(true);
  }, []);

  // Ubicación del usuario: null por defecto (ninguna ubicación premarcada sin autorización del usuario)
  // Si el usuario la acepta, queda guardada permanentemente en localStorage
  const [userCoords, setUserCoords] = useState<[number, number] | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("traigo_accepted_coords");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === "number") {
            return [parsed[0], parsed[1]];
          }
        } catch {}
      }
    }
    return null;
  });

  // Carrito detallado: itemId -> cantidad
  const [cartItems, setCartItems] = useState<{ [itemId: string]: number }>(() => {
    try {
      const saved = localStorage.getItem("traigo_cart_items");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("traigo_cart_items", JSON.stringify(cartItems));
    } catch {}
  }, [cartItems]);

  const [confirmState, setConfirmState] = useState<"idle" | "loading" | "done">("idle");

  useEffect(() => {
    if (mode !== "ride") {
      setHasIslandAnimated(false);
    }
  }, [mode]);

  useEffect(() => {
    if (!isSelectingPax && confirmState !== "loading" && hasIslandAnimated) {
      const timer = setTimeout(() => setHasIslandAnimated(false), 380);
      return () => clearTimeout(timer);
    }
  }, [isSelectingPax, confirmState, hasIslandAnimated]);
  const [activeRideOrder, setActiveRideOrder] = useState<Order | null>(null);
  const [rideStartTime, setRideStartTime] = useState<number | null>(null);
  const [locateState, setLocateState] = useState<"idle" | "loading" | "success">("idle");
  const [foodSearch, setFoodSearch] = useState<string>("");

  // Instancias de búsqueda difusa inteligente (Fuzzy search) con Fuse.js (solo indexa cuando hay búsqueda)
  const dishFuse = useMemo(() => {
    if (!foodSearch.trim()) return null;
    return new Fuse(dishes, {
      keys: [
        { name: "name", weight: 0.5 },
        { name: "restaurant_name", weight: 0.25 },
        { name: "desc", weight: 0.15 },
        { name: "category", weight: 0.1 },
      ],
      threshold: 0.4, // Permite errores de tipeo y coincidencias fonéticas/parciales
      distance: 100,
      minMatchCharLength: 2,
      ignoreLocation: true,
    });
  }, [dishes, foodSearch]);

  const merchantFuse = useMemo(() => {
    if (!foodSearch.trim()) return null;
    return new Fuse(merchants, {
      keys: [
        { name: "name", weight: 0.6 },
        { name: "kind", weight: 0.3 },
        { name: "promo", weight: 0.1 },
      ],
      threshold: 0.4,
      ignoreLocation: true,
    });
  }, [merchants, foodSearch]);

  // Platos filtrados mediante Fuse.js y categoría seleccionada
  const searchedDishes = useMemo(() => {
    const query = foodSearch.trim();
    if (!query || !dishFuse) return [];
    const results = dishFuse.search(query).map((res) => res.item);
    if (selectedFoodType === "todas") return results;
    return results.filter((d) => d.category === selectedFoodType);
  }, [foodSearch, selectedFoodType, dishFuse]);

  // Tiendas/Restaurantes coincidentes por Fuse.js
  const searchedMerchants = useMemo(() => {
    const query = foodSearch.trim();
    if (!query || !merchantFuse) return [];
    return merchantFuse.search(query).map((res) => res.item);
  }, [foodSearch, merchantFuse]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [activeDrawerView, setActiveDrawerView] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [faqCategory, setFaqCategory] = useState<"todos" | "viajes" | "comida" | "cuenta">("todos");
  const [toastText, setToastText] = useState<string | null>(null);
  const [userPoints, setUserPoints] = useState<number>(0);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  // Estados de edición de perfil (Configuración)
  const [profileName, setProfileName] = useState<string>(profile?.full_name || "");
  const [profilePhone, setProfilePhone] = useState<string>(profile?.phone || "");
  const [profileAvatar, setProfileAvatar] = useState<string>(profile?.avatar_url || "");
  const [savingProfile, setSavingProfile] = useState<boolean>(false);

  // Historial de viajes y pedidos desde Supabase
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);
  const [availablePromotions, setAvailablePromotions] = useState<any[]>([]);

  // Sincronizar campos de perfil cuando se carga o actualiza
  useEffect(() => {
    if (profile) {
      setProfileName(profile.full_name || "");
      setProfilePhone(profile.phone || "");
      setProfileAvatar(profile.avatar_url || "");
    }
  }, [profile]);

  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(true);
  const isFetchingDbRef = useRef(false);
  const pendingFetchDbRef = useRef(false);
  const lastCatalogFetchRef = useRef<number>(0);
  const userIdRef = useRef<string | null>(user?.id ?? null);
  userIdRef.current = user?.id ?? null;
  const CATALOG_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutos

  // Cargar restaurantes y productos desde Supabase con caché/TTL en memoria (sin canales Realtime globales)
  const fetchDbData = useCallback(async (force = false) => {
    if (
      !force &&
      lastCatalogFetchRef.current > 0 &&
      Date.now() - lastCatalogFetchRef.current < CATALOG_CACHE_TTL_MS
    ) {
      setIsCatalogLoading(false);
      return;
    }
    if (isFetchingDbRef.current) {
      pendingFetchDbRef.current = true;
      return;
    }
    isFetchingDbRef.current = true;
    try {
      // Ejecutar las 3 consultas en paralelo seleccionando solo los campos requeridos
      const [
        { data: dbRestaurants, error: restErr },
        { data: dbProducts, error: prodErr },
        { data: dbPromos, error: promoErr },
      ] = await Promise.all([
        supabase
          .from("restaurants")
          .select("id, name, kind, category, rating, delivery_time, delivery_fee, min_price, image_url, promo_text, accent_color")
          .order("name", { ascending: true }),
        supabase
          .from("products")
          .select("id, restaurant_id, name, description, price, image_url, category, ingredients, prep_time, is_trending, is_bestseller, likes_count, rating, rating_count, created_at, restaurants(name)")
          .order("created_at", { ascending: false }),
        supabase.from("promotions").select("*"),
      ]);

      if (!restErr && dbRestaurants && dbRestaurants.length > 0) {
        const cleanRestaurants: Merchant[] = dbRestaurants.map((r: any) => ({
          id: r.id,
          cat: r.category === "tiendas" ? "tiendas" : "comida",
          foodCategory: r.category,
          name: r.name,
          kind: r.kind || "Restaurante Aliado",
          rating: Number(r.rating) || 4.8,
          time: r.delivery_time || "25-35",
          fee: Number(r.delivery_fee) || 0,
          price: Number(r.min_price) || 15000,
          img: (r.image_url || "").replace(/[\r\n\s]+/g, ""),
          promo: r.promo_text || undefined,
          accent_color: r.accent_color || "#10B981",
          menu: [],
        }));
        setMerchants(cleanRestaurants);
      }

      if (!prodErr && dbProducts && dbProducts.length > 0) {
        const mapped: Dish[] = dbProducts.map((p: any) => ({
          id: p.id,
          restaurant_id: p.restaurant_id,
          restaurant_name: p.restaurants?.name || p.restaurant_name || "Restaurante Aliado",
          name: p.name,
          desc: p.description,
          price: Number(p.price),
          img: (p.image_url || "").replace(/[\r\n\s]+/g, ""),
          category: p.category,
          ingredients: Array.isArray(p.ingredients) ? p.ingredients : (typeof p.ingredients === "string" ? p.ingredients.split(",").map((s: string) => s.trim()) : undefined),
          prep_time: p.prep_time || p.preparation_time || undefined,
          is_trending: p.is_trending,
          is_bestseller: p.is_bestseller,
          likes_count: Number(p.likes_count) || 0,
          rating: Number(p.rating) || 0,
          rating_count: Number(p.rating_count) || 0,
        }));
        setDishes(mapped);
      }

      // Cargar favoritos (Me encanta) y puntuaciones usando user.id desde AuthContext (sin llamar auth.getUser)
      const uid = userIdRef.current;
      if (uid) {
        const [{ data: likesRows }, { data: ratingRows }] = await Promise.all([
          supabase.from("product_likes").select("product_id").eq("user_id", uid),
          supabase.from("product_ratings").select("product_id, rating").eq("user_id", uid),
        ]);

        if (likesRows) {
          const dbLikes: { [id: string]: boolean } = {};
          likesRows.forEach((row: any) => {
            if (row.product_id) dbLikes[String(row.product_id)] = true;
          });
          setLikedDishes(dbLikes);
          try {
            localStorage.setItem("traigo_liked_dishes", JSON.stringify(dbLikes));
          } catch {}
        }

        if (ratingRows) {
          const dbRatings: Record<string, number> = {};
          ratingRows.forEach((row: any) => {
            if (row.product_id) dbRatings[String(row.product_id)] = Number(row.rating) || 0;
          });
          setDishRatings(dbRatings);
          try {
            localStorage.setItem("traigo_dish_ratings", JSON.stringify(dbRatings));
          } catch {}
        }
      }

      if (!promoErr && dbPromos && dbPromos.length > 0) {
        setAvailablePromotions(dbPromos);
      }

      lastCatalogFetchRef.current = Date.now();
    } catch (err) {
      console.warn("Aviso al consultar Supabase:", err);
    } finally {
      isFetchingDbRef.current = false;
      setIsCatalogLoading(false);
      if (pendingFetchDbRef.current) {
        pendingFetchDbRef.current = false;
        void fetchDbData(true);
      }
    }
  }, []);

  useEffect(() => {
    void fetchDbData(false);

    const refreshIfStale = () => {
      if (document.visibilityState === "visible") {
        void fetchDbData(false);
      }
    };

    const handleWindowFocus = () => {
      void fetchDbData(false);
    };

    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [fetchDbData]);

  // Cargar viajes y pedidos de Supabase al abrir el drawer
  // Cargar Puntos Go desde Supabase
  const fetchUserPoints = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("user_points")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!error && data && typeof data.balance === "number") {
        setUserPoints(data.balance);
      } else {
        setUserPoints(0);
      }
    } catch {
      setUserPoints(0);
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchUserPoints();

    const channel = supabase
      .channel(`user_points_realtime_${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_points",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const nextBal = (payload.new as any)?.balance;
          if (typeof nextBal === "number") {
            setUserPoints(nextBal);
          } else {
            fetchUserPoints();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Pedido pendiente de domicilio: DESHABILITADO por petición del usuario ("domicilio en camino quítalo")
  const [pendingFoodOrder] = useState<PendingOrder | null>(null);

  // Pedido activo de domicilio: sincronizado con Supabase y persistido en localStorage para que no se borre
  const [activeFoodOrder, setActiveFoodOrder] = useState<ActiveFoodOrder | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("traigo_active_food_order");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.id && parsed.dbStatus !== "finalizado" && parsed.dbStatus !== "cancelado") {
            return parsed as ActiveFoodOrder;
          }
        }
      } catch {}
    }
    return null;
  });

  const buildActiveFoodOrderFromDb = useCallback(
    async (dbOrder: any, existingOrder?: ActiveFoodOrder | null): Promise<ActiveFoodOrder> => {
      let cachedItems: ActiveFoodOrderItem[] = existingOrder?.items || [];
      if (!cachedItems.length && typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("traigo_active_food_order");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
              cachedItems = parsed.items;
            }
          }
        } catch {}
      }

      const codeMatch =
        typeof dbOrder.description === "string"
          ? dbOrder.description.match(/\[COD:([A-Z0-9-]+)\]/i)
          : null;
      const trackingCode =
        codeMatch?.[1]?.toUpperCase() ||
        existingOrder?.trackingCode ||
        String(dbOrder.id).slice(0, 8).toUpperCase();

      if (!cachedItems.length && typeof dbOrder.description === "string") {
        const cleanDesc = dbOrder.description
          .replace(/\[COD:[A-Z0-9-]+\]\s*/i, "")
          .replace(/^Pedido de Comida:\s*/i, "");
        cachedItems = cleanDesc
          .split(",")
          .map((part: string) => part.trim())
          .filter(Boolean)
          .map((part: string) => {
            const match = part.match(/^(\d+)x\s+(.+)$/i);
            return {
              name: match ? match[2].trim() : part,
              qty: match ? Number(match[1]) || 1 : 1,
              img: "",
              price: 0,
            };
          });
      }

      const dbStatus = (dbOrder.status || "solicitado") as ActiveFoodOrder["dbStatus"];
      const isAccepted = Boolean(
        dbOrder.driver_id && (dbStatus === "confirmado" || dbStatus === "en_camino" || dbStatus === "en_sitio")
      );

      let driverName = existingOrder?.driverName;
      let driverPhone = existingOrder?.driverPhone;
      let driverAvatar = existingOrder?.driverAvatar;
      let driverRating = existingOrder?.driverRating;
      let courierCoords: [number, number] | undefined = existingOrder?.courierCoords;

      const baseCoords = userCoordsRef.current || userCoords || DEFAULT_ORIGIN;
      const nearby = getNearbyLocations(baseCoords);

      if (isAccepted && dbOrder.driver_id) {
        try {
          const { data: drv } = await supabase
            .from("profiles")
            .select("id, full_name, phone, avatar_url, driver_rating, current_lat, current_lng")
            .eq("id", dbOrder.driver_id)
            .maybeSingle();

          if (drv) {
            driverName = drv.full_name || "Domiciliario Traigo";
            driverPhone = drv.phone || undefined;
            driverAvatar = drv.avatar_url || undefined;
            driverRating = Number(drv.driver_rating) || 4.9;
            if (typeof drv.current_lng === "number" && typeof drv.current_lat === "number") {
              courierCoords = [drv.current_lng, drv.current_lat];
            }
          }
        } catch {}

        if (!courierCoords) {
          if (typeof dbOrder.pickup_lng === "number" && typeof dbOrder.pickup_lat === "number" && dbStatus === "confirmado") {
            courierCoords = [dbOrder.pickup_lng, dbOrder.pickup_lat];
          } else {
            courierCoords = dbStatus === "confirmado" ? nearby.restaurantCoords : nearby.courierCoords;
          }
        }
      }

      const statusLabel = !isAccepted
        ? "Buscando domiciliario..."
        : dbStatus === "confirmado"
        ? "Recogiendo tu pedido"
        : dbStatus === "en_sitio"
        ? "El domiciliario llegó"
        : "En camino a tu ubicación";

      return {
        id: String(dbOrder.id),
        trackingCode,
        items: cachedItems,
        restaurantName: dbOrder.pickup_address || existingOrder?.restaurantName || "Restaurante Aliado",
        total: Number(dbOrder.amount) || existingOrder?.total || 0,
        status: statusLabel,
        dbStatus,
        createdAt: existingOrder?.createdAt || "Pedido activo",
        startTime: dbOrder.created_at ? new Date(dbOrder.created_at).getTime() : existingOrder?.startTime || Date.now(),
        deliveryAddress: dbOrder.dropoff_address || existingOrder?.deliveryAddress,
        driverId: dbOrder.driver_id || null,
        driverName: isAccepted ? driverName || "Domiciliario Traigo" : undefined,
        driverPhone: isAccepted ? driverPhone : undefined,
        driverAvatar: isAccepted ? driverAvatar : undefined,
        driverRating: isAccepted ? driverRating || 4.9 : undefined,
        courierCoords: isAccepted ? courierCoords : undefined,
      };
    },
    [userCoords]
  );

  const fetchOrders = async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("client_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!error && data) {
        syncStreakFromOrders(data);
        const normalized = data.map((o: any) => ({
          ...o,
          origin_name: o.origin_name || o.pickup_address,
          destination_name: o.destination_name || o.dropoff_address,
          delivery_address: o.delivery_address || o.dropoff_address,
          items: o.items || o.description,
        }));
        setUserOrders(normalized as unknown as Order[]);

        // Sincronizar pedido activo de domicilio de comida (excluyendo envíos/mandados que tienen su propia pestaña)
        const activeDbDomicilio = data.find(
          (o: any) =>
            o.order_type === "domicilio" &&
            !o.is_errand &&
            ["solicitado", "confirmado", "en_camino", "en_sitio"].includes(o.status)
        );

        if (activeDbDomicilio) {
          const syncedOrder = await buildActiveFoodOrderFromDb(activeDbDomicilio, activeFoodOrder);
          setActiveFoodOrder(syncedOrder);
          try {
            localStorage.setItem("traigo_active_food_order", JSON.stringify(syncedOrder));
          } catch {}
        } else {
          setActiveFoodOrder(null);
          try {
            localStorage.removeItem("traigo_active_food_order");
          } catch {}
        }
      }
    } catch (err) {
      console.warn("Aviso fetch orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  // Sincronizar pedidos y racha al cargar
  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  useEffect(() => {
    if (drawerOpen && (activeDrawerView === "Mis viajes" || activeDrawerView === "Mis pedidos" || activeDrawerView === "Puntos Go")) {
      fetchUserPoints();
      fetchOrders();
    }
  }, [drawerOpen, activeDrawerView]);

  const handleDismissFoodOrder = () => {
    setActiveFoodOrder(null);
    try {
      localStorage.removeItem("traigo_active_food_order");
    } catch {}
    if (mapInstance.current) {
      toggleFoodRouteLine(mapInstance.current, false);
      toggleFoodMarkers(mapInstance.current, false);
      const activeCoords = userCoordsRef.current || userCoords;
      if (activeCoords && mode === "ride") {
        mapInstance.current.flyTo({ center: activeCoords, zoom: 15.5, duration: 800 });
      }
    }
    showToast("Seguimiento de domicilio cerrado");
  };

  // Contador en vivo del tiempo transcurrido del pedido de comida
  const [orderElapsedSeconds, setOrderElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!activeFoodOrder) {
      setOrderElapsedSeconds(0);
      return;
    }
    const start = activeFoodOrder.startTime || Date.now();
    const update = () => {
      setOrderElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [activeFoodOrder]);

  const formatElapsedTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };


  // Subvistas en Domicilios: catálogo de restaurante seleccionado o vista de carrito
  const [dishRatings, setDishRatings] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem("traigo_dish_ratings") || "{}");
    } catch {
      return {};
    }
  });

  const [dishReviews, setDishReviews] = useState<ProductReviewItem[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState<boolean>(false);
  const [isReviewComposerOpen, setIsReviewComposerOpen] = useState<boolean>(false);
  const [reviewDraftRating, setReviewDraftRating] = useState<number>(0);
  const [reviewDraftText, setReviewDraftText] = useState<string>("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  const syncProductRatingInState = useCallback((productId: string, rating: number, ratingCount: number) => {
    setDishes((prev) =>
      prev.map((d) =>
        String(d.id) === productId
          ? { ...d, rating, rating_count: ratingCount }
          : d
      )
    );
    setViewingDish((prev) =>
      prev && String(prev.id) === productId
        ? { ...prev, rating, rating_count: ratingCount }
        : prev
    );
  }, []);

  const fetchDishReviews = useCallback(async (dishId: string | number) => {
    const key = String(dishId);
    setIsLoadingReviews(true);
    try {
      const { data, error } = await supabase
        .from("product_ratings")
        .select("id, user_id, product_id, rating, review, reviewer_name, created_at, updated_at")
        .eq("product_id", key)
        .order("updated_at", { ascending: false });

      if (error) {
        // Fallback if remote DB hasn't applied the review/reviewer_name columns yet
        const { data: fallbackRows } = await supabase
          .from("product_ratings")
          .select("id, user_id, product_id, rating, created_at, updated_at")
          .eq("product_id", key)
          .order("updated_at", { ascending: false });

        const mappedFallback: ProductReviewItem[] = (fallbackRows || []).map((row: any) => ({
          id: String(row.id),
          user_id: String(row.user_id),
          product_id: String(row.product_id),
          rating: Number(row.rating) || 0,
          review: null,
          reviewer_name: null,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }));
        setDishReviews(mappedFallback);
        const own = user?.id ? mappedFallback.find((r) => r.user_id === user.id) : undefined;
        setReviewDraftRating(own?.rating || dishRatings[key] || 0);
        setReviewDraftText(own?.review || "");
        return;
      }

      const mapped: ProductReviewItem[] = (data || []).map((row: any) => ({
        id: String(row.id),
        user_id: String(row.user_id),
        product_id: String(row.product_id),
        rating: Number(row.rating) || 0,
        review: typeof row.review === "string" ? row.review : null,
        reviewer_name: typeof row.reviewer_name === "string" ? row.reviewer_name : null,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));
      setDishReviews(mapped);
      const own = user?.id ? mapped.find((r) => r.user_id === user.id) : undefined;
      setReviewDraftRating(own?.rating || dishRatings[key] || 0);
      setReviewDraftText(own?.review || "");
    } catch (err) {
      console.warn("Error cargando reseñas del producto:", err);
      setDishReviews([]);
    } finally {
      setIsLoadingReviews(false);
    }
  }, [user?.id, dishRatings]);

  const handleRateDish = useCallback(async (dishId: string | number, stars: number) => {
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return;
    const key = String(dishId);
    setReviewDraftRating(stars);
    setReviewError(null);
    setDishRatings((prev) => {
      const next = { ...prev, [key]: stars };
      try {
        localStorage.setItem("traigo_dish_ratings", JSON.stringify(next));
      } catch {}
      return next;
    });
    showToast(`¡Calificaste este plato con ${stars} ${stars === 1 ? "estrella" : "estrellas"}!`);

    try {
      const uid = user?.id;
      if (uid) {
        const displayName = (profile?.full_name || user?.user_metadata?.full_name || "Cliente Traigo").trim();
        const { error: upsertErr } = await supabase
          .from("product_ratings")
          .upsert(
            {
              user_id: uid,
              product_id: key,
              rating: stars,
              reviewer_name: displayName,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,product_id" }
          );

        if (upsertErr) {
          // Fallback without reviewer_name if migration isn't on remote yet
          await supabase
            .from("product_ratings")
            .upsert(
              { user_id: uid, product_id: key, rating: stars, updated_at: new Date().toISOString() },
              { onConflict: "user_id,product_id" }
            );
        }

        const { data: prodRow } = await supabase
          .from("products")
          .select("rating, rating_count")
          .eq("id", key)
          .single();

        if (prodRow) {
          syncProductRatingInState(key, Number(prodRow.rating) || 0, Number(prodRow.rating_count) || 0);
        }
        void fetchDishReviews(key);
      }
    } catch (err) {
      console.warn("Error guardando calificación en Supabase:", err);
    }
  }, [user?.id, user?.user_metadata?.full_name, profile?.full_name, syncProductRatingInState, fetchDishReviews]);

  const handleSubmitDishReview = useCallback(async (dishId: string | number) => {
    const key = String(dishId);
    const validation = validateProductReview(reviewDraftRating, reviewDraftText, { requireText: true });
    if (!validation.valid) {
      setReviewError(validation.error || "Revisa los datos de tu reseña.");
      return;
    }

    setReviewError(null);
    setIsSubmittingReview(true);

    try {
      const uid = user?.id;
      if (!uid) {
        setReviewError("Inicia sesión para publicar una reseña.");
        return;
      }

      // Verificar que solo exista una reseña por cuenta para este producto
      const alreadyPublished = dishReviews.some(
        (r) => r.user_id === uid && Boolean(r.review && r.review.trim().length > 0)
      );
      if (alreadyPublished) {
        setReviewError("Solo puedes publicar una reseña por cuenta en este plato.");
        return;
      }

      const displayName = (
        profile?.full_name ||
        user?.user_metadata?.full_name ||
        "Cliente Traigo"
      ).trim();

      const { error: upsertErr } = await supabase
        .from("product_ratings")
        .upsert(
          {
            user_id: uid,
            product_id: key,
            rating: reviewDraftRating,
            review: validation.cleanedReview,
            reviewer_name: displayName,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,product_id" }
        );

      if (upsertErr) {
        console.warn("Error guardando reseña en Supabase:", upsertErr);
        setReviewError(
          upsertErr.code === "42501"
            ? "Ya publicaste tu reseña para este plato."
            : "No se pudo guardar la reseña en este momento. Intenta nuevamente."
        );
        return;
      }

      setDishRatings((prev) => {
        const next = { ...prev, [key]: reviewDraftRating };
        try {
          localStorage.setItem("traigo_dish_ratings", JSON.stringify(next));
        } catch {}
        return next;
      });

      const { data: prodRow } = await supabase
        .from("products")
        .select("rating, rating_count")
        .eq("id", key)
        .single();

      if (prodRow) {
        syncProductRatingInState(key, Number(prodRow.rating) || 0, Number(prodRow.rating_count) || 0);
      }

      setIsReviewComposerOpen(false);
      setReviewDraftText("");
      await fetchDishReviews(key);
      showToast("¡Reseña publicada con éxito!");
    } catch (err) {
      console.warn("Error enviando reseña:", err);
      setReviewError("Ocurrió un error al publicar tu reseña.");
    } finally {
      setIsSubmittingReview(false);
    }
  }, [user?.id, user?.user_metadata?.full_name, reviewDraftRating, reviewDraftText, dishReviews, profile?.full_name, syncProductRatingInState, fetchDishReviews]);

  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);
  const [isRestaurantDetailOpen, setIsRestaurantDetailOpen] = useState<boolean>(false);
  const [viewingCart, setViewingCart] = useState<boolean>(false);
  const [viewingDish, setViewingDish] = useState<Dish | null>(null);
  const [dishImageIndex, setDishImageIndex] = useState<number>(0);
  const dishCarouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDishImageIndex(0);
    setReviewError(null);
    setIsReviewComposerOpen(false);
    if (dishCarouselRef.current) {
      dishCarouselRef.current.scrollLeft = 0;
    }
    if (viewingDish?.id) {
      const key = String(viewingDish.id);
      setReviewDraftRating(dishRatings[key] || 0);
      setReviewDraftText("");
      void fetchDishReviews(viewingDish.id);
    } else {
      setDishReviews([]);
      setReviewDraftRating(0);
      setReviewDraftText("");
    }
  }, [viewingDish?.id]);

  // Modal de mensajes y llamadas con cada conductor (estilo motocarro)
  const [messagesModalOpen, setMessagesModalOpen] = useState<boolean>(false);
  const [customerMessagesBadgeCount] = useState<number>(0);

  // Modal de información y detalle de pedidos
  const [orderDetailsModalOpen, setOrderDetailsModalOpen] = useState<boolean>(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<ActiveFoodOrder | Order | null>(null);

  const handleOpenOrderDetails = (order: ActiveFoodOrder | Order) => {
    setSelectedOrderDetails(order);
    setOrderDetailsModalOpen(true);
  };

  const handleCancelActiveOrder = async (orderId?: string) => {
    const targetId = orderId || activeFoodOrder?.id;
    let hasAssignedDriver = Boolean(activeFoodOrder?.driverId);
    let currentDbStatus = (activeFoodOrder?.dbStatus || "").toLowerCase();

    // Verificar estado real en Supabase si es una orden persistida
    if (user && targetId && !String(targetId).startsWith("DOM-")) {
      try {
        const { data: realOrder } = await supabase
          .from("orders")
          .select("driver_id, status")
          .eq("id", targetId)
          .maybeSingle();

        if (realOrder) {
          hasAssignedDriver = Boolean(realOrder.driver_id);
          currentDbStatus = String(realOrder.status || "").toLowerCase();
        }
      } catch {}
    }

    const isUnaccepted =
      !hasAssignedDriver ||
      !currentDbStatus ||
      currentDbStatus === "solicitado" ||
      currentDbStatus.includes("pendiente");

    if (!isUnaccepted && orderElapsedSeconds >= 120) {
      showToast("⚠️ Han pasado más de 2 minutos. El restaurante ya preparó tu pedido y no es posible cancelarlo.");
      return;
    }
    try {
      setOrderDetailsModalOpen(false);
      setSelectedOrderDetails(null);
      setActiveFoodOrder(null);
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("traigo_active_food_order");
        } catch {}
      }
      if (user) {
        if (orderId && !String(orderId).startsWith("DOM-")) {
          await supabase.from("orders").update({ status: "cancelado" }).eq("id", orderId);
        } else {
          await supabase
            .from("orders")
            .update({ status: "cancelado" })
            .eq("client_id", user.id)
            .in("status", ["solicitado", "en_camino", "confirmado"]);
        }
        fetchOrders();
      }
      try {
        if (mapInstance.current) {
          toggleFoodRouteLine(mapInstance.current, false);
          toggleFoodMarkers(mapInstance.current, false);
        }
      } catch {}
      showToast("Pedido cancelado correctamente");
    } catch (err: any) {
      console.warn("Aviso al cancelar pedido:", err);
      showToast("Pedido cancelado");
    }
  };

  // Modal de chat en pantalla completa con el conductor o domiciliario
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatTitle] = useState<string>("Juan Pablo Pérez");
  const [chatSubtitle] = useState<string>("Chevrolet Onix · UER 482");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollCustomerChatToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  };

  // Estado del Bottom Sheet y arrastre fluido con framer-motion y Snap Points reales
  const [snap, setSnap] = useState<SheetSnap>("mid");
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sheetY = useMotionValue(0);

  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<Map | null>(null);
  const currentMapStyleRef = useRef<string>(MAP_STYLE_DARK);
  const userMarkerRef = useRef<Marker | null>(null);
  const driverMarkerRef = useRef<Marker | null>(null);
  const foodCourierMarkerRef = useRef<Marker | null>(null);
  const restaurantMarkerRef = useRef<Marker | null>(null);
  const userCoordsRef = useRef<[number, number] | null>(userCoords);

  useEffect(() => {
    userCoordsRef.current = userCoords;
  }, [userCoords]);

    // Si no hay ubicación guardada pero el dispositivo tiene GPS disponible, detectarla automáticamente.
  // Si no se puede captar la ubicación (permisos denegados o desactivados en el SO), mostrar modal instructivo.
  useEffect(() => {
    if (userCoords) return;

    const autoLocate = async () => {
      let locationAcquired = false;

      try {
        if (Capacitor.isNativePlatform()) {
          const perm = await Geolocation.checkPermissions();
          if (perm.location !== "granted") {
            const req = await Geolocation.requestPermissions();
            if (req.location !== "granted") {
              // Si el usuario no concedió permisos nativos al iniciar, mostrar modal instructivo
              setTimeout(() => {
                setShowLocationPromptModal(true);
              }, 1200);
              return;
            }
          }

          const pos = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000,
          });
          const { latitude, longitude } = pos.coords;
          if (!isNaN(latitude) && !isNaN(longitude)) {
            const coords: [number, number] = [longitude, latitude];
            userCoordsRef.current = coords;
            setUserCoords(coords);
            localStorage.setItem("traigo_accepted_coords", JSON.stringify(coords));
            locationAcquired = true;
          }
          return;
        }
      } catch {
        // Fallback a geolocation web si el nativo no está disponible
      }

      if (!locationAcquired && "geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            if (!isNaN(latitude) && !isNaN(longitude)) {
              const coords: [number, number] = [longitude, latitude];
              userCoordsRef.current = coords;
              setUserCoords(coords);
              localStorage.setItem("traigo_accepted_coords", JSON.stringify(coords));
            }
          },
          () => {
            // Cuando no capte la ubicación al entrar a la app, mostrar el modal de configuraciones
            setTimeout(() => {
              setShowLocationPromptModal(true);
            }, 1200);
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      } else if (!locationAcquired && !Capacitor.isNativePlatform()) {
        setShowLocationPromptModal(true);
      }
    };

    autoLocate();
  }, [userCoords]);

  // Enfocar directamente la cámara del mapa en el punto del usuario cuando las coordenadas estén listas
  useEffect(() => {
    if (userCoords && mapInstance.current) {
      renderUserMarker(mapInstance.current, confirmState === "loading", userCoords);
      updateMapRoutes(mapInstance.current, userCoords);
      mapInstance.current.flyTo({
        center: userCoords,
        zoom: 15.5,
        duration: 900,
        essential: true,
      });
    }
  }, [userCoords]);

  // Obtener producto por ID (desde dishes o menús)
  const getDishById = (id: string) => {
    const found = dishes.find((d) => d.id === id);
    if (found) return found;
    for (const m of merchants) {
      const item = m.menu.find((x) => x.id === id);
      if (item) {
        return {
          id: item.id,
          restaurant_id: m.id,
          restaurant_name: m.name,
          name: item.name,
          desc: item.desc,
          price: item.price,
          img: item.img,
          category: "comida_rapida" as const,
          likes_count: 50,
        };
      }
    }
    return null;
  };

  const cartCount = Object.values(cartItems).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cartItems).reduce((sum, [itemId, qty]) => {
    const item = getDishById(itemId);
    return sum + (item ? item.price * qty : 0);
  }, 0);
  const activeDeliveryFee = useMemo(
    () => getActiveDeliveryFee(systemSettings),
    [systemSettings]
  );
  const deliveryFeeAmount = Math.max(0, Number(activeDeliveryFee.amount) || 0);
  const finalCartTotal = cartTotal + (cartCount > 0 ? deliveryFeeAmount : 0);

  const addToCart = (dishId: string, _dishName?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCartItems((prev) => ({
      ...prev,
      [dishId]: (prev[dishId] || 0) + 1,
    }));
    // Silencioso por petición del usuario: sin toast ni modal al agregar producto
  };

  const removeFromCart = (dishId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCartItems((prev) => {
      const next = { ...prev };
      if (next[dishId] > 1) {
        next[dishId] -= 1;
      } else {
        delete next[dishId];
      }
      return next;
    });
  };

  const removeEntireItemFromCart = (dishId: string) => {
    setCartItems((prev) => {
      const next = { ...prev };
      delete next[dishId];
      return next;
    });
  };

  const handleToggleLike = async (dishId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isLiked = !!likedDishes[dishId];
    setLikedDishes((prev) => {
      const updated = { ...prev, [dishId]: !isLiked };
      try {
        localStorage.setItem("traigo_liked_dishes", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setDishes((prev) =>
      prev.map((d) => {
        if (d.id === dishId) {
          const newLikes = isLiked ? Math.max(0, d.likes_count - 1) : d.likes_count + 1;
          return { ...d, likes_count: newLikes };
        }
        return d;
      })
    );

    try {
      const uid = user?.id;
      if (uid) {
        if (isLiked) {
          await supabase.from("product_likes").delete().match({ user_id: uid, product_id: dishId });
        } else {
          await supabase.from("product_likes").upsert({ user_id: uid, product_id: dishId }, { onConflict: "user_id,product_id" });
        }
      }
    } catch (err) {
      console.warn("Error sincronizando favorito en Supabase:", err);
    }
  };

  // Soporte directo por WhatsApp
  const handleOpenWhatsApp = () => {
    const rawPhone = systemSettings?.support_phone || "+57 318 159 8293";
    const phone = rawPhone.replace(/\D/g, "");
    const text = encodeURIComponent(
      `¡Hola Soporte Traigo! Mi nombre es ${profile?.full_name || "Cliente"} y necesito asistencia con mi cuenta.`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
  };

  // Guardar cambios en el perfil (Configuración)
  const handleSaveProfile = async () => {
    if (!profileName.trim()) {
      showToast("El nombre no puede estar vacío");
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await updateProfile({
        full_name: profileName.trim(),
        phone: profilePhone.trim(),
        avatar_url: profileAvatar.trim(),
      });
      if (error) {
        showToast("Error al guardar: " + error);
      } else {
        showToast("✅ Perfil actualizado correctamente");
      }
    } catch (err: any) {
      showToast("Error: " + err.message);
    } finally {
      setSavingProfile(false);
    }
  };


  // Subir foto de perfil desde el dispositivo (galeria / camara) y recorte circular estilo WhatsApp
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [showLocationPromptModal, setShowLocationPromptModal] = useState<boolean>(false);
  const [cropImageSrc, setCropImageSrc] = useState<string>("");
  const [cropZoom, setCropZoom] = useState<number>(1);
  const [cropOffset, setCropOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [cropNatural, setCropNatural] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const cropDragRef = useRef<{ startX: number; startY: number; startOx: number; startOy: number; active: boolean }>({
    startX: 0,
    startY: 0,
    startOx: 0,
    startOy: 0,
    active: false,
  });

  const CROP_BOX_SIZE = 280;
  const cropBaseScale =
    cropNatural.width && cropNatural.height
      ? Math.max(CROP_BOX_SIZE / cropNatural.width, CROP_BOX_SIZE / cropNatural.height)
      : 1;
  const cropDispW = cropNatural.width * cropBaseScale * cropZoom;
  const cropDispH = cropNatural.height * cropBaseScale * cropZoom;
  const cropMaxOffsetX = Math.max(0, (cropDispW - CROP_BOX_SIZE) / 2);
  const cropMaxOffsetY = Math.max(0, (cropDispH - CROP_BOX_SIZE) / 2);
  const cropClampedX = Math.max(-cropMaxOffsetX, Math.min(cropMaxOffsetX, cropOffset.x));
  const cropClampedY = Math.max(-cropMaxOffsetY, Math.min(cropMaxOffsetY, cropOffset.y));

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Selecciona un archivo de imagen valido");
      return;
    }
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const src = readerEvent.target?.result as string;
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        setCropImageSrc(src);
        setCropNatural({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
        setCropZoom(1);
        setCropOffset({ x: 0, y: 0 });
        setCropModalOpen(true);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    cropDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOx: cropClampedX,
      startOy: cropClampedY,
      active: true,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropDragRef.current.active) return;
    const dx = e.clientX - cropDragRef.current.startX;
    const dy = e.clientY - cropDragRef.current.startY;
    const rawX = cropDragRef.current.startOx + dx;
    const rawY = cropDragRef.current.startOy + dy;
    setCropOffset({
      x: Math.max(-cropMaxOffsetX, Math.min(cropMaxOffsetX, rawX)),
      y: Math.max(-cropMaxOffsetY, Math.min(cropMaxOffsetY, rawY)),
    });
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cropDragRef.current.active) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      cropDragRef.current.active = false;
    }
  };

  const applyCroppedAvatar = () => {
    if (!cropImageSrc || !cropNatural.width || !cropNatural.height) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const OUTPUT_SIZE = 360;
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const scaleRatio = cropNatural.width / (cropDispW || 1);
      const sx = (cropDispW / 2 - CROP_BOX_SIZE / 2 - cropClampedX) * scaleRatio;
      const sy = (cropDispH / 2 - CROP_BOX_SIZE / 2 - cropClampedY) * scaleRatio;
      const sw = CROP_BOX_SIZE * scaleRatio;
      const sh = CROP_BOX_SIZE * scaleRatio;

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      setProfileAvatar(dataUrl);
      setCropModalOpen(false);
      showToast("Foto ajustada. Recuerda pulsar 'Guardar Cambios'");
    };
    img.src = cropImageSrc;
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText(null);
    }, 2800);
  };

  // Estados y manejadores de Permisos de la Aplicación (Cliente)
  const [clientSoundPerm, setClientSoundPerm] = useState<boolean>(true);
  const [clientLocationPerm, setClientLocationPerm] = useState<boolean>(true);
  const [clientPushPerm, setClientPushPerm] = useState<boolean>(true);
  const [clientCameraPerm, setClientCameraPerm] = useState<boolean>(true);
  const [clientMicPerm, setClientMicPerm] = useState<boolean>(false);
  const [clientChatPerm, setClientChatPerm] = useState<boolean>(() => {
    try {
      return localStorage.getItem("traigo_perm_chat") !== "false";
    } catch {
      return true;
    }
  });

  const requestClientLocationPerm = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const res = await Geolocation.requestPermissions();
        if (res.location === "granted") {
          setClientLocationPerm(true);
          showToast("✅ Permiso de GPS concedido por el teléfono");
          return;
        }
      } catch (e) {
        console.warn("GPS nativo:", e);
      }
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setClientLocationPerm(true);
          showToast("✅ Permiso de GPS concedido");
        },
        () => {
          setClientLocationPerm(false);
          showToast("⚠️ Activa el GPS en los ajustes de tu teléfono");
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  const requestClientPushPerm = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await AlertService.initHighPriorityChannel();
        const res = await LocalNotifications.requestPermissions();
        if (res.display === "granted") {
          setClientPushPerm(true);
          showToast("✅ Notificaciones activas en el teléfono");
          return;
        }
      } catch (e) {
        console.warn("Notificaciones nativas:", e);
      }
    }
    if ("Notification" in window) {
      try {
        const res = await Notification.requestPermission();
        if (res === "granted") {
          setClientPushPerm(true);
          showToast("✅ Permiso de notificaciones concedido");
        } else {
          setClientPushPerm(false);
          showToast("⚠️ Notificaciones bloqueadas");
        }
      } catch {
        setClientPushPerm(true);
      }
    }
  };

  const requestClientCameraPerm = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        setClientCameraPerm(true);
        showToast("✅ Permiso de cámara concedido por el teléfono");
      } else {
        setClientCameraPerm(true);
        showToast("✅ Permiso de cámara activado");
      }
    } catch (e) {
      if (Capacitor.isNativePlatform()) {
        setClientCameraPerm(true);
        showToast("✅ Permiso de cámara activado en la aplicación");
      } else {
        setClientCameraPerm(false);
        showToast("⚠️ El navegador bloqueó la cámara");
      }
    }
  };

  const requestClientMicPerm = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setClientMicPerm(true);
        showToast("✅ Permiso de micrófono concedido por el teléfono");
      } else {
        setClientMicPerm(true);
        showToast("✅ Permiso de micrófono activado");
      }
    } catch (e) {
      if (Capacitor.isNativePlatform()) {
        setClientMicPerm(true);
        showToast("✅ Permiso de micrófono activado en la aplicación");
      } else {
        setClientMicPerm(false);
        showToast("⚠️ El navegador bloqueó el micrófono");
      }
    }
  };

  // Puntos de snap en píxeles (translateY desde la posición inferior)
  // full: 0 (completamente visible) | mid: intermedio | peek: contraído
  const getSnaps = (currentMode: Mode, status: typeof confirmState, pendingOrder: PendingOrder | null) => {
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const maxH = Math.round(vh * 0.85);

    if (currentMode === "ride") {
      // En modo ride la altura es compacta y adaptativa al contenido (sin espacio vacío abajo)
      return {
        full: 0,
        mid: 0,
        peek: status === "done" ? 110 : 80,
      };
    } else {
      // En modo comida el catálogo se expande hasta el 85vh
      const peekY = pendingOrder ? Math.max(0, maxH - 270) : Math.max(0, maxH - 160);
      const midY = Math.round(maxH * 0.40);
      return {
        full: 0,
        mid: midY,
        peek: Math.max(midY, peekY),
      };
    }
  };

  // Posicionar el Bottom Sheet con animación de resorte usando framer-motion
  const setSheetSnap = (targetSnap: SheetSnap, withAnimation = true, overrideMode?: Mode) => {
    setSnap(targetSnap);
    const currentMode = overrideMode ?? mode;
    const snaps = getSnaps(currentMode, confirmState, pendingFoodOrder);
    const targetY = snaps[targetSnap] ?? snaps.mid;

    if (withAnimation) {
      animate(sheetY, targetY, {
        type: "spring",
        damping: 32,
        stiffness: 300,
        mass: 0.8,
      });
    } else {
      sheetY.set(targetY);
    }

    if (sheetRef.current) {
      sheetRef.current.classList.toggle("is-full", targetSnap === "full");
    }
  };

  // Cálculo de snapPoints al terminar el arrastre usando posición y velocidad (inercia)
  const handleDragEnd = (_: any, info: PanInfo) => {
    const snaps = getSnaps(mode, confirmState, pendingFoodOrder);
    const curY = sheetY.get();
    const vy = info.velocity.y; // Velocidad del gesto en px/s

    const projectedY = curY + vy * 0.16;

    let targetSnap: SheetSnap = "mid";

    if (mode === "ride") {
      targetSnap = curY > 50 || vy > 300 ? "peek" : "mid";
    } else {
      if (vy < -400) {
        targetSnap = curY > snaps.mid + 30 ? "mid" : "full";
      } else if (vy > 400) {
        targetSnap = curY < snaps.mid - 30 ? "mid" : "peek";
      } else {
        const candidates: SheetSnap[] = ["full", "mid", "peek"];
        targetSnap = candidates.reduce((prev, curr) => {
          const prevDiff = Math.abs(snaps[prev] - projectedY);
          const currDiff = Math.abs(snaps[curr] - projectedY);
          return currDiff < prevDiff ? curr : prev;
        }, "mid" as SheetSnap);
      }
    }

    setSheetSnap(targetSnap, true);
  };

  // Sincronizar posición del sheet al cambiar modo, estado de confirmación o resize
  useEffect(() => {
    if (mode !== "ride") return;
    setSheetSnap(snap, false);
    const onResize = () => setSheetSnap(snap, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode, confirmState, pendingFoodOrder]);

  // Auto-scroll del chat al nuevo mensaje sin bloquear el scroll hacia arriba
  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => {
        scrollCustomerChatToBottom(false);
      }, 40);
    }
  }, [chatOpen]);

  // Calcula LngLatBounds seguros [SW, NE] para que MapLibre nunca invierta longitudes y mande la cámara a otro continente
  const getSafeBounds = (
    a: [number, number],
    b: [number, number]
  ): [[number, number], [number, number]] => [
    [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
    [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
  ];

  // Traza la ruta vial real desde el domiciliario hasta el punto exacto del usuario (llegando hasta el puntico verde)
  const updateFoodRouteToUser = async (
    map: Map,
    fromCoords: [number, number],
    toUserCoords: [number, number]
  ) => {
    const foodStreetCoords = await getStreetRoute(fromCoords, toUserCoords);
    const foodRouteSource = map.getSource("food-route") as any;
    if (foodRouteSource) {
      if (foodStreetCoords && foodStreetCoords.length >= 2) {
        foodRouteSource.setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: foodStreetCoords,
          },
        });
      } else {
        foodRouteSource.setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: [],
          },
        });
      }
    }
  };

  // Actualizar fuentes de rutas en el mapa cuando cambie la posición del usuario
  const updateMapRoutes = async (map: Map, coords: [number, number], courierFromCoords?: [number, number]) => {
    const nearby = getNearbyLocations(coords);
    const effectiveCourierCoords = courierFromCoords || activeFoodOrder?.courierCoords || nearby.courierCoords;

    await Promise.all([
      // Obtener ruta vial real para el viaje (conductor -> usuario)
      getStreetRoute(nearby.driverCoords, coords).then((streetCoords) => {
        const routeSource = map.getSource("route") as any;
        if (routeSource) {
          if (streetCoords && streetCoords.length >= 2) {
            routeSource.setData({
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: streetCoords,
              },
            });
          } else {
            // Limpiar si no hay coordenadas de calle reales para no pintar líneas rectas
            routeSource.setData({
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: [],
              },
            });
          }
        }
      }),

      // Obtener ruta vial real para domicilios (domiciliario -> punto exacto del usuario)
      updateFoodRouteToUser(map, effectiveCourierCoords, coords),
    ]);
  };

  // Actualizar marcador de usuario (solo se dibuja si el usuario aceptó su ubicación)
  const renderUserMarker = (map: Map, isSearching: boolean, coords: [number, number] | null = userCoords) => {
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (!coords) return; // ¡NO RENDERIZAR MARCADOR SI NO HAY UBICACIÓN ACEPTADA!

    const uEl = document.createElement("div");
    uEl.className = "relative flex items-center justify-center cursor-pointer";

    if (isSearching) {
      uEl.innerHTML = `
        <div class="absolute h-64 w-64 rounded-full border-2 border-brand-500/60 bg-brand-500/10 radar-circle pointer-events-none"></div>
        <div class="absolute h-64 w-64 rounded-full border-2 border-brand-500/40 bg-brand-500/10 radar-circle-delay pointer-events-none"></div>
        <div class="flex flex-col items-center select-none pointer-events-none z-10">
          <div style="background: rgba(15,23,42,0.92); border: 1.5px solid #10b981; color: #34d399; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 9999px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); margin-bottom: 3px; white-space: nowrap;">
            📍 Tu ubicación
          </div>
          <div class="relative h-6 w-6 rounded-full bg-brand-500 border-[3.5px] border-white shadow-float pulse-ring"></div>
        </div>
      `;
    } else {
      uEl.innerHTML = `
        <div class="flex flex-col items-center select-none pointer-events-none">
          <div style="background: rgba(15,23,42,0.92); border: 1.5px solid #10b981; color: #34d399; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 9999px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); margin-bottom: 3px; white-space: nowrap;">
            📍 Tu ubicación
          </div>
          <div class="h-5 w-5 rounded-full bg-brand-500 border-[3px] border-white shadow-float pulse-ring"></div>
        </div>
      `;
    }

    userMarkerRef.current = new Marker({ element: uEl }).setLngLat(coords).addTo(map);
  };

  // Crear o quitar el marcador del auto del conductor
  const toggleDriverMarker = (map: Map, show: boolean, coords: [number, number] = userCoords || DEFAULT_ORIGIN) => {
    if (driverMarkerRef.current) {
      driverMarkerRef.current.remove();
      driverMarkerRef.current = null;
    }

    if (show) {
      const nearby = getNearbyLocations(coords);
      const dEl = document.createElement("div");
      dEl.className = "relative flex items-center justify-center select-none cursor-pointer";
      dEl.style.width = "38px";
      dEl.style.height = "38px";
      dEl.innerHTML = `
        <div style="position: relative; width: 38px; height: 38px; border-radius: 50%; background: #0f172a; border: 2px solid #ffffff; box-shadow: 0 4px 14px -1px rgba(15, 23, 42, 0.45), 0 2px 4px -1px rgba(0, 0, 0, 0.1); display: flex; align-items: center; justify-content: center;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.6 5H8.4a2 2 0 0 0-1.9 1.3L5 10l-2-2"/>
            <path d="M7 14h.01"/>
            <path d="M17 14h.01"/>
            <rect width="18" height="8" x="3" y="10" rx="2"/>
            <path d="M5 18v2"/>
            <path d="M19 18v2"/>
          </svg>
          <span style="position: absolute; top: -1px; right: -1px; width: 9px; height: 9px; border-radius: 50%; background: #10b981; border: 1.8px solid #ffffff; box-shadow: 0 0 4px rgba(16, 185, 129, 0.8);"></span>
        </div>
      `;
      driverMarkerRef.current = new Marker({ element: dEl }).setLngLat(nearby.driverCoords).addTo(map);
    }
  };

  // Marcador de Domicilios: ÚNICAMENTE el Domiciliario en moto (NUNCA mostrar marcador del restaurante en el mapa)
  const toggleFoodMarkers = (
    map: Map,
    show: boolean,
    userOrBaseCoords: [number, number] = userCoords || DEFAULT_ORIGIN,
    explicitCourierCoords?: [number, number]
  ) => {
    if (foodCourierMarkerRef.current) {
      foodCourierMarkerRef.current.remove();
      foodCourierMarkerRef.current = null;
    }
    if (restaurantMarkerRef.current) {
      restaurantMarkerRef.current.remove();
      restaurantMarkerRef.current = null;
    }

    if (show) {
      const nearby = getNearbyLocations(userOrBaseCoords);
      const targetCourierCoords = explicitCourierCoords || activeFoodOrder?.courierCoords || nearby.courierCoords;

      // Marcador único del Domiciliario en moto (solo cuando ya aceptó el pedido)
      const cEl = document.createElement("div");
      cEl.className = "flex flex-col items-center select-none cursor-pointer";
      cEl.innerHTML = `
        <div style="background: rgba(16,185,129,0.95); border: 1.5px solid #ffffff; color: #022c22; font-size: 10px; font-weight: 900; padding: 2px 8px; border-radius: 9999px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); margin-bottom: 4px; white-space: nowrap;">
          🛵 Domiciliario
        </div>
        <div class="h-11 w-11 rounded-full bg-emerald-500 border-[3px] border-white shadow-xl grid place-items-center text-white scale-105">
          <svg class="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <circle cx="18.5" cy="17.5" r="3.5"/>
            <circle cx="5.5" cy="17.5" r="3.5"/>
            <circle cx="15" cy="5" r="1"/>
            <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
          </svg>
        </div>
      `;
      foodCourierMarkerRef.current = new Marker({ element: cEl }).setLngLat(targetCourierCoords).addTo(map);
    }
  };

  // Trazar o esconder la ruta de viajes
  const toggleRouteLine = (map: Map, show: boolean) => {
    if (map.getLayer("route")) {
      map.setLayoutProperty("route", "visibility", show ? "visible" : "none");
    }
    if (map.getLayer("route-casing")) {
      map.setLayoutProperty("route-casing", "visibility", show ? "visible" : "none");
    }
  };

  // Trazar o esconder la ruta del domicilio
  const toggleFoodRouteLine = (map: Map, show: boolean) => {
    if (map.getLayer("food-route")) {
      map.setLayoutProperty("food-route", "visibility", show ? "visible" : "none");
    }
    if (map.getLayer("food-route-casing")) {
      map.setLayoutProperty("food-route-casing", "visibility", show ? "visible" : "none");
    }
  };

  const updateMapForMode = (
    map: Map,
    currentMode: Mode,
    rideStatus: typeof confirmState,
    pendingOrder: PendingOrder | null,
    coords: [number, number] | null = userCoordsRef.current || userCoords
  ) => {
    const effectiveCoords = coords || DEFAULT_ORIGIN;
    const nearby = getNearbyLocations(effectiveCoords);
    const isFoodAccepted = Boolean(
      activeFoodOrder &&
        activeFoodOrder.driverId &&
        (activeFoodOrder.dbStatus === "confirmado" ||
          activeFoodOrder.dbStatus === "en_camino" ||
          activeFoodOrder.dbStatus === "en_sitio")
    );
    const isFoodSearching = Boolean(activeFoodOrder && !isFoodAccepted);
    const courierCoords = activeFoodOrder?.courierCoords || nearby.courierCoords;

    // Solo dibujar marcador de usuario si este ya lo aceptó y existe
    if (coords) {
      renderUserMarker(map, rideStatus === "loading" || isFoodSearching, coords);
    } else if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (currentMode === "ride") {
      if (isFoodAccepted) {
        toggleFoodRouteLine(map, true);
        toggleFoodMarkers(map, true, effectiveCoords, courierCoords);
      } else {
        toggleFoodRouteLine(map, false);
        toggleFoodMarkers(map, false);
      }

      if (rideStatus === "done") {
        toggleRouteLine(map, true);
        toggleDriverMarker(map, true, effectiveCoords);
        map.fitBounds(getSafeBounds(effectiveCoords, nearby.driverCoords), {
          padding: { top: 120, bottom: 270, left: 50, right: 50 },
          duration: 800,
          maxZoom: 16.0,
          minZoom: 13.0,
        });
      } else if (isFoodAccepted) {
        toggleRouteLine(map, false);
        toggleDriverMarker(map, false);
        map.fitBounds(getSafeBounds(courierCoords, effectiveCoords), {
          padding: { top: 120, bottom: 290, left: 60, right: 60 },
          duration: 900,
          maxZoom: 15.8,
          minZoom: 13.0,
        });
      } else {
        toggleRouteLine(map, false);
        toggleDriverMarker(map, false);
        // Enfocar ÚNICAMENTE en la ubicación del usuario (incluyendo mientras busca domiciliario)
        if (coords) {
          map.flyTo({ center: coords, zoom: 15.5, duration: 800, essential: true });
        }
      }
    } else {
      // Modo Domicilios
      toggleRouteLine(map, false);
      toggleDriverMarker(map, false);

      if (pendingOrder || isFoodAccepted) {
        toggleFoodRouteLine(map, true);
        toggleFoodMarkers(map, true, effectiveCoords, courierCoords);
        map.fitBounds(getSafeBounds(courierCoords, effectiveCoords), {
          padding: { top: 120, bottom: 310, left: 60, right: 60 },
          duration: 900,
          maxZoom: 15.8,
          minZoom: 13.0,
        });
      } else {
        toggleFoodRouteLine(map, false);
        toggleFoodMarkers(map, false);
        // Enfocar ÚNICAMENTE si existen coordenadas reales del usuario
        if (coords) {
          map.easeTo({ center: coords, zoom: 15.5, duration: 800 });
        }
      }
    }
  };

  // Configurar capas y fuentes GeoJSON del mapa sobre el estilo base activo
  const setupMapSourcesAndLayers = (map: Map, isDark: boolean) => {
    // Ocultar capas de lugares y puntos de interés (solo carreteras limpias)
    const layers = map.getStyle().layers || [];
    layers.forEach((l) => {
      if (l.id.startsWith("place_") || l.id.startsWith("poi_")) {
        try {
          map.setLayoutProperty(l.id, "visibility", "none");
        } catch {
          // Capas protegidas
        }
      }
    });

    const effectiveCoords = userCoordsRef.current || userCoords || DEFAULT_ORIGIN;
    const nearby = getNearbyLocations(effectiveCoords);

    // 1. Capa de ruta de viajes
    if (!map.getSource("route")) {
      map.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: nearby.driverRoute,
          },
        },
      });
    }

    if (!map.getLayer("route-casing")) {
      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": isDark ? "#020617" : "#ffffff", "line-width": 8 },
      });
    }

    if (!map.getLayer("route")) {
      map.addLayer({
        id: "route",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": isDark ? "#10b981" : "#0f172a", "line-width": 4.5 },
      });
    }

    // Etiquetas mejoradas de lugares y comercios (sin vectores de viviendas/edificios)
    addLaJagua3DLayers(map, { isDark: true, is3D: false, beforeId: "route-casing" });

    // 2. Capa de ruta del domicilio en camino
    if (!map.getSource("food-route")) {
      map.addSource("food-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: nearby.foodRoute,
          },
        },
      });
    }

    if (!map.getLayer("food-route-casing")) {
      map.addLayer({
        id: "food-route-casing",
        type: "line",
        source: "food-route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": "#ffffff", "line-width": 8 },
      });
    }

    if (!map.getLayer("food-route")) {
      map.addLayer({
        id: "food-route",
        type: "line",
        source: "food-route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": "#10b981", "line-width": 4.5 },
      });
    }

    // Si el usuario ya tiene ubicación, dibujarlo
    const currentCoords = userCoordsRef.current || userCoords;
    if (currentCoords) {
      renderUserMarker(map, confirmState === "loading", currentCoords);
    }

    // Cargar geometrías viales reales sin cruzar manzanas
    updateMapRoutes(map, effectiveCoords);

    // Sincronizar capas según estado inicial/actual
    updateMapForMode(map, mode, confirmState, pendingFoodOrder, currentCoords);
  };

  // Inicialización del Mapa (Carto Dark Matter 2D con etiquetas claras de lugares)
  useEffect(() => {
    if (!mapContainer.current) return;
    if (mapInstance.current) {
      mapInstance.current.resize();
      return;
    }

    currentMapStyleRef.current = MAP_STYLE_DARK;

    const map = new Map({
      container: mapContainer.current,
      style: MAP_STYLE_DARK,
      center: userCoords || DEFAULT_ORIGIN,
      zoom: userCoords ? 16.5 : 15.5,
      pitch: 0,
      maxPitch: 0,
      bearing: 0,
      attributionControl: false,
      pitchWithRotate: false,
    });

    map.on("style.load", () => {
      setupMapSourcesAndLayers(map, true);

      // Si el usuario ya tiene ubicación, enfocar el mapa inmediatamente en sus coordenadas
      const currentCoords = userCoordsRef.current || userCoords;
      if (currentCoords) {
        map.jumpTo({ center: currentCoords, zoom: 15.5 });
      }
    });

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // Cambio de modo (Viajes / Domicilios / Carros / Entregas) - Memoizado para rendimiento móvil
  const handleModeChange = useCallback((newMode: Mode) => {
    setMode(newMode);
    setSelectedMerchant(null);
    setIsRestaurantDetailOpen(false);
    setViewingCart(false);

    if (newMode === "food") return;

    setSheetSnap("mid", true, newMode);
    const activeCoords = userCoordsRef.current || userCoords;
    if (mapInstance.current) {
      requestAnimationFrame(() => {
        if (!mapInstance.current) return;
        if (activeCoords && newMode === "ride") {
          renderUserMarker(mapInstance.current, confirmState === "loading", activeCoords);
        }
        if (newMode === "ride") {
          updateMapForMode(mapInstance.current, newMode, confirmState, pendingFoodOrder, activeCoords);
        }
      });
    }
  }, [confirmState, pendingFoodOrder, userCoords, activeFoodOrder]);

  // Callbacks estables para evitar re-renderizados innecesarios de componentes hijos
  const handleBottomNavChange = useCallback((tab: NavTab) => {
    if ((tab === "domicilios" || tab === "comida") && systemSettings.food_module_enabled !== false) {
      handleModeChange("food");
    } else if (tab === "carros" && systemSettings.cars_module_enabled !== false) {
      handleModeChange("cars");
    } else if ((tab === "entregas" || tab === "servicios") && systemSettings.delivery_module_enabled !== false) {
      handleModeChange("delivery");
    } else if (tab === "motos" && systemSettings.motocarro_module_enabled !== false) {
      setRideVehicle("moto");
      handleModeChange("ride");
    }
  }, [handleModeChange, systemSettings.food_module_enabled, systemSettings.cars_module_enabled, systemSettings.delivery_module_enabled, systemSettings.motocarro_module_enabled]);

  const handleOpenDrawer = useCallback(() => setDrawerOpen(true), []);
  const handleCloseMessagesModal = useCallback(() => setMessagesModalOpen(false), []);

  // Navegación directa desde un evento hacia su restaurante asociado en la vista de Comida
  const handleOpenRestaurantFromEvent = useCallback(
    (restaurantId: string) => {
      if (systemSettings.food_module_enabled === false) {
        showToast("El módulo de Comida no está disponible en este momento");
        return;
      }
      setEventsViewOpen(false);
      setViewingCart(false);
      setViewingDish(null);
      setMode("food");

      const found = merchants.find((m) => String(m.id) === String(restaurantId));
      if (found) {
        setSelectedMerchant(found);
        setIsRestaurantDetailOpen(true);
        setPendingEventRestaurantId(null);
      } else {
        setPendingEventRestaurantId(restaurantId);
        void fetchDbData(true);
      }
    },
    [merchants, fetchDbData, systemSettings.food_module_enabled]
  );

  useEffect(() => {
    if (!pendingEventRestaurantId) return;
    const found = merchants.find(
      (m) => String(m.id) === String(pendingEventRestaurantId)
    );
    if (found) {
      setSelectedMerchant(found);
      setIsRestaurantDetailOpen(true);
      setPendingEventRestaurantId(null);
    }
  }, [merchants, pendingEventRestaurantId]);

  const shouldShowEventPopup = useMemo(() => {
    if (!popupEvent) return false;
    if (
      eventsViewOpen ||
      drawerOpen ||
      viewingDish ||
      isRestaurantDetailOpen ||
      viewingCart ||
      messagesModalOpen ||
      orderDetailsModalOpen ||
      confirmState === "loading"
    ) {
      return false;
    }
    return dismissedPopupSignature !== getPopupSignature(popupEvent);
  }, [
    popupEvent,
    dismissedPopupSignature,
    eventsViewOpen,
    drawerOpen,
    viewingDish,
    isRestaurantDetailOpen,
    viewingCart,
    messagesModalOpen,
    orderDetailsModalOpen,
    confirmState,
  ]);

  const activeRideDriver = useMemo(() => {
    if (confirmState === "done") {
      return {
        name: "Juan Pablo Pérez",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
        vehicle: "Chevrolet Onix · UER 482",
        phone: "300 123 4567",
      };
    }
    if (activeFoodOrder) {
      return {
        name: "Carlos Ramírez",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
        vehicle: `Moto AKT 125 · Domiciliario (${activeFoodOrder.restaurantName})`,
        phone: "310 987 6543",
      };
    }
    return null;
  }, [confirmState, activeFoodOrder?.restaurantName]);

  // Botón GPS: Obtiene ubicación en tiempo real del teléfono/navegador y enfoca el mapa de inmediato
  const handleRecenter = async () => {
    if (locateState === "loading") return;
    setLocateState("loading");

    const applyCoords = (lat: number, lng: number) => {
      if (isNaN(lat) || isNaN(lng)) {
        setLocateState("idle");
        return;
      }
      const coords: [number, number] = [lng, lat];
      userCoordsRef.current = coords;
      setUserCoords(coords);
      localStorage.setItem("traigo_accepted_coords", JSON.stringify(coords));

      if (mapInstance.current) {
        renderUserMarker(mapInstance.current, confirmState === "loading", coords);
        updateMapRoutes(mapInstance.current, coords);
        updateMapForMode(mapInstance.current, mode, confirmState, pendingFoodOrder, coords);
        mapInstance.current.flyTo({
          center: coords,
          zoom: 16,
          duration: 900,
          essential: true,
        });
      }

      setLocateState("success");
      setTimeout(() => {
        setLocateState("idle");
      }, 2000);
    };

    // 1. Si estamos en Capacitor nativo (Android), usar Geolocation nativo prioritariamente
    if (Capacitor.isNativePlatform()) {
      try {
        const permStatus = await Geolocation.checkPermissions();
        if (permStatus.location !== "granted") {
          const req = await Geolocation.requestPermissions();
          if (req.location !== "granted") {
            setLocateState("idle");
            showToast("⚠️ Activa los permisos de ubicación en tu teléfono para fijar tu posición");
            setShowLocationPromptModal(true);
            return;
          }
        }

        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
        });

        applyCoords(pos.coords.latitude, pos.coords.longitude);
        return;
      } catch (err: any) {
        console.warn("Aviso Geolocation nativo:", err);
        // Si falla por timeout o servicio, intentar fallback de navegador
      }
    }

    // 2. Fallback estándar para Web o en caso de excepción
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyCoords(pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.warn("Aviso GPS fallback:", err);
          setLocateState("idle");
          showToast("⚠️ Activa los permisos de ubicación en tu teléfono para fijar tu posición");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setLocateState("idle");
      showToast("⚠️ Tu navegador o teléfono no soporta geolocalización");
    }
  };

  // PEDIR VIAJE: Registra la solicitud en Supabase y mantiene el estado de búsqueda 'loading'
  // HASTA que un conductor real acepte el viaje (UPDATE en DB con status='confirmado' y driver_id no nulo)
  const handleConfirmClick = async (selectedPax?: "1" | "2" | "more") => {
    if (confirmState !== "idle") return;

    const chosenPax = selectedPax || passengers;
    if (selectedPax) setPassengers(selectedPax);
    setIsSelectingPax(false);
    setDriverSelectStep("vehicle");

    const activeCoords = userCoordsRef.current || userCoords;
    if (!activeCoords) {
      showToast("📍 Por favor activa tu ubicación GPS antes de pedir viaje");
      handleRecenter();
      return;
    }

    setConfirmState("loading");
    setRideStartTime(Date.now());
    recordTodayOrder(); // Encender racha (streak) inmediatamente al pedir viaje

    if (mapInstance.current) {
      renderUserMarker(mapInstance.current, true, activeCoords);
      toggleDriverMarker(mapInstance.current, false);
      toggleRouteLine(mapInstance.current, false);
      mapInstance.current.flyTo({ center: activeCoords, zoom: 15.5, duration: 800, essential: true });
    }

    const rideFare = rideVehicle === "carro"
      ? (chosenPax === "1" ? 14000 : chosenPax === "2" ? 16500 : 20000)
      : 10000;

    if (user) {
      try {
        const { data: newOrder, error } = await supabase
          .from("orders")
          .insert({
            order_type: rideVehicle === "carro" ? "carro" : "motocarro",
            client_id: user.id,
            description: `Viaje en ${rideVehicle === "carro" ? "Moto Carro" : "Moto"} (${rideVehicle === "carro" ? (chosenPax === "more" ? "3 personas" : `${chosenPax} persona${chosenPax === "2" ? "s" : ""}`) : "1 persona"})`,
            pickup_address: "Punto de recogida",
            dropoff_address: "Destino solicitado",
            contact_phone: profile?.phone || "300 123 4567",
            status: "solicitado", // ESTRICTAMENTE SOLICITADO
            amount: rideFare,
            payment_method: "efectivo",
            pickup_lng: activeCoords ? activeCoords[0] : null,
            pickup_lat: activeCoords ? activeCoords[1] : null,
          })
          .select("id, client_id, status, amount, order_type, pickup_lng, pickup_lat")
          .single();

        if (!error && newOrder) {
          recordTodayOrder();
          setActiveRideOrder(newOrder as unknown as Order);
          fetchOrders();
        }
      } catch (err) {
        console.warn("Aviso al crear orden de viaje:", err);
      }
    }
  };

  // Escuchar en tiempo real cuando un conductor acepte el viaje solicitado
  useEffect(() => {
    if (!activeRideOrder?.id) return;

    const channel = supabase
      .channel(`passenger-ride-status-${activeRideOrder.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${activeRideOrder.id}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (updated && updated.status === "confirmado" && updated.driver_id) {
            setConfirmState("done");
            showToast("¡Un mototaxi aceptó tu viaje y está en camino!");
            setUserPoints((p) => p + 50);

            if (mapInstance.current) {
              const map = mapInstance.current;
              const currentActiveCoords = userCoordsRef.current || userCoords;
              if (currentActiveCoords) {
                const driverLat = updated.driver_lat || currentActiveCoords[1] + 0.003;
                const driverLng = updated.driver_lng || currentActiveCoords[0] + 0.003;
                renderUserMarker(map, false, currentActiveCoords);
                toggleDriverMarker(map, true, [driverLng, driverLat]);
                updateMapRoutes(map, currentActiveCoords).finally(() => {
                  toggleRouteLine(map, true);
                });
                map.fitBounds(getSafeBounds(currentActiveCoords, [driverLng, driverLat]), {
                  padding: { top: 130, bottom: 270, left: 60, right: 60 },
                  duration: 1000,
                  maxZoom: 16.0,
                  minZoom: 13.0,
                });
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeRideOrder?.id]);

  // Escuchar en tiempo real (y sincronizar con base de datos) el estado del pedido de domicilio activo
  useEffect(() => {
    if (!activeFoodOrder?.id || activeFoodOrder.id.startsWith("DOM-")) return;

    const applyFoodOrderUpdate = async (dbRow: any) => {
      if (!dbRow) return;
      if (dbRow.status === "finalizado" || dbRow.status === "cancelado") {
        setActiveFoodOrder(null);
        try {
          localStorage.removeItem("traigo_active_food_order");
        } catch {}
        if (mapInstance.current) {
          const map = mapInstance.current;
          toggleFoodRouteLine(map, false);
          toggleFoodMarkers(map, false);
          const currentActiveCoords = userCoordsRef.current || userCoords;
          if (currentActiveCoords) {
            renderUserMarker(map, false, currentActiveCoords);
            map.flyTo({ center: currentActiveCoords, zoom: 16, duration: 800, essential: true });
          }
        }
        if (dbRow.status === "finalizado") {
          showToast("✅ ¡Tu pedido ha sido entregado con éxito!");
        }
        fetchOrders();
        return;
      }

      const nextFoodOrder = await buildActiveFoodOrderFromDb(dbRow, activeFoodOrder);
      setActiveFoodOrder((prev) => {
        const wasAccepted = Boolean(
          prev?.driverId && (prev.dbStatus === "confirmado" || prev.dbStatus === "en_camino" || prev.dbStatus === "en_sitio")
        );
        const nowAccepted = Boolean(
          nextFoodOrder.driverId &&
            (nextFoodOrder.dbStatus === "confirmado" ||
              nextFoodOrder.dbStatus === "en_camino" ||
              nextFoodOrder.dbStatus === "en_sitio")
        );

        if (!wasAccepted && nowAccepted) {
          showToast(`🛵 ¡${nextFoodOrder.driverName || "Un domiciliario"} aceptó tu pedido y va por él!`);
        } else if (prev?.dbStatus === "confirmado" && nextFoodOrder.dbStatus === "en_camino") {
          showToast("🛵 ¡El domiciliario ya recogió tu pedido y viene hacia tu ubicación!");
        }
        return nextFoodOrder;
      });

      try {
        localStorage.setItem("traigo_active_food_order", JSON.stringify(nextFoodOrder));
      } catch {}

      if (mapInstance.current) {
        const map = mapInstance.current;
        const currentActiveCoords = userCoordsRef.current || userCoords || DEFAULT_ORIGIN;
        const isAccepted = Boolean(
          nextFoodOrder.driverId &&
            (nextFoodOrder.dbStatus === "confirmado" ||
              nextFoodOrder.dbStatus === "en_camino" ||
              nextFoodOrder.dbStatus === "en_sitio")
        );

        if (isAccepted) {
          const nearby = getNearbyLocations(currentActiveCoords);
          const courierCoords = nextFoodOrder.courierCoords || nearby.courierCoords;
          renderUserMarker(map, false, currentActiveCoords);
          toggleFoodMarkers(map, true, currentActiveCoords, courierCoords);
          updateFoodRouteToUser(map, courierCoords, currentActiveCoords).finally(() => {
            toggleFoodRouteLine(map, true);
          });
          map.fitBounds(getSafeBounds(courierCoords, currentActiveCoords), {
            padding: { top: 130, bottom: 290, left: 60, right: 60 },
            duration: 900,
            maxZoom: 16.0,
            minZoom: 13.0,
          });
        } else {
          // Mientras sigue en 'solicitado' (Buscando domiciliario): NO mostrar restaurante ni domiciliario ni ruta
          renderUserMarker(map, true, currentActiveCoords);
          toggleFoodMarkers(map, false);
          toggleFoodRouteLine(map, false);
        }
      }
    };

    let isChannelSubscribed = false;
    let lastFallbackSyncAt = 0;

    const fetchOrderFallback = async () => {
      const now = Date.now();
      if (now - lastFallbackSyncAt < 5000) return;
      lastFallbackSyncAt = now;
      try {
        const { data: row } = await supabase
          .from("orders")
          .select("*")
          .eq("id", activeFoodOrder.id)
          .maybeSingle();
        if (row) {
          void applyFoodOrderUpdate(row);
        }
      } catch {}
    };

    const channel = supabase
      .channel(`passenger-food-order-${activeFoodOrder.id}_${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${activeFoodOrder.id}`,
        },
        (payload) => {
          void applyFoodOrderUpdate(payload.new);
        }
      )
      .subscribe((status) => {
        isChannelSubscribed = status === "SUBSCRIBED";
      });

    // Respaldo ligero cada 30 s ÚNICAMENTE si el canal Realtime no está SUBSCRIBED
    const pollInterval = setInterval(() => {
      if (!isChannelSubscribed) {
        void fetchOrderFallback();
      }
    }, 30_000);

    // Al volver de segundo plano, sincronizar una vez por si se perdió algún evento
    const handleOrderVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchOrderFallback();
      }
    };
    document.addEventListener("visibilitychange", handleOrderVisibility);

    return () => {
      clearInterval(pollInterval);
      document.removeEventListener("visibilitychange", handleOrderVisibility);
      supabase.removeChannel(channel);
    };
  }, [activeFoodOrder?.id, buildActiveFoodOrderFromDb]);

  // Cancelar viaje para volver al estado inicial (con regla de 2 minutos tras aceptación)
  const handleCancelRide = async () => {
    if (confirmState === "done" && rideStartTime) {
      const elapsed = Math.floor((Date.now() - rideStartTime) / 1000);
      if (elapsed >= 120) {
        showToast("⚠️ Han pasado más de 2 minutos. El mototaxi ya está en camino a recogerte y no puede cancelarse.");
        return;
      }
    }
    if (activeRideOrder?.id) {
      await supabase
        .from("orders")
        .update({ status: "cancelado" })
        .eq("id", activeRideOrder.id);
    }
    setActiveRideOrder(null);
    setRideStartTime(null);
    setConfirmState("idle");
    setIsSelectingPax(false);
    setDriverSelectStep("vehicle");
    showToast("Viaje cancelado");
    const activeCoords = userCoordsRef.current || userCoords;
    if (mapInstance.current && activeCoords) {
      renderUserMarker(mapInstance.current, false, activeCoords);
      toggleDriverMarker(mapInstance.current, false);
      toggleRouteLine(mapInstance.current, false);
      mapInstance.current.flyTo({ center: activeCoords, zoom: 15, duration: 800, essential: true });
    }
  };

  // Confirmar y pagar pedido de comida en el carrito
  const handleConfirmOrder = async () => {
    if (cartCount === 0) return;

    const currentActiveCoords = userCoordsRef.current || userCoords || DEFAULT_ORIGIN;
    const nearby = getNearbyLocations(currentActiveCoords);

    const itemsSummary = Object.entries(cartItems)
      .map(([id, qty]) => {
        const dish = getDishById(id);
        return `${qty}x ${dish?.name || id}`;
      })
      .join(", ");

    const orderItemsList: ActiveFoodOrderItem[] = Object.entries(cartItems).map(([id, qty]) => {
      const dish = getDishById(id);
      return {
        name: dish?.name || "Plato especial",
        qty,
        img: dish?.img || "",
        price: (dish?.price || 0) * qty,
      };
    });

    const firstDish = getDishById(Object.keys(cartItems)[0]);
    const restName = selectedMerchant?.name || firstDish?.restaurant_name || "Restaurante Aliado Traigo";

    const trackingCode = `TRG-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    let createdOrderId = `DOM-${Date.now().toString().slice(-4)}`;
    let createdStartTime = Date.now();

    if (user) {
      try {
        const feeTag =
          deliveryFeeAmount === 0
            ? `Envío (${activeDeliveryFee.label}): Gratis`
            : `Envío (${activeDeliveryFee.label}): ${money(deliveryFeeAmount)}`;
        const { data: insertedOrder, error: insertErr } = await supabase
          .from("orders")
          .insert({
            order_type: "domicilio",
            client_id: user.id,
            description: `[COD:${trackingCode}] Pedido de Comida: ${itemsSummary} · ${feeTag}`,
            pickup_address: restName,
            dropoff_address: "Ubicación GPS del cliente",
            pickup_lng: nearby.restaurantCoords[0],
            pickup_lat: nearby.restaurantCoords[1],
            dropoff_lng: currentActiveCoords[0],
            dropoff_lat: currentActiveCoords[1],
            contact_phone: profile?.phone || "300 123 4567",
            status: "solicitado",
            amount: finalCartTotal,
            payment_method: "efectivo",
          })
          .select("*")
          .single();

        if (!insertErr && insertedOrder?.id) {
          createdOrderId = String(insertedOrder.id);
          if (insertedOrder.created_at) {
            createdStartTime = new Date(insertedOrder.created_at).getTime();
          }
        }
        recordTodayOrder();
      } catch (err: any) {
        console.warn("Aviso al guardar orden:", err?.message);
      }
    }

    const newOrderObj: ActiveFoodOrder = {
      id: createdOrderId,
      trackingCode,
      items: orderItemsList,
      restaurantName: restName,
      total: finalCartTotal,
      status: "Buscando domiciliario...",
      dbStatus: "solicitado",
      driverId: null,
      createdAt: "Hace un momento",
      startTime: createdStartTime,
    };

    setActiveFoodOrder(newOrderObj);
    try {
      localStorage.setItem("traigo_active_food_order", JSON.stringify(newOrderObj));
    } catch {}

    if (user) {
      fetchOrders();
    }

    showToast("🔍 Pedido confirmado. Buscando domiciliario cercano...");

    const earnedPoints = Math.round(finalCartTotal);
    setUserPoints((p) => p + earnedPoints);
    setCartItems({});
    setViewingCart(false);
    setSelectedMerchant(null);
    setIsRestaurantDetailOpen(false);
    setViewingDish(null);
    setRideVehicle("moto");
    setMode("ride");
    setSheetSnap("mid", true, "ride");

    // Mantener el mapa centrado exactamente en la ubicación del usuario mientras busca domiciliario
    // (sin mostrar marcador de restaurante ni ruta hasta que el domiciliario acepte en la base de datos)
    if (mapInstance.current) {
      const map = mapInstance.current;
      renderUserMarker(map, true, currentActiveCoords);
      toggleRouteLine(map, false);
      toggleDriverMarker(map, false);
      toggleFoodRouteLine(map, false);
      toggleFoodMarkers(map, false);

      map.flyTo({
        center: currentActiveCoords,
        zoom: 16,
        duration: 850,
        essential: true,
      });
    }
  };

  // Enviar mensaje en el chat (formulario o chips rápidos)
  const handleSendMessage = (e?: React.FormEvent, textToSend?: string) => {
    if (e) e.preventDefault();
    const text = (textToSend || chatInput).trim();
    if (!text) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text,
      time: "Ahora",
    };

    setChatMessages((prev) => [...prev, newMsg]);
    setChatInput("");
    setTimeout(() => {
      scrollCustomerChatToBottom(true);
    }, 40);

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "driver",
          text: "¡Perfecto, te veo ahí! Ya estoy doblando en la esquina.",
          time: "Ahora",
        },
      ]);
      setTimeout(() => {
        scrollCustomerChatToBottom(true);
      }, 40);
    }, 1800);
  };

  return (
    <div className={`relative w-full h-[100dvh] flex justify-center overflow-hidden font-sans select-none transition-colors ${
      isDarkMode ? "bg-[#0f172a] text-slate-100" : "bg-slate-100 text-slate-900"
    }`}>
      
      {/* Contenedor adaptable a cualquier pantalla */}
      <div id="app" className={`relative w-full h-full mx-auto overflow-hidden transition-colors ${
        isDarkMode ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900"
      }`}>
        
        {/* MAPA DE CARRETERAS */}
        <div ref={mapContainer} id="map" className="absolute inset-0 z-0 w-full h-full" />

        {/* ENCABEZADO FLOTANTE: ISLA DINÁMICA DE ANCHO CONTINUO SIN DOBLE SALTO */}
        <header className="absolute top-0 inset-x-0 z-30 px-3 sm:px-4 pt-[max(env(safe-area-inset-top),14px)] pb-2 pointer-events-none bg-transparent">
          <div className="relative w-full max-w-lg mx-auto bg-transparent">
            {/* BOTÓN DE LAS 3 RAYAS (MENÚ DE USUARIO): POSICIONADO ABSOLUTO A LA IZQUIERDA */}
            {mode === "ride" && !drawerOpen && !isSelectingPax && confirmState !== "loading" && (
              <div className="absolute left-0 top-0 z-10 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Abrir menú de usuario"
                  className="tap w-12 h-12 aspect-square rounded-full border bg-slate-900 border-white/15 text-white hover:bg-slate-800 shadow-[0_10px_28px_rgba(0,0,0,0.65)] flex items-center justify-center cursor-pointer active:scale-95"
                >
                  <Menu className="h-5 w-5 stroke-[2.2] shrink-0" />
                </button>
              </div>
            )}

            {/* BOTÓN DE MENSAJES Y LLAMADAS: POSICIONADO ABSOLUTO A LA DERECHA */}
            {mode === "ride" && !messagesModalOpen && !isSelectingPax && confirmState !== "loading" && systemSettings.chat_module_enabled !== false && clientChatPerm && (
              <div className="absolute right-0 top-0 z-10 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => setMessagesModalOpen(true)}
                  aria-label="Mensajes y llamadas"
                  title="Mensajes y llamadas con conductores"
                  className="tap w-12 h-12 aspect-square rounded-full border bg-slate-900 border-white/15 text-white hover:bg-slate-800 shadow-[0_10px_28px_rgba(0,0,0,0.65)] flex items-center justify-center cursor-pointer active:scale-95 relative"
                >
                  <MessageCircle className="h-5 w-5 stroke-[2.2] shrink-0 text-white" />
                  {customerMessagesBadgeCount > 0 && (
                    <span
                      className={`absolute -top-1 -right-1 z-20 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black font-mono flex items-center justify-center leading-none text-white bg-emerald-500 shadow-sm pointer-events-none ring-2 ${
                        isDarkMode ? "ring-slate-900" : "ring-white"
                      }`}
                      aria-label={`${customerMessagesBadgeCount} mensajes no leídos`}
                    >
                      {confirmState === "done" && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 -z-10" />
                      )}
                      {customerMessagesBadgeCount}
                    </span>
                  )}
                </button>
              </div>
            )}


            {/* CONTENEDOR DE LA ISLA DINÁMICA: MORPH LÍQUIDO EN 2 ETAPAS ESTILO IPHONE (1° LADOS, 2° ABAJO) */}
            {mode === "ride" && confirmState !== "done" && (
              <div
                ref={paxSelectorRef}
                className="relative z-20 w-full pointer-events-none flex justify-center"
              >
                <motion.div
                  initial={false}
                  animate={
                    confirmState === "loading"
                      ? {
                          width: "calc(100% - 0px)",
                          height: 52,
                          borderRadius: 24,
                          backgroundColor: "#151518",
                          borderColor: "rgba(16, 185, 129, 0.35)",
                        }
                      : isSelectingPax
                      ? {
                          width: ["calc(100% - 116px)", "calc(100% - 0px)", "calc(100% - 0px)"],
                          height: [48, 50, 164],
                          borderRadius: [24, 25, 28],
                          backgroundColor: ["#10b981", "#151518", "#151518"],
                          borderColor: [
                            "rgba(52, 211, 153, 0.9)",
                            "rgba(255, 255, 255, 0.14)",
                            "rgba(255, 255, 255, 0.14)",
                          ],
                        }
                      : hasIslandAnimated
                      ? {
                          width: ["calc(100% - 0px)", "calc(100% - 0px)", "calc(100% - 116px)"],
                          height: [164, 48, 48],
                          borderRadius: [28, 24, 24],
                          backgroundColor: ["#151518", "#10b981", "#10b981"],
                          borderColor: [
                            "rgba(255, 255, 255, 0.14)",
                            "rgba(52, 211, 153, 0.9)",
                            "rgba(52, 211, 153, 0.9)",
                          ],
                        }
                      : {
                          width: "calc(100% - 116px)",
                          height: 48,
                          borderRadius: 24,
                          backgroundColor: "#10b981",
                          borderColor: "rgba(52, 211, 153, 0.9)",
                        }
                  }
                  transition={
                    confirmState === "loading"
                      ? { duration: 0.28, ease: [0.32, 0.72, 0, 1] }
                      : isSelectingPax
                      ? {
                          duration: 0.42,
                          times: [0, 0.42, 1],
                          ease: [0.22, 1.12, 0.36, 1],
                        }
                      : hasIslandAnimated
                      ? {
                          duration: 0.34,
                          times: [0, 0.55, 1],
                          ease: [0.32, 0.72, 0, 1],
                        }
                      : { duration: 0 }
                  }
                  style={{
                    willChange: "width, height, border-radius, background-color, transform",
                    transform: "translateZ(0)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                  className={`pointer-events-auto border overflow-hidden select-none transform-gpu flex items-center justify-center ${
                    confirmState === "loading"
                      ? "shadow-[0_18px_45px_rgba(0,0,0,0.72)]"
                      : isSelectingPax
                      ? "shadow-[0_24px_60px_rgba(0,0,0,0.78)]"
                      : "shadow-[0_10px_28px_rgba(16,185,129,0.4)]"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {confirmState === "loading" ? (
                      <motion.div
                        key="loading"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.12 }}
                        className="w-full h-full flex items-center justify-between gap-2 px-3.5 text-white whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <svg className="h-4 w-4 animate-spin text-emerald-400 shrink-0" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
                            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          <span className="text-xs font-black truncate text-white whitespace-nowrap">
                            Buscando {rideVehicle === "carro" ? "carro" : "moto"}…
                          </span>
                          <span className="text-xs font-extrabold text-emerald-400 shrink-0 whitespace-nowrap">
                            · {money(rideVehicle === "carro" ? (passengers === "1" ? 14000 : passengers === "2" ? 16500 : 20000) : 10000)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCancelRide}
                          className="tap p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                          title="Cancelar búsqueda"
                        >
                          <X className="h-3.5 w-3.5 text-white" />
                        </button>
                      </motion.div>
                    ) : isSelectingPax ? (
                      <motion.div
                        key="selecting"
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.14, delay: 0.08 }}
                        className="w-full h-full p-4 text-white"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          {driverSelectStep === "vehicle" ? (
                            /* PASO 1: SOLO LOS 2 CUADROS LIMPIOS (MOTO CARRO Y MOTO) */
                            <motion.div
                              key="step-vehicle"
                              initial={{ opacity: 0, x: -12, scale: 0.98 }}
                              animate={{ opacity: 1, x: 0, scale: 1 }}
                              exit={{ opacity: 0, x: -12, scale: 0.98 }}
                              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                              style={{ willChange: "transform, opacity" }}
                              className="space-y-3 transform-gpu"
                            >
                              <div className="flex items-center justify-between px-1 h-7 gap-2">
                                <div className="flex items-center gap-1.5 text-slate-200 min-w-0">
                                  <Users className="h-4 w-4 text-emerald-400 shrink-0" />
                                  <span className="text-xs sm:text-[13px] font-black tracking-wide text-white truncate">
                                    ¿Qué conductor necesitas?
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setIsSelectingPax(false)}
                                  className="tap p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                                  title="Cerrar"
                                >
                                  <X className="h-4 w-4 text-white" />
                                </button>
                              </div>

                              <div className="grid grid-cols-2 gap-2.5 w-full">
                                {/* Cuadro 1: Moto Carro con logo de Tuk-Tuk */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRideVehicle("carro");
                                    setDriverSelectStep("prices");
                                  }}
                                  className="tap group transform-gpu flex flex-col items-center justify-center h-[90px] px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 hover:border-emerald-500/60 cursor-pointer active:scale-95 shadow-sm text-center"
                                >
                                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-1.5 shadow-inner">
                                    <TukTukIcon className="h-6 w-6" />
                                  </div>
                                  <span className="text-sm font-black text-white tracking-wide">Moto Carro</span>
                                </button>

                                {/* Cuadro 2: Moto */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRideVehicle("moto");
                                    setDriverSelectStep("prices");
                                  }}
                                  className="tap group transform-gpu flex flex-col items-center justify-center h-[90px] px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 hover:border-emerald-500/60 cursor-pointer active:scale-95 shadow-sm text-center"
                                >
                                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-1.5 shadow-inner">
                                    <Bike className="h-6 w-6" />
                                  </div>
                                  <span className="text-sm font-black text-white tracking-wide">Moto</span>
                                </button>
                              </div>
                            </motion.div>
                          ) : (
                            /* PASO 2: PRECIOS INSTANTÁNEOS CON ANIMACIÓN LÍQUIDA */
                            <motion.div
                              key={`step-prices-${rideVehicle}`}
                              initial={{ opacity: 0, x: 14, scale: 0.97 }}
                              animate={{ opacity: 1, x: 0, scale: 1 }}
                              exit={{ opacity: 0, x: 14, scale: 0.97 }}
                              transition={{ duration: 0.18, ease: [0.22, 1.08, 0.36, 1] }}
                              style={{ willChange: "transform, opacity" }}
                              className="space-y-3 transform-gpu"
                            >
                              <div className="flex items-center justify-between px-1 h-7 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setDriverSelectStep("vehicle")}
                                  className="tap flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                                >
                                  <ChevronLeft className="h-4 w-4" />
                                  <span>Volver</span>
                                </button>
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs sm:text-[13px] font-black tracking-wide text-white truncate">
                                    Precios en {rideVehicle === "carro" ? "Moto Carro" : "Moto"}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsSelectingPax(false);
                                    setDriverSelectStep("vehicle");
                                  }}
                                  className="tap p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                                  title="Cerrar"
                                >
                                  <X className="h-4 w-4 text-white" />
                                </button>
                              </div>

                              {/* Opciones según vehículo: Moto solo 1 persona, Moto Carro hasta 3 */}
                              {rideVehicle === "carro" ? (
                                <div className="grid grid-cols-3 gap-2 w-full">
                                  {[
                                    { id: "1" as const, label: "1 persona", price: 14000 },
                                    { id: "2" as const, label: "2 personas", price: 16500 },
                                    { id: "more" as const, label: "3 personas", price: 20000 },
                                  ].map((opt, idx) => (
                                    <motion.button
                                      key={opt.id}
                                      type="button"
                                      initial={{ opacity: 0, y: 8, scale: 0.94 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={{
                                        duration: 0.2,
                                        delay: idx * 0.04,
                                        ease: [0.22, 1.1, 0.36, 1],
                                      }}
                                      onClick={() => handleConfirmClick(opt.id)}
                                      className="tap group transform-gpu flex flex-col items-center justify-center h-[90px] px-2 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 hover:border-emerald-500/60 cursor-pointer active:scale-95 shadow-sm text-center"
                                    >
                                      <span className="text-xs sm:text-[13px] font-black text-white leading-tight">{opt.label}</span>
                                      <span className="text-xs sm:text-[13px] font-black text-emerald-400 mt-1.5">
                                        {money(opt.price)}
                                      </span>
                                    </motion.button>
                                  ))}
                                </div>
                              ) : (
                                <div className="w-full">
                                  <motion.button
                                    type="button"
                                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{
                                      duration: 0.2,
                                      ease: [0.22, 1.1, 0.36, 1],
                                    }}
                                    onClick={() => handleConfirmClick("1")}
                                    className="tap group transform-gpu flex items-center justify-between h-[90px] px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 hover:border-emerald-500/60 cursor-pointer active:scale-95 shadow-sm w-full"
                                  >
                                    <div className="flex items-center gap-3.5">
                                      <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-inner">
                                        <Bike className="h-6 w-6" />
                                      </div>
                                      <div className="text-left">
                                        <div className="text-sm font-black text-white">1 persona</div>
                                        <div className="text-xs text-slate-400 font-medium">Viaje individual seguro</div>
                                      </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                      <span className="text-sm sm:text-base font-black text-emerald-400">
                                        {money(10000)}
                                      </span>
                                      <span className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">Pedir viaje</span>
                                    </div>
                                  </motion.button>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    ) : (
                      <motion.button
                        key="collapsed"
                        id="btn-confirm"
                        type="button"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.1 }}
                        onClick={() => {
                          setHasIslandAnimated(true);
                          setDriverSelectStep("vehicle");
                          setIsSelectingPax(true);
                        }}
                        className="tap w-full h-full px-4 rounded-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.97] flex items-center justify-center gap-2 cursor-pointer text-slate-950 whitespace-nowrap"
                      >
                        <CarTaxiFront className="h-4.5 w-4.5 text-slate-950 stroke-[2.4] shrink-0" />
                        <span className="text-[14px] font-black tracking-wide whitespace-nowrap">
                          Pedir conductor
                        </span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
          </div>
        </header>

        {/* CONTROLES FLOTANTES A LA DERECHA (A LA MITAD): RACHA + GPS + 3D/2D (ADAPTABLES A CUALQUIER PANTALLA) */}
        {mode === "ride" && (
          <div className="absolute right-2.5 sm:right-4 top-[46%] sm:top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-[clamp(6px,1.4dvh,10px)]">
            {systemSettings.streak_module_enabled !== false && !viewingDish && !viewingCart && !messagesModalOpen && !orderDetailsModalOpen && (
              <FloatingStreakBadge
                inline
                isDarkMode={isDarkMode}
                onIgnited={() => showToast("🔥 ¡Racha de pedidos encendida! +1 día consecutivo")}
              />
            )}

            <button
              id="btn-gps"
              onClick={handleRecenter}
              disabled={locateState === "loading"}
              className={`tap w-[clamp(38px,10.5vw,48px)] h-[clamp(38px,10.5vw,48px)] max-w-[6.2dvh] max-h-[6.2dvh] rounded-full shadow-float grid place-items-center transition-all duration-300 active:scale-90 cursor-pointer ${
                locateState === "success"
                  ? isDarkMode
                    ? "bg-slate-800 text-emerald-400 ring-2 ring-emerald-500/50 border border-emerald-500/40"
                    : "bg-white text-emerald-600 ring-2 ring-emerald-400/50 shadow-md"
                  : isDarkMode
                  ? "bg-slate-800 text-brand-400 border border-slate-700 hover:bg-slate-700"
                  : "bg-white text-slate-800 hover:bg-slate-50"
              }`}
              aria-label="Mi ubicación real"
              title={
                locateState === "loading"
                  ? "Detectando ubicación..."
                  : locateState === "success"
                  ? "Ubicación enfocada"
                  : "Detectar mi ubicación GPS"
              }
            >
              {locateState === "loading" ? (
                <Loader2 className="w-[42%] h-[42%] animate-spin text-brand-500" />
              ) : locateState === "success" ? (
                <Check className="w-[45%] h-[45%] text-emerald-500 stroke-[2.5] animate-in zoom-in-75 duration-200" />
              ) : (
                <LocateFixed className="w-[42%] h-[42%] text-brand-500" />
              )}
            </button>
          </div>
        )}

        {/* TARJETA DE SEGUIMIENTO DE DOMICILIO FLOTANTE (ESPACIADA, CON INFORMACIÓN COMPLETA Y SIN BOTÓN X) */}
        {mode === "ride" && activeFoodOrder && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="fixed inset-x-4 max-w-md mx-auto z-30 pointer-events-auto"
            style={{
              bottom: "calc(98px + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <div
              onClick={() => handleOpenOrderDetails(activeFoodOrder)}
              className={`rounded-2xl border p-3.5 transition-colors shadow-[0_16px_40px_rgba(0,0,0,0.25)] cursor-pointer ${
                isDarkMode
                  ? "bg-slate-900 border-slate-700/80 text-white shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
                  : "bg-white border-slate-200/90 text-slate-900 shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
              }`}
            >
              {/* Fila superior: Estado de búsqueda o Repartidor asignado, Restaurante, Total y Cronómetro */}
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  {activeFoodOrder.driverId &&
                  (activeFoodOrder.dbStatus === "confirmado" ||
                    activeFoodOrder.dbStatus === "en_camino" ||
                    activeFoodOrder.dbStatus === "en_sitio") ? (
                    <>
                      <div className="relative shrink-0">
                        {activeFoodOrder.driverAvatar ? (
                          <img
                            src={activeFoodOrder.driverAvatar}
                            alt={activeFoodOrder.driverName || "Domiciliario"}
                            className="h-10 w-10 rounded-xl object-cover border border-white dark:border-slate-700 shadow-2xs"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-emerald-500 text-white font-black text-sm flex items-center justify-center border border-white dark:border-slate-700 shadow-2xs">
                            <Bike className="h-5 w-5" />
                          </div>
                        )}
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-1.5 ring-white dark:ring-slate-900" />
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className={`font-black text-sm leading-none truncate ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            {activeFoodOrder.driverName || "Domiciliario Traigo"}
                          </p>
                          <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5 shrink-0">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {activeFoodOrder.driverRating || 4.9}
                          </span>
                        </div>
                        <p className={`text-xs font-semibold mt-1 truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                            {activeFoodOrder.status}
                          </span>{" "}
                          · {activeFoodOrder.restaurantName} ·{" "}
                          <strong className="text-emerald-500 dark:text-emerald-400 font-bold">
                            {money(activeFoodOrder.total)}
                          </strong>
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="relative shrink-0 h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                        <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500 ring-1.5 ring-white dark:ring-slate-900" />
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className={`font-black text-sm leading-none ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            Buscando domiciliario...
                          </p>
                        </div>
                        <p className={`text-xs font-semibold mt-1 truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          {activeFoodOrder.restaurantName} ·{" "}
                          <strong className="text-emerald-500 dark:text-emerald-400 font-bold">
                            {money(activeFoodOrder.total)}
                          </strong>
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Cronómetro en vivo */}
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-mono text-xs font-black border shrink-0 ${
                    isDarkMode
                      ? "bg-emerald-950/60 border-emerald-500/30 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}
                  title="Tiempo transcurrido desde que se pidió"
                >
                  <Clock className="h-3.5 w-3.5 text-emerald-500 animate-spin" style={{ animationDuration: "8s" }} />
                  <span>{formatElapsedTimer(orderElapsedSeconds)}</span>
                </div>
              </div>

              {/* Fila inferior: Resumen de platos y botones de acción */}
              <div className="flex items-center justify-between gap-2 pt-2.5">
                <p className={`text-xs font-medium truncate flex-1 min-w-0 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  {activeFoodOrder.items?.map((i) => `${i.qty}x ${i.name}`).join(', ') || 'Pedido en preparación'}
                </p>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenOrderDetails(activeFoodOrder);
                    }}
                    className="tap h-8 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer shadow-sm transition-all border-0 outline-none"
                    title="Ver detalles completos del pedido"
                  >
                    <span className="text-slate-950 font-black text-xs">Ver pedido</span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-950" stroke="#0c0c0e" />
                  </button>

                  {(!activeFoodOrder.driverId || orderElapsedSeconds < 120) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCancelActiveOrder(activeFoodOrder.id);
                      }}
                      className="tap h-8 px-2.5 rounded-xl text-xs flex items-center justify-center transition-colors cursor-pointer shadow-sm font-extrabold bg-rose-600 hover:bg-rose-700 text-white"
                      title="Cancelar pedido"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* BOTTOM SHEET ADAPTABLE CON FRAMER-MOTION Y SNAP POINTS REALES (SOLO PARA VIAJE ACTIVO) */}
        {mode === "ride" && confirmState === "done" && (
          <motion.div
            ref={sheetRef}
            id="sheet"
            style={{
              y: sheetY,
            }}
            className={`absolute inset-x-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl lg:max-w-3xl bottom-0 z-20 rounded-t-[2.2rem] shadow-[0_-12px_40px_rgba(15,23,42,.18)] flex flex-col h-auto max-h-[85dvh] will-change-transform select-none overflow-hidden transition-colors ${
              isDarkMode ? "bg-slate-900 text-slate-100 border-t border-slate-800" : "bg-white text-slate-900"
            }`}
          >
          {/* DRAG HANDLE: DENTRO del contenedor principal con flexbox centrado y padding superior */}
          <motion.div
            id="sheet-handle"
            onPan={(_, info) => {
              const current = sheetY.get();
              const snaps = getSnaps(mode, confirmState, pendingFoodOrder);
              const maxY = snaps.peek + 40;
              sheetY.set(Math.max(0, Math.min(maxY, current + info.delta.y)));
            }}
            onPanEnd={handleDragEnd}
            onClick={() => {
              if (mode === "ride") {
                setSheetSnap(snap === "peek" ? "mid" : "peek", true);
              } else {
                if (snap === "full") {
                  setSheetSnap("mid", true);
                } else if (snap === "mid") {
                  setSheetSnap("full", true);
                } else {
                  setSheetSnap("mid", true);
                }
              }
            }}
            className="w-full pt-3 pb-2.5 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
            aria-label="Subir o bajar panel"
          >
            <div className={`h-1.5 w-12 rounded-full active:scale-95 transition-all pointer-events-none ${
              isDarkMode ? "bg-slate-700" : "bg-slate-300"
            }`} />
          </motion.div>

          <div
            id="sheet-body"
            className={`flex-1 no-scrollbar overflow-y-auto max-h-[calc(85dvh-2.8rem)] px-4 ${mode === "ride" ? "pb-4 pt-0" : "pb-24"}`}
          >
            
            {/* ============================================================== */}
            {/* VISTA 1: VIAJES                                                */}
            {/* ============================================================== */}
            {mode === "ride" && (
              <div className="fade-in">

                {/* ESTADO B: CONDUCTOR ACEPTÓ EL VIAJE (EL PANEL SUBE Y MUESTRA SUS DATOS) */}
                {confirmState === "done" && (
                  <div className="fade-in space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
                        </span>
                        <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Conductor en camino
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-brand-600 bg-brand-50 dark:bg-emerald-950/60 dark:text-emerald-400 px-2.5 py-1 rounded-full">
                        Llega en 3 min
                      </span>
                    </div>

                    <div className={`flex items-center gap-3 p-3 rounded-2xl border ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-slate-50 border-slate-100 text-slate-900"
                    }`}>
                      <div className="relative shrink-0">
                        <img
                          src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
                          alt="Juan Pablo Pérez"
                          className="h-13 w-13 rounded-2xl object-cover shadow-sm border border-white dark:border-slate-700"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-sm">
                          <CircleCheck className="h-4 w-4 text-brand-500 fill-white dark:fill-slate-900" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`font-extrabold text-sm truncate ${isDarkMode ? "text-white" : "text-slate-900"}`}>Juan Pablo Pérez</p>
                          <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> 4.9
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-medium truncate mt-0.5">Chevrolet Onix · Blanco</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-black tracking-wider shadow-2xs ${
                            isDarkMode ? "bg-slate-900 border-slate-700 text-white" : "bg-white border-slate-200 text-slate-900"
                          }`}>
                            UER 482
                          </span>
                          <span className="text-[11px] text-slate-400 font-semibold">· {passengers === "more" ? "+2 personas" : `${passengers} pers`}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        onClick={() => showToast("Llamando a Juan Pablo…")}
                        className={`tap flex-1 h-11 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-soft active:scale-95 ${
                          isDarkMode ? "bg-emerald-500 text-slate-950 font-black" : "bg-slate-900 text-white"
                        }`}
                      >
                        <Phone className={`h-3.5 w-3.5 ${isDarkMode ? "text-slate-950" : "text-brand-400"}`} />
                        <span>Llamar</span>
                      </button>
                      {systemSettings.chat_module_enabled !== false && (
                        <button
                          onClick={() => {
                            setMessagesModalOpen(true);
                          }}
                          className={`tap flex-1 h-11 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-colors ${
                            isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-slate-200" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                          }`}
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                          <span>Mensajes</span>
                        </button>
                      )}
                      {(() => {
                        const rideElapsed = rideStartTime ? Math.floor((Date.now() - rideStartTime) / 1000) : 0;
                        const canCancelRide = rideElapsed < 120;
                        return (
                          <button
                            onClick={handleCancelRide}
                            className={`tap h-11 px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-colors ${
                              canCancelRide
                                ? (isDarkMode ? "bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400" : "bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500")
                                : "opacity-40 cursor-not-allowed text-slate-500 bg-slate-800/40"
                            }`}
                            title={canCancelRide ? `Cancelar viaje (${Math.max(0, 120 - rideElapsed)}s restantes)` : "Límite de 2 min superado"}
                          >
                            <X className="h-4 w-4" />
                            {canCancelRide && <span className="text-[10px] font-mono">{Math.max(0, 120 - rideElapsed)}s</span>}
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* ============================================================== */}
            {/* VISTA 2: DOMICILIOS & RESTAURANTES (MANEJADA EN DOMICILIOSVIEW) */}
            {/* ============================================================== */}
            {Boolean(false) && systemSettings.food_module_enabled !== false && (
              <div className="fade-in">

                {/* SUBVISTA 2.A: VISTA DE CARRITO DENTRO DEL PANEL */}
                {viewingCart ? (
                  <div className="fade-in space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => setViewingCart(false)}
                        className={`tap flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                          isDarkMode ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <ChevronLeft className="h-4 w-4" /> Volver a comidas
                      </button>
                      <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                        Tu Carrito
                      </h3>
                      <button
                        onClick={() => {
                          setCartItems({});
                          showToast("Carrito vaciado");
                          setViewingCart(false);
                        }}
                        className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer transition-colors"
                        title="Vaciar carrito"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {cartCount === 0 ? (
                      <div className="py-12 text-center text-slate-400 font-medium">
                        <ShoppingBag className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p>Tu carrito está vacío</p>
                        <button
                          onClick={() => setViewingCart(false)}
                          className="mt-3 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black transition-colors cursor-pointer"
                        >
                          Explorar comidas
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-3">
                          {Object.entries(cartItems).map(([dishId, qty]) => {
                            const dish = getDishById(dishId);
                            if (!dish) return null;
                            return (
                              <div
                                key={dishId}
                                className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                                  isDarkMode
                                    ? "bg-slate-800/90 border-slate-700 text-white"
                                    : "bg-slate-50 border-slate-100 text-slate-900"
                                }`}
                              >
                                <img
                                  src={dish.img}
                                  alt={dish.name}
                                  className="h-14 w-14 rounded-xl object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                  <p className="text-xs text-slate-400 truncate">{dish.restaurant_name}</p>
                                  <p className="text-xs font-black text-brand-500 mt-1">{money(dish.price * qty)}</p>
                                </div>
                                <div className={`flex items-center gap-2 rounded-xl px-2 py-1 border shadow-2xs ${
                                  isDarkMode ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"
                                }`}>
                                  <button
                                    onClick={(e) => removeFromCart(dishId, e)}
                                    className="tap text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className={`font-black text-xs min-w-4 text-center ${isDarkMode ? "text-white" : "text-slate-900"}`}>{qty}</span>
                                  <button
                                    onClick={(e) => addToCart(dishId, dish.name, e)}
                                    className="tap text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <button
                                  onClick={() => removeEntireItemFromCart(dishId)}
                                  className="tap p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="Eliminar producto"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Resumen de costos */}
                        <div className={`p-4 rounded-2xl space-y-2 text-xs font-semibold border ${
                          isDarkMode
                            ? "bg-slate-800/80 border-slate-700 text-slate-300"
                            : "bg-slate-50 border-slate-100 text-slate-600"
                        }`}>
                          <div className="flex justify-between">
                            <span>Subtotal productos ({cartCount} {cartCount === 1 ? "ítem" : "ítems"})</span>
                            <span className={`font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{money(cartTotal)}</span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="flex items-center gap-1.5 flex-wrap">
                              <span>Tarifa de entrega</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                                {activeDeliveryFee.label}
                              </span>
                            </span>
                            <span className="font-bold text-brand-500">
                              {deliveryFeeAmount === 0 ? "Gratis" : money(deliveryFeeAmount)}
                            </span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-slate-200/40 text-sm font-extrabold">
                            <span className={isDarkMode ? "text-white" : "text-slate-900"}>Total</span>
                            <span className="text-brand-500 text-base">{money(finalCartTotal)}</span>
                          </div>
                        </div>

                        {/* Botón Confirmar Pedido (Guarda en Supabase) */}
                        <button
                          onClick={handleConfirmOrder}
                          className="tap w-full h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-98 transition-colors cursor-pointer"
                        >
                          <CircleCheck className="h-5 w-5" />
                          <span>Confirmar ({money(finalCartTotal)})</span>
                        </button>
                      </>
                    )}
                  </div>
                ) : selectedMerchant ? (
                  /* SUBVISTA 2.B: CATÁLOGO DE PRODUCTOS DEL RESTAURANTE SELECCIONADO */
                  (() => {
                    const accent = selectedMerchant.accent_color || "#10B981";
                    return (
                  <div className="fade-in space-y-4">
                    <button
                      onClick={() => setSelectedMerchant(null)}
                      className={`tap flex items-center gap-1.5 text-xs font-bold pb-1 cursor-pointer ${
                        isDarkMode ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <ChevronLeft className="h-4 w-4" /> Volver a todas las comidas
                    </button>

                    {/* Banner restaurante con color temático de la carta */}
                    <div
                      className="relative rounded-3xl overflow-hidden shadow-soft border-2 transition-all"
                      style={{
                        borderColor: accent,
                        boxShadow: `0 14px 32px -12px ${accent}70`,
                      }}
                    >
                      <ImageWithSkeleton
                        src={selectedMerchant.img}
                        alt={selectedMerchant.name}
                        className="w-full h-40 object-cover"
                        containerClassName="w-full h-40"
                      />
                      <div
                        className="absolute inset-0 flex items-end p-4"
                        style={{
                          background: `linear-gradient(180deg, rgba(15,23,42,0.12) 0%, ${accent}55 55%, rgba(15,23,42,0.92) 100%)`,
                        }}
                      >
                        <div className="text-white w-full">
                          <span
                            className="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5 text-white shadow-sm"
                            style={{ backgroundColor: accent }}
                          >
                            {selectedMerchant.kind}
                          </span>
                          <h2 className="text-xl font-extrabold leading-tight">{selectedMerchant.name}</h2>
                          <div className="flex items-center gap-3 text-xs font-semibold mt-1 text-slate-200">
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {selectedMerchant.rating}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {selectedMerchant.time} min
                            </span>
                            <span>•</span>
                            <span>{selectedMerchant.fee ? money(selectedMerchant.fee) : "Envío gratis"}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <span
                        className="h-5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: accent }}
                      />
                      <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                        Platos y Especialidades
                      </h3>
                    </div>

                    {/* Catálogo de platos del restaurante */}
                    <div className="space-y-3">
                      {dishes
                        .filter((d) => d.restaurant_id === selectedMerchant.id)
                        .concat(
                          selectedMerchant.menu
                            .filter((mItem) => !dishes.some((d) => d.id === mItem.id))
                            .map((mItem) => ({
                              id: mItem.id,
                              restaurant_id: selectedMerchant.id,
                              restaurant_name: selectedMerchant.name,
                              name: mItem.name,
                              desc: mItem.desc,
                              price: mItem.price,
                              img: mItem.img,
                              category: "comida_rapida" as const,
                              likes_count: 80,
                            }))
                        )
                        .map((dish) => {
                          const qty = cartItems[dish.id] || 0;
                          const isLiked = !!likedDishes[dish.id];
                          return (
                            <div
                              key={dish.id}
                              onClick={() => setViewingDish(dish)}
                              className={`flex items-center gap-3 p-3.5 rounded-2xl border shadow-soft transition-all cursor-pointer ${
                                isDarkMode ? "bg-slate-800/90 text-white" : "bg-white text-slate-900"
                              }`}
                              style={{
                                borderColor: qty > 0 ? accent : isDarkMode ? `${accent}40` : `${accent}30`,
                              }}
                            >
                              <ImageWithSkeleton
                                src={dish.img}
                                alt={dish.name}
                                className="h-16 w-16 object-cover"
                                containerClassName="h-16 w-16 rounded-xl shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                  <button
                                    onClick={(e) => handleToggleLike(dish.id, e)}
                                    className="tap p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    <Heart className={`h-4 w-4 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                                  </button>
                                </div>
                                <p className="text-xs text-slate-400 line-clamp-2 mt-0.5 leading-snug">{dish.desc}</p>
                                <p className="text-xs font-black mt-1" style={{ color: accent }}>
                                  {money(dish.price)}
                                </p>
                              </div>

                              <button
                                onClick={(e) => addToCart(dish.id, dish.name, e)}
                                className="relative tap h-10 w-10 rounded-full text-white grid place-items-center shrink-0 shadow-soft cursor-pointer hover:scale-105 transition-transform"
                                style={{ backgroundColor: accent }}
                                title="Agregar al pedido"
                              >
                                <Plus className="h-5 w-5" />
                                {qty > 0 && (
                                  <span
                                    className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-slate-900 text-white font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150"
                                  >
                                    {qty}
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                    );
                  })()
                ) : (
                  /* SUBVISTA 2.C: HUB DE COMIDAS (FILTROS ARRIBA: TIENDAS Y CATEGORÍAS; COMIDAS EN TENDENCIA Y MÁS PEDIDAS) */
                  <div className="space-y-4 pt-1">

                    {/* TARJETA DE PEDIDO ACTIVO (ARRIBA DEL BUSCADOR Y ARRIBA DE TENDENCIAS) */}
                    {activeFoodOrder && (
                      <div className={`p-4 rounded-3xl border shadow-float transition-all ${
                        isDarkMode
                          ? "bg-slate-900 border-slate-700/80 text-white"
                          : "bg-white border-slate-200/90 text-slate-900"
                      }`}>
                        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2.5">
                            <span className="relative flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-extrabold text-xs tracking-wide uppercase">Pedido en Curso</h4>
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                                  {activeFoodOrder.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
                                {activeFoodOrder.restaurantName} · {activeFoodOrder.createdAt}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={handleDismissFoodOrder}
                            className="tap p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            title="Ocultar aviso de pedido"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Lista de productos del pedido activo */}
                        <div className="pt-2.5 space-y-2">
                          {activeFoodOrder.items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.img && (
                                  <img
                                    src={item.img}
                                    alt={item.name}
                                    className="h-9 w-9 rounded-xl object-cover shrink-0 border border-slate-200/60 dark:border-slate-700"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="font-extrabold text-xs truncate">
                                    <span className="text-slate-400 font-bold mr-1">{item.qty}x</span>
                                    {item.name}
                                  </p>
                                </div>
                              </div>
                              <span className="font-black text-brand-500 shrink-0">
                                {money(item.price)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Pie de la tarjeta: Total y tiempo estimado */}
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-semibold flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            Entrega estimada: <strong className={isDarkMode ? "text-slate-200" : "text-slate-700"}>20-30 min</strong>
                          </span>
                          <span className="font-extrabold text-sm text-brand-500">
                            Total: {money(activeFoodOrder.total)}
                          </span>
                        </div>

                        {/* Botones de acción directa */}
                        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                          {(() => {
                            const dbStat = (activeFoodOrder.dbStatus || "").toLowerCase();
                            const isOrderAccepted = Boolean(
                              activeFoodOrder.driverId ||
                                (dbStat && dbStat !== "solicitado" && !dbStat.includes("pendiente"))
                            );
                            const canCancelNow = !isOrderAccepted || orderElapsedSeconds < 120;
                            return (
                              <>
                                {isOrderAccepted ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenOrderDetails(activeFoodOrder)}
                                    className="tap flex-1 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                  >
                                    <span>Ver seguimiento</span>
                                    <ChevronRight className="h-3.5 w-3.5 text-slate-950" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenOrderDetails(activeFoodOrder)}
                                    className={`tap flex-1 h-9 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors border ${
                                      isDarkMode
                                        ? "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800"
                                        : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200/80"
                                    }`}
                                  >
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>Sin aceptar</span>
                                  </button>
                                )}
                                {canCancelNow && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleCancelActiveOrder(activeFoodOrder.id);
                                    }}
                                    className="tap h-9 px-3.5 rounded-xl text-xs flex items-center justify-center transition-colors cursor-pointer font-extrabold shadow-sm bg-rose-600 hover:bg-rose-700 text-white"
                                    title="Cancelar pedido"
                                  >
                                    Cancelar
                                  </button>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Buscador inteligente */}
                    <label className={`w-full flex items-center gap-3 h-12 rounded-2xl px-4 border transition-colors ${
                      isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-100 border-transparent text-slate-900"
                    }`}>
                      <Search className="h-4 w-4 text-slate-400 shrink-0" />
                      <input
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        placeholder="Buscar comidas, platos, restaurantes o tiendas…"
                        className="w-full bg-transparent outline-none font-semibold placeholder:text-slate-400 select-text text-xs"
                      />
                      {foodSearch && (
                        <button onClick={() => setFoodSearch("")} className="tap text-slate-400 hover:text-slate-600">
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </label>

                    {/* Filtros superiores: Permite seleccionar entre Tiendas, Todas las comidas y demás categorías (sin emojis) */}
                    <div>
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                        {dynamicFoodFilterTypes.map((cat) => {
                          const on = selectedFoodType === cat.id;
                          return (
                            <button
                              key={cat.id}
                              onClick={() => setSelectedFoodType(cat.id)}
                              className={`tap shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                                on
                                  ? "bg-emerald-500 text-slate-950 font-black shadow-soft"
                                  : isDarkMode
                                  ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {"icon" in cat && cat.icon && (
                                <cat.icon className={`h-3.5 w-3.5 ${on ? "fill-rose-500 text-rose-500" : "text-rose-400"}`} />
                              )}
                              <span>{cat.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* VISTA SEGÚN FILTRO: */}
                    {selectedFoodType === "todas" && !foodSearch.trim() ? (
                      <div className="space-y-6">
                        {/* SECCIÓN 1: COMIDAS EN TENDENCIAS (SOLO TENDENCIAS, SIN FUEGO, SIN MÁS PEDIDOS) */}
                        <div>
                          <div className="flex items-center justify-between mb-2.5">
                            <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                              Tendencias
                            </h3>
                          </div>

                          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                            {dishes
                              .filter((d) => d.is_trending)
                              .map((dish) => {
                                const qty = cartItems[dish.id] || 0;
                                const isLiked = !!likedDishes[dish.id];
                                return (
                                  <div
                                    key={dish.id}
                                    onClick={() => setViewingDish(dish)}
                                    className={`tap shrink-0 w-44 rounded-3xl border overflow-hidden shadow-soft transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                    }`}
                                  >
                                    <div className="relative h-28 bg-slate-100">
                                      <ImageWithSkeleton
                                        src={dish.img}
                                        alt={dish.name}
                                        className="h-full w-full object-cover"
                                        containerClassName="h-full w-full"
                                      />
                                      <button
                                        onClick={(e) => handleToggleLike(dish.id, e)}
                                        className="tap absolute right-2 top-2 h-7 w-7 rounded-full bg-white/90 grid place-items-center text-slate-700 shadow-sm cursor-pointer z-10"
                                      >
                                        <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                                      </button>
                                    </div>
                                    <div className="p-3">
                                      <p className="font-extrabold text-xs truncate">{dish.name}</p>
                                      <p className="text-[11px] text-slate-400 truncate">{dish.restaurant_name}</p>
                                      <div className="mt-2 flex items-center justify-between">
                                        <span className="font-black text-xs text-brand-500">{money(dish.price)}</span>
                                        <button
                                          onClick={(e) => addToCart(dish.id, dish.name, e)}
                                          className="relative tap h-8 w-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 grid place-items-center cursor-pointer shadow-soft hover:scale-105 transition-transform"
                                          title="Agregar al pedido"
                                        >
                                          <Plus className="h-4 w-4" />
                                          {qty > 0 && (
                                            <span className="absolute -top-1.5 -right-1.5 h-4.5 min-w-4.5 px-1 rounded-full bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-black text-[9px] grid place-items-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150">
                                              {qty}
                                            </span>
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>

                        {/* SECCIÓN 2: CARTA DE RESTAURANTES (REEMPLAZA LAS MÁS PEDIDAS) */}
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                              Carta de Restaurantes
                            </h3>
                          </div>

                          <div className="space-y-3">
                            {merchants.filter((m) => m.cat === "comida").map((m) => (
                              <article
                                key={m.id}
                                onClick={() => {
                                  setSelectedMerchant(m);
                                  setSheetSnap("full", true);
                                }}
                                className={`tap cursor-pointer rounded-3xl border shadow-soft overflow-hidden hover:shadow-float transition-all ${
                                  isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                }`}
                              >
                                <div className="relative h-28 bg-slate-100">
                                  <ImageWithSkeleton
                                    src={m.img}
                                    alt={m.name}
                                    className="h-full w-full object-cover"
                                    containerClassName="h-full w-full"
                                  />
                                  {m.promo && (
                                    <span className="absolute left-3 top-3 rounded-full bg-white/95 text-slate-900 px-3 py-0.5 text-xs font-extrabold shadow-sm z-10">
                                      {m.promo}
                                    </span>
                                  )}
                                </div>

                                <div className="p-3.5 flex items-center justify-between">
                                  <div>
                                    <p className="font-extrabold text-sm truncate">{m.name}</p>
                                    <p className="text-xs text-slate-400 truncate">{m.kind}</p>
                                    <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                      <span className="flex items-center gap-1">
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {m.rating}
                                      </span>
                                      <span>•</span>
                                      <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" /> {m.time} min
                                      </span>
                                    </div>
                                  </div>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedMerchant(m);
                                      setSheetSnap("full", true);
                                    }}
                                    className="tap px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-soft cursor-pointer"
                                  >
                                    Ver carta
                                  </button>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : selectedFoodType === "tiendas" && !foodSearch.trim() ? (
                      /* VISTA EXCLUSIVA DE TIENDAS Y SUPERMERCADOS */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm flex items-center gap-1.5 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            <Store className={`h-4 w-4 ${isDarkMode ? "text-emerald-400" : "text-slate-700"}`} />
                            <span>Tiendas y Supermercados Aliados</span>
                          </h3>
                          <button
                            onClick={() => setSelectedFoodType("todas")}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Ver comidas
                          </button>
                        </div>

                        <div className="space-y-3">
                          {merchants.filter((m) => m.cat === "tiendas").map((m) => (
                            <article
                              key={m.id}
                              onClick={() => {
                                setSelectedMerchant(m);
                                setSheetSnap("full", true);
                              }}
                              className={`tap cursor-pointer rounded-3xl border shadow-soft overflow-hidden hover:shadow-float transition-all ${
                                isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                              }`}
                            >
                              <div className="relative h-28 bg-slate-100">
                                <ImageWithSkeleton
                                  src={m.img}
                                  alt={m.name}
                                  className="h-full w-full object-cover"
                                  containerClassName="h-full w-full"
                                />
                                {m.promo && (
                                  <span className="absolute left-3 top-3 rounded-full bg-white/95 text-slate-900 px-3 py-0.5 text-xs font-extrabold shadow-sm z-10">
                                    {m.promo}
                                  </span>
                                )}
                              </div>

                              <div className="p-3.5 flex items-center justify-between">
                                <div>
                                  <p className="font-extrabold text-sm truncate">{m.name}</p>
                                  <p className="text-xs text-slate-400 truncate">{m.kind}</p>
                                  <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {m.rating}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> {m.time} min
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedMerchant(m);
                                    setSheetSnap("full", true);
                                  }}
                                  className="tap px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-soft cursor-pointer"
                                >
                                  Ver tienda
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ) : selectedFoodType === "guardadas" && !foodSearch.trim() ? (
                      /* VISTA DE COMIDAS GUARDADAS / ME ENCANTA */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm flex items-center gap-1.5 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                            <span>Comidas Guardadas</span>
                          </h3>
                          <button
                            onClick={() => setSelectedFoodType("todas")}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Ver todas
                          </button>
                        </div>

                        {dishes.filter((d) => !!likedDishes[d.id]).length > 0 ? (
                          <div className="space-y-3">
                            {dishes
                              .filter((d) => !!likedDishes[d.id])
                              .map((dish) => {
                                const qty = cartItems[dish.id] || 0;
                                return (
                                  <div
                                    key={dish.id}
                                    onClick={() => setViewingDish(dish)}
                                    className={`p-3.5 rounded-3xl border shadow-soft flex items-center justify-between gap-3 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                    }`}
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <ImageWithSkeleton
                                        src={dish.img}
                                        alt={dish.name}
                                        className="h-14 w-14 object-cover"
                                        containerClassName="h-14 w-14 rounded-2xl shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                        <p className="text-xs text-slate-400 truncate">{dish.restaurant_name}</p>
                                        <p className="text-xs font-black text-brand-500 mt-0.5">{money(dish.price)}</p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        onClick={(e) => handleToggleLike(dish.id, e)}
                                        className="tap p-1.5 text-rose-500 hover:scale-110 cursor-pointer"
                                        title="Quitar de guardadas"
                                      >
                                        <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                                      </button>

                                      {qty === 0 ? (
                                        <button
                                          onClick={(e) => addToCart(dish.id, dish.name, e)}
                                          className="tap h-9 w-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 grid place-items-center shadow-soft cursor-pointer hover:scale-105"
                                          title="Agregar al pedido"
                                        >
                                          <Plus className="h-4 w-4 text-slate-950 stroke-[2.5]" />
                                        </button>
                                      ) : (
                                        <div className="flex items-center gap-2 bg-emerald-500 text-slate-950 rounded-full px-2.5 py-1 shadow-sm">
                                          <button
                                            onClick={(e) => removeFromCart(dish.id, e)}
                                            className="tap text-slate-950/80 hover:text-slate-950 p-0.5 cursor-pointer"
                                          >
                                            <Minus className="h-3.5 w-3.5 text-slate-950" />
                                          </button>
                                          <span className="font-black text-xs min-w-3 text-center text-slate-950">{qty}</span>
                                          <button
                                            onClick={(e) => addToCart(dish.id, dish.name, e)}
                                            className="tap text-slate-950/80 hover:text-slate-950 p-0.5 cursor-pointer"
                                          >
                                            <Plus className="h-3.5 w-3.5 text-slate-950" />
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        ) : (
                          <div className="text-center py-12 px-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                            <Heart className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-600 mb-2 stroke-1" />
                            <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                              Aún no tienes comidas guardadas
                            </p>
                            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                              Toca el corazón en cualquier plato o restaurante para guardarlo aquí y pedirlo más rápido.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (selectedFoodType === "comida_rapida" || selectedFoodType === "gourmet") && !foodSearch.trim() ? (
                      /* VISTA DE RESTAURANTES DE LA CATEGORÍA SELECCIONADA (COMIDAS RÁPIDAS O GOURMET) */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            {selectedFoodType === "comida_rapida"
                              ? "Restaurantes de Comidas Rápidas"
                              : "Restaurantes de Comidas Gourmet"}
                          </h3>
                          <button
                            onClick={() => setSelectedFoodType("todas")}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Ver todas
                          </button>
                        </div>

                        {/* Listado de restaurantes correspondientes a la categoría seleccionada */}
                        <div className="space-y-3">
                          {merchants.filter(
                            (m) =>
                              m.cat === "comida" &&
                              (m.foodCategory === selectedFoodType ||
                                (selectedFoodType === "comida_rapida" && m.kind.toLowerCase().includes("hamburguesa")) ||
                                (selectedFoodType === "gourmet" && m.kind.toLowerCase().includes("gourmet")))
                          ).map((m) => (
                            <article
                              key={m.id}
                              onClick={() => {
                                setSelectedMerchant(m);
                                setSheetSnap("full", true);
                              }}
                              className={`tap cursor-pointer rounded-3xl border shadow-soft overflow-hidden hover:shadow-float transition-all ${
                                isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                              }`}
                            >
                              <div className="relative h-28 bg-slate-100">
                                <ImageWithSkeleton
                                  src={m.img}
                                  alt={m.name}
                                  className="h-full w-full object-cover"
                                  containerClassName="h-full w-full"
                                />
                                {m.promo && (
                                  <span className="absolute left-3 top-3 rounded-full bg-white/95 text-slate-900 px-3 py-0.5 text-xs font-extrabold shadow-sm z-10">
                                    {m.promo}
                                  </span>
                                )}
                              </div>

                              <div className="p-3.5 flex items-center justify-between">
                                <div>
                                  <p className="font-extrabold text-sm truncate">{m.name}</p>
                                  <p className="text-xs text-slate-400 truncate">{m.kind}</p>
                                  <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {m.rating}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> {m.time} min
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedMerchant(m);
                                    setSheetSnap("full", true);
                                  }}
                                  className="tap px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-soft cursor-pointer"
                                >
                                  Ver carta
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ) : (
                      /* VISTA CON BÚSQUEDA ACTIVA O CATEGORÍA CON BUSCADOR */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            Resultados para "{foodSearch}"
                          </h3>
                          <button
                            onClick={() => {
                              setSelectedFoodType("todas");
                              setFoodSearch("");
                            }}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Limpiar búsqueda
                          </button>
                        </div>

                        {/* Restaurantes coincidentes con Fuse.js */}
                        {searchedMerchants.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Restaurantes encontrados</p>
                            <div className="space-y-3">
                              {searchedMerchants.map((m) => (
                                <article
                                  key={m.id}
                                  onClick={() => {
                                    setSelectedMerchant(m);
                                    setSheetSnap("full", true);
                                  }}
                                  className={`tap cursor-pointer rounded-2xl border p-3 flex items-center justify-between shadow-soft ${
                                    isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <ImageWithSkeleton
                                      src={m.img}
                                      alt={m.name}
                                      className="h-12 w-12 object-cover"
                                      containerClassName="h-12 w-12 rounded-xl shrink-0"
                                    />
                                    <div>
                                      <p className="font-extrabold text-xs">{m.name}</p>
                                      <p className="text-[11px] text-slate-400">{m.kind}</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedMerchant(m);
                                      setSheetSnap("full", true);
                                    }}
                                    className="tap px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                                  >
                                    Ver
                                  </button>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Platos coincidentes con Fuse.js */}
                        {searchedDishes.length > 0 && (
                          <div className="space-y-2">
                            {searchedMerchants.length > 0 && (
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platos y comidas</p>
                            )}
                            <div className="space-y-3">
                              {searchedDishes.map((dish) => {
                                const qty = cartItems[dish.id] || 0;
                                const isLiked = !!likedDishes[dish.id];
                                return (
                                  <div
                                    key={dish.id}
                                    onClick={() => setViewingDish(dish)}
                                    className={`flex items-center gap-3 p-3.5 rounded-2xl border shadow-soft transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                    }`}
                                  >
                                    <ImageWithSkeleton
                                      src={dish.img}
                                      alt={dish.name}
                                      className="h-16 w-16 object-cover"
                                      containerClassName="h-16 w-16 rounded-xl shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between">
                                        <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                        <button
                                          onClick={(e) => handleToggleLike(dish.id, e)}
                                          className="tap p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                        >
                                          <Heart className={`h-4 w-4 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                                        </button>
                                      </div>
                                      <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{dish.restaurant_name} · {dish.desc}</p>
                                      <p className="text-xs font-black text-brand-500 mt-1">{money(dish.price)}</p>
                                    </div>

                                    <button
                                      onClick={(e) => addToCart(dish.id, dish.name, e)}
                                      className="relative tap h-9 w-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 grid place-items-center cursor-pointer shadow-soft hover:scale-105 transition-transform"
                                      title="Agregar al pedido"
                                    >
                                      <Plus className="h-4 w-4" />
                                      {qty > 0 && (
                                        <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150">
                                          {qty}
                                        </span>
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Estado vacío cuando no hay coincidencias con Fuse.js */}
                        {searchedMerchants.length === 0 && searchedDishes.length === 0 && (
                          <div className="text-center py-10 px-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                            <div className="w-12 h-12 rounded-2xl bg-slate-200/60 dark:bg-slate-700/60 flex items-center justify-center mx-auto mb-3 text-slate-400">
                              <Search className="w-6 h-6" />
                            </div>
                            <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                              No encontramos resultados para "{foodSearch}"
                            </p>
                            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                              Intenta con otro término o plato. Nuestro buscador inteligente tolera errores ortográficos y coincidencias fonéticas.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

          </div>
        </motion.div>
        )}

        {/* TOAST */}
        {toastText && (
          <div
            id="toast"
            className="fixed left-1/2 top-20 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] px-2 pointer-events-none transition-all duration-300"
          >
            <div className="flex items-center gap-2.5 bg-slate-900/95 backdrop-blur-md text-white text-xs sm:text-sm font-semibold rounded-2xl px-4 py-2.5 shadow-xl border border-white/10">
              {toastText.startsWith("⚠️") ? (
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              ) : (
                <CircleCheck className="h-4 w-4 text-brand-500 shrink-0" />
              )}
              <span id="toast-text" className="leading-snug">
                {toastText.replace(/^⚠️\s*/, "")}
              </span>
            </div>
          </div>
        )}

        {/* DRAWER LATERAL DE NAVEGACIÓN Y VISTAS DIFERENTES CON EXPANSIÓN DESDE EL BOTÓN DE LAS 3 RAYAS */}
        <AnimatePresence>
          {drawerOpen && (
            <>
              <motion.div
                key="drawer-backdrop"
                id="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => {
                  setDrawerOpen(false);
                  setActiveDrawerView(null);
                }}
                className="backdrop fixed inset-0 z-50 bg-slate-900/50 pointer-events-auto"
              />

              <motion.aside
                key="drawer-panel"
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
                className={`drawer fixed inset-0 w-full h-full z-[60] flex flex-col p-6 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar gpu-layer shadow-2xl ${
                  isDarkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-100 text-slate-900"
                }`}
              >
          {activeDrawerView ? (
            /* VISTA DETALLADA DENTRO DEL DRAWER */
            <div className="flex-1 flex flex-col fade-in">
              <div className={`flex items-center justify-between pb-3 border-b ${
                isDarkMode ? "border-slate-800" : "border-slate-100"
              }`}>
                <button
                  onClick={() => setActiveDrawerView(null)}
                  className={`tap flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                    isDarkMode ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" /> Volver
                </button>
                <h4 className={`font-extrabold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>{activeDrawerView}</h4>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className={`tap p-1.5 rounded-full transition-colors ${
                    isDarkMode ? "hover:bg-slate-800 text-slate-400 hover:text-white" : "hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3 no-scrollbar text-xs">
                {/* 1. MIS VIAJES */}
                {activeDrawerView === "Mis viajes" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Historial de Motocarros
                      </span>
                      <button
                        onClick={fetchOrders}
                        className="tap flex items-center gap-1 text-[11px] font-bold text-brand-500 hover:underline"
                      >
                        <RefreshCw className={`h-3 w-3 ${ordersLoading ? "animate-spin" : ""}`} /> Actualizar
                      </button>
                    </div>

                    {ordersLoading ? (
                      <div className="space-y-2.5 animate-pulse" aria-busy="true" aria-label="Cargando viajes">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div
                            key={i}
                            className={`p-3.5 rounded-2xl border space-y-2.5 ${
                              isDarkMode ? "bg-slate-800/80 border-slate-700/70" : "bg-slate-50 border-slate-100"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className={`h-3.5 w-2/3 rounded ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                              <div className={`h-3.5 w-16 rounded ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className={`h-2.5 w-24 rounded ${isDarkMode ? "bg-slate-700/70" : "bg-slate-200/70"}`} />
                              <div className={`h-4 w-16 rounded-full ${isDarkMode ? "bg-slate-700/70" : "bg-slate-200/70"}`} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : userOrders.filter((o) => o.order_type === "motocarro").length > 0 ? (
                      userOrders
                        .filter((o) => o.order_type === "motocarro")
                        .map((order) => (
                          <div
                            key={order.id}
                            className={`p-3.5 rounded-2xl border space-y-1.5 ${
                              isDarkMode ? "bg-slate-800/90 border-slate-700/80 text-white" : "bg-slate-50 border-slate-100 text-slate-900"
                            }`}
                          >
                            <div className="flex justify-between font-bold">
                              <span className="truncate max-w-[70%]">{order.description || `${order.pickup_address} → ${order.dropoff_address}`}</span>
                              <span className="text-brand-500 font-extrabold">{money(Number(order.amount))}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>
                                {new Date(order.created_at).toLocaleDateString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                order.status === "finalizado"
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                  : order.status === "cancelado"
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                  : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              }`}>
                                {order.status}
                              </span>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="py-12 flex flex-col items-center justify-center text-center px-4">
                        <div className={`w-14 h-14 rounded-2xl grid place-items-center mb-3 ${isDarkMode ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-400"}`}>
                          <CarFront className="w-7 h-7" />
                        </div>
                        <p className={`font-bold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>Sin viajes aún</p>
                        <p className="text-xs text-slate-400 max-w-xs mt-1">
                          Aquí verás el historial de todos tus viajes en motocarro una vez completes el primero.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. MIS PEDIDOS */}
                {activeDrawerView === "Mis pedidos" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Historial de Domicilios y Comidas
                      </span>
                      <button
                        onClick={fetchOrders}
                        className="tap flex items-center gap-1 text-[11px] font-bold text-brand-500 hover:underline"
                      >
                        <RefreshCw className={`h-3 w-3 ${ordersLoading ? "animate-spin" : ""}`} /> Actualizar
                      </button>
                    </div>

                    {ordersLoading ? (
                      <div className="space-y-2.5 animate-pulse" aria-busy="true" aria-label="Cargando pedidos">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div
                            key={i}
                            className={`p-3.5 rounded-2xl border space-y-2.5 ${
                              isDarkMode ? "bg-slate-800/80 border-slate-700/70" : "bg-slate-50 border-slate-100"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className={`h-3.5 w-2/3 rounded ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                              <div className={`h-3.5 w-16 rounded ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className={`h-2.5 w-24 rounded ${isDarkMode ? "bg-slate-700/70" : "bg-slate-200/70"}`} />
                              <div className={`h-4 w-16 rounded-full ${isDarkMode ? "bg-slate-700/70" : "bg-slate-200/70"}`} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : userOrders.filter((o) => o.order_type === "domicilio").length > 0 ? (
                      userOrders
                        .filter((o) => o.order_type === "domicilio")
                        .map((order) => (
                          <div
                            key={order.id}
                            onClick={() => handleOpenOrderDetails(order)}
                            className={`tap p-3.5 rounded-2xl border space-y-1.5 cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all ${
                              isDarkMode ? "bg-slate-800/90 border-slate-700/80 text-white" : "bg-slate-50 border-slate-100 text-slate-900"
                            }`}
                          >
                            <div className="flex justify-between font-bold">
                              <span className="truncate max-w-[70%]">{order.description}</span>
                              <span className="text-brand-500 font-extrabold">{money(Number(order.amount))}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>
                                {new Date(order.created_at).toLocaleDateString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                  order.status === "finalizado"
                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                    : order.status === "cancelado"
                                    ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                    : "bg-brand-500/20 text-brand-400 border border-brand-500/30"
                                }`}>
                                  {order.status}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                              </div>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="py-12 flex flex-col items-center justify-center text-center px-4">
                        <div className={`w-14 h-14 rounded-2xl grid place-items-center mb-3 ${isDarkMode ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-400"}`}>
                          <UtensilsCrossed className="w-7 h-7" />
                        </div>
                        <p className={`font-bold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>Sin pedidos aún</p>
                        <p className="text-xs text-slate-400 max-w-xs mt-1">
                          No tienes pedidos registrados. Cuando ordenes comida o mandados en Traigo, aparecerán aquí.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. PROMOCIONES Y TIQUETES */}
                {activeDrawerView === "Promociones y Tiquetes" && (
                  <div className="space-y-3">
                    <p className={`text-xs ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                      Tiquetes y cupones promocionales listos para canjear en tus viajes y pedidos:
                    </p>

                    {[
                      {
                        code: "VIAJE50",
                        title: "Tiquete 50% DCTO en Viajes",
                        desc: "Válido para servicio de transporte en motocarro en tu próximo viaje.",
                        badge: "Viajes",
                        color: "amber",
                      },
                      {
                        code: "ENVIOGRATIS",
                        title: "Tiquete Domicilio 100% Gratis",
                        desc: "Aplica en pedidos de comida superiores a $20.000 en restaurantes aliados.",
                        badge: "Comidas",
                        color: "emerald",
                      },
                      {
                        code: "TRAIGO10K",
                        title: "Vale $10.000 COP de Regalo",
                        desc: "Bono de descuento para tu primera orden de restaurante o supermercado.",
                        badge: "Bienvenida",
                        color: "blue",
                      },
                    ].map((ticket) => (
                      <div
                        key={ticket.code}
                        className={`relative p-4 rounded-3xl border-2 border-dashed transition-all overflow-hidden ${
                          isDarkMode
                            ? "bg-slate-800/90 border-slate-700 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-900"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            ticket.color === "amber" ? "bg-amber-500/20 text-amber-400" : ticket.color === "emerald" ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400"
                          }`}>
                            {ticket.badge}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">Válido 2026</span>
                        </div>
                        <h5 className="font-black text-sm">{ticket.title}</h5>
                        <p className={`text-[11px] mt-0.5 leading-snug ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                          {ticket.desc}
                        </p>

                        <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-slate-200/40">
                          <span className="font-mono font-black text-xs tracking-wider bg-black/10 dark:bg-white/10 px-2.5 py-1 rounded-lg">
                            {ticket.code}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(ticket.code);
                              setCopiedCoupon(ticket.code);
                              showToast(`🎟️ Tiquete ${ticket.code} copiado al portapapeles`);
                              setTimeout(() => setCopiedCoupon(null), 2500);
                            }}
                            className="tap flex items-center gap-1.5 text-xs font-bold text-brand-500 hover:text-brand-600 cursor-pointer bg-brand-500/10 px-3 py-1.5 rounded-xl transition-all"
                          >
                            {copiedCoupon === ticket.code ? (
                              <>
                                <Check className="h-3.5 w-3.5" /> Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" /> Copiar código
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. AYUDA Y SOPORTE (DISEÑO LIMPIO Y ORDENADO) */}
                {activeDrawerView === "Ayuda y Soporte" && (() => {
                  const supportPhone = systemSettings?.support_phone || "+57 318 159 8293";
                  const faqItems: { id: number; cat: "viajes" | "comida" | "cuenta"; q: string; a: string }[] = [
                    {
                      id: 1,
                      cat: "viajes",
                      q: "¿Cómo pedir un viaje en motocarro o carro?",
                      a: "Selecciona el modo Motos o Carros, indica tu punto de partida y destino, elige la cantidad de pasajeros y pulsa Pedir viaje. Un conductor cercano aceptará tu solicitud.",
                    },
                    {
                      id: 2,
                      cat: "comida",
                      q: "¿Cómo funcionan los pedidos de comida?",
                      a: "Explora los restaurantes y platos en la sección Comida, agrega lo que quieras a tu bolsa y confirma tu pedido para recibirlo rápidamente en tu ubicación.",
                    },
                    {
                      id: 3,
                      cat: "cuenta",
                      q: "¿Qué son y cómo acumulo Puntos Go?",
                      a: "Con cada viaje completado ganas +50 Puntos Go fijos y con cada orden de comida acumulas puntos según el valor de tu pedido, que luego puedes canjear por descuentos.",
                    },
                    {
                      id: 4,
                      cat: "cuenta",
                      q: "¿Cuáles son los métodos de pago disponibles?",
                      a: "Puedes pagar en efectivo al recibir tu pedido o al finalizar el viaje, o acordar transferencia digital (Nequi / Daviplata) directamente.",
                    },
                    {
                      id: 5,
                      cat: "viajes",
                      q: "¿Cómo me comunico con mi conductor o repartidor?",
                      a: "Mientras tu servicio esté activo, toca el botón de chat o el icono de llamada en la tarjeta del viaje para escribirle o llamarlo directamente.",
                    },
                    {
                      id: 6,
                      cat: "viajes",
                      q: "¿Cómo cancelar un viaje o pedido?",
                      a: "Desde la tarjeta de tu servicio en curso pulsa Cancelar. Hazlo lo antes posible para evitar traslados innecesarios al conductor.",
                    },
                    {
                      id: 7,
                      cat: "comida",
                      q: "¿Cómo canjear un cupón o tiquete?",
                      a: "Abre Promociones y Tiquetes en el menú, copia el código que quieras usar y pégalo en el campo de cupón antes de confirmar tu pedido.",
                    },
                    {
                      id: 8,
                      cat: "cuenta",
                      q: "¿Cuál es el horario y la seguridad del servicio?",
                      a: "Traigo opera 24/7 según disponibilidad de conductores en tu zona. Todos los conductores y repartidores están verificados y tu información se mantiene protegida.",
                    },
                  ];

                  const filteredFaqs = faqCategory === "todos"
                    ? faqItems
                    : faqItems.filter((item) => item.cat === faqCategory);

                  const categories: { id: "todos" | "viajes" | "comida" | "cuenta"; label: string }[] = [
                    { id: "todos", label: "Todas" },
                    { id: "viajes", label: "Viajes" },
                    { id: "comida", label: "Comida" },
                    { id: "cuenta", label: "Pagos y cuenta" },
                  ];

                  return (
                    <div className="space-y-5 pb-4">
                      {/* Tarjeta principal de atención directa */}
                      <div className={`rounded-3xl p-5 border space-y-4 ${
                        isDarkMode
                          ? "bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-900 border-emerald-500/20 text-white"
                          : "bg-gradient-to-br from-emerald-50/90 via-white to-white border-emerald-200/70 text-slate-900 shadow-xs"
                      }`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className={`h-11 w-11 rounded-2xl grid place-items-center shrink-0 ${
                              isDarkMode ? "bg-emerald-500/20 text-emerald-400" : "bg-emerald-100 text-emerald-600"
                            }`}>
                              <MessageCircle className="h-5 w-5" />
                            </div>
                            <div className="space-y-0.5">
                              <h5 className="font-black text-[15px] leading-snug">
                                ¿En qué podemos ayudarte?
                              </h5>
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span>Soporte en línea · 24/7</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className={`text-[12.5px] leading-relaxed ${
                          isDarkMode ? "text-slate-300" : "text-slate-600"
                        }`}>
                          ¿Problemas con un viaje, un pedido o un pago? Escríbenos por WhatsApp y un agente te atenderá de inmediato.
                        </p>

                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={handleOpenWhatsApp}
                            className="tap w-full h-12 px-4 rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-extrabold text-[13px] flex items-center justify-center gap-2.5 shadow-sm hover:shadow-md cursor-pointer transition-all active:scale-[0.98]"
                          >
                            <MessageCircle className="h-4 w-4 text-white fill-white/20 shrink-0" />
                            <span>Chatear por WhatsApp</span>
                          </button>

                          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold">
                            <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>
                              Línea de soporte: {supportPhone}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(supportPhone);
                                showToast("Número de soporte copiado");
                              }}
                              className={`tap inline-flex items-center gap-1 px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                                isDarkMode
                                  ? "text-emerald-400 hover:bg-slate-800"
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                              title="Copiar número"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Copiar</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Sección de Preguntas Frecuentes ordenada y espaciada */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between px-1">
                          <h6 className={`text-xs font-extrabold uppercase tracking-wider ${
                            isDarkMode ? "text-slate-300" : "text-slate-700"
                          }`}>
                            Preguntas frecuentes
                          </h6>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {filteredFaqs.length} temas
                          </span>
                        </div>

                        {/* Filtros por categoría */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar [&::-webkit-scrollbar]:hidden">
                          {categories.map((cat) => {
                            const active = faqCategory === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setFaqCategory(cat.id);
                                  setOpenFaqIndex(null);
                                }}
                                className={`tap px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition-all cursor-pointer ${
                                  active
                                    ? "bg-emerald-500 text-white shadow-xs"
                                    : isDarkMode
                                    ? "bg-slate-800/90 text-slate-300 hover:bg-slate-800"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                                }`}
                              >
                                {cat.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Lista de tarjetas acordeón limpias y con aire */}
                        <div className="space-y-2">
                          {filteredFaqs.map((item) => {
                            const isOpen = openFaqIndex === item.id;
                            return (
                              <div
                                key={item.id}
                                className={`rounded-2xl border transition-colors overflow-hidden ${
                                  isDarkMode
                                    ? isOpen
                                      ? "bg-slate-800/90 border-emerald-500/30"
                                      : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                                    : isOpen
                                    ? "bg-white border-emerald-300/80 shadow-xs"
                                    : "bg-white border-slate-200/80 hover:border-slate-300"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setOpenFaqIndex(isOpen ? null : item.id)}
                                  className="tap w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                                  aria-expanded={isOpen}
                                >
                                  <span className={`text-[13px] font-bold leading-snug ${
                                    isDarkMode ? "text-slate-100" : "text-slate-800"
                                  }`}>
                                    {item.q}
                                  </span>
                                  <ChevronRight
                                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                                      isOpen
                                        ? "rotate-90 text-emerald-500"
                                        : isDarkMode
                                        ? "text-slate-500"
                                        : "text-slate-400"
                                    }`}
                                  />
                                </button>
                                {isOpen && (
                                  <div className={`px-4 pb-4 pt-0.5 text-[12.5px] leading-relaxed border-t ${
                                    isDarkMode
                                      ? "text-slate-300 border-slate-700/60"
                                      : "text-slate-600 border-slate-100"
                                  }`}>
                                    <p className="pt-2.5">{item.a}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 5. VISTA DE PUNTOS GO (CONECTADA EN TIEMPO REAL A SYSTEM_SETTINGS Y USER_POINTS) */}
                {activeDrawerView === "Puntos Go" && (() => {
                  const ptsPerThousand = Math.max(0, Number(systemSettings.points_per_thousand_cop ?? 10));
                  const ptValueCop = Math.max(0, Number(systemSettings.point_exchange_value_cop ?? 10));
                  const minRedemption = Math.max(0, Number(systemSettings.min_points_redemption ?? 500));
                  const equivalentCop = Math.round(userPoints * ptValueCop);
                  const canRedeem = minRedemption > 0 ? userPoints >= minRedemption : userPoints > 0;
                  const remainingPts = Math.max(0, minRedemption - userPoints);

                  return (
                  <div className="space-y-4">
                    {/* Tarjeta Resumen de Puntos */}
                    <div className={`p-4 rounded-3xl border relative overflow-hidden ${
                      isDarkMode
                        ? "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-slate-700 text-white shadow-soft"
                        : "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border-slate-800 text-white shadow-soft"
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                          <Award className="h-4 w-4" /> Puntos Traigo
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          canRedeem
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-slate-300"
                        }`}>
                          {canRedeem ? "Listo para canjear" : `Faltan ${remainingPts.toLocaleString("es-CO")} pts`}
                        </span>
                      </div>

                      <div className="mt-3">
                        <p className="text-3xl font-black tracking-tight text-white flex items-baseline gap-1.5 tabular-nums">
                          {userPoints.toLocaleString("es-CO")} <span className="text-sm font-bold text-emerald-400">pts</span>
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                          Equivalen a ${equivalentCop.toLocaleString("es-CO")} COP en descuentos.
                        </p>
                      </div>

                      {/* Reglas de acumulación en tiempo real desde el panel Admin */}
                      <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                        <div className="bg-white/5 rounded-xl p-2">
                          <p className="text-slate-400 text-[10px] font-medium">Acumulas</p>
                          <p className="font-extrabold text-emerald-400">{ptsPerThousand} pts / $1.000</p>
                        </div>
                        <div className="bg-white/5 rounded-xl p-2">
                          <p className="text-slate-400 text-[10px] font-medium">Valor punto</p>
                          <p className="font-extrabold text-white">${ptValueCop.toLocaleString("es-CO")} COP</p>
                        </div>
                        <div className="bg-white/5 rounded-xl p-2">
                          <p className="text-slate-400 text-[10px] font-medium">Mín. canje</p>
                          <p className="font-extrabold text-white">{minRedemption.toLocaleString("es-CO")} pts</p>
                        </div>
                      </div>
                    </div>

                    {/* Historial de Puntos por Pedidos y Viajes */}
                    <div>
                      <div className="flex items-center justify-between pb-2">
                        <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Actividad que ha sumado puntos
                        </span>
                        <button
                          onClick={() => {
                            fetchOrders();
                            fetchUserPoints();
                          }}
                          className="tap flex items-center gap-1 text-[11px] font-bold text-brand-500 hover:underline"
                        >
                          <RefreshCw className={`h-3 w-3 ${ordersLoading ? "animate-spin" : ""}`} /> Actualizar
                        </button>
                      </div>

                      {ordersLoading ? (
                        <div className="space-y-2.5 animate-pulse" aria-busy="true" aria-label="Cargando actividad de puntos">
                          {Array.from({ length: 4 }).map((_, i) => (
                            <div
                              key={i}
                              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                                isDarkMode ? "bg-slate-800/80 border-slate-700/70" : "bg-slate-50 border-slate-200/70"
                              }`}
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className={`h-10 w-10 rounded-xl shrink-0 ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                                <div className="space-y-1.5 flex-1 min-w-0">
                                  <div className={`h-3 w-3/4 rounded ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                                  <div className={`h-2.5 w-1/2 rounded ${isDarkMode ? "bg-slate-700/70" : "bg-slate-200/70"}`} />
                                </div>
                              </div>
                              <div className={`h-5 w-14 rounded-lg shrink-0 ${isDarkMode ? "bg-slate-700" : "bg-slate-200"}`} />
                            </div>
                          ))}
                        </div>
                      ) : userOrders.length > 0 ? (
                        <div className="space-y-2.5">
                          {userOrders.map((order) => {
                            const isMototaxi = order.order_type === "motocarro";
                            const earned =
                              order.status === "cancelado"
                                ? 0
                                : Math.floor((Number(order.amount || 0) / 1000) * ptsPerThousand);
                            return (
                              <div
                                key={order.id}
                                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 shadow-soft transition-all ${
                                  isDarkMode
                                    ? "bg-slate-800/90 border-slate-700/80 text-white"
                                    : "bg-slate-50 border-slate-200/80 text-slate-900"
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 ${
                                    isMototaxi
                                      ? "bg-slate-900 text-white dark:bg-slate-700"
                                      : "bg-emerald-500/15 text-emerald-600"
                                  }`}>
                                    {isMototaxi ? <CarFront className="h-5 w-5" /> : <UtensilsCrossed className="h-5 w-5" />}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-extrabold text-xs truncate">
                                      {order.description || (isMototaxi ? "Viaje en Mototaxi" : "Pedido de Comida")}
                                    </p>
                                    <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                                      <span>
                                        {new Date(order.created_at).toLocaleDateString("es-CO", {
                                          day: "2-digit",
                                          month: "short",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                      <span>·</span>
                                      <span>{money(Number(order.amount))}</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <span className={`inline-flex items-center gap-0.5 text-xs font-black px-2 py-0.5 rounded-lg tabular-nums ${
                                    earned > 0
                                      ? "text-emerald-600 bg-emerald-500/10"
                                      : "text-slate-400 bg-slate-200/60 dark:bg-slate-700/60"
                                  }`}>
                                    +{earned} pts
                                  </span>
                                  <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">
                                    {order.status}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-12 flex flex-col items-center justify-center text-center px-4">
                          <div className={`w-14 h-14 rounded-2xl grid place-items-center mb-3 ${isDarkMode ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-400"}`}>
                            <Award className="w-7 h-7 text-emerald-500" />
                          </div>
                          <p className={`font-bold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>Sin actividad de puntos aún</p>
                          <p className="text-xs text-slate-400 max-w-xs mt-1">
                            Acumula {ptsPerThousand} puntos por cada $1.000 COP en viajes y pedidos.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })()}

                {/* 6. CONFIGURACIÓN (PERFIL) */}
                {activeDrawerView === "Configuración" && (
                  <div className="space-y-4">
                    {/* Formulario Editar Perfil */}
                    <div className={`p-4 rounded-3xl border space-y-3.5 ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}>
                      <h5 className="font-extrabold text-xs uppercase tracking-wider">Editar Perfil</h5>

                      {/* Vista previa y carga de foto desde archivo/cámara */}
                      <div className="flex items-center gap-4 pb-3 border-b border-slate-200/40">
                        <input
                          type="file"
                          ref={avatarFileInputRef}
                          accept="image/*"
                          onChange={handleAvatarFileUpload}
                          className="hidden"
                        />
                        <div className="relative shrink-0">
                          {profileAvatar ? (
                            <img
                              src={profileAvatar}
                              alt="Avatar"
                              className="h-16 w-16 rounded-full object-cover shadow-soft ring-1 ring-black/5 dark:ring-white/10"
                            />
                          ) : (
                            <div className="h-16 w-16 rounded-full bg-slate-800 border border-slate-700 grid place-items-center text-emerald-400 shadow-soft">
                              <User className="h-8 w-8 text-emerald-400" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => avatarFileInputRef.current?.click()}
                            className="tap absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-slate-900 grid place-items-center shadow-soft cursor-pointer"
                            title="Cambiar foto"
                          >
                            <Camera className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <p className="text-xs font-extrabold">Foto de perfil</p>
                            <p className="text-[11px] text-slate-400">Carga una foto desde tu galería o cámara</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => avatarFileInputRef.current?.click()}
                              className="tap px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold shadow-soft cursor-pointer flex items-center gap-1.5"
                            >
                              <Upload className="h-3.5 w-3.5" />
                              <span>Cargar foto</span>
                            </button>
                            {profileAvatar && (
                              <button
                                type="button"
                                onClick={() => setProfileAvatar("")}
                                className="tap px-2.5 py-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 text-xs font-bold cursor-pointer"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Input Correo Electrónico (Solo Lectura) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={`block text-[11px] font-bold ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                            Correo Electrónico
                          </label>
                          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                            <Lock className="h-3 w-3" /> No editable
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            type="email"
                            readOnly
                            disabled
                            value={profile?.email || user?.email || "No registrado"}
                            className={`w-full h-11 pl-9 pr-3.5 rounded-xl text-xs font-semibold border cursor-not-allowed select-none ${
                              isDarkMode
                                ? "bg-slate-800/60 border-slate-700 text-slate-400"
                                : "bg-slate-100/80 border-slate-200 text-slate-500"
                            }`}
                          />
                          <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      {/* Input Número de Cédula (Solo Lectura) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={`block text-[11px] font-bold ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                            Número de Cédula / Documento
                          </label>
                          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                            <Lock className="h-3 w-3" /> No editable
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            readOnly
                            disabled
                            value={profile?.id_number || "No registrado"}
                            className={`w-full h-11 pl-9 pr-3.5 rounded-xl text-xs font-semibold border cursor-not-allowed select-none ${
                              isDarkMode
                                ? "bg-slate-800/60 border-slate-700 text-slate-400"
                                : "bg-slate-100/80 border-slate-200 text-slate-500"
                            }`}
                          />
                          <CreditCard className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      {/* Input Nombre (Editable) */}
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                          Nombre Completo
                        </label>
                        <input
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          placeholder="Tu nombre completo"
                          className={`w-full h-11 px-3.5 rounded-xl text-xs font-semibold outline-none border transition-colors ${
                            isDarkMode
                              ? "bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-slate-400"
                              : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-400"
                          }`}
                        />
                      </div>

                      {/* Input Teléfono (Editable) */}
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                          Número de Teléfono
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={10}
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          onKeyDown={(e) => {
                            if (
                              ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(e.key) ||
                              (e.ctrlKey || e.metaKey)
                            ) {
                              return;
                            }
                            if (!/^[0-9]$/.test(e.key)) {
                              e.preventDefault();
                            }
                          }}
                          placeholder="Ej: 300 123 4567"
                          className={`w-full h-11 px-3.5 rounded-xl text-xs font-semibold outline-none border transition-colors ${
                            isDarkMode
                              ? "bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-slate-400"
                              : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-400"
                          }`}
                        />
                      </div>

                      {/* Botón Guardar Cambios de alto contraste */}
                      <button
                        disabled={savingProfile}
                        onClick={handleSaveProfile}
                        className="tap w-full h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all mt-2"
                      >
                        {savingProfile ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Guardando en la base de datos...</span>
                          </>
                        ) : (
                          <>
                            <CircleCheck className="h-4 w-4" />
                            <span>Guardar Cambios</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="p-3 text-center text-[11px] text-slate-400">
                      <p className="font-bold">Traigo 2026</p>
                    </div>
                  </div>
                )}

                {/* VISTA DETALLADA: PERMISOS DE LA APLICACIÓN */}
                {activeDrawerView === "Permisos" && (
                  <div className="space-y-4">
                    <div className={`p-4 rounded-3xl border space-y-1 shadow-2xs ${
                      isDarkMode ? "bg-slate-800/80 border-slate-700" : "bg-slate-50 border-slate-200/90"
                    }`}>
                      <div className={`flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        <h5 className="font-extrabold text-xs uppercase tracking-wider">
                          Permisos de la Aplicación
                        </h5>
                      </div>
                      <p className={`text-[11px] font-medium leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Gestiona y verifica todos los accesos del teléfono necesarios para solicitar mototaxis, pedir domicilios y recibir notificaciones en tiempo real.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {/* Permiso de Sonido y Alertas */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Volume2 className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Sonido y Alertas</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Tonos de alerta al confirmar un viaje, asignación de conductor y llegada.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setClientSoundPerm(!clientSoundPerm)}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientSoundPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientSoundPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientSoundPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Ubicación (GPS) */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Navigation className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Ubicación (GPS)</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Detectar tu punto de recogida automático y trazar la ruta del motocarro.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientLocationPerm ? setClientLocationPerm(false) : requestClientLocationPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientLocationPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientLocationPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientLocationPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Notificaciones */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Bell className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Notificaciones</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Avisos con pantalla bloqueada cuando el conductor esté en camino o llegue al sitio.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientPushPerm ? setClientPushPerm(false) : requestClientPushPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientPushPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientPushPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientPushPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Cámara y Fotos */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Camera className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Cámara y Fotos</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Para actualizar tu foto de perfil de usuario o reportar incidencias.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientCameraPerm ? setClientCameraPerm(false) : requestClientCameraPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientCameraPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientCameraPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientCameraPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Micrófono (Audio) */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Mic className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Micrófono (Audio)</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Para enviar notas de voz al conductor o llamar directamente desde la app.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientMicPerm ? setClientMicPerm(false) : requestClientMicPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientMicPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientMicPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientMicPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Chat y Mensajería */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <MessageSquare className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Chat y Llamadas</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Mensajería directa en tiempo real y llamadas de voz con el conductor de tu viaje.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !clientChatPerm;
                            setClientChatPerm(next);
                            try {
                              localStorage.setItem("traigo_perm_chat", String(next));
                            } catch {}
                            showToast(next ? "✅ Chat y llamadas habilitados" : "⚠️ Chat y llamadas desactivados");
                          }}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientChatPerm && systemSettings.chat_module_enabled !== false ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientChatPerm && systemSettings.chat_module_enabled !== false}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientChatPerm && systemSettings.chat_module_enabled !== false ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* VISTA PRINCIPAL DEL DRAWER */
            <>
              {/* Cabecera usuario subida a la parte superior (sin línea divisoria HR superior) */}
              <div className="flex items-start justify-between gap-3 pt-1 mb-4">
                <div className="flex items-center gap-3.5">
                  {profileAvatar ? (
                    <img
                      src={profileAvatar}
                      alt={profileName || "Usuario"}
                      className="h-14 w-14 rounded-full object-cover shadow-soft shrink-0 ring-1 ring-black/5 dark:ring-white/10"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-slate-800 border border-slate-700 grid place-items-center text-emerald-400 shrink-0 shadow-soft">
                      <User className="h-7 w-7 text-emerald-400" />
                    </div>
                  )}
                  <div>
                    <p className={`font-extrabold text-base leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      {profileName || profile?.full_name || "Cliente Traigo"}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {profilePhone || profile?.phone || "300 000 0000"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className={`tap p-2 rounded-full transition-colors cursor-pointer shrink-0 ${
                    isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                  }`}
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {systemSettings.points_module_enabled !== false && (
              <button
                onClick={() => {
                  fetchOrders();
                  setActiveDrawerView("Puntos Go");
                }}
                className={`tap w-full text-left mt-5 p-4 rounded-2xl border transition-all cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-800/80 border-slate-700 hover:bg-slate-800 active:scale-[0.99]"
                    : "bg-brand-50/80 border-brand-100 hover:bg-brand-100/70 active:scale-[0.99]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-600 dark:text-brand-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" /> Puntos Go
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>{userPoints} pts</span>
                    <span className="text-xs text-slate-400">›</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Toca aquí para ver los viajes y pedidos que sumaron puntos</p>
              </button>
              )}

              {/* Menú de navegación que abre vistas independientes (PAGOS Y BILLETERA ELIMINADO) */}
              <nav className="mt-5 space-y-1 flex-1 overflow-y-auto no-scrollbar">
                {[
                  { icon: Calendar, label: "Eventos y Anuncios", enabled: true, badge: activeEvents.length },
                  { icon: Award, label: "Puntos Go", enabled: systemSettings.points_module_enabled !== false },
                  { icon: History, label: "Mis viajes", enabled: systemSettings.trips_module_enabled !== false },
                  { icon: Receipt, label: "Mis pedidos", enabled: systemSettings.orders_module_enabled !== false },
                  { icon: TicketPercent, label: "Promociones y Tiquetes", enabled: systemSettings.promos_module_enabled !== false },
                  { icon: ShieldCheck, label: "Permisos", enabled: systemSettings.permissions_module_enabled !== false },
                  { icon: LifeBuoy, label: "Ayuda y Soporte", enabled: systemSettings.support_module_enabled !== false },
                  { icon: Settings, label: "Configuración", enabled: systemSettings.settings_module_enabled !== false },
                ]
                  .filter((item) => item.enabled)
                  .map((item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (item.label === "Eventos y Anuncios") {
                        setDrawerOpen(false);
                        setActiveDrawerView(null);
                        handleOpenEventsView(popupEvent || activeEvents[0] || null);
                        return;
                      }
                      if (item.label === "Mensajes y Llamadas") {
                        setDrawerOpen(false);
                        setMessagesModalOpen(true);
                        return;
                      }
                      if (item.label === "Puntos Go" || item.label === "Mis viajes" || item.label === "Mis pedidos") {
                        fetchOrders();
                      }
                      if (item.label === "Ayuda y Soporte") {
                        // También permite abrir directamente WhatsApp
                        setActiveDrawerView("Ayuda y Soporte");
                      } else {
                        setActiveDrawerView(item.label);
                      }
                    }}
                    className={`tap w-full flex items-center gap-4 rounded-2xl px-3.5 py-3.5 font-semibold text-left cursor-pointer transition-colors ${
                      isDarkMode
                        ? "text-slate-200 hover:bg-slate-800 active:bg-slate-700"
                        : "text-slate-700 hover:bg-slate-100 active:bg-slate-200"
                    }`}
                  >
                    <item.icon className="h-5 w-5 text-brand-500" />
                    <span className="flex-1 text-sm">{item.label}</span>
                    {"badge" in item && Number(item.badge) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black tabular-nums">
                        {item.badge}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">›</span>
                  </button>
                ))}
              </nav>

              {/* Botón cerrar sesión con Loader */}
              <button
                disabled={isLoggingOut}
                onClick={async () => {
                  setIsLoggingOut(true);
                  try {
                    await signOut();
                  } finally {
                    setIsLoggingOut(false);
                    setDrawerOpen(false);
                  }
                }}
                className={`tap mt-4 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 disabled:opacity-60 ${
                  isDarkMode
                    ? "bg-slate-800 hover:bg-rose-950/50 text-rose-400 border border-slate-700"
                    : "bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700"
                }`}
              >
                {isLoggingOut ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-rose-500" />
                    <span>Cerrando sesión...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-5 w-5 text-rose-500" />
                    <span>Cerrar sesión</span>
                  </>
                )}
              </button>
            </>
          )}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* MODAL DE RECORTE CIRCULAR ESTILO WHATSAPP PARA FOTO DE PERFIL */}
        {cropModalOpen && (
          <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div
              className={`w-full max-w-sm rounded-3xl p-5 shadow-2xl border ${
                isDarkMode ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-100 text-slate-900"
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-slate-800">
                <div>
                  <h3 className="font-extrabold text-sm">Ajustar foto de perfil</h3>
                  <p className="text-[11px] text-slate-400">Mueve y ajusta la foto dentro del círculo</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCropModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Viewport de recorte interactivo */}
              <div className="flex justify-center my-4">
                <div
                  onPointerDown={handleCropPointerDown}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={handleCropPointerUp}
                  onPointerCancel={handleCropPointerUp}
                  className="relative w-[280px] h-[280px] bg-slate-950 rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none shadow-inner flex items-center justify-center"
                >
                  {cropImageSrc && (
                    <img
                      src={cropImageSrc}
                      alt="Ajustar"
                      draggable={false}
                      style={{
                        width: `${cropDispW}px`,
                        height: `${cropDispH}px`,
                        maxWidth: "none",
                        transform: `translate(${cropClampedX}px, ${cropClampedY}px)`,
                        pointerEvents: "none",
                      }}
                      className="select-none transition-none"
                    />
                  )}

                  {/* Máscara circular con recorte transparente estilo WhatsApp */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-[280px] h-[280px] rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.68)]" />
                  </div>
                </div>
              </div>

              {/* Control de Zoom */}
              <div className="space-y-1.5 px-2 mb-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                  <span>Zoom</span>
                  <span>{cropZoom.toFixed(1)}x</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCropZoom((z) => Math.max(1, +(z - 0.2).toFixed(2)))}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={cropZoom}
                    onChange={(e) => setCropZoom(parseFloat(e.target.value))}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setCropZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCropModalOpen(false)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    isDarkMode
                      ? "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                      : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={applyCroppedAvatar}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-soft cursor-pointer transition-colors"
                >
                  Listo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DETALLE DE PRODUCTO (ANIMACIÓN NATIVA DE TELÉFONO FLUIDA DESDE ABAJO CON DRAG-TO-DISMISS) */}
        <AnimatePresence>
          {viewingDish && (() => {
            const dishAccent =
              selectedMerchant || isRestaurantDetailOpen
                ? merchants.find(
                    (m) =>
                      String(m.id) === String(viewingDish.restaurant_id) ||
                      m.name.toLowerCase() === viewingDish.restaurant_name?.toLowerCase()
                  )?.accent_color || "#10B981"
                : "#10B981";
            return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-none"
              onClick={() => setViewingDish(null)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{
                  duration: 0.42,
                  ease: [0.16, 1, 0.3, 1], // Curva suave y fluida estilo iOS/Android nativo
                }}
                drag={isReviewComposerOpen ? false : "y"}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.05, bottom: 0.6 }}
                onDragEnd={(_e, info) => {
                  if (!isReviewComposerOpen && (info.offset.y > 100 || info.velocity.y > 400)) {
                    setViewingDish(null);
                  }
                }}
                className={`w-full max-w-lg max-h-[90dvh] rounded-t-[32px] sm:rounded-[32px] shadow-2xl flex flex-col border-0 overflow-hidden touch-auto will-change-transform ${
                  isDarkMode ? "bg-slate-900 text-slate-100" : "bg-white text-slate-900"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Zona de agarre táctil para deslizar hacia abajo en teléfono */}
                <div className={`w-full flex justify-center pt-2.5 pb-2 sm:hidden cursor-grab active:cursor-grabbing transition-colors shrink-0 ${
                  isDarkMode ? "bg-slate-900" : "bg-white"
                }`}>
                  <div className={`w-12 h-1.5 rounded-full transition-colors ${
                    isDarkMode ? "bg-white/30" : "bg-slate-300"
                  }`} />
                </div>

                {/* Cabecera compacta cuando se está escribiendo reseña (evita que la foto tape el teclado en móvil) */}
                {isReviewComposerOpen && (
                  <div className={`flex items-center justify-between gap-3 px-4 py-2.5 border-b shrink-0 ${
                    isDarkMode ? "border-slate-800 bg-slate-900" : "border-slate-200/80 bg-white"
                  }`}>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                        {viewingDish.restaurant_name}
                      </p>
                      <h3 className={`text-sm font-black truncate ${
                        isDarkMode ? "text-white" : "text-slate-900"
                      }`}>
                        {viewingDish.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingDish(null)}
                      className={`tap h-8 w-8 rounded-full grid place-items-center shrink-0 cursor-pointer ${
                        isDarkMode
                          ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                      aria-label="Cerrar"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Contenedor scrolleable unificado (foto + detalles + reseñas) para que el teclado móvil nunca aplaste el contenido */}
                <div className="flex-1 overflow-y-auto overscroll-contain">
                {/* Contenedor de la Imagen Grande con Scroll Snap Nativo de Alta Fluidez */}
                {!isReviewComposerOpen && (() => {
                  const dishImages = (viewingDish.images && viewingDish.images.length > 0)
                    ? viewingDish.images
                    : [viewingDish.img];
                  const hasMultipleImages = dishImages.length > 1;

                  const scrollToImage = (idx: number) => {
                    if (dishCarouselRef.current) {
                      const containerWidth = dishCarouselRef.current.clientWidth;
                      dishCarouselRef.current.scrollTo({
                        left: idx * containerWidth,
                        behavior: "smooth",
                      });
                      setDishImageIndex(idx);
                    }
                  };

                  return (
                    <div className={`relative w-full h-72 sm:h-80 md:h-84 overflow-hidden shrink-0 select-none ${
                      isDarkMode ? "bg-slate-900" : "bg-white"
                    }`}>
                      {/* Contenedor de Scroll Snap Nativo (60fps en móvil, sin trabarse a la mitad) */}
                      <div
                        ref={dishCarouselRef}
                        onScroll={(e) => {
                          if (!hasMultipleImages) return;
                          const el = e.currentTarget;
                          if (el.clientWidth > 0) {
                            const newIdx = Math.round(el.scrollLeft / el.clientWidth);
                            if (newIdx !== dishImageIndex && newIdx >= 0 && newIdx < dishImages.length) {
                              setDishImageIndex(newIdx);
                            }
                          }
                        }}
                        className={`flex w-full h-full ${
                          hasMultipleImages
                            ? "overflow-x-auto snap-x snap-mandatory scroll-smooth touch-pan-x no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                            : "overflow-hidden"
                        }`}
                      >
                        {dishImages.map((imgSrc, idx) => (
                          <div
                            key={idx}
                            className="w-full h-full shrink-0 snap-center snap-always relative"
                          >
                            <img
                              src={imgSrc}
                              alt={`${viewingDish.name} - foto ${idx + 1}`}
                              className="w-full h-full object-cover select-none pointer-events-none"
                              style={{
                                maskImage: "linear-gradient(to bottom, transparent 0%, black 24px, black 100%)",
                                WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 24px, black 100%)",
                              }}
                              draggable={false}
                            />
                          </div>
                        ))}
                      </div>

                      {/* Sombreado negro difuminado inferior para asegurar legibilidad del título sobre imágenes claras */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/90 via-black/55 to-transparent z-[5]" />

                      {/* Puntos Indicadores del Carrusel (Sincronizados en tiempo real) */}
                      {hasMultipleImages && (
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/10 shadow-lg">
                          {dishImages.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                scrollToImage(i);
                              }}
                              aria-label={`Ver foto ${i + 1}`}
                              style={i === dishImageIndex ? { backgroundColor: dishAccent } : undefined}
                              className={`h-1.5 rounded-full transition-all duration-300 shadow-sm cursor-pointer ${
                                i === dishImageIndex
                                  ? "w-4"
                                  : "w-1.5 bg-white/60 hover:bg-white"
                              }`}
                            />
                          ))}
                        </div>
                      )}

                      {/* Flechas de navegación rápida */}
                      {hasMultipleImages && dishImageIndex > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToImage(Math.max(0, dishImageIndex - 1));
                          }}
                          className="tap absolute left-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-slate-950/50 hover:bg-slate-950/75 backdrop-blur-md text-white grid place-items-center shadow-md active:scale-90 transition-all cursor-pointer border border-white/10"
                          aria-label="Foto anterior"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      )}

                      {hasMultipleImages && dishImageIndex < dishImages.length - 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToImage(Math.min(dishImages.length - 1, dishImageIndex + 1));
                          }}
                          className="tap absolute right-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-slate-950/50 hover:bg-slate-950/75 backdrop-blur-md text-white grid place-items-center shadow-md active:scale-90 transition-all cursor-pointer border border-white/10"
                          aria-label="Siguiente foto"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}

                      {/* Botón Cerrar */}
                      <button
                        type="button"
                        onClick={() => setViewingDish(null)}
                        className={`tap absolute top-3 right-4 h-9 w-9 rounded-full backdrop-blur-md grid place-items-center shadow-md transition-transform active:scale-95 cursor-pointer z-10 ${
                          isDarkMode
                            ? "bg-slate-900/80 hover:bg-slate-900 text-white border border-white/10"
                            : "bg-white/85 hover:bg-white text-slate-800 border border-slate-200/60 shadow-sm"
                        }`}
                      >
                        <X className="h-5 w-5" />
                      </button>

                      {/* Botón Favorito */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleLike(viewingDish.id, e)}
                        className={`tap absolute top-3 left-4 h-9 w-9 rounded-full backdrop-blur-md grid place-items-center shadow-md transition-transform active:scale-95 cursor-pointer z-10 ${
                          isDarkMode
                            ? "bg-slate-900/80 hover:bg-slate-900 text-white border border-white/10"
                            : "bg-white/85 hover:bg-white text-slate-800 border border-slate-200/60 shadow-sm"
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${likedDishes[viewingDish.id] ? "fill-rose-500 text-rose-500" : isDarkMode ? "text-white" : "text-slate-700"}`} />
                      </button>

                      {/* Info sobrepuesta en la parte inferior con acceso a Ver Restaurante */}
                      <div className="absolute bottom-2.5 left-4 right-4 z-10 pointer-events-none">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const merchant = merchants.find(
                              (m) => String(m.id) === String(viewingDish.restaurant_id) || m.name.toLowerCase() === viewingDish.restaurant_name?.toLowerCase()
                            );
                            if (merchant) {
                              setSelectedMerchant(merchant);
                              setIsRestaurantDetailOpen(true);
                              setViewingDish(null);
                              if (mode !== "food") setMode("food");
                            } else {
                              showToast("Restaurante no encontrado");
                            }
                          }}
                          style={{ backgroundColor: dishAccent }}
                          className="pointer-events-auto tap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white font-black text-[11px] uppercase tracking-wider shadow-md border border-white/20 mb-1.5 transition-all cursor-pointer active:scale-95"
                          title={`Ver restaurante ${viewingDish.restaurant_name}`}
                        >
                          <Store className="h-3.5 w-3.5 text-white" />
                          <span className="text-white drop-shadow-xs">{viewingDish.restaurant_name}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-white" />
                        </button>
                        <h3 className="text-xl sm:text-2xl font-black leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                          {viewingDish.name}
                        </h3>
                        <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                          <Star
                            className={`h-3.5 w-3.5 ${
                              viewingDish.rating && viewingDish.rating > 0
                                ? "fill-amber-400 text-amber-400"
                                : "text-white/60"
                            }`}
                          />
                          <span>
                            {viewingDish.rating && viewingDish.rating > 0
                              ? Number(viewingDish.rating).toFixed(1)
                              : "0.0"}
                          </span>
                          <span className="text-white/80 font-semibold">
                            · {viewingDish.rating_count || 0}{" "}
                            {(viewingDish.rating_count || 0) === 1 ? "reseña" : "reseñas"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Contenido / Detalles */}
                <div className="p-4 sm:p-5 space-y-4">
                  {/* Precio y tiempo organizado y compacto */}
                  <div className={`flex items-center justify-between pb-3 border-b ${
                    isDarkMode ? "border-slate-800" : "border-slate-200/80"
                  }`}>
                    <div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}>
                        Precio
                      </span>
                      <span className="text-xl sm:text-2xl font-black tracking-tight" style={{ color: dishAccent }}>
                        {money(viewingDish.price)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}>
                        {dishRatings[String(viewingDish.id)]
                          ? `Tu puntuación (${dishRatings[String(viewingDish.id)]}/5)`
                          : "Calificar plato"}
                      </span>
                      <div className="inline-flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const currentRating = dishRatings[String(viewingDish.id)] || 0;
                          const isFilled = star <= currentRating;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => handleRateDish(viewingDish.id, star)}
                              aria-label={`Puntuar ${star} estrellas`}
                              className="tap p-0.5 cursor-pointer transition-transform active:scale-90 hover:scale-110"
                            >
                              <Star
                                className={`h-5 w-5 transition-colors ${
                                  isFilled
                                    ? "fill-amber-400 text-amber-400"
                                    : isDarkMode
                                    ? "text-slate-600 hover:text-amber-400"
                                    : "text-slate-300 hover:text-amber-400"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Descripción con tipografía compacta */}
                  <div>
                    <h4
                      style={{ color: dishAccent }}
                      className="text-[11px] font-bold uppercase tracking-wider mb-1"
                    >
                      Descripción
                    </h4>
                    <p className={`text-xs sm:text-[13px] leading-relaxed font-normal ${
                      isDarkMode ? "text-slate-300" : "text-slate-600"
                    }`}>
                      {viewingDish.desc}
                    </p>
                  </div>

                  {/* Ingredientes del producto en texto corrido y compacto */}
                  <div>
                    <h4
                      style={{ color: dishAccent }}
                      className="text-[11px] font-bold uppercase tracking-wider mb-1"
                    >
                      Ingredientes
                    </h4>
                    {viewingDish.ingredients && viewingDish.ingredients.length > 0 ? (
                      <p className={`text-xs sm:text-[12px] leading-relaxed font-medium ${
                        isDarkMode ? "text-slate-300" : "text-slate-600"
                      }`}>
                        {viewingDish.ingredients.join(" · ")}
                      </p>
                    ) : (
                      <p className={`text-xs sm:text-[12px] leading-relaxed font-normal ${
                        isDarkMode ? "text-slate-300" : "text-slate-600"
                      }`}>
                        {viewingDish.desc || `Elaborado con ingredientes frescos y preparación artesanal seleccionada por ${viewingDish.restaurant_name}.`}
                      </p>
                    )}
                  </div>

                  {/* Sección de Reseñas minimalista: reseñas arriba, botón/enlace "Escribir reseña" abajo */}
                  {(() => {
                    const draftWords = countReviewWords(reviewDraftText);
                    const isOverWordLimit = draftWords > MAX_REVIEW_WORDS;
                    const isOverCharLimit = reviewDraftText.trim().length > MAX_REVIEW_CHARS;
                    const writtenReviews = dishReviews.filter((r) => Boolean(r.review && r.review.trim().length > 0));
                    const ownReview = user?.id ? dishReviews.find((r) => r.user_id === user.id) : undefined;
                    const hasPublishedReview = Boolean(ownReview?.review && ownReview.review.trim().length > 0);
                    const totalCount = Math.max(viewingDish.rating_count || 0, dishReviews.length);

                    return (
                      <div className={`rounded-2xl p-3.5 border space-y-2.5 ${
                        isDarkMode
                          ? "bg-slate-800/45 border-slate-700/60"
                          : "bg-slate-50/90 border-slate-200/80"
                      }`}>
                        {/* Cabecera diferenciada (identidad de reseñas con acento ámbar, separada de Descripción/Ingredientes) */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className={`h-5 w-5 rounded-full grid place-items-center ${
                              isDarkMode ? "bg-amber-400/15 text-amber-400" : "bg-amber-100 text-amber-600"
                            }`}>
                              <Star className="h-3 w-3 fill-current" />
                            </span>
                            <h4 className={`text-xs font-extrabold tracking-tight ${
                              isDarkMode ? "text-white" : "text-slate-900"
                            }`}>
                              Reseñas de clientes
                            </h4>
                          </div>
                          <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isDarkMode
                              ? "bg-amber-400/15 text-amber-300"
                              : "bg-amber-100/90 text-amber-700"
                          }`}>
                            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                            <span>
                              {viewingDish.rating && viewingDish.rating > 0
                                ? Number(viewingDish.rating).toFixed(1)
                                : "0.0"}
                            </span>
                            <span className="opacity-70 font-semibold">
                              · {totalCount}
                            </span>
                          </div>
                        </div>

                        {/* ARRIBA: Lista minimalista de reseñas con avatar de inicial */}
                        {isLoadingReviews ? (
                          <div className="flex items-center gap-1.5 py-2 text-[11px] text-slate-400">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Cargando reseñas...</span>
                          </div>
                        ) : writtenReviews.length > 0 ? (
                          <div className={`divide-y ${
                            isDarkMode ? "divide-slate-700/60" : "divide-slate-200/70"
                          }`}>
                            {writtenReviews.map((rev) => {
                              const isMine = user?.id === rev.user_id;
                              const authorName = rev.reviewer_name || "Cliente Traigo";
                              const authorInitial = authorName.trim().charAt(0).toUpperCase() || "C";
                              const formattedDate = rev.updated_at
                                ? new Date(rev.updated_at).toLocaleDateString("es-CO", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "";
                              return (
                                <div key={rev.id} className="py-2.5 first:pt-1 last:pb-1">
                                  <div className="flex items-start gap-2.5">
                                    <div className={`h-6 w-6 rounded-full grid place-items-center text-[10px] font-extrabold shrink-0 mt-0.5 ${
                                      isMine
                                        ? isDarkMode
                                          ? "bg-amber-400/20 text-amber-300"
                                          : "bg-amber-100 text-amber-700"
                                        : isDarkMode
                                        ? "bg-slate-700 text-slate-200"
                                        : "bg-slate-200/90 text-slate-700"
                                    }`}>
                                      {authorInitial}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1 min-w-0">
                                          <span className={`text-[12px] font-bold truncate ${
                                            isDarkMode ? "text-slate-100" : "text-slate-800"
                                          }`}>
                                            {authorName}
                                          </span>
                                          {isMine && (
                                            <span className={`text-[10px] font-bold shrink-0 ${
                                              isDarkMode ? "text-amber-400" : "text-amber-600"
                                            }`}>
                                              · Tú
                                            </span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <div className="inline-flex items-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map((s) => (
                                              <Star
                                                key={s}
                                                className={`h-2.5 w-2.5 ${
                                                  s <= rev.rating
                                                    ? "fill-amber-400 text-amber-400"
                                                    : isDarkMode
                                                    ? "text-slate-600"
                                                    : "text-slate-300"
                                                }`}
                                              />
                                            ))}
                                          </div>
                                          {formattedDate && (
                                            <span className="text-[10px] text-slate-400">
                                              {formattedDate}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <p className={`mt-1 text-[12px] leading-snug whitespace-pre-line break-words ${
                                        isDarkMode ? "text-slate-300" : "text-slate-600"
                                      }`}>
                                        {rev.review}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className={`text-[11px] py-1 ${
                            isDarkMode ? "text-slate-400" : "text-slate-500"
                          }`}>
                            Aún no hay reseñas escritas.
                          </p>
                        )}

                        {/* ABAJO: Enlace minimalista "Escribir reseña" o estado de reseña ya publicada */}
                        {hasPublishedReview ? (
                          <p className={`text-[11px] pt-2 border-t ${
                            isDarkMode
                              ? "text-slate-400 border-slate-700/60"
                              : "text-slate-500 border-slate-200/70"
                          }`}>
                            Ya publicaste tu reseña para este plato.
                          </p>
                        ) : !isReviewComposerOpen ? (
                          <div className={`pt-2 border-t ${
                            isDarkMode ? "border-slate-700/60" : "border-slate-200/70"
                          }`}>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewDraftRating(dishRatings[String(viewingDish.id)] || 0);
                                setReviewError(null);
                                setIsReviewComposerOpen(true);
                              }}
                              className={`tap inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4 decoration-current/50 hover:decoration-current transition-opacity cursor-pointer ${
                                isDarkMode ? "text-amber-400" : "text-amber-600"
                              }`}
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>Escribir reseña</span>
                            </button>
                          </div>
                        ) : (
                          <div className={`pt-2 border-t space-y-2 ${
                            isDarkMode ? "border-slate-800/80" : "border-slate-100"
                          }`}>
                            <div className="flex items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => {
                                  const active = star <= reviewDraftRating;
                                  return (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() => {
                                        setReviewDraftRating(star);
                                        setReviewError(null);
                                      }}
                                      aria-label={`Seleccionar ${star} ${star === 1 ? "estrella" : "estrellas"}`}
                                      className="tap p-0.5 cursor-pointer transition-transform active:scale-90"
                                    >
                                      <Star
                                        className={`h-4 w-4 transition-colors ${
                                          active
                                            ? "fill-amber-400 text-amber-400"
                                            : isDarkMode
                                            ? "text-slate-600 hover:text-amber-400"
                                            : "text-slate-300 hover:text-amber-400"
                                        }`}
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-2">
                                {reviewDraftText.length > 0 && (
                                  <button
                                    type="button"
                                    disabled={isSubmittingReview}
                                    onClick={() => {
                                      setReviewDraftText("");
                                      setReviewError(null);
                                    }}
                                    className="tap inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:text-rose-600 cursor-pointer disabled:opacity-50"
                                    title="Borrar borrador"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span>Eliminar</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsReviewComposerOpen(false);
                                    setReviewError(null);
                                  }}
                                  className={`tap text-[11px] font-semibold cursor-pointer ${
                                    isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-400 hover:text-slate-600"
                                  }`}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>

                            <textarea
                              value={reviewDraftText}
                              onChange={(e) => {
                                setReviewDraftText(e.target.value);
                                if (reviewError) setReviewError(null);
                              }}
                              onFocus={(e) => {
                                const target = e.currentTarget;
                                window.setTimeout(() => {
                                  target.scrollIntoView({ behavior: "smooth", block: "center" });
                                }, 180);
                              }}
                              rows={2}
                              maxLength={MAX_REVIEW_CHARS + 50}
                              placeholder="Tu opinión breve (máx. 100 palabras)..."
                              className={`w-full rounded-xl px-2.5 py-2 text-xs leading-snug resize-none outline-none border transition-colors ${
                                isOverWordLimit || isOverCharLimit
                                  ? "border-rose-500 focus:border-rose-500"
                                  : isDarkMode
                                  ? "bg-slate-900/70 border-slate-800 text-white placeholder:text-slate-500 focus:border-slate-600"
                                  : "bg-slate-50/80 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-slate-400"
                              }`}
                            />

                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-medium ${
                                  isOverWordLimit || isOverCharLimit
                                    ? "text-rose-500 font-bold"
                                    : "text-slate-400"
                                }`}
                              >
                                {draftWords}/{MAX_REVIEW_WORDS} palabras
                              </span>
                              <button
                                type="button"
                                disabled={isSubmittingReview || isOverWordLimit || isOverCharLimit}
                                onClick={() => handleSubmitDishReview(viewingDish.id)}
                                style={{ backgroundColor: dishAccent }}
                                className="tap inline-flex items-center gap-1 px-3 py-1 rounded-full text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                              >
                                {isSubmittingReview ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Send className="h-3 w-3" />
                                )}
                                <span>Publicar</span>
                              </button>
                            </div>

                            {reviewError && (
                              <p className="flex items-center gap-1 text-[11px] font-medium text-rose-500">
                                <AlertCircle className="h-3 w-3 shrink-0" />
                                <span>{reviewError}</span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
                </div>

                {/* Botón Agregar al Pedido fijo al fondo con safe-area para teléfono (se oculta mientras escribe reseña para dar espacio al teclado) */}
                {!isReviewComposerOpen && (
                <div className={`p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t shrink-0 ${
                  isDarkMode ? "border-slate-800 bg-slate-950/90" : "border-slate-200 bg-white"
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(viewingDish.id, viewingDish.name);
                      showToast(`Agregado al pedido: ${viewingDish.name}`);
                      setViewingDish(null);
                    }}
                    style={{ backgroundColor: dishAccent }}
                    className="tap w-full h-12 rounded-2xl active:scale-[0.98] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>Agregar al pedido</span>
                  </button>
                </div>
                )}
              </motion.div>
            </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* MODAL / PANTALLA COMPLETA DEL CARRITO DE COMPRAS (ACCESIBLE GLOBALMENTE) */}
        <AnimatePresence>
          {viewingCart && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[9999] flex items-stretch justify-center bg-black/75 backdrop-blur-sm p-0"
              onClick={() => setViewingCart(false)}
            >
              <motion.div
                initial={{ y: "100%", opacity: 0.5 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "100%", opacity: 0 }}
                transition={{ type: "spring", damping: 28, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full h-[100dvh] rounded-none border-0 shadow-2xl flex flex-col overflow-hidden relative ${
                  isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                }`}
              >
                {/* Cabecera del carrito en pantalla completa con título centrado */}
                <div className={`relative pt-[max(env(safe-area-inset-top),16px)] px-4 pb-4 sm:px-6 border-b flex items-center justify-between shrink-0 ${
                  isDarkMode ? "border-slate-800" : "border-slate-100"
                }`}>
                  <button
                    type="button"
                    onClick={() => setViewingCart(false)}
                    className={`tap flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-xl transition-colors cursor-pointer z-10 ${
                      isDarkMode ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Volver</span>
                  </button>
                  <div className="absolute left-1/2 -translate-x-1/2 text-center pointer-events-none">
                    <h3 className="font-black text-base leading-tight">Tu Carrito</h3>
                    <p className={`text-[11px] font-semibold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                      {cartCount} {cartCount === 1 ? "producto" : "productos"}
                    </p>
                  </div>
                  {cartCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCartItems({});
                        showToast("Carrito vaciado");
                        setViewingCart(false);
                      }}
                      className="tap text-slate-400 hover:text-rose-500 p-2 rounded-xl transition-colors cursor-pointer z-10"
                      title="Vaciar carrito"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <div className="w-8" />
                  )}
                </div>

                {/* Contenido con scroll */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 overscroll-contain">
                  {cartCount === 0 ? (
                    <div className="py-16 text-center text-slate-400 font-medium">
                      <ShoppingBag className="h-16 w-16 mx-auto mb-3 opacity-30 stroke-[1.5]" />
                      <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Tu carrito está vacío</p>
                      <p className="text-xs text-slate-400 mt-1">Explora deliciosos platos y agrégalos a tu orden</p>
                      <button
                        type="button"
                        onClick={() => setViewingCart(false)}
                        className="mt-5 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl text-xs font-black transition-transform active:scale-95 cursor-pointer shadow-lg shadow-emerald-500/20"
                      >
                        Explorar comidas
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {Object.entries(cartItems).map(([dishId, qty]) => {
                          const dish = getDishById(dishId);
                          if (!dish) return null;
                          return (
                            <div
                              key={dishId}
                              className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                                isDarkMode
                                  ? "bg-slate-800/90 border-slate-700 text-white"
                                  : "bg-slate-50 border-slate-100 text-slate-900"
                              }`}
                            >
                              <img
                                src={dish.img}
                                alt={dish.name}
                                className="h-14 w-14 rounded-xl object-cover shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                <p className="text-xs text-slate-400 truncate">{dish.restaurant_name}</p>
                                <p className="text-xs font-black text-emerald-500 mt-1">{money(dish.price * qty)}</p>
                              </div>
                              <div className={`flex items-center gap-2 rounded-xl px-2 py-1 border shadow-2xs ${
                                isDarkMode ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"
                              }`}>
                                <button
                                  type="button"
                                  onClick={(e) => removeFromCart(dishId, e)}
                                  className="tap text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className={`font-black text-xs min-w-4 text-center ${isDarkMode ? "text-white" : "text-slate-900"}`}>{qty}</span>
                                <button
                                  type="button"
                                  onClick={(e) => addToCart(dishId, dish.name, e)}
                                  className="tap text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeEntireItemFromCart(dishId)}
                                className="tap p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                title="Eliminar producto"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Resumen de costos */}
                      <div className={`p-4 rounded-2xl space-y-2 text-xs font-semibold border ${
                        isDarkMode
                          ? "bg-slate-800/80 border-slate-700 text-slate-300"
                          : "bg-slate-50 border-slate-100 text-slate-600"
                      }`}>
                        <div className="flex justify-between">
                          <span>Subtotal productos ({cartCount} {cartCount === 1 ? "ítem" : "ítems"})</span>
                          <span className={`font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{money(cartTotal)}</span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="flex items-center gap-1.5 flex-wrap">
                            <span>Tarifa de entrega</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isDarkMode
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                            }`}>
                              {activeDeliveryFee.label}
                            </span>
                          </span>
                          <span className="font-bold text-emerald-500 shrink-0">
                            {deliveryFeeAmount === 0 ? "Gratis" : money(deliveryFeeAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-slate-200/40 text-sm font-extrabold">
                          <span className={isDarkMode ? "text-white" : "text-slate-900"}>Total</span>
                          <span className="text-emerald-500 text-base">{money(finalCartTotal)}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Footer fijo con botón de confirmación */}
                {cartCount > 0 && (
                  <div className={`p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t shrink-0 ${
                    isDarkMode ? "border-slate-800 bg-slate-950/90" : "border-slate-100 bg-white"
                  }`}>
                    <button
                      type="button"
                      onClick={() => {
                        handleConfirmOrder();
                        setViewingCart(false);
                      }}
                      className="tap w-full h-13 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer"
                    >
                      <CircleCheck className="h-5 w-5 text-slate-950 stroke-[2.4]" />
                      <span>Confirmar ({money(finalCartTotal)})</span>
                    </button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* VISTA INDEPENDIENTE DE DOMICILIOS CON BANNERS DESLIZABLES */}
        {mode === "food" && (
          <DomiciliosView
            isDarkMode={isDarkMode}
            isLoading={isCatalogLoading}
            dishes={dishes}
            merchants={merchants}
            foodSearch={foodSearch}
            onSearchChange={setFoodSearch}
            selectedCategory={selectedFoodType}
            onSelectCategory={(catId) => setSelectedFoodType(catId as any)}
            onSelectDish={(dish) => setViewingDish(dish)}
            selectedMerchant={selectedMerchant}
            onSelectMerchant={(merchant) => {
              setSelectedMerchant(merchant);
              setIsRestaurantDetailOpen(!!merchant);
              setViewingCart(false);
            }}
            onAddToCart={(dishId, dishName, e) => addToCart(dishId, dishName, e)}
            cartItems={cartItems}
            likedDishes={likedDishes}
            onToggleLike={(dishId, e) => handleToggleLike(dishId, e)}
            onOpenMenu={() => setDrawerOpen(true)}
            onSwitchToRide={() => handleModeChange("ride")}
            activeFoodOrder={activeFoodOrder}
            onViewOrderDetails={handleOpenOrderDetails}
            onViewOrderTracking={() => {
              if (activeFoodOrder) {
                handleOpenOrderDetails(activeFoodOrder);
              } else {
                setViewingCart(false);
                setIsRestaurantDetailOpen(false);
                setSelectedMerchant(null);
                setViewingDish(null);
                setMode("ride");
              }
            }}
            userOrders={userOrders}
            cartCount={cartCount}
            cartTotal={cartTotal}
            onOpenCart={() => {
              setViewingCart(true);
            }}
            onMerchantActiveChange={setIsRestaurantDetailOpen}
            foodEvents={foodEvents}
            onOpenEvent={(ev) => handleOpenEventsView(ev)}
            onOpenAllEvents={() => handleOpenEventsView(foodEvents[0] || activeEvents[0] || null)}
          />
        )}

        {/* VISTA INDEPENDIENTE DE CARROS (AGENDA DE VIAJES Y RUTAS LARGAS) */}
        {mode === "cars" && systemSettings.cars_module_enabled !== false && (
          <CarrosView
            isDarkMode={isDarkMode}
            onOpenMenu={() => setDrawerOpen(true)}
            showToast={showToast}
          />
        )}

        {/* VISTA INDEPENDIENTE DE ENTREGAS (ENVÍOS DE PAQUETES Y MENSAJERÍA) */}
        {mode === "delivery" && systemSettings.delivery_module_enabled !== false && (
          <EntregasView
            isDarkMode={isDarkMode}
            userId={user?.id || null}
            userPhone={profile?.phone || ""}
            userCoords={userCoords}
            onRefreshParentOrders={() => {
              void fetchOrders();
            }}
            onOpenMenu={() => setDrawerOpen(true)}
            showToast={showToast}
          />
        )}

        {/* BARRA DE NAVEGACIÓN INFERIOR FLOTANTE TIPO PÍLDORA BLANCA (4 ÍCONOS) */}
        {/* Se oculta al ver el detalle de un plato, al ingresar al menú/detalle de un restaurante, al abrir el carrito o Eventos */}
        {!viewingDish && !isRestaurantDetailOpen && !viewingCart && !eventsViewOpen && (
          <BottomNavBar
            activeTab={
              mode === "food"
                ? "comida"
                : mode === "cars"
                ? "carros"
                : mode === "delivery"
                ? "entregas"
                : "motos"
            }
            onTabChange={handleBottomNavChange}
            onOpenMenu={handleOpenDrawer}
            hasActiveRide={confirmState === "done"}
            hasActiveDelivery={!!activeFoodOrder}
            deliveryBadge={cartCount > 0 ? cartCount : undefined}
            hasFoodEvents={foodEvents.length > 0}
            foodEventsCount={foodEvents.length}
            isDarkMode={isDarkMode}
            motocarroEnabled={systemSettings.motocarro_module_enabled !== false}
            foodEnabled={systemSettings.food_module_enabled !== false}
            carsEnabled={systemSettings.cars_module_enabled !== false}
            deliveryEnabled={systemSettings.delivery_module_enabled !== false}
          />
        )}

        {/* VISTA DEDICADA DE PRODUCTOS DEL EVENTO */}
        <EventsView
          isOpen={eventsViewOpen}
          isDarkMode={isDarkMode}
          events={activeEvents}
          selectedEventId={selectedEventId}
          onClose={() => setEventsViewOpen(false)}
          onRefresh={() => loadActiveEvents(true)}
          isRefreshing={eventsRefreshing}
          dishes={dishes}
          onSelectDish={(dish) => setViewingDish(dish)}
          onAddToCart={(dishId, dishName, e) => addToCart(dishId, dishName, e)}
          cartItems={cartItems}
          cartCount={cartCount}
          cartTotal={cartTotal}
          onOpenCart={() => setViewingCart(true)}
          likedDishes={likedDishes}
          onToggleLike={(dishId, e) => handleToggleLike(dishId, e)}
        />

        {/* ANUNCIO EMERGENTE AL ENTRAR A LA VISTA PRINCIPAL */}
        <EventAnnouncementModal
          event={popupEvent}
          isOpen={shouldShowEventPopup}
          isDarkMode={isDarkMode}
          onClose={handleCloseEventPopup}
          onOpenEvent={handleOpenEventFromPopup}
        />

        {/* MODAL / PANTALLA DE MENSAJES Y LLAMADAS CON CADA CONDUCTOR */}
        <CustomerMessagesModal
          isOpen={messagesModalOpen}
          onClose={handleCloseMessagesModal}
          isDarkMode={isDarkMode}
          activeRideDriver={activeRideDriver}
          showToast={showToast}
        />

        {/* MODAL DETALLES DEL PEDIDO Y CANCELACIÓN */}
        <OrderDetailsModal
          isOpen={orderDetailsModalOpen}
          onClose={() => setOrderDetailsModalOpen(false)}
          order={selectedOrderDetails}
          onCancelOrder={handleCancelActiveOrder}
          isDarkMode={isDarkMode}
          onOpenChat={() => {
            setOrderDetailsModalOpen(false);
            setMessagesModalOpen(true);
          }}
          onCallPhone={(phone) => {
            showToast(`Llamando al domiciliario: ${phone}`);
            window.open(`tel:${phone.replace(/\s+/g, "")}`, "_self");
          }}
        />

        {/* MODAL: ACTIVA LA UBICACIÓN EN TUS CONFIGURACIONES (ANDROID & IOS) */}
        <LocationPermissionModal
          isOpen={showLocationPromptModal}
          onClose={() => setShowLocationPromptModal(false)}
          onRetry={handleRecenter}
          isDarkMode={isDarkMode}
        />

      </div>
    </div>
  );
}
