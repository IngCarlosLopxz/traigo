import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import type { Order } from "../../types/database.types";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);

import {
  CarFront,
  MapPin,
  Navigation,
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
} from "lucide-react";

type DriverTab = "map" | "history" | "wallet" | "messages";
type DriverDrawerView =
  | "Configuración"
  | "Sonido de alertas"
  | "Ayuda y Soporte"
  | null;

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
    return [-74.8068, 10.9878];
  });

  // Viajes
  const [activeRide, setActiveRide] = useState<Order | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Alerta de nueva solicitud emergente
  const [incomingRide, setIncomingRide] = useState<Order | null>(null);
  const [countdown, setCountdown] = useState<number>(15);
  const countdownTimerRef = useRef<any>(null);

  // Notificaciones y sonido
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Historial y Ganancias
  const [completedRides, setCompletedRides] = useState<Order[]>([]);
  const [earningsToday, setEarningsToday] = useState<number>(0);
  const [ridesCountToday, setRidesCountToday] = useState<number>(0);

  // Modal de Calificación al finalizar viaje
  const [ratingModalOpen, setRatingModalOpen] = useState<boolean>(false);
  const [finishedRide, setFinishedRide] = useState<Order | null>(null);
  const [passengerStars, setPassengerStars] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>("");

  // Foto de Perfil del Conductor
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>(profile?.avatar_url || "");
  const [savingAvatar, setSavingAvatar] = useState<boolean>(false);

  // Configuración de Tarifa de Carrera
  const [baseFare, setBaseFare] = useState<number>(() => {
    const saved = localStorage.getItem("traigo_motocarro_fare");
    return saved ? Number(saved) : 8000;
  });
  const [customFareInput, setCustomFareInput] = useState<string>("");

  // Ajustes del Conductor (Vehículo)
  const [plate, setPlate] = useState<string>(profile?.vehicle_plate || "");
  const [vehicleModel, setVehicleModel] = useState<string>(profile?.vehicle_model || "Bajaj RE Torito");
  const [vehicleColor, setVehicleColor] = useState<string>(profile?.vehicle_color || "Amarillo / Azul");
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Sincronizar estado cuando se actualiza el perfil
  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
    if (profile?.vehicle_plate) {
      setPlate(profile.vehicle_plate);
    }
  }, [profile]);

  // Soporte WhatsApp
  const openSupportWhatsApp = () => {
    const text = encodeURIComponent(
      `¡Hola Soporte Traigo Conductor! Soy ${profile?.full_name || "Conductor"} (Placa: ${plate || "S/P"}). Necesito asistencia en carretera.`
    );
    window.open(`https://wa.me/573001234567?text=${text}`, "_blank");
  };

  // Reproducir sonido de alerta
  const playAlertBeep = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);

      if ("vibrate" in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    } catch (e) {
      console.warn("Audio feedback no disponible:", e);
    }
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
        const { data: myRide } = await supabase
          .from("orders")
          .select("*")
          .eq("driver_id", user.id)
          .in("status", ["confirmado", "en_sitio", "en_camino"])
          .maybeSingle();

        setActiveRide((myRide as Order) || null);

        const { data: finished } = await supabase
          .from("orders")
          .select("*")
          .eq("driver_id", user.id)
          .eq("status", "finalizado")
          .order("created_at", { ascending: false });

        if (finished) {
          setCompletedRides(finished as Order[]);
          const todayStr = new Date().toISOString().split("T")[0];
          const todayRides = finished.filter((r: Order) => r.created_at.startsWith(todayStr));
          const totalEarn = todayRides.reduce((sum: number, r: Order) => sum + (Number(r.amount) || 0), 0);
          setEarningsToday(totalEarn);
          setRidesCountToday(todayRides.length);
        }
      }

      const { data: requested } = await supabase
        .from("orders")
        .select("*")
        .eq("order_type", "motocarro")
        .eq("status", "solicitado")
        .order("created_at", { ascending: false });

      const pending = (requested as Order[]) || [];

      if (isAvailable && !activeRide && pending.length > 0 && !incomingRide) {
        setIncomingRide(pending[0]);
        setCountdown(15);
        playAlertBeep();
      }
    } catch (err) {
      console.error("Error al cargar datos del conductor:", err);
    }
  };

  useEffect(() => {
    fetchDriverData();

    const channel = supabase
      .channel("motocarro-realtime-driver")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          fetchDriverData();
          if (payload.eventType === "INSERT" && payload.new?.status === "solicitado") {
            playAlertBeep();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isAvailable, activeRide]);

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
  const handleToggleOnline = async () => {
    if (!user) return;
    setToggleLoading(true);
    const nextVal = !isAvailable;
    setIsAvailable(nextVal);
    if (!nextVal) {
      setIncomingRide(null);
    }
    try {
      await updateProfile({ is_available: nextVal });
    } catch (e) {
      console.warn("Aviso disponibilidad:", e);
    } finally {
      setToggleLoading(false);
    }
  };

  // 5. Aceptar / Rechazar solicitud
  const handleAcceptIncomingRide = async (rideId: string) => {
    if (!user) return;
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from("orders")
        .update({
          driver_id: user.id,
          status: "confirmado",
        })
        .eq("id", rideId)
        .eq("status", "solicitado");

      if (error) {
        alert("Lo sentimos, este viaje ya fue tomado por otro conductor.");
      } else {
        setIncomingRide(null);
        await fetchDriverData();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectIncomingRide = () => {
    setIncomingRide(null);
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

      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", activeRide.id);

      if (!error) {
        if (newStatus === "finalizado") {
          setFinishedRide(activeRide);
          setRatingModalOpen(true);
        }
        await fetchDriverData();
      }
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

  // Guardar datos de vehículo
  const handleSaveVehicleInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccessMsg(null);
    try {
      await updateProfile({
        vehicle_plate: plate.toUpperCase().trim(),
        vehicle_model: vehicleModel.trim(),
        vehicle_color: vehicleColor.trim(),
      });
      setSaveSuccessMsg("✅ Datos del vehículo actualizados");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch {
      setSaveSuccessMsg("Error al guardar cambios");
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
        style: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
        center: driverCoords,
        zoom: 15,
        attributionControl: false,
        pitchWithRotate: false,
      });

      map.on("load", () => {
        const el = document.createElement("div");
        el.className =
          "w-11 h-11 rounded-full bg-slate-900 border-2 border-white shadow-xl flex items-center justify-center text-white text-lg animate-pulse select-none cursor-pointer";
        el.innerHTML = "🛺";
        driverMarkerRef.current = new Marker({ element: el })
          .setLngLat(driverCoords)
          .addTo(map);

        map.resize();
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
      driverMarkerRef.current.setLngLat(driverCoords);
    }
  }, [driverCoords]);

  useEffect(() => {
    if (activeTab === "map" && mapRef.current) {
      setTimeout(() => {
        mapRef.current?.resize();
      }, 50);
    }
  }, [activeTab]);

  return (
    <div className="relative w-full h-[100dvh] bg-[#0a0f1d] flex justify-center items-center overflow-hidden font-sans select-none text-slate-900">
      <div
        id="app-motocarro-pro"
        className="relative w-full max-w-[430px] h-full overflow-hidden flex flex-col justify-between shadow-2xl md:my-auto md:h-[840px] md:rounded-[40px] border border-slate-800/10 bg-slate-100"
      >
        {/* ============================================================== */}
        {/* MAPA DE FONDO A PANTALLA COMPLETA */}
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
        {/* TOP BAR / CABECERA TIPO CLIENTE (Menú 3 rayas, Tabs y En Línea arriba) */}
        {/* ============================================================== */}
        <header className="absolute top-0 inset-x-0 z-30 px-3 pt-[max(env(safe-area-inset-top),12px)] pb-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            {/* BOTÓN TRES RAYAS (Igual a la vista principal) */}
            <button
              type="button"
              id="btn-menu"
              onClick={() => {
                setDrawerOpen(true);
                setActiveDrawerView(null);
              }}
              className="tap shrink-0 h-11 w-11 rounded-full shadow-float grid place-items-center bg-white text-slate-800 border border-slate-200/80 cursor-pointer hover:bg-slate-50 transition-colors"
              aria-label="Menú principal"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* SEGMENTED CONTROL TABS (Mapa, Viajes, Ganancias, Mensajes) */}
            <div
              className="relative flex-1 h-11 rounded-full bg-white/95 backdrop-blur-md shadow-float p-1 grid grid-cols-4 border border-slate-200/80"
              role="tablist"
            >
              {/* Pastilla deslizante animada */}
              <div
                className={`absolute top-1 bottom-1 w-[calc(25%-3px)] rounded-full bg-slate-900 shadow-md transition-transform duration-300 ease-out pointer-events-none ${
                  activeTab === "map"
                    ? "translate-x-0 left-1"
                    : activeTab === "history"
                    ? "translate-x-full left-1"
                    : activeTab === "wallet"
                    ? "translate-x-[200%] left-1"
                    : "translate-x-[300%] left-1"
                }`}
              />

              <button
                type="button"
                role="tab"
                onClick={() => setActiveTab("map")}
                className={`relative z-10 flex items-center justify-center text-[11px] font-black rounded-full transition-colors cursor-pointer ${
                  activeTab === "map" ? "text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Mapa
              </button>

              <button
                type="button"
                role="tab"
                onClick={() => setActiveTab("history")}
                className={`relative z-10 flex items-center justify-center text-[11px] font-black rounded-full transition-colors cursor-pointer ${
                  activeTab === "history" ? "text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Viajes
              </button>

              <button
                type="button"
                role="tab"
                onClick={() => setActiveTab("wallet")}
                className={`relative z-10 flex items-center justify-center text-[11px] font-black rounded-full transition-colors cursor-pointer ${
                  activeTab === "wallet" ? "text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Ganancias
              </button>

              <button
                type="button"
                role="tab"
                onClick={() => setActiveTab("messages")}
                className={`relative z-10 flex items-center justify-center text-[11px] font-black rounded-full transition-colors cursor-pointer relative ${
                  activeTab === "messages" ? "text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>Mensajes</span>
                {activeRide?.contact_phone && activeTab !== "messages" && (
                  <span className="absolute top-1 right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                )}
              </button>
            </div>

            {/* BOTÓN EN LÍNEA / DESCONECTADO (Subido directamente arriba) */}
            <button
              type="button"
              onClick={handleToggleOnline}
              disabled={toggleLoading}
              className={`tap shrink-0 h-11 px-3 rounded-full font-black text-xs flex items-center gap-1.5 shadow-float transition-all cursor-pointer ${
                isAvailable
                  ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                  : "bg-slate-900 hover:bg-black text-slate-300"
              }`}
              title={isAvailable ? "En Línea (Disponible)" : "Fuera de Servicio"}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isAvailable ? "bg-white animate-pulse" : "bg-slate-500"
                }`}
              />
              <span>{isAvailable ? "En Línea" : "Off"}</span>
            </button>
          </div>
        </header>

        {/* ============================================================== */}
        {/* BOTÓN RECENTRAR GPS SOBRE EL MAPA */}
        {/* ============================================================== */}
        {activeTab === "map" && (
          <button
            type="button"
            onClick={() => {
              if (mapRef.current) {
                mapRef.current.flyTo({ center: driverCoords, zoom: 16 });
              }
            }}
            title="Centrar en mi ubicación"
            className="tap absolute right-3.5 bottom-6 z-20 h-11 w-11 rounded-full bg-white shadow-float text-slate-800 hover:bg-slate-50 border border-slate-200 grid place-items-center cursor-pointer transition-transform active:scale-95"
          >
            <Navigation className="w-5 h-5 text-emerald-600" />
          </button>
        )}

        {/* Banner si el conductor está desconectado */}
        {activeTab === "map" && !isAvailable && (
          <div className="absolute inset-x-4 top-20 z-20 bg-slate-900/90 text-white p-4 rounded-3xl backdrop-blur-md shadow-xl text-center space-y-1 animate-in fade-in">
            <p className="text-xs font-black">Estás desconectado (Fuera de Servicio)</p>
            <p className="text-[11px] text-slate-400 font-medium">
              Toca "Off" en la parte superior derecha para conectarte y recibir pasajeros.
            </p>
          </div>
        )}

        {/* ============================================================== */}
        {/* NUEVA SOLICITUD ENTRANTE (Pegadito abajo como la vista principal) */}
        {/* ============================================================== */}
        {incomingRide && !activeRide && (
          <div className="absolute inset-x-0 bottom-0 z-40 animate-in slide-in-from-bottom duration-300">
            <div className="bg-white border-t-2 border-emerald-500 rounded-t-[32px] p-5 shadow-[0_-12px_40px_rgba(0,0,0,0.25)] relative overflow-hidden pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="w-12 h-1.5 rounded-full bg-slate-300 mx-auto mb-3" />

              <div
                className="absolute top-0 left-0 bottom-0 bg-emerald-50/60 -z-10 transition-all duration-1000 ease-linear"
                style={{ width: `${(countdown / 15) * 100}%` }}
              />

              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                  <span>Nueva Solicitud ({countdown}s)</span>
                </span>
                <span className="text-xl font-black text-slate-900">
                  ${incomingRide.amount.toLocaleString("es-CO")}
                </span>
              </div>

              <div className="space-y-2 my-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-700">
                <div className="flex items-start gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0 ring-4 ring-emerald-100" />
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Recogida:</p>
                    <p className="font-extrabold text-slate-900 text-[13px]">{incomingRide.pickup_address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200/80">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 mt-1 shrink-0 ring-4 ring-rose-100" />
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Destino:</p>
                    <p className="font-extrabold text-slate-900 text-[13px]">{incomingRide.dropoff_address}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-[11px] font-bold text-slate-500">
                  <span>Distancia aprox: 2.1 km</span>
                  <span>Pago: {incomingRide.payment_method === "efectivo" ? "💵 Efectivo" : "💳 Transferencia"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleRejectIncomingRide}
                  className="py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-extrabold text-xs transition-colors cursor-pointer"
                >
                  Rechazar
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAcceptIncomingRide(incomingRide.id)}
                  className="tap py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-black text-xs shadow-soft transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[3]" />}
                  <span>Aceptar Viaje</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ETAPAS DEL VIAJE EN CURSO (Cuadrito de teléfono y cuadrito de mensaje GRIS) */}
        {/* ============================================================== */}
        {activeRide && (
          <div className="absolute inset-x-0 bottom-0 z-40 animate-in slide-in-from-bottom duration-300">
            <div className="bg-white border-t border-slate-200 rounded-t-[32px] p-5 shadow-[0_-12px_40px_rgba(0,0,0,0.25)] space-y-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="w-12 h-1.5 rounded-full bg-slate-300 mx-auto mb-2" />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    {activeRide.status === "confirmado" && "Etapa 1: En camino por el pasajero"}
                    {activeRide.status === "en_sitio" && "Etapa 2: Esperando al pasajero"}
                    {activeRide.status === "en_camino" && "Etapa 3: En viaje hacia el destino"}
                  </span>
                </div>
                <span className="text-base font-black text-emerald-600">
                  ${activeRide.amount.toLocaleString("es-CO")}
                </span>
              </div>

              {/* Direcciones y pasajero */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">
                      {activeRide.status === "en_camino" ? "Destino final:" : "Punto de recogida:"}
                    </p>
                    <p className="font-extrabold text-slate-900 text-xs">
                      {activeRide.status === "en_camino" ? activeRide.dropoff_address : activeRide.pickup_address}
                    </p>
                  </div>
                </div>

                {/* Pasajero con cuadritos: teléfono y mensaje GRISECITO (no verde) */}
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 font-black text-xs flex items-center justify-center">
                      👤
                    </div>
                    <div>
                      <p className="text-[11px] font-black text-slate-900">Pasajero</p>
                      <p className="text-[10px] text-slate-500 font-semibold">{activeRide.contact_phone || "Cliente Traigo"}</p>
                    </div>
                  </div>

                  {activeRide.contact_phone && (
                    <div className="flex items-center gap-2">
                      {/* Cuadrito de Teléfono (Grisecito) */}
                      <a
                        href={`tel:${activeRide.contact_phone}`}
                        className="tap h-10 w-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/90 shadow-xs flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                        title="Llamar al pasajero"
                      >
                        <Phone className="w-4 h-4 text-slate-700" />
                      </a>

                      {/* Cuadrito de Mensaje (Grisecito, NO verde) */}
                      <a
                        href={`https://wa.me/57${activeRide.contact_phone.replace(/\D/g, "")}?text=${encodeURIComponent("¡Hola! Soy tu conductor de Traigo en motocarro. Ya voy en camino.")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tap h-10 w-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/90 shadow-xs flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                        title="Enviar mensaje al pasajero"
                      >
                        <MessageCircle className="w-4.5 h-4.5 text-slate-700 stroke-[2.2]" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Botones de cambio de etapa (EL BOTÓN DE YA LLEGUÉ EN NEGRO) */}
              <div className="pt-1">
                {activeRide.status === "confirmado" && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleUpdateRideStatus("en_sitio")}
                    className="tap w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-black active:scale-[0.98] text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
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
                    className="tap w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-black active:scale-[0.98] text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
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
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA SUPERIOR: MIS VIAJES (Historial) */}
        {/* ============================================================== */}
        {activeTab === "history" && (
          <div className="absolute inset-0 z-20 bg-slate-50 overflow-y-auto pt-20 pb-6 p-4 space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <History className="w-4 h-4 text-emerald-600" />
                <span>Historial de Carreras</span>
              </h3>
              <span className="text-xs font-extrabold text-slate-400">
                {completedRides.length} carreras
              </span>
            </div>

            {completedRides.length === 0 ? (
              <div className="p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-2 shadow-xs">
                <CarFront className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Aún no tienes viajes completados</p>
                <p className="text-[11px] text-slate-400">Aquí podrás consultar todas tus carreras.</p>
              </div>
            ) : (
              completedRides.map((ride) => (
                <div key={ride.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">
                      {new Date(ride.created_at).toLocaleDateString("es-CO", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="text-xs font-black text-emerald-600">
                      +${ride.amount.toLocaleString("es-CO")}
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <p className="text-slate-800 font-medium truncate">
                      <strong className="text-slate-500 font-bold">Desde:</strong> {ride.pickup_address}
                    </p>
                    <p className="text-slate-800 font-medium truncate">
                      <strong className="text-slate-500 font-bold">Hasta:</strong> {ride.dropoff_address}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Pago: {ride.payment_method === "efectivo" ? "Efectivo" : "Transferencia"}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-extrabold text-[10px]">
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
          <div className="absolute inset-0 z-20 bg-slate-50 overflow-y-auto pt-20 pb-6 p-4 space-y-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-xl space-y-3 relative overflow-hidden">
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

            <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-2 shadow-xs">
              <h4 className="text-xs font-black text-slate-900">Métodos de cobro del mototaxi</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Recibes pagos directamente de los pasajeros en efectivo o transferencias directas a tu Nequi / Daviplata.
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-800">
                <span>Teléfono para transferencias:</span>
                <span className="font-mono text-emerald-600">{profile?.phone || "Sin registrar"}</span>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA SUPERIOR: MENSAJES Y LLAMADAS (Estilo WhatsApp) */}
        {/* ============================================================== */}
        {activeTab === "messages" && (
          <div className="absolute inset-0 z-20 bg-slate-100 overflow-y-auto pt-20 pb-6 p-4 space-y-3.5 animate-in fade-in duration-200">
            {/* Header del centro de mensajes */}
            <div className="flex items-center justify-between px-1">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-emerald-600" />
                  <span>Chats y Pasajeros</span>
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Comunícate por WhatsApp o llamada con tus pasajeros
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                {activeRide ? "1 activo" : "En línea"}
              </span>
            </div>

            {/* Pasajero en curso (chat destacado superior estilo WhatsApp) */}
            {activeRide ? (
              <div className="bg-white rounded-3xl p-4 shadow-sm border-2 border-emerald-500/80 space-y-3 relative overflow-hidden">
                <div className="absolute top-0 right-0 px-3 py-1 bg-emerald-500 text-white text-[10px] font-black rounded-bl-2xl">
                  VIAJE ACTIVO
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-13 h-13 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xl shadow-xs">
                      👤
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
                  </div>

                  <div className="flex-1 min-w-0 pr-12">
                    <h4 className="text-sm font-black text-slate-900 truncate">
                      Pasajero en carrera
                    </h4>
                    <p className="text-xs text-slate-500 font-mono font-semibold">
                      {activeRide.contact_phone || "Número no visible"}
                    </p>
                    <p className="text-[11px] text-emerald-600 font-bold truncate">
                      {activeRide.pickup_address}
                    </p>
                  </div>
                </div>

                {/* Mensaje sugerido */}
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 text-xs text-slate-700 flex items-start gap-2">
                  <span className="text-slate-400">💬</span>
                  <div className="flex-1">
                    <p className="italic text-[11px] text-slate-600">
                      "¡Hola! Ya voy en camino en el motocarro hacia el punto de recogida."
                    </p>
                    <span className="text-[10px] text-slate-400 font-semibold block text-right mt-1">
                      Mensaje rápido de WhatsApp
                    </span>
                  </div>
                </div>

                {/* Acciones de WhatsApp y Llamada */}
                {activeRide.contact_phone && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`tel:${activeRide.contact_phone}`}
                      className="tap py-3 px-3 rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft transition-all"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Llamar</span>
                    </a>
                    <a
                      href={`https://wa.me/57${activeRide.contact_phone.replace(/\D/g, "")}?text=${encodeURIComponent("¡Hola! Soy tu conductor de Traigo en motocarro. Ya voy en camino a recogerte.")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tap py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft transition-all"
                    >
                      <MessageCircle className="w-4.5 h-4.5 stroke-[2.2]" />
                      <span>Abrir Chat</span>
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-4 text-center border border-slate-200/80 space-y-1 shadow-xs">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-500">
                  <MessageCircle className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-xs font-black text-slate-800">No hay pasajero activo en este momento</p>
                <p className="text-[11px] text-slate-400 font-medium">
                  Al aceptar un viaje se activará el chat prioritario aquí.
                </p>
              </div>
            )}

            {/* Listado de Últimos Chats y Llamadas con Pasajeros (Estilo WhatsApp) */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Últimos Chats y Llamadas
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  {completedRides.length} contactos
                </span>
              </div>

              {completedRides.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-600">No tienes conversaciones previas</p>
                  <p className="text-[11px] text-slate-400">
                    Tus viajes completados aparecerán aquí con acceso a chat y llamada directa.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {completedRides.slice(0, 15).map((ride) => (
                    <div
                      key={ride.id}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors rounded-xl px-1"
                    >
                      {/* Avatar tipo WhatsApp */}
                      <div className="relative shrink-0">
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-base border border-slate-200/60">
                          👤
                        </div>
                      </div>

                      {/* Info del chat */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-black text-slate-900 truncate">
                            {ride.dropoff_address || "Pasajero Traigo"}
                          </p>
                          <span className="text-[10px] font-bold text-slate-400 shrink-0">
                            {new Date(ride.created_at).toLocaleTimeString("es-CO", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate font-medium">
                          Desde: {ride.pickup_address}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] font-bold text-emerald-600">
                            ${ride.amount.toLocaleString("es-CO")}
                          </span>
                          <span className="text-[10px] text-slate-400">•</span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {ride.contact_phone || "Sin tel"}
                          </span>
                        </div>
                      </div>

                      {/* Cuadritos de contacto rápido */}
                      {ride.contact_phone && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={`tel:${ride.contact_phone}`}
                            className="tap w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 grid place-items-center transition-colors"
                            title="Llamar"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-700" />
                          </a>
                          <a
                            href={`https://wa.me/57${ride.contact_phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tap w-9 h-9 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 text-slate-700 border border-slate-200/80 grid place-items-center transition-colors"
                            title="WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4 stroke-[2.2]" />
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* DRAWER A PANTALLA COMPLETA (Igual que en la vista principal) */}
        {/* ============================================================== */}
        <aside
          id="driver-drawer"
          className={`absolute inset-0 w-full h-full z-[60] transition-transform duration-300 ease-out flex flex-col p-5 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar bg-white text-slate-900 ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {activeDrawerView ? (
            /* SUB-VISTA DETALLADA DENTRO DEL DRAWER */
            <div className="flex-1 flex flex-col animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveDrawerView(null)}
                  className="tap flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Volver</span>
                </button>
                <h4 className="font-extrabold text-sm text-slate-900">{activeDrawerView}</h4>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className="tap p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-4 no-scrollbar">
                {saveSuccessMsg && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{saveSuccessMsg}</span>
                  </div>
                )}

                {/* VISTA DETALLADA: CONFIGURACIÓN */}
                {activeDrawerView === "Configuración" && (
                  <div className="space-y-4">
                    {/* Foto de perfil */}
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                      <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                        Foto de Perfil del Conductor
                      </span>
                      <div className="flex items-center gap-3.5">
                        <div className="relative">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt="Foto de perfil"
                              className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-500">
                              <User className="w-8 h-8" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => avatarInputRef.current?.click()}
                            disabled={savingAvatar}
                            className="absolute -bottom-1 -right-1 p-1.5 rounded-xl bg-slate-900 text-white shadow-sm cursor-pointer"
                          >
                            {savingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-black text-slate-900">{profile?.full_name}</p>
                          <p className="text-[11px] text-slate-500">{profile?.phone}</p>
                          <div className="flex items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => avatarInputRef.current?.click()}
                              className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                            >
                              Cambiar foto
                            </button>
                            {avatarUrl && (
                              <button
                                type="button"
                                onClick={handleRemoveAvatar}
                                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Selector de Tarifa */}
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                            Tarifa de Carrera
                          </span>
                          <p className="text-[10px] text-slate-500 font-medium">Fija el valor base para tus viajes</p>
                        </div>
                        <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800">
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
                                ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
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
                          className="flex-1 bg-white border border-slate-200 font-bold text-xs px-2.5 py-2 rounded-xl outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-2 bg-slate-900 text-white font-extrabold text-xs rounded-xl cursor-pointer"
                        >
                          Fijar
                        </button>
                      </form>
                    </div>

                    {/* Datos del Vehículo */}
                    <form onSubmit={handleSaveVehicleInfo} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
                      <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                        Datos del Vehículo
                      </span>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 mb-0.5 block">Placa</label>
                        <input
                          type="text"
                          value={plate}
                          onChange={(e) => setPlate(e.target.value.toUpperCase())}
                          placeholder="Placa (ej: UER-482)"
                          className="w-full bg-white border border-slate-200 font-mono font-bold text-xs uppercase px-2.5 py-2 rounded-xl outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 mb-0.5 block">Modelo / Marca</label>
                        <input
                          type="text"
                          value={vehicleModel}
                          onChange={(e) => setVehicleModel(e.target.value)}
                          placeholder="Modelo (ej: Bajaj RE Torito)"
                          className="w-full bg-white border border-slate-200 font-bold text-xs px-2.5 py-2 rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 mb-0.5 block">Color</label>
                        <input
                          type="text"
                          value={vehicleColor}
                          onChange={(e) => setVehicleColor(e.target.value)}
                          placeholder="Color (ej: Amarillo / Azul)"
                          className="w-full bg-white border border-slate-200 font-bold text-xs px-2.5 py-2 rounded-xl outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-extrabold text-xs rounded-xl transition-colors cursor-pointer mt-1"
                      >
                        Actualizar Vehículo
                      </button>
                    </form>
                  </div>
                )}

                {/* VISTA DETALLADA: SONIDO DE ALERTAS */}
                {activeDrawerView === "Sonido de alertas" && (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-black text-slate-900">Alerta Sonora</p>
                        <p className="text-[11px] text-slate-500 font-medium">
                          {soundEnabled ? "Emitir sonido cuando entre una carrera" : "Silenciar sonido"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer ${
                          soundEnabled ? "bg-emerald-500 text-white" : "bg-slate-300 text-slate-700"
                        }`}
                      >
                        {soundEnabled ? "Activado" : "Silencio"}
                      </button>
                    </div>
                  </div>
                )}

                {/* VISTA DETALLADA: AYUDA Y SOPORTE */}
                {activeDrawerView === "Ayuda y Soporte" && (
                  <div className="space-y-3">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                      <p className="text-xs font-bold text-slate-700 leading-relaxed">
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
                {/* CABECERA: FOTO Y NOMBRE SUBIDOS ARRIBA (SIN LOGO DE PANEL CONDUCTOR) */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className="relative group cursor-pointer"
                      onClick={() => avatarInputRef.current?.click()}
                      title="Cambiar foto de perfil"
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={profile?.full_name || "Conductor"}
                          className="w-14 h-14 rounded-full object-cover border-2 border-slate-200 shadow-sm"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-bold">
                          <User className="w-7 h-7 text-slate-400" />
                        </div>
                      )}
                      <div className="absolute -bottom-0.5 -right-0.5 p-1 rounded-full bg-slate-900 text-white shadow-xs">
                        <Camera className="w-3 h-3" />
                      </div>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-base leading-tight text-slate-900">
                        {profile?.full_name || "Conductor Traigo"}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mt-0.5">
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
                    className="tap p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0"
                    aria-label="Cerrar menú"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Resumen rápido de Tarifa Base */}
                <button
                  type="button"
                  onClick={() => setActiveDrawerView("Configuración")}
                  className="tap w-full text-left mt-4 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 hover:bg-emerald-100/60 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      Tarifa Base de Carrera
                    </span>
                    <p className="text-sm font-black text-slate-900 mt-0.5">
                      ${baseFare.toLocaleString("es-CO")}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-white px-2.5 py-1 rounded-xl shadow-xs">
                    Configurar ›
                  </span>
                </button>

                {/* MENÚ DE OPCIONES DEL CONDUCTOR */}
                <nav className="mt-4 space-y-1">
                  {[
                    { icon: Settings, label: "Configuración" },
                    { icon: Volume2, label: "Sonido de alertas" },
                    { icon: HelpCircle, label: "Ayuda y Soporte" },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveDrawerView(item.label as DriverDrawerView);
                      }}
                      className="tap w-full flex items-center gap-3.5 rounded-2xl px-3.5 py-3 font-semibold text-slate-800 hover:bg-slate-100 active:bg-slate-200 text-left transition-colors cursor-pointer"
                    >
                      <item.icon className="h-5 w-5 text-emerald-600 shrink-0" />
                      <span className="flex-1 text-sm font-bold">{item.label}</span>
                      <span className="text-xs text-slate-400">›</span>
                    </button>
                  ))}
                </nav>
              </div>

              {/* BOTÓN CERRAR SESIÓN ABAJO DEL DRAWER */}
              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="tap w-full py-3.5 px-4 rounded-2xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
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
            <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-xl">
                  ✨
                </div>
                <h3 className="text-base font-black text-slate-900">¡Carrera Finalizada!</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Cobro: <strong className="text-emerald-600 font-black">${finishedRide?.amount.toLocaleString("es-CO")}</strong> ({finishedRide?.payment_method})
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
                className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2.5 outline-none font-medium placeholder:text-slate-400"
              />

              <button
                type="button"
                onClick={handleSubmitRating}
                className="tap w-full py-3 bg-slate-900 hover:bg-black text-white font-extrabold text-xs rounded-2xl shadow-soft cursor-pointer transition-colors"
              >
                Completar y continuar
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
