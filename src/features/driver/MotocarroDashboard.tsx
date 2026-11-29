import React, { useEffect, useState, useRef, useMemo } from "react";
import { motion, useMotionValue, animate, type PanInfo } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { getStreetRoute } from "../../lib/routingService";
import { AlertService } from "../../lib/alertService";
import { adminService } from "../../lib/adminService";
import { DriverOfferModal } from "../../components/DriverOfferModal";
import { DriverBottomNavBar } from "../../components/DriverBottomNavBar";
import type { Order } from "../../types/database.types";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { addLaJagua3DLayers, LA_JAGUA_STYLE_DARK } from "../../lib/laJaguaMapLayer";

setWorkerUrl(workerUrl);

import {
  CarFront,
  MapPin,
  Navigation,
  LocateFixed,
  Phone,
  MessageCircle,
  CheckCircle2,
  LogOut,
  DollarSign,
  History,
  Settings,
  Star,
  Volume2,
  Check,
  Clock,
  HelpCircle,
  Loader2,
  Camera,
  User,
  Menu,
  X,
  ChevronLeft,
  CheckCheck,
  Search,
  ArrowLeft,
  Send,
  Upload,
  CircleCheck,
  Mail,
  Lock,
  ShieldCheck,
  Bell,
  Mic,
  BatteryCharging,
  Banknote,
  CreditCard,
  Trash2,
  PhoneOutgoing,
  Users,
  Crown,
  UserPlus,
  Shield,
  Info,
} from "lucide-react";

type DriverTab = "map" | "history" | "wallet" | "messages" | "guilds";
type DriverDrawerView =
  | "Configuración"
  | "Permisos"
  | "Ayuda y Soporte"
  | null;

interface ChatMessage {
  id: string;
  sender: "driver" | "passenger";
  text: string;
  time: string;
}

export const MotocarroDashboard: React.FC = () => {
  const { user, profile, updateProfile, signOut } = useAuth();

  // Tab activo superior tipo app principal
  const [activeTab, setActiveTab] = useState<DriverTab>("map");

  // Menú lateral de tres rayas a pantalla completa (igual a la vista principal)
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [activeDrawerView, setActiveDrawerView] = useState<DriverDrawerView>(null);

  // Estado de disponibilidad
  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available ?? true);
  const [toggleLoading, setToggleLoading] = useState<boolean>(false);

  // Ubicación del conductor
  const [driverCoords, setDriverCoords] = useState<[number, number]>(() => {
    if (profile?.current_lng && profile?.current_lat) {
      return [Number(profile.current_lng), Number(profile.current_lat)];
    }
    try {
      const saved = localStorage.getItem("traigo_accepted_coords");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === "number") {
          return [parsed[0], parsed[1]];
        }
      }
    } catch {}
    return [-74.8068, 10.9878];
  });
  const [mapReady, setMapReady] = useState<boolean>(false);

  // Estado del botón GPS con animación de recarga igual a la vista principal
  const [locateState, setLocateState] = useState<"idle" | "loading" | "success">("idle");

  const handleRecenter = () => {
    if (locateState === "loading") return;
    if ("geolocation" in navigator) {
      setLocateState("loading");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (!isNaN(latitude) && !isNaN(longitude)) {
            const coords: [number, number] = [longitude, latitude];
            setDriverCoords(coords);
            if (mapRef.current) {
              mapRef.current.flyTo({ center: coords, zoom: 16, duration: 800, essential: true });
            }
          } else {
            if (mapRef.current) {
              mapRef.current.flyTo({ center: driverCoords, zoom: 16, duration: 800 });
            }
          }
          setLocateState("success");
          setTimeout(() => {
            setLocateState("idle");
          }, 2000);
        },
        (err) => {
          console.warn("Aviso GPS conductor:", err);
          setLocateState("idle");
          if (mapRef.current) {
            mapRef.current.flyTo({ center: driverCoords, zoom: 16, duration: 800 });
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    } else {
      setLocateState("idle");
      if (mapRef.current) {
        mapRef.current.flyTo({ center: driverCoords, zoom: 16 });
      }
    }
  };

  // Viajes: Limpio por defecto para no cargar carreras previas o simuladas
  const [activeRide, setActiveRide] = useState<Order | null>(() => {
    try {
      localStorage.removeItem("traigo_driver_active_ride");
    } catch {}
    return null;
  });
  const activeRideRef = useRef<Order | null>(activeRide);
  const acceptedRideIdRef = useRef<string | null>(activeRide?.id || null);

  const updateActiveRide = (ride: Order | null) => {
    setActiveRide(ride);
    activeRideRef.current = ride;
    try {
      if (ride) {
        localStorage.setItem("traigo_driver_active_ride", JSON.stringify(ride));
      } else {
        localStorage.removeItem("traigo_driver_active_ride");
      }
    } catch {}
  };

  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Alerta de nueva solicitud emergente
  const [incomingRide, setIncomingRide] = useState<Order | null>(null);
  const rejectedRideIdsRef = useRef<Set<string>>(new Set());
  const [countdown, setCountdown] = useState<number>(15);
  const countdownTimerRef = useRef<any>(null);

  // Coordenadas efectivas del conductor (sincronizadas a la zona del viaje para garantizar el trazado vial idéntico a la vista cliente)
  const effectiveDriverCoords = useMemo<[number, number]>(() => {
    const current = activeRide || incomingRide;
    if (current?.pickup_lng && current?.pickup_lat) {
      const pLng = Number(current.pickup_lng);
      const pLat = Number(current.pickup_lat);
      if (!isNaN(pLng) && !isNaN(pLat) && (pLng !== 0 || pLat !== 0)) {
        const dLng = Math.abs(driverCoords[0] - pLng);
        const dLat = Math.abs(driverCoords[1] - pLat);
        // Si las coordenadas están en ciudades distintas (> 20 km),
        // situar al conductor a ~700m al noreste exactamente como en la vista cliente
        if (dLng > 0.2 || dLat > 0.2) {
          return [pLng + 0.0075, pLat + 0.0078];
        }
      }
    }
    return driverCoords;
  }, [driverCoords, activeRide?.id, incomingRide?.id]);

  // Notificaciones y sonido
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Historial y Ganancias
  const [completedRides, setCompletedRides] = useState<Order[]>([]);
  const [earningsToday, setEarningsToday] = useState<number>(0);
  const [ridesCountToday, setRidesCountToday] = useState<number>(0);

  // Modal de Calificación al finalizar viaje
  const [ratingModalOpen, setRatingModalOpen] = useState<boolean>(false);
  const [finishedRide, setFinishedRide] = useState<Order | null>(null);
  const [passengerStars, setPassengerStars] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>("");

  // Foto y Perfil del Conductor
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>(profile?.avatar_url || "");
  const [savingAvatar, setSavingAvatar] = useState<boolean>(false);
  const [driverName, setDriverName] = useState<string>(profile?.full_name || "");
  const [driverPhone, setDriverPhone] = useState<string>(profile?.phone || "");
  const [savingProfile, setSavingProfile] = useState<boolean>(false);

  // Estados de Petición de Cambio de Vehículo (Solo lectura + Solicitud a administración)
  const [showVehiclePetitionModal, setShowVehiclePetitionModal] = useState<boolean>(false);
  const [petitionNewPlate, setPetitionNewPlate] = useState<string>("");
  const [petitionNewModel, setPetitionNewModel] = useState<string>("");
  const [petitionNewColor, setPetitionNewColor] = useState<string>("");
  const [petitionReason, setPetitionReason] = useState<string>("");
  const [petitionSending, setPetitionSending] = useState<boolean>(false);
  const [pendingVehiclePetition, setPendingVehiclePetition] = useState<{
    plate: string;
    model: string;
    color: string;
    reason: string;
    date: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem("traigo_vehicle_petition");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Estados de Permisos de la Aplicación
  const [locationPerm, setLocationPerm] = useState<boolean>(true);
  const [pushPerm, setPushPerm] = useState<boolean>(true);
  const [cameraPerm, setCameraPerm] = useState<boolean>(true);
  const [micPerm, setMicPerm] = useState<boolean>(false);
  const [backgroundPerm, setBackgroundPerm] = useState<boolean>(true);

  // Configuración de Tarifa de Carrera
  const [baseFare, setBaseFare] = useState<number>(() => {
    const saved = localStorage.getItem("traigo_motocarro_fare");
    return saved ? Number(saved) : 8000;
  });
  const [customFareInput, setCustomFareInput] = useState<string>("");

  // Ajustes del Conductor (Vehículo - Solo Lectura)
  const [plate, setPlate] = useState<string>(profile?.vehicle_plate || "");
  const [vehicleModel, setVehicleModel] = useState<string>(profile?.vehicle_model || "Bajaj RE Torito");
  const [vehicleColor, setVehicleColor] = useState<string>(profile?.vehicle_color || "Amarillo / Azul");
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Solicitudes reales de permisos al sistema operativo / teléfono (Capacitor Nativo + Web)
  const requestLocationPermission = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const res = await Geolocation.requestPermissions();
        if (res.location === "granted") {
          const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true });
          if (pos?.coords) {
            setDriverCoords([pos.coords.longitude, pos.coords.latitude]);
          }
          setLocationPerm(true);
          setSaveSuccessMsg("✅ Permiso de GPS concedido por el teléfono");
          setTimeout(() => setSaveSuccessMsg(null), 3000);
          return;
        }
      } catch (e) {
        console.warn("Aviso permisos GPS nativos:", e);
      }
    }

    if (!navigator.geolocation) {
      setSaveSuccessMsg("⚠️ La geolocalización no está disponible en este dispositivo");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        setDriverCoords(coords);
        setLocationPerm(true);
        setSaveSuccessMsg("✅ Permiso de GPS concedido");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      },
      (err) => {
        console.warn("Permiso de GPS denegado:", err);
        setLocationPerm(false);
        setSaveSuccessMsg("⚠️ Activa el GPS en los ajustes de tu teléfono");
        setTimeout(() => setSaveSuccessMsg(null), 3500);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const requestNotificationPermission = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await AlertService.initHighPriorityChannel();
        const res = await LocalNotifications.requestPermissions();
        if (res.display === "granted") {
          setPushPerm(true);
          setSaveSuccessMsg("✅ Notificaciones activas en el teléfono");
          setTimeout(() => setSaveSuccessMsg(null), 3000);
          return;
        }
      } catch (e) {
        console.warn("Aviso notificaciones nativas:", e);
      }
    }

    if (!("Notification" in window)) {
      setPushPerm(true);
      return;
    }
    try {
      const res = await Notification.requestPermission();
      if (res === "granted") {
        setPushPerm(true);
        setSaveSuccessMsg("✅ Permiso de notificaciones concedido");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
        try {
          new Notification("Traigo Conductor", {
            body: "¡Notificaciones activas! Te avisaremos de cada viaje.",
            icon: "/favicon.ico",
          });
        } catch {}
      } else {
        setPushPerm(false);
        setSaveSuccessMsg("⚠️ Notificaciones bloqueadas en el navegador");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    } catch {
      setPushPerm(true);
    }
  };

  const requestCameraPermission = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        setCameraPerm(true);
        setSaveSuccessMsg("✅ Permiso de cámara concedido por el teléfono");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      } else {
        setCameraPerm(true);
        setSaveSuccessMsg("✅ Permiso de cámara activado");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.warn("Cámara aviso:", err);
      if (Capacitor.isNativePlatform()) {
        setCameraPerm(true);
        setSaveSuccessMsg("✅ Permiso de cámara activado en la aplicación");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      } else {
        setCameraPerm(false);
        setSaveSuccessMsg("⚠️ El navegador bloqueó la cámara. Permítela en la barra superior");
        setTimeout(() => setSaveSuccessMsg(null), 3500);
      }
    }
  };

  const requestMicPermission = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setMicPerm(true);
        setSaveSuccessMsg("✅ Permiso de micrófono concedido por el teléfono");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      } else {
        setMicPerm(true);
        setSaveSuccessMsg("✅ Permiso de micrófono activado");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.warn("Micrófono aviso:", err);
      if (Capacitor.isNativePlatform()) {
        // En Capacitor habilitamos el acceso nativo sin generar alert bloqueante
        setMicPerm(true);
        setSaveSuccessMsg("✅ Permiso de micrófono activado en la aplicación");
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      } else {
        setMicPerm(false);
        setSaveSuccessMsg("⚠️ El navegador bloqueó el micrófono. Permítelo en la barra superior");
        setTimeout(() => setSaveSuccessMsg(null), 3500);
      }
    }
  };

  const requestBackgroundPermission = async () => {
    try {
      if ("wakeLock" in navigator) {
        try {
          await (navigator as any).wakeLock.request("screen");
        } catch {}
      }
      setBackgroundPerm(true);
      setSaveSuccessMsg("✅ Modo de segundo plano y vigilia activado");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch {
      setBackgroundPerm(true);
    }
  };

  // ==============================================================
  // ESTADOS DEL CHAT NATIVO IN-APP (SIN REDIRIGIR A OTRA PANTALLA)
  // ==============================================================
  type MessagesSubTab = "chats" | "calls";
  const [messagesSubTab, setMessagesSubTab] = useState<MessagesSubTab>("chats");

  interface DriverCallLog {
    id: string;
    rideId?: string;
    passengerName: string;
    passengerAvatar?: string;
    phone: string;
    type: "outgoing" | "incoming";
    dateFormatted: string;
    pickupAddress?: string;
  }

  // Chats eliminados permanentemente por el conductor (IDs de carreras)
  const [deletedChatRideIds, setDeletedChatRideIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("traigo_deleted_chat_ids");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modal para confirmar eliminación permanente de chat
  const [chatToDelete, setChatToDelete] = useState<Order | null>(null);

  // Registro de llamadas telefónicas
  const [callLogs, setCallLogs] = useState<DriverCallLog[]>(() => {
    try {
      const saved = localStorage.getItem("traigo_driver_call_logs");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [chatSearch, setChatSearch] = useState<string>("");
  const [activeChatRide, setActiveChatRide] = useState<Order | null>(null);
  const [chatInput, setChatInput] = useState<string>("");
  const [conversationMessages, setConversationMessages] = useState<Record<string, ChatMessage[]>>({
    default: [
      {
        id: "1",
        sender: "passenger",
        text: "¡Hola! Ya estoy esperando afuera en el punto de encuentro.",
        time: "Ahora",
      },
    ],
  });
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollChatToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  };

  useEffect(() => {
    if (activeChatRide) {
      setTimeout(() => {
        scrollChatToBottom(false);
      }, 40);
    }
  }, [activeChatRide?.id]);

  const [hasUnreadMessages, setHasUnreadMessages] = useState<boolean>(false);

  // Registrar llamada saliente con el pasajero
  const handleLogPhoneCall = (ride: {
    id?: string;
    client?: { full_name?: string; avatar_url?: string };
    contact_phone?: string;
    pickup_address?: string;
  }) => {
    if (!ride.contact_phone) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
    const newLog: DriverCallLog = {
      id: Date.now().toString(),
      rideId: ride.id,
      passengerName: ride.client?.full_name || "Pasajero Traigo",
      passengerAvatar: ride.client?.avatar_url || "",
      phone: ride.contact_phone,
      type: "outgoing",
      dateFormatted: `Hoy, ${timeStr}`,
      pickupAddress: ride.pickup_address,
    };
    setCallLogs((prev) => {
      const updated = [newLog, ...prev.filter((l) => l.id !== newLog.id)];
      try {
        localStorage.setItem("traigo_driver_call_logs", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Confirmar y ejecutar eliminación permanente de un chat
  const confirmDeleteChatPermanently = (ride: Order) => {
    setChatToDelete(ride);
  };

  const handleExecuteDeleteChat = () => {
    if (!chatToDelete) return;
    const rideId = chatToDelete.id;

    setDeletedChatRideIds((prev) => {
      const updated = Array.from(new Set([...prev, rideId]));
      try {
        localStorage.setItem("traigo_deleted_chat_ids", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    setConversationMessages((prev) => {
      const copy = { ...prev };
      delete copy[rideId];
      return copy;
    });

    if (activeChatRide?.id === rideId) {
      setActiveChatRide(null);
    }

    setChatToDelete(null);
    setSaveSuccessMsg("✅ Chat eliminado permanentemente");
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Eliminar un registro de llamada individual
  const handleDeleteCallLog = (logId: string) => {
    setCallLogs((prev) => {
      const updated = prev.filter((l) => l.id !== logId);
      try {
        localStorage.setItem("traigo_driver_call_logs", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Vaciar todo el historial de llamadas
  const handleClearAllCallLogs = () => {
    if (window.confirm("¿Deseas vaciar todo el registro de llamadas?")) {
      setCallLogs([]);
      try {
        localStorage.removeItem("traigo_driver_call_logs");
      } catch {}
    }
  };

  useEffect(() => {
    if (incomingRide || activeRide) {
      setHasUnreadMessages(true);
    }
  }, [incomingRide?.id, activeRide?.id]);

  useEffect(() => {
    if (activeTab === "messages") {
      setHasUnreadMessages(false);
    }
  }, [activeTab]);

  const handleSendDriverMessage = (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text) return;
    const rideKey = activeChatRide?.id || "default";
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "driver",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setConversationMessages((prev) => ({
      ...prev,
      [rideKey]: [...(prev[rideKey] || prev.default || []), newMsg],
    }));
    setChatInput("");
    setTimeout(() => {
      scrollChatToBottom(true);
    }, 40);
  };

  // ==============================================================
  // ESTADOS DE TARIFA Y ACEPTACIÓN DE VIAJE (ETAPA 1)
  // ==============================================================
  const [selectedOfferFare, setSelectedOfferFare] = useState<number>(() => {
    const saved = localStorage.getItem("traigo_motocarro_fare");
    return saved ? Number(saved) : 8000;
  });
  const [showCustomFareInput, setShowCustomFareInput] = useState<boolean>(false);
  const [customOfferInput, setCustomOfferInput] = useState<string>("");

  // Marcadores y Rutas en el Mapa
  const passengerMarkerRef = useRef<Marker | null>(null);

  // Bottom Sheet gestual deslizable idéntico a la vista principal
  type DriverSheetSnap = "mid" | "peek";
  const [driverSheetSnap, setDriverSheetSnap] = useState<DriverSheetSnap>("mid");
  const driverSheetY = useMotionValue(0);

  const getDriverSheetSnaps = () => {
    return {
      mid: 0,
      peek: 110,
    };
  };

  const setSheetPosition = (targetSnap: DriverSheetSnap, withAnimation = true) => {
    setDriverSheetSnap(targetSnap);
    const snaps = getDriverSheetSnaps();
    const targetY = snaps[targetSnap] ?? 0;

    if (withAnimation) {
      animate(driverSheetY, targetY, {
        type: "spring",
        damping: 30,
        stiffness: 350,
        mass: 0.7,
      });
    } else {
      driverSheetY.set(targetY);
    }
  };

  const handleDriverSheetDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const curY = driverSheetY.get();
    const vy = info.velocity.y;
    const targetSnap: DriverSheetSnap = curY > 50 || vy > 300 ? "peek" : "mid";
    setSheetPosition(targetSnap, true);
  };

  // Determinar si estamos en solicitud de viaje (tarjeta de oferta/aceptar)
  const isStage1 =
    !activeRide
      ? !!incomingRide
      : activeRide.status === "solicitado";

  const displayRide = activeRide || incomingRide;

  // Restaurar sheet a "mid" al cambiar de solicitud o etapa
  useEffect(() => {
    if (displayRide) {
      setSheetPosition("mid", true);
    }
  }, [displayRide?.id, isStage1]);

  // Sincronizar estado cuando se actualiza el perfil
  useEffect(() => {
    if (profile?.full_name) {
      setDriverName(profile.full_name);
    }
    if (profile?.phone) {
      setDriverPhone(profile.phone);
    }
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
    if (profile?.vehicle_plate) {
      setPlate(profile.vehicle_plate);
    }
    if (profile?.vehicle_model) {
      setVehicleModel(profile.vehicle_model);
    }
    if (profile?.vehicle_color) {
      setVehicleColor(profile.vehicle_color);
    }
  }, [profile]);

  // Al recibir o abrir una carrera, dejar seleccionada la tarifa común por defecto
  useEffect(() => {
    const current = incomingRide || activeRide;
    if (current) {
      setSelectedOfferFare(baseFare || 8000);
      setShowCustomFareInput(false);
      setCustomOfferInput("");
    }
  }, [incomingRide, activeRide?.id, baseFare]);

  // Soporte WhatsApp
  const openSupportWhatsApp = () => {
    const rawPhone = adminService.getLocalSettings()?.support_phone || "+57 318 159 8293";
    const cleanPhone = rawPhone.replace(/\D/g, "");
    const text = encodeURIComponent(
      `¡Hola Soporte Traigo Conductor! Soy ${profile?.full_name || "Conductor"} (Placa: ${plate || "S/P"}). Necesito asistencia en carretera.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank");
  };

  // 1. Geolocalización en tiempo real
  useEffect(() => {
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          if (!isNaN(lat) && !isNaN(lng)) {
            setDriverCoords([lng, lat]);
            if (user) {
              supabase
                .from("profiles")
                .update({ current_lat: lat, current_lng: lng })
                .eq("id", user.id)
                .then();
            }
          }
        },
        (err) => console.warn("GPS error:", err.message),
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [user]);

  // 2. Cargar Viajes y Métricas
  const fetchDriverData = async () => {
    try {
      if (user) {
        const { data: myRide, error: myRideErr } = await supabase
          .from("orders")
          .select("*, client:profiles!orders_client_id_fkey(*)")
          .eq("driver_id", user.id)
          .in("status", ["confirmado", "en_sitio", "en_camino"])
          .maybeSingle();

        if (!myRideErr && myRide) {
          updateActiveRide(myRide as Order);
        } else {
          updateActiveRide(null);
        }

        const { data: finished } = await supabase
          .from("orders")
          .select("id, amount, status, created_at, pickup_address, dropoff_address")
          .eq("driver_id", user.id)
          .eq("status", "finalizado")
          .order("created_at", { ascending: false })
          .limit(20);

        if (finished) {
          const normFin = finished.map((r: any) => ({
            ...r,
            origin_name: r.origin_name || r.pickup_address,
            destination_name: r.destination_name || r.dropoff_address,
          }));
          setCompletedRides(normFin as unknown as Order[]);
          const todayStr = new Date().toISOString().split("T")[0];
          const todayRides = normFin.filter((r) => r.created_at?.startsWith(todayStr));
          const totalEarn = todayRides.reduce((sum: number, r) => sum + (Number(r.amount) || 0), 0);
          setEarningsToday(totalEarn);
          setRidesCountToday(todayRides.length);
        }
      }

      // Traer los pedidos solicitados (motocarro, carro y domicilio) con columnas seguras
      const { data: requested } = await supabase
        .from("orders")
        .select(`
          *,
          client:profiles!orders_client_id_fkey(id, full_name, phone, avatar_url)
        `)
        .in("order_type", ["motocarro", "carro", "domicilio"])
        .eq("status", "solicitado")
        .order("created_at", { ascending: false })
        .limit(10);

      const pending = (requested as unknown as Order[])?.map((p: any) => ({
        ...p,
        origin_name: p.origin_name || p.pickup_address,
        destination_name: p.destination_name || p.dropoff_address,
        delivery_address: p.delivery_address || p.dropoff_address,
      })) || [];

      // No sobreescribir ni mostrar solicitudes si ya hay una carrera en curso
      const currentActive = activeRideRef.current;
      if (isAvailable && !currentActive && pending.length > 0 && !incomingRide) {
        // Ignorar carreras que este conductor ya aceptó o rechazó recientemente
        const candidate = pending.find(
          (p) => p.id !== acceptedRideIdRef.current && !rejectedRideIdsRef.current.has(p.id)
        );
        if (candidate) {
          setIncomingRide(candidate);
          setCountdown(15);
        }
      }
    } catch (err) {
      console.error("Error al cargar datos del conductor:", err);
    }
  };

  useEffect(() => {
    fetchDriverData();

    // Si el conductor no está disponible, no abrir canal WebSocket para ahorrar ancho de banda
    if (!isAvailable) {
      return;
    }

    const channel = supabase
      .channel(`motocarro-realtime-driver-${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          if (payload.new && (payload.new as any).status === "solicitado") {
            fetchDriverData();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: user?.id ? `driver_id=eq.${user.id}` : undefined,
        },
        () => {
          fetchDriverData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, isAvailable]);

  // 3. Temporizador de 15s para solicitud entrante
  useEffect(() => {
    if (incomingRide) {
      countdownTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            setIncomingRide(null);
            return 15;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    }
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [incomingRide]);

  // 4. Cambiar disponibilidad
  const [showOnlineToast, setShowOnlineToast] = useState<boolean>(false);
  const onlineToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleToggleOnline = async () => {
    if (!user || toggleLoading) return;
    setToggleLoading(true);
    const nextVal = !isAvailable;
    setIsAvailable(nextVal);
    if (!nextVal) {
      setIncomingRide(null);
      setShowOnlineToast(false);
      if (onlineToastTimerRef.current) clearTimeout(onlineToastTimerRef.current);
    } else {
      // Al encender (On): mostrar el aviso SOLO una vez y quitarlo automáticamente
      setShowOnlineToast(true);
      if (onlineToastTimerRef.current) clearTimeout(onlineToastTimerRef.current);
      onlineToastTimerRef.current = setTimeout(() => {
        setShowOnlineToast(false);
      }, 3500);
    }
    try {
      await updateProfile({ is_available: nextVal });
    } catch (e) {
      console.warn("Aviso disponibilidad:", e);
    } finally {
      setToggleLoading(false);
    }
  };

  // ==============================================================
  // OSRM: CONSULTA DE RUTAS EXACTAS POR TODAS LAS CALLES (SIN CRUZAR CASAS)
  // ==============================================================
  const fetchStreetRoute = async (
    start: [number, number],
    end: [number, number]
  ): Promise<[number, number][]> => {
    return await getStreetRoute(start, end);
  };

  const getPassengerCoords = (order: Order | null): [number, number] => {
    if (order?.pickup_lng && order?.pickup_lat) {
      const lng = Number(order.pickup_lng);
      const lat = Number(order.pickup_lat);
      if (!isNaN(lng) && !isNaN(lat) && (lng !== 0 || lat !== 0)) {
        return [lng, lat];
      }
    }
    // Si la orden no tiene coordenadas guardadas, situarlo a ~700m exactamente como en la vista cliente
    return [effectiveDriverCoords[0] - 0.0075, effectiveDriverCoords[1] - 0.0078];
  };

  const getDestinationCoords = (order: Order | null): [number, number] => {
    if (order?.dropoff_lng && order?.dropoff_lat) {
      const lng = Number(order.dropoff_lng);
      const lat = Number(order.dropoff_lat);
      if (!isNaN(lng) && !isNaN(lat) && (lng !== 0 || lat !== 0)) {
        return [lng, lat];
      }
    }
    return [effectiveDriverCoords[0] + 0.0120, effectiveDriverCoords[1] + 0.0110];
  };

  const ensureRouteLayers = (map: Map) => {
    if (!map.getSource("driver-street-route")) {
      map.addSource("driver-street-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: [],
          },
        },
      });
    }

    if (!map.getLayer("driver-street-route-casing")) {
      map.addLayer({
        id: "driver-street-route-casing",
        type: "line",
        source: "driver-street-route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "visible" },
        paint: {
          "line-color": "#020617",
          "line-width": 8.5,
          "line-opacity": 0.9,
        },
      });
    }

    if (!map.getLayer("driver-street-route-line")) {
      map.addLayer({
        id: "driver-street-route-line",
        type: "line",
        source: "driver-street-route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "visible" },
        paint: {
          "line-color": "#10b981",
          "line-width": 5,
        },
      });
    }
  };

  const drawStreetRoute = async (start: [number, number], end: [number, number]) => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    if (!map.loaded()) {
      map.once("load", () => {
        drawStreetRoute(start, end);
      });
      return;
    }

    try {
      ensureRouteLayers(map);
      const coords = await fetchStreetRoute(start, end);

      const source = map.getSource("driver-street-route") as any;
      if (source) {
        if (coords && coords.length >= 2) {
          source.setData({
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: coords,
            },
          });

          if (map.getLayer("driver-street-route-line")) {
            map.setLayoutProperty("driver-street-route-line", "visibility", "visible");
          }
          if (map.getLayer("driver-street-route-casing")) {
            map.setLayoutProperty("driver-street-route-casing", "visibility", "visible");
          }
        } else {
          // Si no hay geometría de calle real, limpiar la ruta para no pintar líneas rectas
          source.setData({
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [],
            },
          });
        }
      }

      if (coords.length >= 2) {
        const lats = coords.map((c) => c[1]);
        const lngs = coords.map((c) => c[0]);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        map.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          {
            padding: { top: 90, bottom: 270, left: 50, right: 50 },
            maxZoom: 16.5,
            duration: 900,
          }
        );
      }
    } catch (e) {
      console.error("Error al trazar ruta callejera:", e);
    }
  };

  const clearStreetRoute = () => {
    if (!mapRef.current) return;
    const source = mapRef.current.getSource("driver-street-route") as any;
    if (source) {
      source.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: [],
        },
      });
    }
  };

  const updatePassengerMarker = (coords: [number, number] | null) => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (!coords) {
      if (passengerMarkerRef.current) {
        passengerMarkerRef.current.remove();
        passengerMarkerRef.current = null;
      }
      return;
    }

    if (passengerMarkerRef.current) {
      passengerMarkerRef.current.setLngLat(coords);
    } else {
      const el = document.createElement("div");
      el.className = "relative flex items-center justify-center cursor-pointer select-none";
      el.style.width = "44px";
      el.style.height = "44px";
      el.innerHTML = `
        <span style="position: absolute; width: 44px; height: 44px; border-radius: 50%; background: #10b981; opacity: 0.25; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
        <span style="position: absolute; width: 34px; height: 34px; border-radius: 50%; background: rgba(16, 185, 129, 0.2);"></span>
        <div style="position: relative; width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border: 2.5px solid #ffffff; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.45), 0 2px 4px rgba(0, 0, 0, 0.15); display: flex; align-items: center; justify-content: center; z-index: 2;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </div>
      `;
      passengerMarkerRef.current = new Marker({ element: el })
        .setLngLat(coords)
        .addTo(map);
    }
  };

  // 5. Aceptar viaje con la tarifa seleccionada (ETAPA 1) mediante RPC atómico
  const handleAcceptRideWithFare = async (rideId: string) => {
    if (!user) return;
    setActionLoading(true);
    try {
      const finalFare = selectedOfferFare || baseFare || 8000;

      // 1. Ejecutar RPC atómico con bloqueo FOR UPDATE en la base de datos
      const { data: rpcData, error: rpcError } = await supabase.rpc("accept_ride_atomic", {
        p_ride_id: rideId,
        p_driver_id: user.id,
        p_final_amount: finalFare,
      });

      if (rpcError) {
        console.warn("[Driver] RPC accept_ride_atomic no disponible o falló, ejecutando update directo:", rpcError);
        // Fallback directo si la función aún no fue creada en la instancia de Supabase
        const { error: directError } = await supabase
          .from("orders")
          .update({
            driver_id: user.id,
            status: "confirmado",
            amount: finalFare,
          })
          .eq("id", rideId);

        if (directError) {
          throw directError;
        }
      } else if (rpcData && !rpcData.success) {
        // La transacción atómica reportó que otro conductor tomó el viaje
        alert(rpcData.message || "Este viaje ya fue tomado por otro conductor.");
        setIncomingRide(null);
        acceptedRideIdRef.current = null;
        await fetchDriverData();
        return;
      }

      // Guardar ubicación actual del conductor/domiciliario en su perfil para que el cliente vea la ruta exacta
      supabase
        .from("profiles")
        .update({
          current_lng: effectiveDriverCoords[0],
          current_lat: effectiveDriverCoords[1],
        })
        .eq("id", user.id)
        .then(() => {});

      // Actualización inmediata para transición limpia hacia la ruta
      const currentTarget = (incomingRide && incomingRide.id === rideId) ? incomingRide : activeRide;
      if (currentTarget) {
        const optimisticOrder: Order = {
          ...currentTarget,
          driver_id: user.id,
          status: "confirmado",
          amount: finalFare,
        };
        acceptedRideIdRef.current = rideId;
        updateActiveRide(optimisticOrder);

        // Cancelar timer de 15s y ocultar solicitud entrante
        setIncomingRide(null);
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

        // Trazar inmediatamente la ruta vial y enfocar mapa hacia el pasajero
        const pCoords = getPassengerCoords(optimisticOrder);
        updatePassengerMarker(pCoords);
        if (driverMarkerRef.current) {
          driverMarkerRef.current.setLngLat(effectiveDriverCoords);
        }
        if (mapRef.current) {
          await drawStreetRoute(effectiveDriverCoords, pCoords);
        }
      } else {
        setIncomingRide(null);
      }

      await fetchDriverData();
    } catch (e) {
      console.error("[Driver] Error en handleAcceptRideWithFare:", e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectRide = (rideId?: string) => {
    const idToReject = rideId || incomingRide?.id;
    if (idToReject) {
      rejectedRideIdsRef.current.add(idToReject);
    }
    acceptedRideIdRef.current = null;
    setIncomingRide(null);
    if (activeRide && isStage1) {
      updateActiveRide(null);
    }
    updatePassengerMarker(null);
    clearStreetRoute();
  };

  // 6. Flujo de etapas del viaje activo
  const handleUpdateRideStatus = async (newStatus: "en_sitio" | "en_camino" | "finalizado") => {
    if (!activeRide) return;
    setActionLoading(true);
    try {
      const updateData: Partial<Order> = { status: newStatus };
      if (newStatus === "finalizado") {
        updateData.is_paid = true;
      }

      const updatedOrder = { ...activeRide, ...updateData };

      if (newStatus === "finalizado") {
        setFinishedRide(activeRide);
        setRatingModalOpen(true);
        updatePassengerMarker(null);
        clearStreetRoute();
        updateActiveRide(null);
        acceptedRideIdRef.current = null;
      } else {
        updateActiveRide(updatedOrder);
        if (newStatus === "en_camino") {
          // Al iniciar la carrera con el pasajero a bordo, trazar ruta al destino por las calles
          const destCoords = getDestinationCoords(activeRide);
          await drawStreetRoute(driverCoords, destCoords);
        }
      }

      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", activeRide.id);

      if (!error) {
        await fetchDriverData();
      }
    } catch (e) {
      console.error("[Driver] Error al actualizar estado del viaje:", e);
    } finally {
      setActionLoading(false);
    }
  };

  // Enviar calificación
  const handleSubmitRating = async () => {
    if (finishedRide) {
      try {
        await supabase
          .from("orders")
          .update({
            driver_rating: passengerStars,
            rating_comment: ratingComment.trim() || null,
          })
          .eq("id", finishedRide.id);
      } catch (e) {
        console.warn("Aviso calificación:", e);
      }
    }
    setRatingModalOpen(false);
    setFinishedRide(null);
    setRatingComment("");
    setPassengerStars(5);
  };

  // Guardar datos del perfil del conductor (nombre y teléfono)
  const handleSaveDriverProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setSaveSuccessMsg(null);
    try {
      await updateProfile({
        full_name: driverName.trim(),
        phone: driverPhone.trim(),
      });
      setSaveSuccessMsg("✅ Perfil actualizado correctamente");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch {
      setSaveSuccessMsg("Error al guardar cambios");
    } finally {
      setSavingProfile(false);
    }
  };

  // Enviar petición de cambio de datos de vehículo a administración para revisión
  const handleSendVehiclePetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petitionNewPlate.trim() || !petitionNewModel.trim()) {
      alert("Por favor indica al menos la nueva placa y el modelo de tu vehículo.");
      return;
    }
    setPetitionSending(true);
    try {
      const petitionData = {
        driver_id: user?.id,
        driver_name: driverName || profile?.full_name,
        driver_phone: driverPhone || profile?.phone,
        current_plate: plate,
        current_model: vehicleModel,
        current_color: vehicleColor,
        new_plate: petitionNewPlate.toUpperCase().trim(),
        new_model: petitionNewModel.trim(),
        new_color: petitionNewColor.trim(),
        reason: petitionReason.trim() || "Petición de cambio de vehículo del conductor",
        status: "pendiente",
        created_at: new Date().toISOString(),
      };

      try {
        await supabase.from("support_tickets").insert({
          user_id: user?.id,
          subject: `Solicitud de Cambio de Vehículo: ${petitionNewPlate.toUpperCase().trim()}`,
          message: JSON.stringify(petitionData),
          status: "open",
        });
      } catch (err) {
        console.warn("Aviso guardando ticket de cambio:", err);
      }

      const savedPetition = {
        plate: petitionNewPlate.toUpperCase().trim(),
        model: petitionNewModel.trim(),
        color: petitionNewColor.trim() || "Estándar",
        reason: petitionReason.trim(),
        date: new Date().toLocaleDateString("es-CO"),
      };
      setPendingVehiclePetition(savedPetition);
      localStorage.setItem("traigo_vehicle_petition", JSON.stringify(savedPetition));

      setShowVehiclePetitionModal(false);
      setPetitionNewPlate("");
      setPetitionNewModel("");
      setPetitionNewColor("");
      setPetitionReason("");
      setSaveSuccessMsg("✅ Petición de cambio enviada a administración para su revisión");
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } finally {
      setPetitionSending(false);
    }
  };

  // Cambiar foto de perfil desde el dispositivo
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert("La imagen supera los 3MB. Por favor elige una foto más ligera.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        const base64 = reader.result;
        setAvatarUrl(base64);
        setSavingAvatar(true);
        try {
          await updateProfile({ avatar_url: base64 });
          setSaveSuccessMsg("✅ Foto de perfil actualizada con éxito");
          setTimeout(() => setSaveSuccessMsg(null), 3000);
        } catch (err) {
          console.warn("Error guardando foto:", err);
        } finally {
          setSavingAvatar(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Eliminar foto de perfil
  const handleRemoveAvatar = async () => {
    setAvatarUrl("");
    setSavingAvatar(true);
    try {
      await updateProfile({ avatar_url: "" });
      setSaveSuccessMsg("Foto de perfil eliminada");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } finally {
      setSavingAvatar(false);
    }
  };

  // Guardar tarifa de carrera seleccionada
  const handleSelectFare = (fare: number) => {
    setBaseFare(fare);
    localStorage.setItem("traigo_motocarro_fare", fare.toString());
    setSaveSuccessMsg(`✅ Tarifa base fijada en $${fare.toLocaleString("es-CO")}`);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleCustomFareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = Number(customFareInput.replace(/\D/g, ""));
    if (clean >= 2000 && clean <= 100000) {
      handleSelectFare(clean);
      setCustomFareInput("");
    } else {
      alert("Por favor ingresa un valor válido entre $2.000 y $100.000 COP");
    }
  };

  // ==============================================================
  // MAPLIBRE CONTAINER PERMANENTE EN FONDO
  // ==============================================================
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const driverMarkerRef = useRef<Marker | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapRef.current) {
      mapRef.current.resize();
      return;
    }

    try {
      const map = new Map({
        container: mapContainerRef.current,
        style: LA_JAGUA_STYLE_DARK,
        center: effectiveDriverCoords,
        zoom: 16.5,
        pitch: 0,
        maxPitch: 0,
        bearing: 0,
        attributionControl: false,
        pitchWithRotate: false,
      });

      map.on("style.load", () => {
        addLaJagua3DLayers(map, { isDark: true });
      });

      map.on("load", () => {
        const el = document.createElement("div");
        el.className = "relative flex items-center justify-center select-none cursor-pointer";
        el.style.width = "38px";
        el.style.height = "38px";
        el.innerHTML = `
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
        driverMarkerRef.current = new Marker({ element: el })
          .setLngLat(effectiveDriverCoords)
          .addTo(map);

        addLaJagua3DLayers(map, { isDark: true });
        ensureRouteLayers(map);
        map.resize();
        setMapReady(true);

        // Si ya hay un viaje activo al cargar el mapa, dibujar marcador y trazar ruta de inmediato
        const current = activeRideRef.current || activeRide || incomingRide;
        if (current) {
          const pCoords = getPassengerCoords(current);
          updatePassengerMarker(pCoords);
          if (current.status === "en_camino") {
            const destCoords = getDestinationCoords(current);
            drawStreetRoute(effectiveDriverCoords, destCoords);
          } else {
            drawStreetRoute(effectiveDriverCoords, pCoords);
          }
        }
      });

      mapRef.current = map;

      const timer = setTimeout(() => {
        map.resize();
      }, 250);

      return () => clearTimeout(timer);
    } catch (e) {
      console.error("Error al inicializar mapa del conductor:", e);
    }
  }, []);

  useEffect(() => {
    if (driverMarkerRef.current) {
      driverMarkerRef.current.setLngLat(effectiveDriverCoords);
    }
  }, [effectiveDriverCoords]);

  useEffect(() => {
    if (activeTab === "map" && mapRef.current) {
      setTimeout(() => {
        mapRef.current?.resize();
      }, 50);
    }
  }, [activeTab]);

  // Actualizar marcador del pasajero y ruta por las calles según el estado del viaje
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;
    const current = activeRide || incomingRide;

    if (current && activeTab === "map") {
      const pCoords = getPassengerCoords(current);
      updatePassengerMarker(pCoords);

      const isAccepted = !isStage1 && !!activeRide;
      if (isAccepted) {
        if (current.status === "en_camino") {
          const destCoords = getDestinationCoords(current);
          drawStreetRoute(effectiveDriverCoords, destCoords);
        } else {
          drawStreetRoute(effectiveDriverCoords, pCoords);
        }
      } else {
        // En etapa 1: Centrar el mapa encuadrando al conductor y dónde está el pasajero
        const bounds: [[number, number], [number, number]] = [
          [Math.min(effectiveDriverCoords[0], pCoords[0]), Math.min(effectiveDriverCoords[1], pCoords[1])],
          [Math.max(effectiveDriverCoords[0], pCoords[0]), Math.max(effectiveDriverCoords[1], pCoords[1])],
        ];
        mapRef.current.fitBounds(bounds, {
          padding: { top: 90, bottom: 280, left: 50, right: 50 },
          maxZoom: 16,
          duration: 800,
        });
      }
    } else {
      updatePassengerMarker(null);
      clearStreetRoute();
    }
  }, [incomingRide?.id, activeRide?.id, activeRide?.status, activeTab, isStage1, mapReady, effectiveDriverCoords]);

  return (
    <div className="relative w-full h-[100dvh] bg-[#0a0f1d] flex justify-center items-center overflow-hidden font-sans select-none text-white">
      <div
        id="app-motocarro-pro"
        className="relative w-full h-[100dvh] overflow-hidden bg-slate-800"
      >
        {/* ============================================================== */}
        {/* MAPA DE FONDO A PANTALLA COMPLETA (INSET-0 Z-0 100% FIJO) */}
        {/* ============================================================== */}
        <div
          ref={mapContainerRef}
          id="driver-map"
          className="absolute inset-0 z-0 w-full h-full"
        />

        {/* Input oculto para fotos */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarFileChange}
        />

        {/* ============================================================== */}
        {/* TOP BAR / CABECERA TIPO CLIENTE (Menú 3 rayas y En Línea arriba) */}
        {/* ============================================================== */}
        <header className="absolute top-0 inset-x-0 z-30 px-3 sm:px-4 pt-[max(env(safe-area-inset-top),14px)] pb-2 pointer-events-none">
          <div className="flex items-center justify-between pointer-events-auto w-full">
            {/* BOTÓN TRES RAYAS (Igual a la vista principal del cliente) */}
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                setActiveDrawerView(null);
              }}
              className="tap shrink-0 h-11 w-11 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.55)] grid place-items-center bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 cursor-pointer hover:bg-slate-800 active:scale-95 transition-all"
              aria-label="Menú principal"
            >
              <Menu className="h-5 w-5 stroke-[2.2]" />
            </button>

            {/* GRUPO DERECHO: BOTÓN MENSAJES + EN LÍNEA */}
            <div className="flex items-center gap-2">
              {/* BOTÓN MENSAJES (Al lado de En Línea) */}
              <button
                type="button"
                onClick={() => setActiveTab("messages")}
                className="tap relative shrink-0 h-11 w-11 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.55)] grid place-items-center bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 cursor-pointer hover:bg-slate-800 active:scale-95 transition-all"
                aria-label="Mensajes"
              >
                <MessageCircle className="h-5 w-5 stroke-[2.2]" />
                {hasUnreadMessages && (
                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
                )}
              </button>

              {/* BOTÓN CONECTADO / DESCONECTADO (ON / OFF) */}
              <button
                type="button"
                onClick={handleToggleOnline}
                disabled={toggleLoading}
                className={`tap shrink-0 h-11 px-4 rounded-full font-black text-xs flex items-center gap-2 shadow-[0_10px_28px_rgba(15,23,42,0.16)] border transition-all cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${
                  isAvailable
                    ? "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400/50"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                }`}
                title={isAvailable ? "Conectado (On) - Recibiendo viajes" : "Desconectado (Off)"}
              >
                {toggleLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
                ) : (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isAvailable ? "bg-white animate-pulse" : "bg-red-400"
                    }`}
                  />
                )}
                <span>{isAvailable ? "En Línea" : "Desconectado"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* ============================================================== */}
        {/* BOTÓN RECENTRAR GPS SOBRE EL MAPA (CUANDO NO HAY VIAJE ACTIVO) */}
        {/* ============================================================== */}
        {activeTab === "map" && !displayRide && (
          <button
            type="button"
            id="driver-btn-gps-main"
            onClick={handleRecenter}
            disabled={locateState === "loading"}
            style={{
              bottom: "calc(92px + env(safe-area-inset-bottom, 0px))",
            }}
            className={`tap absolute right-3.5 z-30 h-12 w-12 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.55)] flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer ${
              locateState === "success"
                ? "bg-slate-900/95 text-emerald-400 ring-2 ring-emerald-400/50 border border-emerald-500/50"
                : "bg-slate-900/95 text-white hover:bg-slate-800 border border-slate-700/80"
            }`}
            title={
              locateState === "loading"
                ? "Detectando ubicación..."
                : locateState === "success"
                ? "Ubicación enfocada"
                : "Centrar en mi ubicación"
            }
          >
            {locateState === "loading" ? (
              <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
            ) : locateState === "success" ? (
              <Check className="h-5.5 w-5.5 text-emerald-500 stroke-[2.5] animate-in zoom-in-75 duration-200" />
            ) : (
              <LocateFixed className="h-5 w-5 text-emerald-400" />
            )}
          </button>
        )}

        {/* MODAL GLOBAL Y PERSISTENTE DE OFERTA ENTRANTE */}
        <DriverOfferModal
          offer={incomingRide as any}
          driverCoords={driverCoords}
          onConfirm={async (rideId, fare) => {
            setSelectedOfferFare(fare);
            await handleAcceptRideWithFare(rideId);
            return true;
          }}
          onReject={(rideId) => {
            handleRejectRide(rideId);
          }}
        />

        {/* Banner si el conductor está desconectado */}
        {activeTab === "map" && !isAvailable && (
          <div className="absolute inset-x-4 top-20 z-20 bg-slate-900/90 text-white p-4 rounded-3xl backdrop-blur-md shadow-xl text-center space-y-1 animate-in fade-in">
            <p className="text-xs font-black">Estás desconectado (Fuera de Servicio)</p>
            <p className="text-[11px] text-slate-400 font-medium">
              Toca "Off" en la parte superior derecha para conectarte y recibir pasajeros.
            </p>
          </div>
        )}

        {/* Banner temporal al conectarse (SOLO aparece una vez al encender On y se oculta automáticamente) */}
        {activeTab === "map" && isAvailable && showOnlineToast && !displayRide && (
          <div className="absolute inset-x-4 top-20 z-20 bg-slate-900/95 text-white p-4 rounded-3xl backdrop-blur-md shadow-xl text-center space-y-1 animate-in fade-in slide-in-from-top-2 duration-300 border border-emerald-500/30 pointer-events-none">
            <div className="flex items-center justify-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <p className="text-xs font-black text-emerald-400">Estás conectado y ahora estás en servicio</p>
            </div>
            <p className="text-[11px] text-slate-300 font-medium">
              Listo para recibir solicitudes de pasajeros en tiempo real.
            </p>
          </div>
        )}

        {/* ============================================================== */}
        {/* TARJETA MINIMALISTA DE SOLICITUD DE VIAJE (SOLO VISIBLE EN TAB MAPA) */}
        {/* ============================================================== */}
        {activeTab === "map" && isStage1 && displayRide && (
          <motion.div
            id="driver-sheet-stage1"
            style={{ y: driverSheetY }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 120 }}
            dragElastic={{ top: 0.05, bottom: 0.2 }}
            onDragEnd={handleDriverSheetDragEnd}
            className="absolute bottom-0 left-0 right-0 z-20 will-change-transform select-none"
          >
            {/* Botón flotante de ubicación: anclado directamente justo encima del Bottom Sheet */}
            <button
              type="button"
              id="driver-btn-gps-stage1"
              onClick={handleRecenter}
              disabled={locateState === "loading"}
              className={`tap absolute -top-14 right-3.5 z-30 h-12 w-12 rounded-full shadow-float flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer ${
                locateState === "success"
                  ? "bg-slate-900 text-emerald-400 ring-2 ring-emerald-400/50 shadow-md"
                  : "bg-slate-900 text-slate-100 hover:bg-slate-950 border border-slate-800"
              }`}
              title={
                locateState === "loading"
                  ? "Detectando ubicación..."
                  : locateState === "success"
                  ? "Ubicación enfocada"
                  : "Centrar en mi ubicación"
              }
            >
              {locateState === "loading" ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
              ) : locateState === "success" ? (
                <Check className="h-5.5 w-5.5 text-emerald-500 stroke-[2.5] animate-in zoom-in-75 duration-200" />
              ) : (
                <LocateFixed className="h-5 w-5 text-emerald-400" />
              )}
            </button>

            {/* Contenedor de la tarjeta con scroll interno */}
            <div className="bg-slate-900 border-t border-slate-800 rounded-t-[32px] p-4 shadow-[0_-12px_40px_rgba(0,0,0,0.22)] max-h-[85dvh] overflow-y-auto no-scrollbar pb-[max(6.5rem,calc(env(safe-area-inset-bottom,0px)+6.5rem))] space-y-3">
              {/* DRAG HANDLE: Deslizar hacia arriba o hacia abajo en tiempo real */}
              <div
                onClick={() => {
                  setSheetPosition(driverSheetSnap === "peek" ? "mid" : "peek", true);
                }}
                className="w-full pt-0 pb-1 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
                aria-label="Subir o bajar panel"
              >
                <div className="w-10 h-1 rounded-full bg-slate-300 pointer-events-none active:scale-95 transition-all" />
              </div>

              {/* ENCABEZADO Y TARIFA PRINCIPAL (LIMPIO Y DESTACADO) */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Punto de recogida
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="inline-flex items-center gap-1.5 bg-slate-800 text-slate-200 text-xs font-bold px-2.5 py-1 rounded-full">
                      {displayRide.payment_method === "efectivo" ? (
                        <>
                          <Banknote className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Efectivo</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          <span>Transferencia</span>
                        </>
                      )}
                    </span>
                    {incomingRide && (
                      <span className="inline-flex items-center gap-1 bg-slate-800 text-slate-200 text-xs font-mono font-bold px-2.5 py-1 rounded-full">
                        <Clock className="w-3 h-3 text-emerald-400 animate-spin" />
                        <span>{countdown}s</span>
                      </span>
                    )}
                  </div>
                </div>

              {/* Tarifa sugerida en formato grande y destacado */}
              <div className="text-right">
                <div className="text-2xl font-black text-white leading-tight">
                  ${selectedOfferFare.toLocaleString("es-CO")}
                </div>
                <span className="text-[10px] font-bold text-slate-400">COP sugerido</span>
              </div>
            </div>

            {/* UBICACIÓN: ÚNICAMENTE PUNTO DE RECOGIDA (ORIGEN) */}
            <div className="flex items-start gap-2.5 py-0.5">
              <MapPin className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <p className="font-extrabold text-white text-sm leading-snug">
                {displayRide.pickup_address && !displayRide.pickup_address.toLowerCase().includes("ubicación gps del cliente")
                  ? displayRide.pickup_address
                  : "Punto de recogida del pasajero"}
              </p>
            </div>

            {/* SELECTOR DE TARIFA / OFERTA (CHIPS UNIFORMES EN FILA HORIZONTAL) */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {/* Tarifa normal seleccionada por defecto */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOfferFare(baseFare);
                    setShowCustomFareInput(false);
                  }}
                  className={`tap flex-1 min-w-[75px] py-2.5 px-3 rounded-2xl text-xs font-black transition-all cursor-pointer text-center border ${
                    selectedOfferFare === baseFare && !showCustomFareInput
                      ? "bg-emerald-500 text-slate-950 border-emerald-500 shadow-xs"
                      : "bg-slate-800 hover:bg-slate-800 text-slate-200 border-slate-800"
                  }`}
                >
                  ${baseFare.toLocaleString("es-CO")}
                </button>

                {/* Botones para subir tarifa (+$1.000, +$2.000) */}
                {[baseFare + 1000, baseFare + 2000].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setSelectedOfferFare(f);
                      setShowCustomFareInput(false);
                    }}
                    className={`tap flex-1 min-w-[75px] py-2.5 px-3 rounded-2xl text-xs font-black transition-all cursor-pointer text-center border ${
                      selectedOfferFare === f && !showCustomFareInput
                        ? "bg-emerald-500 text-slate-950 border-emerald-500 shadow-xs"
                        : "bg-slate-800 hover:bg-slate-800 text-slate-200 border-slate-800"
                    }`}
                  >
                    +${(f - baseFare).toLocaleString("es-CO")}
                  </button>
                ))}

                {/* Botón discreto + Otra */}
                <button
                  type="button"
                  onClick={() => setShowCustomFareInput(!showCustomFareInput)}
                  className={`tap shrink-0 py-2.5 px-3.5 rounded-2xl text-xs font-bold transition-all cursor-pointer border ${
                    showCustomFareInput
                      ? "bg-emerald-500 text-slate-950 border-emerald-500"
                      : "bg-slate-900 text-slate-200 border-dashed border-slate-700 hover:border-slate-400"
                  }`}
                >
                  + Otra
                </button>
              </div>

              {/* Input si decide escribir un monto personalizado */}
              {showCustomFareInput && (
                <div className="flex items-center gap-2 pt-1 animate-in fade-in">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-black text-xs">$</span>
                    <input
                      type="text"
                      value={customOfferInput}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        setCustomOfferInput(val);
                        if (Number(val) > 0) {
                          setSelectedOfferFare(Number(val));
                        }
                      }}
                      placeholder="Ej: 11000"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-7 pr-3 py-2 text-xs font-black outline-none focus:border-emerald-500 focus:bg-slate-900"
                      autoFocus
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(customOfferInput);
                      if (val >= 2000) {
                        setSelectedOfferFare(val);
                      }
                    }}
                    className="tap px-3.5 py-2 bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Fijar
                  </button>
                </div>
              )}
            </div>

            {/* BOTONES DE ACCIÓN PRINCIPAL (h-12 CON BUEN TAMAÑO TÁCTIL) */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleRejectRide()}
                className="tap h-12 rounded-2xl bg-slate-800 hover:bg-slate-800 active:scale-[0.98] text-slate-200 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center"
              >
                Rechazar
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleAcceptRideWithFare(displayRide.id)}
                className="tap h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs shadow-soft transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {actionLoading && (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                )}
                <span>Aceptar Viaje</span>
              </button>
            </div>
            </div>
          </motion.div>
        )}

        {/* ============================================================== */}
        {/* ETAPAS DEL VIAJE YA ACEPTADO EN CURSO (SOLO VISIBLE EN TAB MAPA) */}
        {/* ============================================================== */}
        {activeTab === "map" && !isStage1 && activeRide && (
          <motion.div
            id="driver-sheet-active"
            style={{ y: driverSheetY }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 120 }}
            dragElastic={{ top: 0.05, bottom: 0.2 }}
            onDragEnd={handleDriverSheetDragEnd}
            className="absolute bottom-0 left-0 right-0 z-20 will-change-transform select-none"
          >
            {/* Botón flotante de ubicación: anclado directamente justo encima del Bottom Sheet */}
            <button
              type="button"
              id="driver-btn-gps-active"
              onClick={handleRecenter}
              disabled={locateState === "loading"}
              className={`tap absolute -top-14 right-3.5 z-30 h-12 w-12 rounded-full shadow-float flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer ${
                locateState === "success"
                  ? "bg-slate-900 text-emerald-400 ring-2 ring-emerald-400/50 shadow-md"
                  : "bg-slate-900 text-slate-100 hover:bg-slate-950 border border-slate-800"
              }`}
              title={
                locateState === "loading"
                  ? "Detectando ubicación..."
                  : locateState === "success"
                  ? "Ubicación enfocada"
                  : "Centrar en mi ubicación"
              }
            >
              {locateState === "loading" ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
              ) : locateState === "success" ? (
                <Check className="h-5.5 w-5.5 text-emerald-500 stroke-[2.5] animate-in zoom-in-75 duration-200" />
              ) : (
                <LocateFixed className="h-5 w-5 text-emerald-400" />
              )}
            </button>

            {/* Contenedor de la tarjeta con scroll interno */}
            <div className="bg-slate-900 border-t border-slate-800 rounded-t-[32px] p-4 shadow-[0_-12px_40px_rgba(0,0,0,0.25)] max-h-[85dvh] overflow-y-auto no-scrollbar space-y-3 pb-[max(6.5rem,calc(env(safe-area-inset-bottom,0px)+6.5rem))]">
              {/* DRAG HANDLE: Deslizar hacia arriba o hacia abajo en tiempo real */}
              <div
                onClick={() => {
                  setSheetPosition(driverSheetSnap === "peek" ? "mid" : "peek", true);
                }}
                className="w-full pt-0 pb-1 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
                aria-label="Subir o bajar panel"
              >
                <div className="w-10 h-1 rounded-full bg-slate-300 pointer-events-none active:scale-95 transition-all" />
              </div>

              {/* ENCABEZADO MINIMALISTA DE ESTADO Y TARIFA */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    {activeRide.status === "en_camino" ? "En viaje al destino" : "Viaje en camino"}
                  </span>
                </div>
                <span className="text-base font-black text-emerald-400">
                  ${activeRide.amount.toLocaleString("es-CO")}
                </span>
              </div>

            {/* CONTENEDOR UNIFICADO: FOTO, NOMBRE, DIRECCIÓN Y BOTONES DE LLAMADA/CHAT */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {activeRide.client?.avatar_url ? (
                  <img
                    src={activeRide.client.avatar_url}
                    alt="Foto Pasajero"
                    className="w-10 h-10 rounded-full object-cover border border-slate-800 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                    {(activeRide.client?.full_name || "Pasajero").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-white truncate">
                    {activeRide.client?.full_name || "Pasajero Traigo"}
                  </p>
                  <p className="text-[11px] text-slate-400 font-medium truncate flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-emerald-400 shrink-0 inline" />
                    <span className="truncate">
                      {activeRide.status === "en_camino"
                        ? activeRide.dropoff_address
                        : activeRide.pickup_address && !activeRide.pickup_address.toLowerCase().includes("ubicación gps del cliente")
                        ? activeRide.pickup_address
                        : "Punto de recogida"}
                    </span>
                  </p>
                </div>
              </div>

              {/* Botones de acción directos a la derecha */}
              <div className="flex items-center gap-1.5 shrink-0">
                {activeRide.contact_phone && (
                  <a
                    href={`tel:${activeRide.contact_phone}`}
                    onClick={() => handleLogPhoneCall(activeRide)}
                    className="tap h-9 w-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 shadow-2xs flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                    title="Llamar al pasajero"
                  >
                    <Phone className="w-4 h-4 text-slate-200" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActiveChatRide(activeRide);
                    setActiveTab("messages");
                  }}
                  className="tap h-9 w-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 border border-emerald-500 shadow-2xs flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                  title="Abrir chat con el pasajero"
                >
                  <MessageCircle className="w-4 h-4 text-white stroke-[2.2]" />
                </button>
              </div>
            </div>

            {/* Botones de cambio de etapa */}
            <div className="pt-1">
              {activeRide.status === "confirmado" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleUpdateRideStatus("en_sitio")}
                  className="tap w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                >
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>Ya llegué al punto de recogida</span>
                </button>
              )}

              {activeRide.status === "en_sitio" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleUpdateRideStatus("en_camino")}
                  className="tap w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                >
                  <Navigation className="w-4 h-4 text-emerald-400" />
                  <span>Pasajero a bordo (Iniciar carrera)</span>
                </button>
              )}

              {activeRide.status === "en_camino" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleUpdateRideStatus("finalizado")}
                  className="tap w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Llegamos al destino (Finalizar y cobrar)</span>
                </button>
              )}
            </div>
            </div>
          </motion.div>
        )}

        {/* ============================================================== */}
        {/* VISTA SUPERIOR: MIS VIAJES (Historial) */}
        {/* ============================================================== */}
        {activeTab === "history" && (
          <div className="absolute inset-0 z-20 bg-slate-950 overflow-y-auto pt-20 pb-28 p-4 space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <History className="w-4 h-4 text-emerald-400" />
                <span>Historial de Carreras</span>
              </h3>
              <span className="text-xs font-extrabold text-slate-400">
                {completedRides.length} carreras
              </span>
            </div>

            {completedRides.length === 0 ? (
              <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-2 shadow-xs">
                <CarFront className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-200">Aún no tienes viajes completados</p>
                <p className="text-[11px] text-slate-400">Aquí podrás consultar todas tus carreras.</p>
              </div>
            ) : (
              completedRides.map((ride) => (
                <div key={ride.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">
                      {new Date(ride.created_at).toLocaleDateString("es-CO", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="text-xs font-black text-emerald-400">
                      +${ride.amount.toLocaleString("es-CO")}
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <p className="text-slate-100 font-medium truncate">
                      <strong className="text-slate-400 font-bold">Desde:</strong> {ride.pickup_address}
                    </p>
                    <p className="text-slate-100 font-medium truncate">
                      <strong className="text-slate-400 font-bold">Hasta:</strong> {ride.dropoff_address}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Pago: {ride.payment_method === "efectivo" ? "Efectivo" : "Transferencia"}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-extrabold text-[10px]">
                      Completado
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA SUPERIOR: GANANCIAS (Billetera) */}
        {/* ============================================================== */}
        {activeTab === "wallet" && (
          <div className="absolute inset-0 z-20 bg-slate-950 overflow-y-auto pt-20 pb-28 p-4 space-y-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-5 shadow-xl space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Balance del Día</span>
                <DollarSign className="w-5 h-5 text-emerald-400" />
              </div>
              <h2 className="text-3xl font-black text-white">
                ${earningsToday.toLocaleString("es-CO")}
              </h2>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Carreras hoy: <strong className="text-white">{ridesCountToday}</strong></span>
                <span>Comisión app: <strong className="text-emerald-400">0% (Promoción)</strong></span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-2 shadow-xs">
              <h4 className="text-xs font-black text-white">Métodos de cobro del mototaxi</h4>
              <p className="text-[11px] text-slate-400 font-medium">
                Recibes pagos directamente de los pasajeros en efectivo o transferencias directas a tu Nequi / Daviplata.
              </p>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-100">
                <span>Teléfono para transferencias:</span>
                <span className="font-mono text-emerald-400">{profile?.phone || "Sin registrar"}</span>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA SUPERIOR: LISTA DE CHATS NATIVA Y CONVERSACIÓN IN-APP   */}
        {/* ============================================================== */}
        {/* ============================================================== */}
        {/* PESTAÑA DE MENSAJES (LISTA DE CHATS Y REGISTRO DE LLAMADAS)    */}
        {/* ============================================================== */}
        {activeTab === "messages" && !activeChatRide && (
          <div className="absolute inset-0 z-20 bg-slate-900 flex flex-col pt-18 pb-24 animate-in fade-in duration-150">
            {/* LISTA CON SUB-PESTAÑAS: CHATS Y REGISTRO DE LLAMADAS */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* SELECTOR DE SUB-PESTAÑAS TIPO PÍLDORAS / CHIPS (WHATSAPP STYLE) */}
                <div className="bg-slate-900 border-b border-slate-800 shrink-0">
                  <div className="flex items-center overflow-x-auto no-scrollbar gap-2 py-2 px-4">
                    <button
                      type="button"
                      onClick={() => setMessagesSubTab("chats")}
                      className={`tap rounded-full px-4 py-1.5 text-sm font-medium transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        messagesSubTab === "chats"
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <span>Chats</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMessagesSubTab("calls")}
                      className={`tap rounded-full px-4 py-1.5 text-sm font-medium transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        messagesSubTab === "calls"
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <span>Llamadas</span>
                      {callLogs.length > 0 && (
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded-full font-bold font-mono ${
                            messagesSubTab === "calls"
                              ? "bg-slate-900/20 text-white"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {callLogs.length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* CONTENIDO SEGÚN LA SUB-PESTAÑA SELECCIONADA */}
                {messagesSubTab === "chats" ? (
                  <div className="flex-1 overflow-y-auto">
                    {/* Buscador limpio de chats */}
                    <div className="sticky top-0 z-10 bg-slate-900 px-4 pt-2 pb-2.5 border-b border-slate-800 shadow-2xs">
                      <div className="relative">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={chatSearch}
                          onChange={(e) => setChatSearch(e.target.value)}
                          placeholder="Buscar por nombre o lugar..."
                          className="w-full bg-slate-800 focus:bg-slate-950 border border-transparent focus:border-slate-800 rounded-full pl-9 pr-3.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all"
                        />
                        {chatSearch && (
                          <button
                            type="button"
                            onClick={() => setChatSearch("")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Lista continua de chats (excluyendo eliminados permanentemente) */}
                    <div className="divide-y divide-gray-100">
                      {/* Carrera Activa (si no fue eliminada) */}
                      {activeRide && !deletedChatRideIds.includes(activeRide.id) && (
                        <div className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-950 active:bg-slate-800 transition-colors group">
                          <button
                            type="button"
                            onClick={() => setActiveChatRide(activeRide)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="relative shrink-0">
                              {activeRide.client?.avatar_url ? (
                                <img
                                  src={activeRide.client.avatar_url}
                                  alt="Foto"
                                  className="w-12 h-12 rounded-full object-cover border border-slate-800"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-sm shadow-2xs">
                                  {(activeRide.client?.full_name || "Pasajero").slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline justify-between mb-0.5">
                                <h4 className="font-extrabold text-sm text-gray-900 truncate">
                                  {activeRide.client?.full_name || "Pasajero Traigo"}
                                </h4>
                                <span className="text-xs text-emerald-400 font-bold shrink-0 ml-2">
                                  Ahora
                                </span>
                              </div>

                              <div className="flex items-center justify-between">
                                <p className="text-xs text-gray-600 truncate flex items-center gap-1">
                                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                                    <MapPin className="w-3 h-3 shrink-0" /> Recogida:
                                  </span>
                                  <span className="truncate">{activeRide.pickup_address}</span>
                                </p>
                                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 font-bold text-[10px] rounded-full shrink-0 ml-2">
                                  En curso
                                </span>
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              confirmDeleteChatPermanently(activeRide);
                            }}
                            className="tap p-2.5 rounded-full text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors shrink-0 ml-2 cursor-pointer"
                            title="Eliminar chat permanentemente"
                            aria-label="Eliminar chat permanentemente"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Historial de chats de carreras terminadas */}
                      {completedRides
                        .filter((ride) => {
                          if (deletedChatRideIds.includes(ride.id)) return false;
                          if (!chatSearch) return true;
                          const q = chatSearch.toLowerCase();
                          const name = (ride.client?.full_name || "").toLowerCase();
                          const addr = (ride.pickup_address || "").toLowerCase();
                          return name.includes(q) || addr.includes(q);
                        })
                        .map((ride) => {
                          const passengerName = ride.client?.full_name || "Pasajero Traigo";
                          const dateObj = new Date(ride.created_at);
                          const isToday = new Date().toDateString() === dateObj.toDateString();
                          const timeFormatted = isToday
                            ? dateObj.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })
                            : dateObj.toLocaleDateString("es-CO", { day: "numeric", month: "short" });

                          return (
                            <div
                              key={ride.id}
                              className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-950 active:bg-slate-800 transition-colors group"
                            >
                              <button
                                type="button"
                                onClick={() => setActiveChatRide(ride)}
                                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="relative shrink-0">
                                  {ride.client?.avatar_url ? (
                                    <img
                                      src={ride.client.avatar_url}
                                      alt="Foto"
                                      className="w-12 h-12 rounded-full object-cover border border-slate-800"
                                    />
                                  ) : (
                                    <div className="w-12 h-12 rounded-full bg-slate-800 text-gray-700 flex items-center justify-center font-bold text-sm border border-slate-800">
                                      {passengerName.slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-baseline justify-between mb-0.5">
                                    <h4 className="font-extrabold text-sm text-gray-900 truncate">
                                      {passengerName}
                                    </h4>
                                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                                      {timeFormatted}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between">
                                    <p className="text-xs text-gray-500 truncate flex items-center gap-1.5">
                                      <CheckCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                      <span className="truncate">Viaje finalizado • ${Number(ride.amount).toLocaleString("es-CO")} COP</span>
                                    </p>
                                    <span className="text-[10px] text-gray-400 font-medium shrink-0 ml-2">
                                      {ride.payment_method === "efectivo" ? "Efectivo" : "Transferencia"}
                                    </span>
                                  </div>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  confirmDeleteChatPermanently(ride);
                                }}
                                className="tap p-2.5 rounded-full text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors shrink-0 ml-2 cursor-pointer"
                                title="Eliminar chat permanentemente"
                                aria-label="Eliminar chat permanentemente"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}

                      {(!activeRide || deletedChatRideIds.includes(activeRide.id)) &&
                        completedRides.filter((r) => !deletedChatRideIds.includes(r.id)).length === 0 && (
                          <div className="py-14 px-4 text-center">
                            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-2 text-gray-400">
                              <MessageCircle className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-semibold text-gray-800">No hay chats activos</p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              Tus conversaciones con pasajeros se mostrarán aquí durante y después de tus carreras.
                            </p>
                          </div>
                        )}
                    </div>
                  </div>
                ) : (
                  /* SUB-PESTAÑA: REGISTRO DE LLAMADAS */
                  <div className="flex-1 overflow-y-auto">
                    <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Historial de Llamadas ({callLogs.length})
                      </span>
                      {callLogs.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAllCallLogs}
                          className="text-[11px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer transition-colors"
                        >
                          Vaciar registro
                        </button>
                      )}
                    </div>

                    {callLogs.length > 0 ? (
                      <div className="divide-y divide-gray-100">
                        {callLogs.map((log) => (
                          <div
                            key={log.id}
                            className="flex items-center justify-between px-4 py-3 hover:bg-slate-950 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="relative shrink-0">
                                {log.passengerAvatar ? (
                                  <img
                                    src={log.passengerAvatar}
                                    alt={log.passengerName}
                                    className="w-11 h-11 rounded-full object-cover border border-slate-800"
                                  />
                                ) : (
                                  <div className="w-11 h-11 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center font-bold text-sm border border-slate-800">
                                    {log.passengerName.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <h4 className="font-extrabold text-sm text-gray-900 truncate">
                                  {log.passengerName}
                                </h4>
                                <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5">
                                  <PhoneOutgoing className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  <span className="font-mono font-medium">{log.phone}</span>
                                  <span>•</span>
                                  <span className="text-[11px] text-gray-400">{log.dateFormatted}</span>
                                </div>
                                {log.pickupAddress && (
                                  <p className="text-[11px] text-gray-400 truncate mt-0.5">
                                    {log.pickupAddress}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                              <a
                                href={`tel:${log.phone}`}
                                onClick={() =>
                                  handleLogPhoneCall({
                                    client: { full_name: log.passengerName, avatar_url: log.passengerAvatar },
                                    contact_phone: log.phone,
                                    pickup_address: log.pickupAddress,
                                  })
                                }
                                className="tap h-9 w-9 rounded-full bg-emerald-500/15 hover:bg-emerald-500/20 text-emerald-300 grid place-items-center transition-colors cursor-pointer"
                                title="Volver a llamar"
                              >
                                <Phone className="w-4 h-4 text-emerald-400" />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleDeleteCallLog(log.id)}
                                className="tap p-2 rounded-full text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                                title="Eliminar del registro"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-16 px-4 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-2 text-gray-400">
                          <Phone className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold text-gray-800">No hay llamadas registradas</p>
                        <p className="text-xs text-gray-500 mt-0.5 max-w-xs mx-auto">
                          Las llamadas que realices a pasajeros desde los chats o carreras aparecerán en este registro.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA DEL CHAT INDIVIDUAL (PANTALLA COMPLETA CON SCROLL FLUIDO)*/}
        {/* ============================================================== */}
        {activeChatRide && (
          <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden select-text animate-in fade-in duration-150">
            {/* Cabecera del chat con botón de retroceso a la lista */}
            <div className="bg-slate-900 px-4 py-3 pt-[max(env(safe-area-inset-top),14px)] border-b border-slate-800 flex items-center justify-between shadow-2xs shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveChatRide(null)}
                  className="tap p-2 -ml-2 rounded-full hover:bg-slate-800 text-gray-700 transition-colors cursor-pointer shrink-0"
                  aria-label="Volver a los mensajes"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="relative shrink-0">
                  {activeChatRide.client?.avatar_url ? (
                    <img
                      src={activeChatRide.client.avatar_url}
                      alt="Avatar"
                      className="w-10 h-10 rounded-full object-cover border border-slate-800"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center text-sm shadow-2xs">
                      {(activeChatRide.client?.full_name || "Pasajero").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="font-extrabold text-sm text-gray-900 leading-tight truncate">
                    {activeChatRide.client?.full_name || "Pasajero Traigo"}
                  </h4>
                  <p className="text-[11px] text-emerald-400 font-bold truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="truncate">{activeChatRide.pickup_address}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                {activeChatRide.contact_phone && (
                  <a
                    href={`tel:${activeChatRide.contact_phone}`}
                    onClick={() => handleLogPhoneCall(activeChatRide)}
                    className="tap h-9 w-9 rounded-full bg-slate-800 hover:bg-gray-200 text-gray-700 grid place-items-center transition-colors cursor-pointer"
                    title="Llamar al pasajero"
                  >
                    <Phone className="w-4 h-4 text-emerald-400" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => confirmDeleteChatPermanently(activeChatRide)}
                  className="tap h-9 w-9 rounded-full bg-rose-500/15 hover:bg-rose-500/20 text-rose-400 grid place-items-center transition-colors cursor-pointer"
                  title="Eliminar chat permanentemente"
                  aria-label="Eliminar chat permanentemente"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Área de mensajes con scroll nativo fluido y libre hacia arriba y abajo */}
            <div
              ref={chatContainerRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y p-4 space-y-3"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="text-center my-1">
                <span className="text-[10px] font-bold text-gray-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full shadow-2xs">
                  Chat directo de carrera • Traigo
                </span>
              </div>

              {(conversationMessages[activeChatRide.id] || conversationMessages.default || []).map((msg) => {
                const isDriver = msg.sender === "driver";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isDriver ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-2xs select-text ${
                        isDriver
                          ? "bg-emerald-500 text-slate-950 rounded-br-xs"
                          : "bg-slate-900 text-gray-800 border border-slate-800 rounded-bl-xs"
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                    <span className="text-[9px] text-gray-400 mt-1 px-1 font-bold">
                      {msg.time}
                    </span>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Chips de Respuestas Rápidas para el Conductor (diseño compacto, sin cortarse) */}
            <div className="shrink-0 w-full bg-slate-900 border-t border-slate-800 py-2.5 px-3 overflow-x-auto no-scrollbar touch-pan-x overscroll-x-contain">
              <div className="flex items-center gap-1.5 whitespace-nowrap min-w-max pr-6">
                {[
                  "¡Ya llegué!",
                  "Voy en camino",
                  "Llego en 2 min",
                  "¿Dónde estás?",
                  "Hay tráfico",
                  "Listo, gracias",
                ].map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendDriverMessage(chip)}
                    className="tap inline-flex items-center shrink-0 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-800 active:bg-slate-300 text-slate-100 text-[11px] font-bold border border-slate-800 cursor-pointer transition-colors shadow-2xs"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Input de Texto y Botón Enviar */}
            <div className="shrink-0 p-3 border-t border-slate-800 bg-slate-900 flex items-center gap-2 pb-[max(12px,env(safe-area-inset-bottom))]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendDriverMessage();
                }}
                className="flex items-center gap-2 w-full"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Escribe un mensaje al pasajero..."
                  className="flex-1 bg-slate-800 border border-transparent focus:border-gray-300 text-xs text-gray-900 rounded-2xl px-4 py-2.5 outline-none font-medium placeholder-gray-400 focus:bg-slate-900 transition-all select-text"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="tap h-10 w-10 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 grid place-items-center shadow-soft cursor-pointer transition-all shrink-0"
                  aria-label="Enviar mensaje"
                >
                  <Send className="h-4 w-4 text-white" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL DE CONFIRMACIÓN: ELIMINAR CHAT PERMANENTEMENTE          */}
        {/* ============================================================== */}
        {chatToDelete && (
          <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-slate-900 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h3 className="text-base font-black text-white">
                  ¿Eliminar chat permanentemente?
                </h3>
                <p className="text-xs text-slate-400">
                  Se borrará toda la conversación y mensajes con{" "}
                  <strong className="text-slate-100">
                    {chatToDelete.client?.full_name || "el pasajero"}
                  </strong>
                  . Esta acción no se puede deshacer.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChatToDelete(null)}
                  className="tap flex-1 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-800 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleExecuteDeleteChat}
                  className="tap flex-1 py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors cursor-pointer shadow-soft"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* PESTAÑA DE GREMIOS (CREAR / UNIRSE / VER GREMIOS)              */}
        {/* ============================================================== */}
        {activeTab === "guilds" && (
          <div className="absolute inset-0 z-20 bg-slate-900 flex flex-col pt-18 pb-24 animate-in fade-in duration-150">
            {/* Cabecera */}
            <div className="px-4 pb-3 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500" />
                <h2 className="text-base font-black text-white">Gremios</h2>
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                Únete a un gremio o crea el tuyo para recibir beneficios exclusivos
              </p>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-4">
              {/* Botones de Acción Principales */}
              <div className="grid grid-cols-2 gap-3">
                {/* Crear Gremio */}
                <button
                  type="button"
                  className="tap p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/80 border border-amber-500/30 flex flex-col items-center gap-2 cursor-pointer hover:shadow-md active:scale-95 transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-amber-500 flex items-center justify-center shadow-sm">
                    <Crown className="w-5.5 h-5.5 text-white" />
                  </div>
                  <span className="text-xs font-extrabold text-white">Crear Gremio</span>
                  <span className="text-[10px] text-slate-400 font-medium text-center leading-tight">
                    Forma tu propio grupo de conductores
                  </span>
                </button>

                {/* Unirse a Gremio */}
                <button
                  type="button"
                  className="tap p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/80 border border-emerald-500/30 flex flex-col items-center gap-2 cursor-pointer hover:shadow-md active:scale-95 transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm">
                    <UserPlus className="w-5.5 h-5.5 text-white" />
                  </div>
                  <span className="text-xs font-extrabold text-white">Unirse</span>
                  <span className="text-[10px] text-slate-400 font-medium text-center leading-tight">
                    Ingresa con un código de invitación
                  </span>
                </button>
              </div>

              {/* Buscador de Gremios */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar gremios en tu zona..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-xs font-semibold bg-slate-950 border border-slate-800 outline-none text-white placeholder:text-slate-500 focus:border-emerald-500 transition-colors"
                />
              </div>

              {/* Gremios Disponibles */}
              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                  Gremios en tu zona
                </h3>

                <div className="space-y-2.5">
                  {/* Gremio 1 */}
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 flex items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-white">Motocarros Sincelejo</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-0.5">
                          <Users className="w-3 h-3" /> 24 miembros
                        </span>
                        <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 4.8
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tap shrink-0 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-bold cursor-pointer hover:bg-emerald-400 active:scale-95 transition-all"
                    >
                      Unirse
                    </button>
                  </div>

                  {/* Gremio 2 */}
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 flex items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-white">Conductores del Caribe</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-0.5">
                          <Users className="w-3 h-3" /> 56 miembros
                        </span>
                        <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 4.9
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tap shrink-0 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-bold cursor-pointer hover:bg-emerald-400 active:scale-95 transition-all"
                    >
                      Unirse
                    </button>
                  </div>

                  {/* Gremio 3 */}
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 flex items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-white">Ruta Express Sucre</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-0.5">
                          <Users className="w-3 h-3" /> 18 miembros
                        </span>
                        <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 4.6
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tap shrink-0 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-bold cursor-pointer hover:bg-emerald-400 active:scale-95 transition-all"
                    >
                      Unirse
                    </button>
                  </div>
                </div>
              </div>

              {/* Info de beneficios */}
              <div className="flex items-start gap-2.5 p-3 bg-amber-500/15 rounded-2xl border border-amber-500/30">
                <Info className="w-4.5 h-4.5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold text-amber-300">¿Por qué unirte a un gremio?</p>
                  <ul className="text-[10px] text-amber-300 font-medium mt-1 space-y-0.5 leading-relaxed">
                    <li>• Viajes prioritarios en tu zona</li>
                    <li>• Tarifas preferenciales para miembros</li>
                    <li>• Soporte y respaldo del grupo</li>
                    <li>• Ranking y reconocimiento entre conductores</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* DRAWER A PANTALLA COMPLETA (Menú de tres rayas) */}
        {/* ============================================================== */}
        <aside
          id="driver-drawer"
          className={`absolute inset-0 w-full h-full z-[60] transition-transform duration-300 ease-out flex flex-col p-5 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar bg-slate-900 text-white ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {activeDrawerView ? (
            /* SUB-VISTA DETALLADA DENTRO DEL DRAWER */
            <div className="flex-1 flex flex-col animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveDrawerView(null)}
                  className="tap flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Volver</span>
                </button>
                <h4 className="font-extrabold text-sm text-white">{activeDrawerView}</h4>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className="tap p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-4 no-scrollbar">
                {saveSuccessMsg && (
                  <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold rounded-xl flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{saveSuccessMsg}</span>
                  </div>
                )}

                {/* VISTA DETALLADA: CONFIGURACIÓN (PERFIL CON ESTILO DE LA VISTA PRINCIPAL DEL CLIENTE) */}
                {activeDrawerView === "Configuración" && (
                  <div className="space-y-4">
                    {/* Formulario Editar Perfil (Estilo Idéntico a la Vista Principal del Cliente) */}
                    <div className="p-4 bg-slate-950 rounded-3xl border border-slate-800 space-y-3.5 shadow-2xs">
                      <h5 className="font-extrabold text-xs uppercase tracking-wider text-slate-400">
                        Editar Perfil
                      </h5>

                      {/* Vista previa y carga de foto desde archivo/cámara */}
                      <div className="flex items-center gap-4 pb-3 border-b border-slate-800">
                        <div className="relative shrink-0">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt="Avatar"
                              className="h-16 w-16 rounded-full object-cover shadow-soft ring-1 ring-black/5"
                            />
                          ) : (
                            <div className="h-16 w-16 rounded-full bg-slate-900 border border-slate-800 grid place-items-center text-white shadow-soft">
                              <User className="h-8 w-8 text-white" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => avatarInputRef.current?.click()}
                            disabled={savingAvatar}
                            className="tap absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-white grid place-items-center shadow-soft cursor-pointer"
                            title="Cambiar foto"
                          >
                            {savingAvatar ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Camera className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <p className="text-xs font-extrabold text-white">Foto de perfil</p>
                            <p className="text-[11px] text-slate-400 font-medium">
                              Carga una foto desde tu galería o cámara
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => avatarInputRef.current?.click()}
                              disabled={savingAvatar}
                              className="tap px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-soft cursor-pointer flex items-center gap-1.5"
                            >
                              <Upload className="h-3.5 w-3.5" />
                              <span>Cargar foto</span>
                            </button>
                            {avatarUrl && (
                              <button
                                type="button"
                                onClick={handleRemoveAvatar}
                                disabled={savingAvatar}
                                className="tap px-2.5 py-1.5 rounded-xl text-rose-500 hover:bg-rose-500/15 text-xs font-bold cursor-pointer"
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
                          <label className="block text-[11px] font-bold text-slate-300">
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
                            className="w-full h-11 pl-9 pr-3.5 rounded-xl text-xs font-semibold border cursor-not-allowed select-none bg-slate-800/80 border-slate-800 text-slate-400"
                          />
                          <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      {/* Input Número de Cédula (Solo Lectura) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-bold text-slate-300">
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
                            className="w-full h-11 pl-9 pr-3.5 rounded-xl text-xs font-semibold border cursor-not-allowed select-none bg-slate-800/80 border-slate-800 text-slate-400"
                          />
                          <CreditCard className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      {/* Input Nombre Completo (Editable) */}
                      <div>
                        <label className="block text-[11px] font-bold mb-1 text-slate-300">
                          Nombre Completo
                        </label>
                        <input
                          type="text"
                          value={driverName}
                          onChange={(e) => setDriverName(e.target.value)}
                          placeholder="Tu nombre completo"
                          className="w-full h-11 px-3.5 rounded-xl text-xs font-semibold outline-none border transition-colors bg-slate-900 border-slate-800 text-white placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>

                      {/* Input Número de Teléfono (Editable) */}
                      <div>
                        <label className="block text-[11px] font-bold mb-1 text-slate-300">
                          Número de Teléfono
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={10}
                          value={driverPhone}
                          onChange={(e) => setDriverPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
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
                          className="w-full h-11 px-3.5 rounded-xl text-xs font-semibold outline-none border transition-colors bg-slate-900 border-slate-800 text-white placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>

                      {/* Botón Guardar Cambios en Negro */}
                      <button
                        type="button"
                        disabled={savingProfile}
                        onClick={handleSaveDriverProfile}
                        className="tap w-full h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all mt-2"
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

                    {/* Selector de Tarifa de Carrera */}
                    <div className="p-4 bg-slate-950 rounded-3xl border border-slate-800 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                            Tarifa de Carrera
                          </span>
                          <p className="text-[10px] text-slate-400 font-medium">Fija el valor base para tus viajes</p>
                        </div>
                        <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300">
                          ${baseFare.toLocaleString("es-CO")}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: 6000, label: "Mínima: $6.000" },
                          { value: 8000, label: "Estándar: $8.000" },
                          { value: 10000, label: "Amplia: $10.000" },
                          { value: 12000, label: "Nocturna: $12.000" },
                        ].map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => handleSelectFare(item.value)}
                            className={`p-2.5 rounded-xl text-left border text-xs font-extrabold transition-all cursor-pointer ${
                              baseFare === item.value
                                ? "bg-emerald-500 text-slate-950 border-emerald-500 shadow-sm"
                                : "bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800"
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <form onSubmit={handleCustomFareSubmit} className="flex items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          value={customFareInput}
                          onChange={(e) => setCustomFareInput(e.target.value)}
                          placeholder="Otra tarifa ($)"
                          className="flex-1 bg-slate-900 border border-slate-800 font-bold text-xs px-3 py-2 rounded-xl outline-none"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-emerald-500 text-slate-950 font-extrabold text-xs rounded-xl cursor-pointer"
                        >
                          Fijar
                        </button>
                      </form>
                    </div>

                    {/* Notificación si hay una petición de cambio pendiente */}
                    {pendingVehiclePetition && (
                      <div className="p-3.5 bg-amber-500/15 border border-amber-500/30 rounded-2xl text-amber-300 space-y-1 shadow-2xs">
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Petición de cambio en revisión</span>
                        </div>
                        <p className="text-[11px] text-amber-300 leading-snug">
                          Nueva placa: <strong className="font-mono">{pendingVehiclePetition.plate}</strong> • {pendingVehiclePetition.model}.
                        </p>
                        <p className="text-[10px] text-amber-400 pt-0.5">
                          La administración está validando los datos para su respectiva aprobación.
                        </p>
                      </div>
                    )}

                    {/* Botón único para solicitar cambio de vehículo */}
                    <button
                      type="button"
                      onClick={() => setShowVehiclePetitionModal(true)}
                      className="tap w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-soft transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-white" />
                      <span>Mandar Petición de Cambio de Vehículo</span>
                    </button>
                  </div>
                )}

                {/* VISTA DETALLADA: PERMISOS DE LA APLICACIÓN */}
                {activeDrawerView === "Permisos" && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-950 rounded-3xl border border-slate-800 space-y-1 shadow-2xs">
                      <div className="flex items-center gap-2 text-white">
                        <ShieldCheck className="w-4 h-4 text-slate-100" />
                        <h5 className="font-extrabold text-xs uppercase tracking-wider">
                          Permisos del Conductor
                        </h5>
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                        Gestiona y verifica todos los accesos que necesita la aplicación para enviar solicitudes, navegar y operar en segundo plano. Al activarlos, tu teléfono te solicitará la confirmación del sistema.
                      </p>
                    </div>


                    <div className="space-y-2.5">
                      {/* Permiso de Sonido y Alertas */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-100 shrink-0 mt-0.5">
                            <Volume2 className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Permiso de Sonido y Alertas</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Emite un tono audible inmediato al entrar una nueva solicitud de viaje.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSoundEnabled(!soundEnabled)}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            soundEnabled ? "bg-slate-900" : "bg-slate-300"
                          }`}
                          role="switch"
                          aria-checked={soundEnabled}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-900 shadow-md transition duration-200 ease-in-out ${
                              soundEnabled ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Ubicación GPS */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-100 shrink-0 mt-0.5">
                            <Navigation className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Permiso de Ubicación (GPS)</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Rastreo por satélite para despachar pasajeros cercanos y trazar la ruta en calles.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => locationPerm ? setLocationPerm(false) : requestLocationPermission()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            locationPerm ? "bg-slate-900" : "bg-slate-300"
                          }`}
                          role="switch"
                          aria-checked={locationPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-900 shadow-md transition duration-200 ease-in-out ${
                              locationPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Notificaciones Push */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-100 shrink-0 mt-0.5">
                            <Bell className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Permiso de Notificaciones</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Avisos con pantalla bloqueada o cuando la app está minimizada.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => pushPerm ? setPushPerm(false) : requestNotificationPermission()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            pushPerm ? "bg-slate-900" : "bg-slate-300"
                          }`}
                          role="switch"
                          aria-checked={pushPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-900 shadow-md transition duration-200 ease-in-out ${
                              pushPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Cámara y Fotos */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-100 shrink-0 mt-0.5">
                            <Camera className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Permiso de Cámara y Fotos</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Para actualizar tu foto de perfil y adjuntar documentos o reportes.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => cameraPerm ? setCameraPerm(false) : requestCameraPermission()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            cameraPerm ? "bg-slate-900" : "bg-slate-300"
                          }`}
                          role="switch"
                          aria-checked={cameraPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-900 shadow-md transition duration-200 ease-in-out ${
                              cameraPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Micrófono */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-100 shrink-0 mt-0.5">
                            <Mic className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Permiso de Micrófono (Audio)</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Para llamadas de soporte y notas de voz directas con el pasajero.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => micPerm ? setMicPerm(false) : requestMicPermission()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            micPerm ? "bg-slate-900" : "bg-slate-300"
                          }`}
                          role="switch"
                          aria-checked={micPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-900 shadow-md transition duration-200 ease-in-out ${
                              micPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Segundo Plano */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-100 shrink-0 mt-0.5">
                            <BatteryCharging className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Permiso de Segundo Plano</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Evita que el sistema operativo suspenda la app mientras esperas pasajeros.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => backgroundPerm ? setBackgroundPerm(false) : requestBackgroundPermission()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            backgroundPerm ? "bg-emerald-600" : "bg-slate-300"
                          }`}
                          role="switch"
                          aria-checked={backgroundPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-900 shadow-md transition duration-200 ease-in-out ${
                              backgroundPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* VISTA DETALLADA: AYUDA Y SOPORTE */}
                {activeDrawerView === "Ayuda y Soporte" && (
                  <div className="space-y-3">
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                      <p className="text-xs font-bold text-slate-200 leading-relaxed">
                        Si tienes algún problema con una carrera, la aplicación o tu cuenta, comunícate directamente con la central de soporte por WhatsApp.
                      </p>
                      <button
                        type="button"
                        onClick={openSupportWhatsApp}
                        className="tap w-full mt-2 p-3.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl flex items-center justify-center gap-2 font-black text-xs cursor-pointer shadow-sm"
                      >
                        <HelpCircle className="w-4 h-4" />
                        <span>Abrir Chat de Soporte</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* MENÚ PRINCIPAL DEL DRAWER (FOTO Y NOMBRE ARRIBA, OCUPA TODA LA PANTALLA) */
            <div className="flex-1 flex flex-col justify-between">
              <div>
                {/* CABECERA: FOTO Y NOMBRE SUBIDOS ARRIBA */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={profile?.full_name || "Conductor"}
                          className="w-14 h-14 rounded-full object-cover border-2 border-slate-800 shadow-sm"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 font-bold">
                          <User className="w-7 h-7 text-slate-400" />
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="font-extrabold text-base leading-tight text-white">
                        {profile?.full_name || "Conductor Traigo"}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold mt-0.5">
                        <span className="font-mono">{plate || "Sin placa"}</span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5 text-amber-500 font-black">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {profile?.driver_rating ? Number(profile.driver_rating).toFixed(1) : "5.0"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setActiveDrawerView(null);
                    }}
                    className="tap p-2 rounded-full bg-slate-800 hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer shrink-0"
                    aria-label="Cerrar menú"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Resumen rápido de Tarifa Base */}
                <button
                  type="button"
                  onClick={() => setActiveDrawerView("Configuración")}
                  className="tap w-full text-left mt-4 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Tarifa Base de Carrera
                    </span>
                    <p className="text-sm font-black text-white mt-0.5">
                      ${baseFare.toLocaleString("es-CO")}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-300 bg-slate-900 px-2.5 py-1 rounded-xl shadow-xs">
                    Configurar ›
                  </span>
                </button>

                {/* MENÚ DE OPCIONES DEL CONDUCTOR */}
                <nav className="mt-4 space-y-1">
                  {[
                    { icon: Settings, label: "Configuración" },
                    { icon: ShieldCheck, label: "Permisos" },
                    { icon: HelpCircle, label: "Ayuda y Soporte" },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveDrawerView(item.label as DriverDrawerView);
                      }}
                      className="tap w-full flex items-center gap-3.5 rounded-2xl px-3.5 py-3 font-semibold text-slate-100 hover:bg-slate-800 active:bg-slate-800 text-left transition-colors cursor-pointer"
                    >
                      <item.icon className="h-5 w-5 text-emerald-400 shrink-0" />
                      <span className="flex-1 text-sm font-bold">{item.label}</span>
                      <span className="text-xs text-slate-400">›</span>
                    </button>
                  ))}
                </nav>

                {/* ============================================================== */}
                {/* SECCIÓN GREMIOS (DEBAJO DEL MENÚ DE OPCIONES) */}
                {/* ============================================================== */}
                <div className="mt-4 pt-3 border-t border-slate-800">
                  {/* Tarjeta de Gremio compacta */}
                  <div className="p-3 bg-slate-950/70 rounded-2xl border border-slate-800 space-y-2">
                    {/* Header: Icono + Nombre + Badge */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                          <Shield className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-[11px] font-extrabold text-white leading-tight">Motocarros Sincelejo</p>
                          <p className="text-[9px] text-slate-400 font-semibold">Gremio Regional</p>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[9px] font-black uppercase tracking-wide border border-emerald-500/30">
                        Miembro
                      </span>
                    </div>

                    {/* Estadísticas: Miembros · Rating · Ranking en fila compacta */}
                    <div className="flex items-center justify-between bg-slate-900 rounded-xl px-3 py-2 border border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3 h-3 text-slate-400" />
                        <span className="text-xs font-black text-white">24</span>
                        <span className="text-[9px] text-slate-400 font-semibold">miembros</span>
                      </div>
                      <span className="text-slate-200">|</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-emerald-500 fill-emerald-400" />
                        <span className="text-xs font-black text-white">4.8</span>
                      </div>
                      <span className="text-slate-200">|</span>
                      <div className="flex items-center gap-1">
                        <Crown className="w-3 h-3 text-slate-400" />
                        <span className="text-xs font-black text-white">#3</span>
                        <span className="text-[9px] text-slate-400 font-semibold">ranking</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* BOTÓN CERRAR SESIÓN ABAJO DEL DRAWER */}
              <div className="pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="tap w-full py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-rose-500/15 hover:text-rose-400 text-slate-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* ============================================================== */}
        {/* MODAL DE CALIFICACIÓN AL FINALIZAR CARRERA */}
        {/* ============================================================== */}
        {ratingModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm bg-slate-900 rounded-3xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-xl">
                  ✨
                </div>
                <h3 className="text-base font-black text-white">¡Carrera Finalizada!</h3>
                <p className="text-xs text-slate-400 font-medium">
                  Cobro: <strong className="text-emerald-400 font-black">${finishedRide?.amount.toLocaleString("es-CO")}</strong> ({finishedRide?.payment_method})
                </p>
              </div>

              <div className="text-center space-y-1">
                <p className="text-[11px] font-black uppercase text-slate-400">Califica al Pasajero</p>
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setPassengerStars(star)}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= passengerStars ? "fill-amber-400 text-amber-400" : "text-slate-200"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Comentario sobre el viaje (opcional)"
                className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2.5 outline-none font-medium placeholder:text-slate-500"
              />

              <button
                type="button"
                onClick={handleSubmitRating}
                className="tap w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-2xl shadow-soft cursor-pointer transition-colors"
              >
                Completar y continuar
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL: PETICIÓN DE CAMBIO DE VEHÍCULO (PARA REVISIÓN ADMINISTRATIVA) */}
        {/* ============================================================== */}
        {showVehiclePetitionModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-slate-900 rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-2xl bg-slate-800 text-white">
                    <CarFront className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-white leading-tight">
                      Cambio de Vehículo
                    </h4>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Petición para revisión de administración
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVehiclePetitionModal(false)}
                  className="tap p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl text-[11px] text-slate-300 font-medium leading-relaxed">
                <p>
                  Vehículo actual: <strong className="font-mono text-white">{plate || "S/P"}</strong> ({vehicleModel} - {vehicleColor})
                </p>
                <p className="text-[10px] text-slate-400 mt-1">
                  Ingresa los datos del nuevo vehículo. La administración validará la documentación y SOAT antes de habilitarlo.
                </p>
              </div>

              <form onSubmit={handleSendVehiclePetition} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Nueva Placa *
                  </label>
                  <input
                    type="text"
                    required
                    value={petitionNewPlate}
                    onChange={(e) => setPetitionNewPlate(e.target.value.toUpperCase())}
                    placeholder="Ej: ABC-123"
                    className="w-full h-10 px-3 rounded-xl border border-slate-800 font-mono font-bold text-xs uppercase bg-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Nuevo Modelo / Marca *
                  </label>
                  <input
                    type="text"
                    required
                    value={petitionNewModel}
                    onChange={(e) => setPetitionNewModel(e.target.value)}
                    placeholder="Ej: Bajaj RE Torito 2024"
                    className="w-full h-10 px-3 rounded-xl border border-slate-800 font-bold text-xs bg-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Nuevo Color
                  </label>
                  <input
                    type="text"
                    value={petitionNewColor}
                    onChange={(e) => setPetitionNewColor(e.target.value)}
                    placeholder="Ej: Amarillo / Negro"
                    className="w-full h-10 px-3 rounded-xl border border-slate-800 font-bold text-xs bg-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Motivo o Justificación del Cambio
                  </label>
                  <textarea
                    rows={2}
                    value={petitionReason}
                    onChange={(e) => setPetitionReason(e.target.value)}
                    placeholder="Ej: Renovación de vehículo o mantenimiento"
                    className="w-full p-2.5 rounded-xl border border-slate-800 text-xs font-medium bg-slate-900 outline-none focus:border-emerald-500 resize-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowVehiclePetitionModal(false)}
                    className="tap flex-1 h-11 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 font-bold text-xs cursor-pointer transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={petitionSending}
                    className="tap flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-soft cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {petitionSending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Enviar a Revisión</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* BARRA DE NAVEGACIÓN INFERIOR TIPO PÍLDORA (IDÉNTICA A CLIENTES) */}
        {/* ============================================================== */}
        {!drawerOpen && !activeChatRide && !incomingRide && (!isStage1 || !displayRide) && (
          <DriverBottomNavBar
            activeTab={activeTab}
            onTabChange={(tab) => {
              if (tab !== "messages") setActiveChatRide(null);
              if (tab === "messages") setHasUnreadMessages(false);
              setActiveTab(tab);
            }}
            mapBadge={displayRide ? 1 : 0}
            tripsBadge={completedRides.length > 0 ? completedRides.length : ridesCountToday}
            earningsBadge={ridesCountToday > 0 ? ridesCountToday : completedRides.length}
            guildsBadge={3}
            isDarkMode={true}
          />
        )}

      </div>
    </div>
  );
};
