import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import type { Order } from "../../types/database.types";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);

import {
  Compass,
  History,
  Settings,
  MapPin,
  Navigation,
  Phone,
  MessageSquare,
  CheckCircle2,
  LogOut,
  DollarSign,
  Star,
  Volume2,
  VolumeX,
  HelpCircle,
  Loader2,
  Camera,
  User,
  ArrowLeft,
  Send,
  CarFront,
  Shield,
  FileText,
} from "lucide-react";

type DriverTab = "map" | "history" | "config";

interface ChatMessage {
  id: string;
  sender: "driver" | "passenger";
  text: string;
  time: string;
}

export const MotocarroDashboard: React.FC = () => {
  const { user, profile, updateProfile, signOut } = useAuth();

  // Tab activo del HUD inferior (Exactamente las 3 selecciones: Mapa, Mis Viajes, Configuración)
  const [activeTab, setActiveTab] = useState<DriverTab>("map");

  // Estado de disponibilidad del conductor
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

  // Alerta de nueva solicitud entrante
  const [incomingRide, setIncomingRide] = useState<Order | null>(null);
  const [countdown, setCountdown] = useState<number>(15);
  const countdownTimerRef = useRef<any>(null);

  // Notificaciones y sonido
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Historial y Ganancias unificadas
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

  // Chat con el Pasajero
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      sender: "passenger",
      text: "¡Hola! Ya estoy esperando afuera en el punto de recogida.",
      time: "Ahora",
    },
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Sincronizar estado cuando se actualiza el perfil
  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
    if (profile?.vehicle_plate) {
      setPlate(profile.vehicle_plate);
    }
  }, [profile]);

  // Mensaje rápido o manual al pasajero
  const handleSendDriverMessage = (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text) return;
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "driver",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setChatMessages((prev) => [...prev, newMsg]);
    setChatInput("");
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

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

  // 4. Cambiar disponibilidad (En línea / Fuera de servicio)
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
        {/* MAPA DE FONDO A PANTALLA COMPLETA                              */}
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
        {/* CABECERA SUPERIOR: PERFIL, GANANCIAS Y BOTÓN DISPONIBLE NEGRO */}
        {/* ============================================================== */}
        <header className="absolute top-0 inset-x-0 z-30 px-3.5 pt-[max(env(safe-area-inset-top),12px)] pb-2 pointer-events-none">
          <div className="flex items-center justify-between gap-2 pointer-events-auto">
            {/* Perfil Conductor Rápido */}
            <div className="flex items-center gap-2.5 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200/90 shadow-float">
              <div
                className="w-8 h-8 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                onClick={() => setActiveTab("config")}
                title="Ir a Configuración"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-slate-500" />
                )}
              </div>
              <div className="text-left pr-1">
                <p className="text-xs font-black text-slate-900 leading-tight truncate max-w-[100px]">
                  {profile?.full_name?.split(" ")[0] || "Conductor"}
                </p>
                <div className="flex items-center gap-1 text-[10px] text-slate-500 font-bold">
                  <span className="font-mono">{plate || "S/P"}</span>
                  <span>•</span>
                  <span className="flex items-center gap-0.5 text-amber-500 font-black">
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                    {profile?.driver_rating ? Number(profile.driver_rating).toFixed(1) : "5.0"}
                  </span>
                </div>
              </div>
            </div>

            {/* Acciones Derecha: Ganancias hoy + Sonido + Botón DISPONIBLE en Negro */}
            <div className="flex items-center gap-1.5">
              {/* Botón Silenciar / Sonido */}
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="tap h-9 w-9 rounded-full bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-float grid place-items-center text-slate-700 hover:text-slate-900 cursor-pointer"
                title={soundEnabled ? "Silenciar alertas" : "Activar sonido de alertas"}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {/* BOTÓN DISPONIBLE / FUERA DE SERVICIO (Elegante color negro como la app principal) */}
              <button
                type="button"
                onClick={handleToggleOnline}
                disabled={toggleLoading}
                className={`tap h-9 px-3.5 rounded-full font-black text-xs flex items-center gap-2 shadow-float border transition-all cursor-pointer ${
                  isAvailable
                    ? "bg-slate-900 hover:bg-black text-white border-slate-800"
                    : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
                }`}
                title={isAvailable ? "En Línea (Toca para desconectar)" : "Fuera de Servicio (Toca para conectar)"}
              >
                {toggleLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                ) : isAvailable ? (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400"></span>
                )}
                <span>{isAvailable ? "Disponible" : "Desconectado"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* ============================================================== */}
        {/* BOTÓN RECENTRAR GPS SOBRE EL MAPA                              */}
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
            className="tap absolute right-3.5 bottom-24 z-20 h-11 w-11 rounded-full bg-white shadow-float text-slate-800 hover:bg-slate-50 border border-slate-200 grid place-items-center cursor-pointer transition-transform active:scale-95"
          >
            <Navigation className="w-5 h-5 text-emerald-600" />
          </button>
        )}

        {/* Banner si el conductor está desconectado */}
        {activeTab === "map" && !isAvailable && (
          <div className="absolute inset-x-4 top-20 z-20 bg-slate-900/95 text-white p-4 rounded-3xl backdrop-blur-md shadow-xl text-center space-y-1 animate-in fade-in">
            <p className="text-xs font-black">Estás Fuera de Servicio</p>
            <p className="text-[11px] text-slate-300 font-medium">
              Toca "Desconectado" en la parte superior para activarte y recibir viajes de motocarro.
            </p>
          </div>
        )}

        {/* ============================================================== */}
        {/* NUEVA SOLICITUD ENTRANTE (Alerta flotante con cuenta regresiva) */}
        {/* ============================================================== */}
        {incomingRide && !activeRide && (
          <div className="absolute inset-x-0 bottom-20 z-30 animate-in slide-in-from-bottom duration-300 px-3">
            <div className="bg-white border-2 border-emerald-500 rounded-3xl p-4 shadow-2xl relative overflow-hidden">
              <div
                className="absolute top-0 left-0 bottom-0 bg-emerald-50/60 -z-10 transition-all duration-1000 ease-linear"
                style={{ width: `${(countdown / 15) * 100}%` }}
              />

              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black uppercase text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  ¡Nueva Carrera Cercana!
                </span>
                <span className="text-xs font-mono font-black text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  {countdown}s
                </span>
              </div>

              <div className="space-y-1.5 my-3">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-900 font-extrabold line-clamp-1">
                    {incomingRide.pickup_address}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Navigation className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600 font-medium line-clamp-1">
                    {incomingRide.dropoff_address}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between py-2 border-y border-slate-100 mb-3">
                <span className="text-xs font-bold text-slate-500">Valor de la carrera:</span>
                <span className="text-lg font-black text-slate-900">
                  ${incomingRide.amount.toLocaleString("es-CO")}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRejectIncomingRide}
                  className="tap py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition-colors cursor-pointer"
                >
                  Rechazar
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAcceptIncomingRide(incomingRide.id)}
                  className="tap py-3 rounded-2xl bg-slate-900 hover:bg-black text-white font-extrabold text-xs shadow-soft flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aceptar Carrera"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* CARRERA ACTIVA EN CURSO (Panel de control del viaje)           */}
        {/* ============================================================== */}
        {activeRide && (
          <div className="absolute inset-x-0 bottom-20 z-30 animate-in slide-in-from-bottom duration-300 px-3">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  {activeRide.status === "confirmado" && "En camino a recoger"}
                  {activeRide.status === "en_sitio" && "Esperando pasajero"}
                  {activeRide.status === "en_camino" && "Viaje en curso al destino"}
                </span>
                <span className="text-base font-black text-slate-900">
                  ${activeRide.amount.toLocaleString("es-CO")}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block">Punto de Recogida:</span>
                    <p className="font-extrabold text-slate-900 line-clamp-1">{activeRide.pickup_address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Navigation className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block">Destino:</span>
                    <p className="font-semibold text-slate-700 line-clamp-1">{activeRide.dropoff_address}</p>
                  </div>
                </div>
              </div>

              {/* Botones de acción: Llamar y Mensaje (CON EL MISMO ESTILO NEGRO DE LA VISTA PRINCIPAL) */}
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <a
                  href={activeRide.contact_phone ? `tel:${activeRide.contact_phone}` : "#"}
                  className="tap py-2.5 px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Llamar</span>
                </a>

                {/* BOTÓN DE MENSAJE CON ESTILO NEGRO DE LA VISTA PRINCIPAL */}
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="tap py-2.5 px-3 rounded-2xl bg-slate-900 hover:bg-black active:scale-98 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-soft transition-all cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Mensaje</span>
                </button>
              </div>

              {/* Botón de cambio de etapa de la carrera */}
              <div className="pt-1">
                {activeRide.status === "confirmado" && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleUpdateRideStatus("en_sitio")}
                    className="tap w-full py-3 rounded-2xl bg-slate-900 hover:bg-black active:scale-98 text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Ya llegué al sitio de recogida</span>
                  </button>
                )}

                {activeRide.status === "en_sitio" && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleUpdateRideStatus("en_camino")}
                    className="tap w-full py-3 rounded-2xl bg-slate-900 hover:bg-black active:scale-98 text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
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
                    className="tap w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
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
        {/* VISTA: MIS VIAJES (Historial + Balance del Día)               */}
        {/* ============================================================== */}
        {activeTab === "history" && (
          <div className="absolute inset-0 z-20 bg-slate-50 overflow-y-auto pt-20 pb-24 p-4 space-y-4 animate-in fade-in duration-200">
            {/* Balance del Día */}
            <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-xl space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Balance de Hoy</span>
                <DollarSign className="w-5 h-5 text-emerald-400" />
              </div>
              <h2 className="text-3xl font-black text-white">
                ${earningsToday.toLocaleString("es-CO")}
              </h2>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Carreras completadas: <strong className="text-white">{ridesCountToday}</strong></span>
                <span>Comisión app: <strong className="text-emerald-400">0% (Lanzamiento)</strong></span>
              </div>
            </div>

            {/* Listado de Carreras */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-600" />
                  <span>Historial de Carreras</span>
                </h3>
                <span className="text-xs font-extrabold text-slate-400">
                  {completedRides.length} viajes
                </span>
              </div>

              {completedRides.length === 0 ? (
                <div className="p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-2 shadow-xs">
                  <CarFront className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Aún no tienes viajes completados</p>
                  <p className="text-[11px] text-slate-400">Aquí podrás consultar todas tus carreras realizadas.</p>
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
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA: CONFIGURACIÓN (Siempre con el HUD abajo visible)        */}
        {/* ============================================================== */}
        {activeTab === "config" && (
          <div className="absolute inset-0 z-20 bg-slate-50 overflow-y-auto pt-20 pb-24 p-4 space-y-4 animate-in fade-in duration-200">
            {saveSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2 shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            {/* PERFIL DEL CONDUCTOR */}
            <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                Perfil del Conductor
              </span>
              <div className="flex items-center gap-3.5">
                <div className="relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Foto de perfil"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200 shadow-sm"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                      <User className="w-8 h-8" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={savingAvatar}
                    className="tap absolute -bottom-1 -right-1 p-1.5 rounded-xl bg-slate-900 text-white shadow-sm cursor-pointer"
                    title="Subir foto de perfil"
                  >
                    {savingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-black text-slate-900 leading-tight">
                    {profile?.full_name || "Conductor Traigo"}
                  </p>
                  <p className="text-xs text-slate-500 font-medium">{profile?.phone || "Sin teléfono"}</p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="text-xs font-extrabold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Cambiar foto
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        className="text-xs font-extrabold text-rose-600 hover:underline cursor-pointer"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* SELECTOR DE TARIFA */}
            <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                    Tarifa Base de Carrera
                  </span>
                  <p className="text-[10px] text-slate-500 font-medium">Valor estándar que ofreces</p>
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
                    className={`tap p-2.5 rounded-2xl text-left border text-xs font-black transition-all cursor-pointer ${
                      baseFare === item.value
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleCustomFareSubmit} className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={customFareInput}
                  onChange={(e) => setCustomFareInput(e.target.value)}
                  placeholder="Otra tarifa ($)"
                  className="flex-1 bg-slate-50 border border-slate-200 font-bold text-xs px-3 py-2.5 rounded-2xl outline-none focus:bg-white"
                />
                <button
                  type="submit"
                  className="tap px-4 py-2.5 bg-slate-900 hover:bg-black text-white font-extrabold text-xs rounded-2xl cursor-pointer transition-colors shadow-soft"
                >
                  Fijar
                </button>
              </form>
            </div>

            {/* DATOS DEL VEHÍCULO */}
            <form onSubmit={handleSaveVehicleInfo} className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                Datos del Vehículo
              </span>
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-1">Placa del Motocarro</label>
                <input
                  type="text"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value.toUpperCase())}
                  placeholder="Placa (ej: UER-482)"
                  className="w-full bg-slate-50 border border-slate-200 font-mono font-black text-xs uppercase px-3 py-2.5 rounded-2xl outline-none focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-1">Modelo / Marca</label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="Modelo (ej: Bajaj RE Torito)"
                  className="w-full bg-slate-50 border border-slate-200 font-bold text-xs px-3 py-2.5 rounded-2xl outline-none focus:bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-1">Color del Vehículo</label>
                <input
                  type="text"
                  value={vehicleColor}
                  onChange={(e) => setVehicleColor(e.target.value)}
                  placeholder="Color (ej: Amarillo / Azul)"
                  className="w-full bg-slate-50 border border-slate-200 font-bold text-xs px-3 py-2.5 rounded-2xl outline-none focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="tap w-full py-3 bg-slate-900 hover:bg-black text-white font-black text-xs rounded-2xl transition-all cursor-pointer shadow-soft"
              >
                Actualizar Vehículo
              </button>
            </form>

            {/* DOCUMENTOS */}
            <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2.5">
              <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                Documentación del Conductor
              </span>
              <div className="space-y-2">
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Licencia de Conducción</p>
                      <p className="text-[10px] text-slate-400 font-medium">Categoría A2 / C1</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                    Verificada
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">SOAT del Motocarro</p>
                      <p className="text-[10px] text-slate-400 font-medium">Póliza obligatoria</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                    Vigente
                  </span>
                </div>
              </div>
            </div>

            {/* SOPORTE WHATSAPP */}
            <button
              type="button"
              onClick={openSupportWhatsApp}
              className="tap w-full p-3.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl flex items-center justify-center gap-2 text-emerald-900 font-extrabold text-xs transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-emerald-600" />
              <span>Contactar a Soporte por WhatsApp</span>
            </button>

            {/* CERRAR SESIÓN */}
            <button
              type="button"
              onClick={() => signOut()}
              className="tap w-full py-3 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-600" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* CHAT EN PANTALLA COMPLETA CON EL PASAJERO                     */}
        {/* ============================================================== */}
        {chatOpen && activeRide && (
          <div className="absolute inset-0 z-50 flex flex-col bg-white text-slate-900 animate-in fade-in duration-200">
            {/* Cabecera del Chat */}
            <div className="px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 border-b border-slate-100 flex items-center justify-between bg-white shadow-xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  className="tap h-10 w-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 grid place-items-center cursor-pointer transition-colors"
                  aria-label="Volver al mapa"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-emerald-500 text-white font-extrabold grid place-items-center text-sm shadow-xs">
                    {activeRide.contact_phone ? "P" : "C"}
                  </div>
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white ring-1 ring-emerald-300"></span>
                </div>
                <div>
                  <h4 className="font-extrabold text-sm leading-tight text-slate-900">
                    Pasajero Traigo
                  </h4>
                  <p className="text-[11px] text-emerald-600 font-bold truncate max-w-[180px]">
                    {activeRide.pickup_address}
                  </p>
                </div>
              </div>

              {activeRide.contact_phone && (
                <a
                  href={`tel:${activeRide.contact_phone}`}
                  className="tap h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 grid place-items-center transition-colors cursor-pointer"
                  title="Llamar al pasajero"
                >
                  <Phone className="h-4 w-4 text-emerald-600" />
                </a>
              )}
            </div>

            {/* Mensajes del Chat */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
              <div className="text-center my-2">
                <span className="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-2xs">
                  Chat seguro de carrera • Traigo
                </span>
              </div>

              {chatMessages.map((msg) => {
                const isDriver = msg.sender === "driver";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isDriver ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-2xs ${
                        isDriver
                          ? "bg-slate-900 text-white rounded-br-xs"
                          : "bg-white text-slate-800 border border-slate-200 rounded-bl-xs"
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                    <span className="text-[9px] text-slate-400 mt-1 px-1 font-bold">
                      {msg.time}
                    </span>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Respuestas Rápidas Predefinidas para Conductor */}
            <div className="px-3 py-2 border-t border-slate-100 bg-white flex gap-1.5 overflow-x-auto no-scrollbar">
              {[
                "¡Ya llegué al punto!",
                "Voy en camino, llego en 2 min",
                "¿Dónde estás exactamente?",
                "Hay tráfico, llego en breve",
              ].map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendDriverMessage(chip)}
                  className="tap shrink-0 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 cursor-pointer transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input para Escribir Mensaje */}
            <div className="p-3 border-t border-slate-100 bg-white flex items-center gap-2 pb-[max(12px,env(safe-area-inset-bottom))]">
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
                  className="flex-1 bg-slate-50 border border-slate-200 text-xs text-slate-900 rounded-2xl px-4 py-2.5 outline-none font-medium placeholder:text-slate-400 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="tap h-10 w-10 rounded-2xl bg-slate-900 hover:bg-black disabled:opacity-40 text-white grid place-items-center shadow-soft cursor-pointer transition-all shrink-0"
                  aria-label="Enviar mensaje"
                >
                  <Send className="h-4 w-4 text-white" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* BOTTOM NAVIGATION BAR (HUD INFERIOR CON LAS 3 SELECCIONES)     */}
        {/* ============================================================== */}
        <nav className="absolute inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-4 py-2 flex items-center justify-around shadow-lg pb-[max(0.6rem,env(safe-area-inset-bottom))]">
          {[
            { id: "map", label: "Mapa", icon: Compass },
            { id: "history", label: "Mis Viajes", icon: History },
            { id: "config", label: "Configuración", icon: Settings },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setChatOpen(false);
                  setActiveTab(tab.id as DriverTab);
                }}
                className={`py-1 px-4 rounded-2xl flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  active
                    ? "text-slate-900 font-black scale-105"
                    : "text-slate-400 font-bold hover:text-slate-600"
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition-all ${
                    active ? "bg-slate-900 text-white shadow-soft" : "text-slate-400"
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                </div>
                <span className="text-[11px] leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ============================================================== */}
        {/* MODAL DE CALIFICACIÓN AL FINALIZAR CARRERA                     */}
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
