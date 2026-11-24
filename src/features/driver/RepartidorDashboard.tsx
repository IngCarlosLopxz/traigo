import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import {
  addLaJagua3DLayers,
  LA_JAGUA_BEARING,
  LA_JAGUA_CENTER,
  LA_JAGUA_PITCH,
  setMap3DMode,
} from "../../lib/laJaguaMapLayer";
import { getStreetRoute } from "../../lib/routingService";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { adminService } from "../../lib/adminService";
import { getSavedThemeIsDark, setSavedThemeIsDark, applyAppTheme } from "../../lib/theme";
import { DriverBottomNavBar, type DriverNavTab } from "../../components/DriverBottomNavBar";
import type { Order, Guild } from "../../types/database.types";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import {
  Menu,
  MessageCircle,
  LocateFixed,
  Check,
  Loader2,
  X,
  Bike,
  Package,
  MapPin,
  Phone,
  CheckCircle2,
  LogOut,
  Power,
  Navigation,
  History,
  DollarSign,
  ShieldCheck,
  LifeBuoy,
  Settings,
  ChevronLeft,
  ChevronRight,
  User,
  Sun,
  Moon,
  Users,
  Bell,
  Volume2,
  Sparkles,
  RefreshCw,
} from "lucide-react";

setWorkerUrl(workerUrl);

const MAP_STYLE_DARK = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const MAP_STYLE_LIGHT = "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json";

type DriverDrawerView =
  | null
  | "Mis viajes"
  | "Ganancias"
  | "Permisos"
  | "Ayuda y Soporte"
  | "Configuración";

const money = (n: number) => `$${Math.round(n || 0).toLocaleString("es-CO")}`;

const PERIMETER_KM = 8;
const getDistanceKm = (a: [number, number], b: [number, number]): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

const playSoftPinPin = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const playTone = (startOffset: number, freq: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + 0.18);
    };
    // Sonido suave "pin pin" no estorboso
    playTone(0, 1046.5);
    playTone(0.2, 1318.5);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([120, 90, 120]);
    }
  } catch {}
};

export const RepartidorDashboard: React.FC = () => {
  const { user, profile, signOut, updateProfile } = useAuth();

  // Tema claro/oscuro sincronizado con la app
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => getSavedThemeIsDark(user?.id));
  useEffect(() => {
    const saved = getSavedThemeIsDark(user?.id);
    setIsDarkMode(saved);
    applyAppTheme(saved, user?.id);
  }, [user?.id]);

  useEffect(() => {
    applyAppTheme(isDarkMode, user?.id);
  }, [isDarkMode, user?.id]);

  // Navegación principal (barra inferior) y drawer lateral
  const [activeTab, setActiveTab] = useState<DriverNavTab>("map");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [activeDrawerView, setActiveDrawerView] = useState<DriverDrawerView>(null);

  // Estado operativo del repartidor
  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available ?? true);
  const [toggleLoading, setToggleLoading] = useState<boolean>(false);
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [toastText, setToastText] = useState<string | null>(null);

  // Isla dinámica superior (Sin viaje) + modal grande de oferta entrante
  const [isIslandExpanded, setIsIslandExpanded] = useState<boolean>(false);
  const [isEditingPrice, setIsEditingPrice] = useState<boolean>(false);
  const [customPriceInput, setCustomPriceInput] = useState<string>("");
  const [dismissedOrderIds, setDismissedOrderIds] = useState<Record<string, boolean>>({});
  const [incomingModalOrderId, setIncomingModalOrderId] = useState<string | null>(null);
  const alertedOrderIdsRef = useRef<Set<string>>(new Set());
  const islandRef = useRef<HTMLDivElement>(null);

  // Gremios: crear y entrar con código
  const [guildMode, setGuildMode] = useState<"list" | "create" | "join">("list");
  const [newGuildName, setNewGuildName] = useState<string>("");
  const [newGuildCity, setNewGuildCity] = useState<string>("Sincelejo");
  const [joinGuildCode, setJoinGuildCode] = useState<string>("");
  const [savingGuild, setSavingGuild] = useState<boolean>(false);

  // Mapa y GPS
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const driverMarkerRef = useRef<Marker | null>(null);
  const pickupMarkerRef = useRef<Marker | null>(null);
  const dropoffMarkerRef = useRef<Marker | null>(null);
  const currentMapStyleRef = useRef<string>(isDarkMode ? MAP_STYLE_DARK : MAP_STYLE_LIGHT);
  const [driverCoords, setDriverCoords] = useState<[number, number]>(() => {
    if (profile?.current_lng && profile?.current_lat) {
      return [Number(profile.current_lng), Number(profile.current_lat)];
    }
    return LA_JAGUA_CENTER;
  });
  const driverCoordsRef = useRef<[number, number]>(driverCoords);
  const [locateState, setLocateState] = useState<"idle" | "loading" | "success">("idle");
  const [is3DMap, setIs3DMap] = useState<boolean>(false);
  const is3DMapRef = useRef<boolean>(false);

  // Perfil y permisos en drawer
  const [profileName, setProfileName] = useState<string>(profile?.full_name || "");
  const [profilePhone, setProfilePhone] = useState<string>(profile?.phone || "");
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [permLocation, setPermLocation] = useState<boolean>(true);
  const [permNotifications, setPermNotifications] = useState<boolean>(true);
  const [permSound, setPermSound] = useState<boolean>(true);

  useEffect(() => {
    if (profile) {
      setProfileName(profile.full_name || "");
      setProfilePhone(profile.phone || "");
      setIsAvailable(profile.is_available ?? true);
    }
  }, [profile]);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Cerrar isla dinámica al tocar fuera
  useEffect(() => {
    if (!isIslandExpanded) return;
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (islandRef.current && !islandRef.current.contains(event.target as Node)) {
        setIsIslandExpanded(false);
        setIsEditingPrice(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDownOutside);
    const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGuildName.trim();
    if (!name || !user || savingGuild) return;
    setSavingGuild(true);
    try {
      const code =
        name
          .toUpperCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 12) +
        "-" +
        Math.floor(100 + Math.random() * 900);

      const saved = await adminService.saveGuild({
        code,
        name,
        city: newGuildCity.trim() || "Sincelejo",
        leader_name: profile?.full_name || "Repartidor",
        member_count: 1,
        rating: 5.0,
        ranking_position: guilds.length + 1,
        is_active: true,
      });

      await updateProfile({ guild_code: saved.code || code });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setNewGuildName("");
      setGuildMode("list");
      showToast(`✅ Gremio creado · Código: ${saved.code || code}`);
    } catch {
      showToast("Error al crear el gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  const handleJoinGuildByCode = async (targetCode: string) => {
    const cleanCode = targetCode.trim().toUpperCase();
    if (!cleanCode || !user || savingGuild) return;
    const found = guilds.find((g) => g.code.toUpperCase() === cleanCode);
    if (!found) {
      showToast("⚠️ No encontramos un gremio con ese código");
      return;
    }
    setSavingGuild(true);
    try {
      await updateProfile({ guild_code: found.code });
      await adminService.saveGuild({
        ...found,
        member_count: (found.member_count || 0) + 1,
      });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setJoinGuildCode("");
      setGuildMode("list");
      showToast(`✅ Te uniste a ${found.name}`);
    } catch {
      showToast("No se pudo unir al gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  return () => document.removeEventListener("pointerdown", handlePointerDownOutside);
  }, [isIslandExpanded]);

  // Cargar pedidos disponibles, activo, historial y gremios
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        const [{ data: myOrder }, { data: historyRows }] = await Promise.all([
          supabase
            .from("orders")
            .select("*")
            .eq("driver_id", user.id)
            .in("status", ["confirmado", "en_camino", "en_sitio"])
            .maybeSingle(),
          supabase
            .from("orders")
            .select("*")
            .eq("driver_id", user.id)
            .eq("status", "finalizado")
            .order("created_at", { ascending: false })
            .limit(40),
        ]);

        if (myOrder) {
          setActiveOrder(myOrder as Order);
        } else {
          setActiveOrder(null);
        }

        if (historyRows) {
          setCompletedOrders(historyRows as Order[]);
        }
      }

      const { data: requested } = await supabase
        .from("orders")
        .select("*")
        .eq("order_type", "domicilio")
        .eq("status", "solicitado")
        .order("created_at", { ascending: false })
        .limit(15);

      setAvailableOrders((requested || []) as Order[]);
    } catch (err) {
      console.error("Error al cargar pedidos:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchOrders();
    adminService.getGuilds().then(setGuilds).catch(() => {});

    if (!user) return;
    const channel = supabase
      .channel(`repartidor-orders-${user.id}-${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: "order_type=eq.domicilio",
        },
        () => {
          void fetchOrders();
        }
      )
      .subscribe();

    const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGuildName.trim();
    if (!name || !user || savingGuild) return;
    setSavingGuild(true);
    try {
      const code =
        name
          .toUpperCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 12) +
        "-" +
        Math.floor(100 + Math.random() * 900);

      const saved = await adminService.saveGuild({
        code,
        name,
        city: newGuildCity.trim() || "Sincelejo",
        leader_name: profile?.full_name || "Repartidor",
        member_count: 1,
        rating: 5.0,
        ranking_position: guilds.length + 1,
        is_active: true,
      });

      await updateProfile({ guild_code: saved.code || code });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setNewGuildName("");
      setGuildMode("list");
      showToast(`✅ Gremio creado · Código: ${saved.code || code}`);
    } catch {
      showToast("Error al crear el gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  const handleJoinGuildByCode = async (targetCode: string) => {
    const cleanCode = targetCode.trim().toUpperCase();
    if (!cleanCode || !user || savingGuild) return;
    const found = guilds.find((g) => g.code.toUpperCase() === cleanCode);
    if (!found) {
      showToast("⚠️ No encontramos un gremio con ese código");
      return;
    }
    setSavingGuild(true);
    try {
      await updateProfile({ guild_code: found.code });
      await adminService.saveGuild({
        ...found,
        member_count: (found.member_count || 0) + 1,
      });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setJoinGuildCode("");
      setGuildMode("list");
      showToast(`✅ Te uniste a ${found.name}`);
    } catch {
      showToast("No se pudo unir al gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchOrders]);

  // Pedidos dentro del perímetro para mostrar alerta y modal grande
  const visiblePendingOrders = useMemo(
    () =>
      availableOrders.filter((o) => {
        if (dismissedOrderIds[o.id]) return false;
        if (o.pickup_lng && o.pickup_lat) {
          const dist = getDistanceKm(driverCoords, [Number(o.pickup_lng), Number(o.pickup_lat)]);
          return dist <= PERIMETER_KM;
        }
        return true;
      }),
    [availableOrders, dismissedOrderIds, driverCoords]
  );
  const currentOffer = !activeOrder && isAvailable ? visiblePendingOrders[0] || null : null;

  // Sonar "pin pin" suave y abrir modal grande cuando entra un viaje dentro del perímetro
  useEffect(() => {
    if (currentOffer) {
      setCustomPriceInput(String(Math.round(Number(currentOffer.amount) || 0)));
      setIncomingModalOrderId(currentOffer.id);
      if (!alertedOrderIdsRef.current.has(currentOffer.id)) {
        alertedOrderIdsRef.current.add(currentOffer.id);
        if (permSound) {
          playSoftPinPin();
        }
      }
    } else {
      setIncomingModalOrderId(null);
      setIsEditingPrice(false);
    }
  }, [currentOffer?.id, permSound]);

  // Métricas inferiores (carreras, monto y bonos por carrera)
  const totalTripsCount = completedOrders.length;
  const totalEarnings = useMemo(
    () => completedOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0),
    [completedOrders]
  );
  const bonusPerRide = 1500;
  const totalBonuses = totalTripsCount * bonusPerRide;
  const averagePerRide = totalTripsCount > 0 ? Math.round(totalEarnings / totalTripsCount) : 0;

  // Inicializar mapa MapLibre GL
  const renderDriverMarker = useCallback((map: Map, coords: [number, number]) => {
    if (driverMarkerRef.current) {
      driverMarkerRef.current.remove();
      driverMarkerRef.current = null;
    }
    const el = document.createElement("div");
    el.className = "flex flex-col items-center select-none pointer-events-none";
    el.innerHTML = `
      <div style="background: rgba(15,23,42,0.92); border: 1.5px solid #10b981; color: #34d399; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 9999px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); margin-bottom: 3px; white-space: nowrap;">
        🛵 Tu ubicación
      </div>
      <div class="h-5 w-5 rounded-full bg-emerald-500 border-[3px] border-white shadow-lg"></div>
    `;
    driverMarkerRef.current = new Marker({ element: el }).setLngLat(coords).addTo(map);
  }, []);

  const setupMapLayers = useCallback(
    (map: Map, dark: boolean) => {
      addLaJagua3DLayers(map, { isDark: dark });
      if (is3DMapRef.current) {
        setMap3DMode(map, true);
      }

      if (!map.getSource("driver-delivery-route")) {
        map.addSource("driver-delivery-route", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      }

      if (!map.getLayer("driver-delivery-route-line")) {
        map.addLayer({
          id: "driver-delivery-route-line",
          type: "line",
          source: "driver-delivery-route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": "#10b981",
            "line-width": 5,
            "line-opacity": 0.9,
          },
        });
      }

      renderDriverMarker(map, driverCoordsRef.current);
    },
    [renderDriverMarker]
  );

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialStyle = isDarkMode ? MAP_STYLE_DARK : MAP_STYLE_LIGHT;
    currentMapStyleRef.current = initialStyle;

    const map = new Map({
      container: mapContainerRef.current,
      style: initialStyle,
      center: driverCoordsRef.current,
      zoom: 15.2,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
    });

    map.on("load", () => {
      setupMapLayers(map, isDarkMode);
    });

    mapInstanceRef.current = map;
    const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGuildName.trim();
    if (!name || !user || savingGuild) return;
    setSavingGuild(true);
    try {
      const code =
        name
          .toUpperCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 12) +
        "-" +
        Math.floor(100 + Math.random() * 900);

      const saved = await adminService.saveGuild({
        code,
        name,
        city: newGuildCity.trim() || "Sincelejo",
        leader_name: profile?.full_name || "Repartidor",
        member_count: 1,
        rating: 5.0,
        ranking_position: guilds.length + 1,
        is_active: true,
      });

      await updateProfile({ guild_code: saved.code || code });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setNewGuildName("");
      setGuildMode("list");
      showToast(`✅ Gremio creado · Código: ${saved.code || code}`);
    } catch {
      showToast("Error al crear el gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  const handleJoinGuildByCode = async (targetCode: string) => {
    const cleanCode = targetCode.trim().toUpperCase();
    if (!cleanCode || !user || savingGuild) return;
    const found = guilds.find((g) => g.code.toUpperCase() === cleanCode);
    if (!found) {
      showToast("⚠️ No encontramos un gremio con ese código");
      return;
    }
    setSavingGuild(true);
    try {
      await updateProfile({ guild_code: found.code });
      await adminService.saveGuild({
        ...found,
        member_count: (found.member_count || 0) + 1,
      });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setJoinGuildCode("");
      setGuildMode("list");
      showToast(`✅ Te uniste a ${found.name}`);
    } catch {
      showToast("No se pudo unir al gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const targetStyle = isDarkMode ? MAP_STYLE_DARK : MAP_STYLE_LIGHT;
    if (currentMapStyleRef.current === targetStyle) return;
    currentMapStyleRef.current = targetStyle;
    map.setStyle(targetStyle);
    map.once("style.load", () => {
      setupMapLayers(map, isDarkMode);
      map.resize();
    });
  }, [isDarkMode, setupMapLayers]);

  // Trazar ruta en el mapa cuando hay orden activa
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.remove();
      pickupMarkerRef.current = null;
    }
    if (dropoffMarkerRef.current) {
      dropoffMarkerRef.current.remove();
      dropoffMarkerRef.current = null;
    }

    const source = map.getSource("driver-delivery-route") as any;
    const targetOrder = activeOrder || currentOffer;

    if (!targetOrder) {
      if (source) {
        source.setData({ type: "FeatureCollection", features: [] });
      }
      return;
    }

    const pickupCoords: [number, number] =
      targetOrder.pickup_lng && targetOrder.pickup_lat
        ? [Number(targetOrder.pickup_lng), Number(targetOrder.pickup_lat)]
        : [driverCoordsRef.current[0] + 0.003, driverCoordsRef.current[1] + 0.002];

    const dropoffCoords: [number, number] =
      targetOrder.dropoff_lng && targetOrder.dropoff_lat
        ? [Number(targetOrder.dropoff_lng), Number(targetOrder.dropoff_lat)]
        : [driverCoordsRef.current[0] - 0.002, driverCoordsRef.current[1] - 0.003];

    const pEl = document.createElement("div");
    pEl.innerHTML = `<div style="background:#0f172a;color:#34d399;border:2px solid #10b981;font-size:10px;font-weight:800;padding:3px 8px;border-radius:9999px;box-shadow:0 4px 10px rgba(0,0,0,0.3);white-space:nowrap;">🍽️ Recoger</div>`;
    pickupMarkerRef.current = new Marker({ element: pEl }).setLngLat(pickupCoords).addTo(map);

    const dEl = document.createElement("div");
    dEl.innerHTML = `<div style="background:#e11d48;color:#ffffff;border:2px solid #ffffff;font-size:10px;font-weight:800;padding:3px 8px;border-radius:9999px;box-shadow:0 4px 10px rgba(0,0,0,0.3);white-space:nowrap;">📍 Entregar</div>`;
    dropoffMarkerRef.current = new Marker({ element: dEl }).setLngLat(dropoffCoords).addTo(map);

    getStreetRoute(pickupCoords, dropoffCoords).then((coords) => {
      const src = map.getSource("driver-delivery-route") as any;
      if (src && coords.length > 1) {
        src.setData({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: coords },
        });
      }
    });
  }, [activeOrder, currentOffer]);

  // Centrar GPS (precisión en tiempo real)
  const handleRecenter = async () => {
    if (locateState === "loading") return;
    setLocateState("loading");

    const applyCoords = (lat: number, lng: number) => {
      if (isNaN(lat) || isNaN(lng)) {
        setLocateState("idle");
        return;
      }
      const coords: [number, number] = [lng, lat];
      driverCoordsRef.current = coords;
      setDriverCoords(coords);
      if (user) {
        supabase
          .from("profiles")
          .update({ current_lat: lat, current_lng: lng })
          .eq("id", user.id)
          .then(() => {});
      }
      if (mapInstanceRef.current) {
        renderDriverMarker(mapInstanceRef.current, coords);
        mapInstanceRef.current.flyTo({
          center: coords,
          zoom: 16,
          duration: 850,
          essential: true,
        });
      }
      setLocateState("success");
      setTimeout(() => setLocateState("idle"), 2000);
    };

    if (Capacitor.isNativePlatform()) {
      try {
        const perm = await Geolocation.checkPermissions();
        if (perm.location !== "granted") {
          const req = await Geolocation.requestPermissions();
          if (req.location !== "granted") {
            setLocateState("idle");
            showToast("⚠️ Activa el permiso de GPS en tu teléfono");
            return;
          }
        }
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
        });
        applyCoords(pos.coords.latitude, pos.coords.longitude);
        return;
      } catch {}
    }

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => applyCoords(pos.coords.latitude, pos.coords.longitude),
        () => {
          setLocateState("idle");
          showToast("⚠️ No se pudo obtener la precisión GPS");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setLocateState("idle");
    }
  };

  // Acciones de pedido
  const handleTakeOrder = async (orderId: string, customAmount?: number) => {
    if (!user || actionLoading) return;
    setActionLoading(true);
    try {
      const updatePayload: Record<string, any> = {
        driver_id: user.id,
        status: "confirmado",
      };
      if (typeof customAmount === "number" && !isNaN(customAmount) && customAmount > 0) {
        updatePayload.amount = customAmount;
      }

      const { error } = await supabase
        .from("orders")
        .update(updatePayload)
        .eq("id", orderId)
        .eq("status", "solicitado");

      if (error) {
        showToast("No se pudo tomar el pedido. Ya fue tomado por otro repartidor.");
      } else {
        showToast("✅ ¡Carrera aceptada! Dirígete a recoger el pedido");
        setIsIslandExpanded(false);
        setIsEditingPrice(false);
        await fetchOrders();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: "en_camino" | "finalizado") => {
    if (!activeOrder || actionLoading) return;
    setActionLoading(true);
    try {
      const updateData: Partial<Order> = { status: newStatus };
      if (newStatus === "finalizado") {
        updateData.is_paid = true;
      }
      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", activeOrder.id);

      if (!error) {
        showToast(
          newStatus === "en_camino"
            ? "🛵 En camino a entregar el pedido"
            : "✅ Pedido entregado y cobrado"
        );
        await fetchOrders();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const toggleAvailability = async () => {
    if (!user || toggleLoading) return;
    setToggleLoading(true);
    try {
      const nextVal = !isAvailable;
      setIsAvailable(nextVal);
      await supabase.from("profiles").update({ is_available: nextVal }).eq("id", user.id);
      showToast(nextVal ? "✅ Estás en línea recibiendo carreras" : "⏸️ Pausado: fuera de servicio");
    } finally {
      setToggleLoading(false);
    }
  };

  const handleSaveDriverProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: profileName.trim() || profile?.full_name || "Repartidor",
        phone: profilePhone.trim() || profile?.phone || "",
      });
      showToast("✅ Perfil actualizado");
    } catch {
      showToast("Error al guardar perfil");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGuildName.trim();
    if (!name || !user || savingGuild) return;
    setSavingGuild(true);
    try {
      const code =
        name
          .toUpperCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 12) +
        "-" +
        Math.floor(100 + Math.random() * 900);

      const saved = await adminService.saveGuild({
        code,
        name,
        city: newGuildCity.trim() || "Sincelejo",
        leader_name: profile?.full_name || "Repartidor",
        member_count: 1,
        rating: 5.0,
        ranking_position: guilds.length + 1,
        is_active: true,
      });

      await updateProfile({ guild_code: saved.code || code });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setNewGuildName("");
      setGuildMode("list");
      showToast(`✅ Gremio creado · Código: ${saved.code || code}`);
    } catch {
      showToast("Error al crear el gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  const handleJoinGuildByCode = async (targetCode: string) => {
    const cleanCode = targetCode.trim().toUpperCase();
    if (!cleanCode || !user || savingGuild) return;
    const found = guilds.find((g) => g.code.toUpperCase() === cleanCode);
    if (!found) {
      showToast("⚠️ No encontramos un gremio con ese código");
      return;
    }
    setSavingGuild(true);
    try {
      await updateProfile({ guild_code: found.code });
      await adminService.saveGuild({
        ...found,
        member_count: (found.member_count || 0) + 1,
      });
      const refreshed = await adminService.getGuilds();
      setGuilds(refreshed);
      setJoinGuildCode("");
      setGuildMode("list");
      showToast(`✅ Te uniste a ${found.name}`);
    } catch {
      showToast("No se pudo unir al gremio");
    } finally {
      setSavingGuild(false);
    }
  };

  return (
    <div
      className={`relative w-full h-[100dvh] flex justify-center overflow-hidden font-sans select-none transition-colors ${
        isDarkMode ? "bg-[#0f172a] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      <div
        id="app-repartidor"
        className={`relative w-full h-full mx-auto overflow-hidden transition-colors ${
          isDarkMode ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900"
        }`}
      >
        {/* MAPA DE FONDO (IGUAL A LA VISTA DEL CLIENTE) */}
        <div ref={mapContainerRef} id="driver-map" className="absolute inset-0 z-0 w-full h-full" />

        {/* ENCABEZADO FLOTANTE: EN MAPA (3 RAYAS + "SIN VIAJE" + CHAT) / EN OTRAS PESTAÑAS (SOLO CHAT) */}
        <header className="absolute top-0 inset-x-0 z-30 px-3 sm:px-4 pt-[max(env(safe-area-inset-top),14px)] pb-2 pointer-events-none bg-transparent">
          <div className="relative w-full max-w-lg mx-auto bg-transparent">
            {/* Botón 3 rayas (solo en Mapa) */}
            {activeTab === "map" && !isIslandExpanded && (
              <div className="absolute left-0 top-0 z-10 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(true);
                    setActiveDrawerView(null);
                  }}
                  aria-label="Abrir menú del repartidor"
                  className={`tap w-12 h-12 aspect-square rounded-full border shadow-[0_10px_28px_rgba(15,23,42,0.16)] flex items-center justify-center cursor-pointer active:scale-95 transition-colors ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white hover:bg-slate-800"
                      : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <Menu className="h-5 w-5 stroke-[2.2] shrink-0" />
                </button>
              </div>
            )}

            {/* Botón Chat (visible en Mapa, Viajes, Ganancias y Gremios) */}
            {!isIslandExpanded && (
              <div className="absolute right-0 top-0 z-10 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab("messages")}
                  aria-label="Chat y mensajes"
                  className={`tap w-12 h-12 aspect-square rounded-full border shadow-[0_10px_28px_rgba(15,23,42,0.16)] flex items-center justify-center cursor-pointer active:scale-95 transition-colors relative ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white hover:bg-slate-800"
                      : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <MessageCircle className="h-5 w-5 stroke-[2.2] shrink-0" />
                  {visiblePendingOrders.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black font-mono flex items-center justify-center text-white bg-emerald-500 ring-2 ring-white dark:ring-slate-900">
                      {visiblePendingOrders.length}
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* ISLA DINÁMICA CENTRAL ("SIN VIAJE", SOLO EN MAPA) */}
            {activeTab === "map" && (
            <div ref={islandRef} className="relative z-20 w-full pointer-events-none flex justify-center">
              <motion.div
                layout="position"
                initial={false}
                animate={{
                  width: isIslandExpanded ? "100%" : "calc(100% - 116px)",
                  borderRadius: isIslandExpanded ? 28 : 24,
                }}
                transition={{ type: "spring", stiffness: 440, damping: 34, mass: 0.65 }}
                className="pointer-events-auto overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6)] border border-slate-800/80 bg-slate-950 text-white"
              >
                {!isIslandExpanded ? (
                  <div className="w-full h-12 p-1 flex justify-center items-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentOffer) {
                          setIncomingModalOrderId(currentOffer.id);
                          return;
                        }
                        setIsIslandExpanded(true);
                      }}
                      className="tap w-full h-full px-4 rounded-full flex items-center justify-center gap-2 cursor-pointer transition-colors hover:bg-slate-900 active:scale-98 text-white"
                    >
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          isAvailable ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                        }`}
                      />
                      <span className="text-[14px] font-black tracking-wide truncate">
                        {activeOrder
                          ? "Entrega en curso"
                          : currentOffer
                          ? `Carrera disponible (${visiblePendingOrders.length})`
                          : "Sin viaje"}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="w-full p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Bike className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span className="text-xs sm:text-[13px] font-black tracking-wide text-white truncate">
                          Sin viaje activo
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsIslandExpanded(false)}
                        className="tap p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                        title="Cerrar"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-black text-white">
                          {isAvailable ? "Esperando carreras..." : "Modo desconectado"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {isAvailable
                            ? "Sonará cuando haya un pedido dentro del perímetro"
                            : "Actívate para recibir domicilios"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={toggleAvailability}
                        disabled={toggleLoading}
                        className={`tap h-9 px-3 rounded-xl text-xs font-black cursor-pointer shrink-0 ${
                          isAvailable
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : "bg-emerald-500 text-slate-950"
                        }`}
                      >
                        {isAvailable ? "En línea" : "Conectar"}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchOrders()}
                      className="tap w-full h-9 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                      <span>Actualizar disponibles</span>
                    </button>
                  </div>
                )}
              </motion.div>
            </div>
            )}
          </div>
        </header>

        {/* BOTONES FLOTANTES A LA DERECHA (PRECISIÓN GPS + 3D/2D) */}
        {activeTab === "map" && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleRecenter}
              disabled={locateState === "loading"}
              className={`tap h-12 w-12 rounded-full shadow-float grid place-items-center transition-all duration-300 active:scale-90 cursor-pointer ${
                locateState === "success"
                  ? isDarkMode
                    ? "bg-slate-800 text-emerald-400 ring-2 ring-emerald-500/50 border border-emerald-500/40"
                    : "bg-white text-emerald-600 ring-2 ring-emerald-400/50 shadow-md"
                  : isDarkMode
                  ? "bg-slate-800 text-emerald-400 border border-slate-700 hover:bg-slate-700"
                  : "bg-white text-slate-800 hover:bg-slate-50"
              }`}
              aria-label="Precisión GPS"
              title="Centrar y medir precisión GPS"
            >
              {locateState === "loading" ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
              ) : locateState === "success" ? (
                <Check className="h-5 w-5 text-emerald-500 stroke-[2.5]" />
              ) : (
                <LocateFixed className="h-5 w-5 text-emerald-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                const next3D = !is3DMap;
                is3DMapRef.current = next3D;
                setIs3DMap(next3D);
                if (mapInstanceRef.current) {
                  setMap3DMode(mapInstanceRef.current, next3D);
                }
              }}
              className={`tap h-12 w-12 rounded-full shadow-float grid place-items-center text-xs font-extrabold tracking-wide transition-all duration-300 active:scale-90 cursor-pointer ${
                is3DMap
                  ? isDarkMode
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/50"
                    : "bg-emerald-600 text-white border border-emerald-500"
                  : isDarkMode
                  ? "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
              }`}
              aria-label={is3DMap ? "Cambiar mapa a 2D" : "Cambiar mapa a 3D"}
              title={is3DMap ? "Mapa 3D" : "Mapa 2D"}
            >
              {is3DMap ? "3D" : "2D"}
            </button>
          </div>
        )}

        {/* TARJETA INFERIOR DE RESUMEN EN MAPA (CARRERAS + MONTO O ENTREGA ACTIVA) */}
        {activeTab === "map" && (
          <div
            className="fixed inset-x-4 max-w-md mx-auto z-20 pointer-events-auto"
            style={{ bottom: "calc(112px + env(safe-area-inset-bottom, 0px))" }}
          >
            {activeOrder ? (
              <div
                className={`rounded-3xl border p-4 shadow-2xl space-y-3 ${
                  isDarkMode
                    ? "bg-slate-900/95 border-slate-800 text-white"
                    : "bg-white/95 border-slate-200 text-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-500 text-white flex items-center gap-1">
                    <Navigation className="w-3 h-3" />
                    {activeOrder.status === "confirmado" ? "Recoger pedido" : "En camino"}
                  </span>
                  <span className="text-sm font-black text-emerald-500">
                    {money(activeOrder.amount)}
                  </span>
                </div>
                <p className="text-xs font-extrabold truncate">
                  {activeOrder.description || "Domicilio en curso"}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                  <div className="truncate">
                    <span className="font-bold text-emerald-500">Recoger:</span>{" "}
                    {activeOrder.pickup_address}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-rose-500">Entregar:</span>{" "}
                    {activeOrder.dropoff_address}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activeOrder.contact_phone && (
                    <button
                      type="button"
                      onClick={() => window.open(`tel:${activeOrder.contact_phone}`, "_self")}
                      className={`tap h-10 w-10 rounded-xl grid place-items-center border cursor-pointer shrink-0 ${
                        isDarkMode ? "bg-slate-800 border-slate-700" : "bg-slate-100 border-slate-200"
                      }`}
                      title="Llamar cliente"
                    >
                      <Phone className="w-4 h-4 text-emerald-500" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() =>
                      handleUpdateStatus(
                        activeOrder.status === "confirmado" ? "en_camino" : "finalizado"
                      )
                    }
                    className="tap flex-1 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {activeOrder.status === "confirmado" ? (
                      <>
                        <Navigation className="w-4 h-4" />
                        <span>Voy en camino</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Entregado y cobrado</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 ${
                  isDarkMode
                    ? "bg-slate-900/90 border-slate-800 text-white"
                    : "bg-white/95 border-slate-200/90 text-slate-900"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
                    <Bike className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Carreras</p>
                    <p className="text-sm font-black tabular-nums">{totalTripsCount}</p>
                  </div>
                </div>
                <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-amber-500/15 text-amber-500 grid place-items-center shrink-0">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Monto</p>
                    <p className="text-sm font-black text-emerald-500 tabular-nums">
                      {money(totalEarnings)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISTAS SECUNDARIAS DE LA BARRA INFERIOR (VIAJES, GANANCIAS, GREMIOS, MENSAJES) */}
        {activeTab !== "map" && (
          <div
            className={`absolute inset-0 z-20 overflow-y-auto pt-20 pb-32 px-4 ${
              isDarkMode ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"
            }`}
          >
            <div className="max-w-lg mx-auto space-y-4">
              {activeTab === "history" && (
                <>
                  <h2 className="text-base font-black">Mis viajes y carreras ({totalTripsCount})</h2>
                  {completedOrders.length === 0 ? (
                    <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                      <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      Aún no has completado carreras de domicilio.
                    </div>
                  ) : (
                    completedOrders.map((o) => (
                      <div
                        key={o.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                          isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{o.pickup_address}</p>
                          <p className="text-[11px] text-slate-400 truncate">{o.description}</p>
                        </div>
                        <span className="text-xs font-black text-emerald-500 shrink-0">
                          {money(o.amount)}
                        </span>
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === "wallet" && (
                <>
                  {/* Ganancias minimalistas: Total acumulado, Carreras hechas y Bonos por carrera */}
                  <div className="p-5 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-4">
                    <div>
                      <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                        Total acumulado
                      </p>
                      <p className="text-3xl font-black text-emerald-400 tabular-nums mt-0.5">
                        {money(totalEarnings + totalBonuses)}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-center">
                      <div className="bg-white/5 rounded-2xl p-2.5">
                        <p className="text-[10px] text-slate-400 font-semibold">Carreras</p>
                        <p className="text-sm font-black tabular-nums mt-0.5">{totalTripsCount}</p>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-2.5">
                        <p className="text-[10px] text-slate-400 font-semibold">En viajes</p>
                        <p className="text-sm font-black text-emerald-400 tabular-nums mt-0.5">
                          {money(totalEarnings)}
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-2.5">
                        <p className="text-[10px] text-slate-400 font-semibold">Bonos</p>
                        <p className="text-sm font-black text-amber-400 tabular-nums mt-0.5">
                          {money(totalBonuses)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>Bono por carrera: {money(bonusPerRide)}</span>
                      <span>Promedio: {money(averagePerRide)}</span>
                    </div>
                  </div>

                  {completedOrders.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                        Detalle de carreras ({totalTripsCount})
                      </p>
                      {completedOrders.slice(0, 10).map((o) => (
                        <div
                          key={o.id}
                          className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                            isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{o.pickup_address}</p>
                            <p className="text-[10px] text-slate-400">
                              + {money(bonusPerRide)} bono por carrera
                            </p>
                          </div>
                          <span className="text-xs font-black text-emerald-500 shrink-0 tabular-nums">
                            {money(Number(o.amount) + bonusPerRide)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === "guilds" && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-black">Gremios</h2>
                    {profile?.guild_code && (
                      <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        Tu código: {profile.guild_code}
                      </span>
                    )}
                  </div>

                  {/* Acciones: Crear gremio o Entrar con código */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setGuildMode(guildMode === "create" ? "list" : "create")}
                      className={`tap p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        guildMode === "create"
                          ? "bg-slate-900 text-white border-slate-900"
                          : isDarkMode
                          ? "bg-slate-900 border-slate-800 text-white"
                          : "bg-white border-slate-200 text-slate-900"
                      }`}
                    >
                      <p className="text-xs font-black">Crear gremio</p>
                      <p className="text-[10px] opacity-70 mt-0.5">Forma tu grupo propio</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setGuildMode(guildMode === "join" ? "list" : "join")}
                      className={`tap p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        guildMode === "join"
                          ? "bg-emerald-500 text-slate-950 border-emerald-500"
                          : isDarkMode
                          ? "bg-slate-900 border-slate-800 text-white"
                          : "bg-white border-slate-200 text-slate-900"
                      }`}
                    >
                      <p className="text-xs font-black">Entrar con código</p>
                      <p className="text-[10px] opacity-70 mt-0.5">Usa un código de gremio</p>
                    </button>
                  </div>

                  {guildMode === "create" && (
                    <form
                      onSubmit={handleCreateGuild}
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                      }`}
                    >
                      <p className="text-xs font-black">Nuevo gremio</p>
                      <input
                        type="text"
                        value={newGuildName}
                        onChange={(e) => setNewGuildName(e.target.value)}
                        placeholder="Nombre del gremio"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-semibold outline-none"
                      />
                      <input
                        type="text"
                        value={newGuildCity}
                        onChange={(e) => setNewGuildCity(e.target.value)}
                        placeholder="Ciudad"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-semibold outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!newGuildName.trim() || savingGuild}
                        className="tap w-full h-10 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs disabled:opacity-50 cursor-pointer"
                      >
                        {savingGuild ? "Creando..." : "Crear gremio"}
                      </button>
                    </form>
                  )}

                  {guildMode === "join" && (
                    <div
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                      }`}
                    >
                      <p className="text-xs font-black">Ingresar con código</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={joinGuildCode}
                          onChange={(e) => setJoinGuildCode(e.target.value.toUpperCase())}
                          placeholder="Ej: GREMIO-SINCELEJO"
                          className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-bold uppercase outline-none"
                        />
                        <button
                          type="button"
                          disabled={!joinGuildCode.trim() || savingGuild}
                          onClick={() => void handleJoinGuildByCode(joinGuildCode)}
                          className="tap h-10 px-4 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs disabled:opacity-50 cursor-pointer shrink-0"
                        >
                          Entrar
                        </button>
                      </div>
                    </div>
                  )}

                  {guilds.map((g) => {
                    const isMine = profile?.guild_code === g.code;
                    return (
                      <div
                        key={g.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                          isMine
                            ? "border-emerald-500 bg-emerald-500/5"
                            : isDarkMode
                            ? "bg-slate-900 border-slate-800"
                            : "bg-white border-slate-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{g.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {g.code} · {g.city} · {g.member_count} miembros
                          </p>
                        </div>
                        {isMine ? (
                          <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950 shrink-0">
                            Miembro
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleJoinGuildByCode(g.code)}
                            className="tap px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold cursor-pointer shrink-0"
                          >
                            Unirse
                          </button>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {activeTab === "messages" && (
                <>
                  <h2 className="text-base font-black">Pedidos y mensajes</h2>
                  {visiblePendingOrders.length === 0 ? (
                    <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                      <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      No hay domicilios pendientes en este momento.
                    </div>
                  ) : (
                    visiblePendingOrders.map((order) => (
                      <div
                        key={order.id}
                        className={`p-4 rounded-2xl border space-y-2 ${
                          isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black">{order.pickup_address}</span>
                          <span className="text-xs font-black text-emerald-500">
                            {money(order.amount)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{order.description}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("map");
                            void handleTakeOrder(order.id);
                          }}
                          className="tap w-full h-9 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                        >
                          Aceptar carrera
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* TOAST */}
        {toastText && (
          <div className="fixed left-1/2 top-24 -translate-x-1/2 z-50">
            <div className="flex items-center gap-2 bg-slate-900 text-white text-xs font-semibold rounded-full px-4 py-2.5 shadow-xl whitespace-nowrap">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{toastText}</span>
            </div>
          </div>
        )}

        {/* DRAWER LATERAL (MIS VIAJES, GANANCIAS, PERMISOS, AYUDA Y SOPORTE, CONFIGURACIÓN) */}
        <AnimatePresence>
          {drawerOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setDrawerOpen(false);
                  setActiveDrawerView(null);
                }}
                className="fixed inset-0 z-50 bg-slate-900/50"
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.7 }}
                className={`fixed inset-0 w-full h-full z-[60] flex flex-col p-6 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar shadow-2xl ${
                  isDarkMode ? "bg-slate-900 text-slate-100" : "bg-white text-slate-900"
                }`}
              >
                {activeDrawerView ? (
                  <div className="flex-1 flex flex-col space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/60 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setActiveDrawerView(null)}
                        className="tap flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" /> Volver
                      </button>
                      <h4 className="font-extrabold text-sm">{activeDrawerView}</h4>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          setActiveDrawerView(null);
                        }}
                        className="tap p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {activeDrawerView === "Mis viajes" && (
                      <div className="space-y-2.5">
                        {completedOrders.length === 0 ? (
                          <p className="text-xs text-slate-400 text-center py-8">
                            Sin viajes completados todavía.
                          </p>
                        ) : (
                          completedOrders.map((o) => (
                            <div
                              key={o.id}
                              className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold truncate">{o.pickup_address}</p>
                                <p className="text-[11px] text-slate-400 truncate">{o.description}</p>
                              </div>
                              <span className="text-xs font-black text-emerald-500">
                                {money(o.amount)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {activeDrawerView === "Ganancias" && (
                      <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-1">
                        <p className="text-xs text-slate-400">Total acumulado</p>
                        <p className="text-2xl font-black text-emerald-400">{money(totalEarnings)}</p>
                        <p className="text-[11px] text-slate-400">{totalTripsCount} carreras</p>
                      </div>
                    )}

                    {activeDrawerView === "Permisos" && (
                      <div className="space-y-2.5">
                        {[
                          { label: "Ubicación (GPS)", icon: Navigation, value: permLocation, toggle: () => setPermLocation((v) => !v) },
                          { label: "Notificaciones", icon: Bell, value: permNotifications, toggle: () => setPermNotifications((v) => !v) },
                          { label: "Sonido y Alertas", icon: Volume2, value: permSound, toggle: () => setPermSound((v) => !v) },
                        ].map((perm) => (
                          <div
                            key={perm.label}
                            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2.5">
                              <perm.icon className="w-4 h-4 text-emerald-500" />
                              <span className="text-xs font-bold">{perm.label}</span>
                            </div>
                            <button
                              type="button"
                              onClick={perm.toggle}
                              className={`h-7 w-12 rounded-full p-0.5 transition-colors cursor-pointer ${
                                perm.value ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                              }`}
                            >
                              <span
                                className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                                  perm.value ? "translate-x-5" : "translate-x-0"
                                }`}
                              />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeDrawerView === "Ayuda y Soporte" && (
                      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                        <p className="text-xs font-bold">Soporte Traigo para Repartidores</p>
                        <p className="text-[11px] text-slate-400">
                          ¿Tienes problemas con un pedido o con tu cuenta? Contáctanos por WhatsApp.
                        </p>
                        <button
                          type="button"
                          onClick={() => window.open("https://wa.me/573181598293", "_blank")}
                          className="tap w-full h-11 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                        >
                          Escribir a Soporte
                        </button>
                      </div>
                    )}

                    {activeDrawerView === "Configuración" && (
                      <div className="space-y-4">
                        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                            <span className="text-xs font-bold">Modo Oscuro</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !isDarkMode;
                              setIsDarkMode(next);
                              setSavedThemeIsDark(next, user?.id);
                              applyAppTheme(next, user?.id);
                            }}
                            className={`h-7 w-12 rounded-full p-0.5 transition-colors cursor-pointer ${
                              isDarkMode ? "bg-emerald-500" : "bg-slate-300"
                            }`}
                          >
                            <span
                              className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                                isDarkMode ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                          <p className="text-xs font-bold">Editar perfil</p>
                          <input
                            type="text"
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="Nombre completo"
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-semibold"
                          />
                          <input
                            type="tel"
                            value={profilePhone}
                            onChange={(e) => setProfilePhone(e.target.value)}
                            placeholder="Teléfono"
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-semibold"
                          />
                          <button
                            type="button"
                            disabled={savingProfile}
                            onClick={handleSaveDriverProfile}
                            className="tap w-full h-10 rounded-xl bg-slate-900 text-white font-black text-xs cursor-pointer"
                          >
                            {savingProfile ? "Guardando..." : "Guardar cambios"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3 pt-1 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-14 rounded-full bg-slate-900 text-white grid place-items-center shrink-0">
                          <User className="h-7 w-7" />
                        </div>
                        <div>
                          <p className="font-extrabold text-base">
                            {profileName || profile?.full_name || "Repartidor"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {profilePhone || profile?.phone || "Sin teléfono"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        className="tap p-2 rounded-full bg-slate-100 dark:bg-slate-800 cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={toggleAvailability}
                      className={`tap w-full p-3.5 rounded-2xl border flex items-center justify-between mb-4 cursor-pointer ${
                        isAvailable
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                          : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <span className="text-xs font-black flex items-center gap-2">
                        <Power className="w-4 h-4" />
                        {isAvailable ? "En Línea · Recibiendo carreras" : "Desconectado"}
                      </span>
                      <Sparkles className="w-4 h-4" />
                    </button>

                    <nav className="space-y-1 flex-1">
                      {[
                        { icon: History, label: "Mis viajes" as DriverDrawerView },
                        { icon: DollarSign, label: "Ganancias" as DriverDrawerView },
                        { icon: ShieldCheck, label: "Permisos" as DriverDrawerView },
                        { icon: LifeBuoy, label: "Ayuda y Soporte" as DriverDrawerView },
                        { icon: Settings, label: "Configuración" as DriverDrawerView },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => setActiveDrawerView(item.label)}
                          className="tap w-full flex items-center gap-4 rounded-2xl px-3.5 py-3.5 font-semibold text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <item.icon className="h-5 w-5 text-emerald-500" />
                          <span className="flex-1 text-sm">{item.label}</span>
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        </button>
                      ))}
                    </nav>

                    <button
                      type="button"
                      onClick={() => signOut()}
                      className="tap mt-4 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 text-rose-500 cursor-pointer"
                    >
                      <LogOut className="h-5 w-5" />
                      <span>Cerrar sesión</span>
                    </button>
                  </>
                )}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* MODAL GRANDE DE CARRERA DISPONIBLE (SONIDO SUAVE PIN-PIN + ACEPTAR / NO ACEPTAR) */}
        <AnimatePresence>
          {incomingModalOrderId && currentOffer && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
            >
              <motion.div
                initial={{ y: 40, scale: 0.96, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ y: 40, scale: 0.96, opacity: 0 }}
                className={`w-full max-w-md rounded-3xl p-5 shadow-2xl border space-y-4 ${
                  isDarkMode
                    ? "bg-slate-900 border-slate-800 text-white"
                    : "bg-white border-slate-200 text-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-2xl bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-500">
                        Dentro del perímetro
                      </span>
                      <h3 className="text-base font-black leading-tight">Carrera disponible</h3>
                    </div>
                  </div>
                  <span className="text-lg font-black text-emerald-500 tabular-nums">
                    {money(Number(currentOffer.amount))}
                  </span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                    isDarkMode ? "bg-slate-950/60 border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <p className="font-extrabold text-sm">
                    {currentOffer.description || "Domicilio disponible"}
                  </p>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="font-medium">
                      Recoger en: <strong>{currentOffer.pickup_address}</strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span className="font-medium">
                      Entregar en: <strong>{currentOffer.dropoff_address}</strong>
                    </span>
                  </div>
                </div>

                {isEditingPrice ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1000}
                      step={500}
                      value={customPriceInput}
                      onChange={(e) => setCustomPriceInput(e.target.value)}
                      placeholder="Otro precio ($)"
                      className="flex-1 h-11 px-3 rounded-xl border border-emerald-500 bg-transparent text-sm font-black outline-none"
                    />
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        handleTakeOrder(
                          currentOffer.id,
                          Number(customPriceInput) || Number(currentOffer.amount)
                        )
                      }
                      className="tap h-11 px-4 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      Aceptar
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleTakeOrder(currentOffer.id)}
                        className="tap h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer shadow-md"
                      >
                        Aceptar carrera
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDismissedOrderIds((prev) => ({
                            ...prev,
                            [currentOffer.id]: true,
                          }));
                          setIncomingModalOrderId(null);
                        }}
                        className="tap h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm cursor-pointer shadow-md"
                      >
                        No aceptar
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingPrice(true)}
                      className={`tap w-full h-10 rounded-xl border text-xs font-bold cursor-pointer ${
                        isDarkMode
                          ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                          : "border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Poner otro precio
                    </button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* BARRA DE NAVEGACIÓN INFERIOR */}
        {!drawerOpen && (
          <DriverBottomNavBar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            mapBadge={visiblePendingOrders.length}
            tripsBadge={totalTripsCount}
            earningsBadge={Math.round(totalEarnings / 1000)}
            guildsBadge={guilds.length}
            isDarkMode={isDarkMode}
          />
        )}
      </div>
    </div>
  );
};
