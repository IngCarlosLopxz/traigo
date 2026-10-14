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
  CheckCircle2,
  LogOut,
  Power,
  Compass,
  DollarSign,
  History,
  Settings,
  Star,
  Shield,
  FileText,
  Volume2,
  VolumeX,
  Check,
  Clock,
  HelpCircle,
  Flame,
  Loader2,
} from "lucide-react";

type DriverTab = "map" | "history" | "wallet" | "profile";

export const MotocarroDashboard: React.FC = () => {
  const { user, profile, updateProfile, signOut } = useAuth();
  
  // Tab activo
  const [activeTab, setActiveTab] = useState<DriverTab>("map");

  // Estado de disponibilidad
  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available ?? true);
  const [toggleLoading, setToggleLoading] = useState<boolean>(false);

  // Ubicación del conductor
  const [driverCoords, setDriverCoords] = useState<[number, number]>([-74.8068, 10.9878]); // Barranquilla por defecto o GPS real

  // Viajes
  const [activeRide, setActiveRide] = useState<Order | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Alerta de nueva solicitud emergente tipo Uber/Rappi con temporizador de 15s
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

  // Ajustes del Conductor (Perfil, Vehículo, Documentos)
  const [plate, setPlate] = useState<string>(profile?.vehicle_plate || "");
  const [vehicleModel, setVehicleModel] = useState<string>(profile?.vehicle_model || "Bajaj RE Torito");
  const [vehicleColor, setVehicleColor] = useState<string>(profile?.vehicle_color || "Amarillo / Azul");
  const licenseUploaded = !!profile?.license_doc_url;
  const soatUploaded = !!profile?.soat_doc_url;
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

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
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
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
      console.warn("Audio feedback not available:", e);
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
            // Actualizar ubicación en Supabase de forma periódica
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
        // Carrera activa que tenga asignada el conductor
        const { data: myRide } = await supabase
          .from("orders")
          .select("*")
          .eq("driver_id", user.id)
          .in("status", ["confirmado", "en_sitio", "en_camino"])
          .maybeSingle();

        setActiveRide((myRide as Order) || null);

        // Carreras finalizadas para historial y cálculo de ganancias del día
        const { data: finished } = await supabase
          .from("orders")
          .select("*")
          .eq("driver_id", user.id)
          .eq("status", "finalizado")
          .order("created_at", { ascending: false });

        if (finished) {
          setCompletedRides(finished as Order[]);
          
          // Filtrar las de hoy
          const todayStr = new Date().toISOString().split("T")[0];
          const todayRides = finished.filter((r: Order) => r.created_at.startsWith(todayStr));
          const totalEarn = todayRides.reduce((sum: number, r: Order) => sum + (Number(r.amount) || 0), 0);
          setEarningsToday(totalEarn);
          setRidesCountToday(todayRides.length);
        }
      }

      // Solicitudes disponibles (si está disponible y sin carrera activa)
      const { data: requested } = await supabase
        .from("orders")
        .select("*")
        .eq("order_type", "motocarro")
        .eq("status", "solicitado")
        .order("created_at", { ascending: false });

      const pending = (requested as Order[]) || [];

      // Si hay una nueva solicitud y no tenemos una carrera en curso, saltar tarjeta emergente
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

    // Suscripción en tiempo real a Supabase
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

  // 3. Temporizador de 15s para aceptar solicitud entrante
  useEffect(() => {
    if (incomingRide) {
      countdownTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            setIncomingRide(null); // Se agota el tiempo y pasa la solicitud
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

  // 4. Cambiar disponibilidad (En línea / Desconectado)
  const handleToggleOnline = async () => {
    if (!user) return;
    setToggleLoading(true);
    const nextVal = !isAvailable;
    setIsAvailable(nextVal);
    if (!nextVal) {
      setIncomingRide(null); // Ocultar solicitudes si se desconecta
    }
    try {
      await updateProfile({ is_available: nextVal });
    } catch (e) {
      console.warn("Aviso disponibilidad:", e);
    } finally {
      setToggleLoading(false);
    }
  };

  // 5. Aceptar solicitud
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

  // Rechazar solicitud entrante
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

  // Enviar calificación del usuario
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

  // Guardar perfil y datos de vehículo
  const handleSaveVehicleInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccessMsg(null);
    try {
      await updateProfile({
        vehicle_plate: plate.toUpperCase().trim(),
        vehicle_model: vehicleModel.trim(),
        vehicle_color: vehicleColor.trim(),
      });
      setSaveSuccessMsg("✅ Datos del vehículo actualizados correctamente");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch {
      setSaveSuccessMsg("Error al guardar cambios");
    }
  };

  // MapLibre Container
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const driverMarkerRef = useRef<Marker | null>(null);

  useEffect(() => {
    if (activeTab !== "map" || !mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = new Map({
        container: mapContainerRef.current,
        style: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
        center: driverCoords,
        zoom: 15,
        attributionControl: false,
      });

      map.on("load", () => {
        // Marcador del Conductor (Motocarro)
        const el = document.createElement("div");
        el.className = "w-11 h-11 rounded-full bg-slate-900 border-2 border-white shadow-xl flex items-center justify-center text-white text-lg animate-pulse";
        el.innerHTML = "🛺";
        driverMarkerRef.current = new Marker({ element: el })
          .setLngLat(driverCoords)
          .addTo(map);
      });

      mapRef.current = map;
    } else {
      mapRef.current.resize();
      if (driverMarkerRef.current) {
        driverMarkerRef.current.setLngLat(driverCoords);
      }
    }
  }, [activeTab, driverCoords]);

  return (
    <div className="relative w-full min-h-[100dvh] bg-[#0a0f1d] flex justify-center items-center overflow-x-hidden font-sans select-none text-slate-900">
      <div
        id="app-motocarro-pro"
        className="relative w-full max-w-[430px] min-h-[100dvh] md:min-h-[840px] md:my-6 md:rounded-[40px] bg-slate-50 overflow-hidden flex flex-col justify-between shadow-2xl border border-slate-800/10"
      >
        
        {/* ============================================================== */}
        {/* TOP BAR / CABECERA DEL CONDUCTOR */}
        {/* ============================================================== */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-white shadow-soft font-black text-sm">
                🛺
              </div>
              <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${isAvailable ? "bg-emerald-500" : "bg-slate-400"}`} />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-slate-900">
                  {profile?.full_name || "Conductor Traigo"}
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                  Conductor
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500 font-semibold">
                <span>{profile?.vehicle_plate || "Placa Pendiente"}</span>
                <span>•</span>
                <span className="flex items-center gap-0.5 text-amber-500 font-black">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {profile?.driver_rating ? Number(profile.driver_rating).toFixed(1) : "5.0"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Botón Sonido */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Silenciar alertas" : "Activar sonido"}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            {/* Botón Cerrar Sesión */}
            <button
              onClick={() => signOut()}
              title="Cerrar sesión"
              className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ============================================================== */}
        {/* BANNER DE ESTADO Y GANANCIAS DEL DÍA */}
        {/* ============================================================== */}
        <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-xs z-20">
          {/* Interruptor Grande Conectado / Desconectado */}
          <button
            onClick={handleToggleOnline}
            disabled={toggleLoading}
            className={`tap px-3.5 py-2 rounded-2xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer shadow-soft ${
              isAvailable
                ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                : "bg-slate-900 hover:bg-black text-white"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{isAvailable ? "En Línea (Disponible)" : "Fuera de Servicio"}</span>
          </button>

          {/* Resumen rápido de Ganancias y Carreras */}
          <div className="flex items-center gap-3 text-right">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Hoy</p>
              <p className="text-xs font-black text-slate-900">${earningsToday.toLocaleString("es-CO")}</p>
            </div>
            <div className="pl-2 border-l border-slate-200">
              <p className="text-[10px] uppercase font-bold text-slate-400">Viajes</p>
              <p className="text-xs font-black text-brand-600">{ridesCountToday}</p>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CUERPO PRINCIPAL SEGÚN TAB ACTIVO */}
        {/* ============================================================== */}
        <main className="flex-1 relative overflow-y-auto no-scrollbar">

          {/* TAB 1: MAPA OPERATIVO EN TIEMPO REAL */}
          {activeTab === "map" && (
            <div className="relative w-full h-full min-h-[500px] flex flex-col">
              
              {/* Contenedor del Mapa MapLibre */}
              <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

              {/* Badges Flotantes sobre el Mapa */}
              <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
                {/* Indicador de Zonas de Alta Demanda */}
                <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-float text-[11px] font-extrabold border border-slate-700">
                  <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-bounce" />
                  <span>Alta demanda: Centro y Mercado</span>
                </div>

                {/* Botón recentrar mapa */}
                <button
                  onClick={() => {
                    if (mapRef.current) {
                      mapRef.current.flyTo({ center: driverCoords, zoom: 16 });
                    }
                  }}
                  className="pointer-events-auto p-2.5 rounded-full bg-white shadow-float text-slate-800 hover:bg-slate-50 border border-slate-200 cursor-pointer"
                >
                  <Navigation className="w-4 h-4 text-emerald-600" />
                </button>
              </div>

              {/* ========================================================== */}
              {/* ALERTA DE NUEVO VIAJE ENTRANTE (Pop-up con sonido y timer) */}
              {/* ========================================================== */}
              {incomingRide && !activeRide && (
                <div className="absolute inset-x-3 bottom-3 z-30 animate-in slide-in-from-bottom-5 duration-300">
                  <div className="bg-white border-2 border-emerald-500 rounded-3xl p-4 shadow-2xl relative overflow-hidden">
                    {/* Barra de progreso regresiva */}
                    <div
                      className="absolute top-0 left-0 bottom-0 bg-emerald-50 -z-10 transition-all duration-1000 ease-linear"
                      style={{ width: `${(countdown / 15) * 100}%` }}
                    />

                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[11px] uppercase tracking-wider flex items-center gap-1">
                        <Clock className="w-3 h-3 text-emerald-600 animate-spin" />
                        <span>Nueva Solicitud ({countdown}s)</span>
                      </span>
                      <span className="text-base font-black text-slate-900">
                        ${incomingRide.amount.toLocaleString("es-CO")}
                      </span>
                    </div>

                    <div className="space-y-1.5 my-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs text-slate-700">
                      <div className="flex items-start gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Recogida:</p>
                          <p className="font-extrabold text-slate-900">{incomingRide.pickup_address}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 pt-1 border-t border-slate-200/60">
                        <div className="w-2.5 h-2.5 rounded-full bg-rose-500 mt-1 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Destino:</p>
                          <p className="font-extrabold text-slate-900">{incomingRide.dropoff_address}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[11px] font-bold text-slate-500">
                        <span>Distancia aprox: 2.1 km</span>
                        <span>Pago: {incomingRide.payment_method === "efectivo" ? "💵 Efectivo" : "💳 Digital"}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={handleRejectIncomingRide}
                        className="py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-xs transition-colors cursor-pointer"
                      >
                        Rechazar
                      </button>
                      <button
                        disabled={actionLoading}
                        onClick={() => handleAcceptIncomingRide(incomingRide.id)}
                        className="tap py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-soft transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        <span>Aceptar Viaje</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================== */}
              {/* ETAPAS DEL VIAJE EN CURSO (Navegación tipo Uber) */}
              {/* ========================================================== */}
              {activeRide && (
                <div className="absolute inset-x-3 bottom-3 z-30 animate-in slide-in-from-bottom-5 duration-300">
                  <div className="bg-white border-2 border-slate-900 rounded-3xl p-4 shadow-2xl space-y-3">
                    
                    {/* Header de la etapa */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                        <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          {activeRide.status === "confirmado" && "Etapa 1: En camino por el pasajero"}
                          {activeRide.status === "en_sitio" && "Etapa 2: Esperando al pasajero"}
                          {activeRide.status === "en_camino" && "Etapa 3: En viaje hacia el destino"}
                        </span>
                      </div>
                      <span className="text-sm font-black text-emerald-600">
                        ${activeRide.amount.toLocaleString("es-CO")}
                      </span>
                    </div>

                    {/* Direcciones y Pasajero */}
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                            {activeRide.status === "en_camino" ? "Destino final:" : "Punto de recogida:"}
                          </p>
                          <p className="font-extrabold text-slate-900">
                            {activeRide.status === "en_camino" ? activeRide.dropoff_address : activeRide.pickup_address}
                          </p>
                        </div>
                      </div>

                      {/* Botón Llamar y Chat */}
                      {activeRide.contact_phone && (
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                          <span className="text-slate-600 font-bold">Tel: {activeRide.contact_phone}</span>
                          <a
                            href={`tel:${activeRide.contact_phone}`}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-extrabold text-[11px] flex items-center gap-1.5 cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Llamar al cliente</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Botones de cambio de etapa */}
                    <div className="pt-1">
                      {activeRide.status === "confirmado" && (
                        <button
                          disabled={actionLoading}
                          onClick={() => handleUpdateRideStatus("en_sitio")}
                          className="tap w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer"
                        >
                          <MapPin className="w-4 h-4" />
                          <span>Ya llegué al punto de recogida</span>
                        </button>
                      )}

                      {activeRide.status === "en_sitio" && (
                        <button
                          disabled={actionLoading}
                          onClick={() => handleUpdateRideStatus("en_camino")}
                          className="tap w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer"
                        >
                          <Navigation className="w-4 h-4 text-emerald-400" />
                          <span>Pasajero a bordo (Iniciar carrera)</span>
                        </button>
                      )}

                      {activeRide.status === "en_camino" && (
                        <button
                          disabled={actionLoading}
                          onClick={() => handleUpdateRideStatus("finalizado")}
                          className="tap w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Llegamos al destino (Finalizar y cobrar)</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Si está desconectado, banner informativo */}
              {!isAvailable && (
                <div className="absolute inset-x-4 top-16 z-20 bg-slate-900/90 text-white p-4 rounded-3xl backdrop-blur-md shadow-xl text-center space-y-1">
                  <p className="text-xs font-black">Estás desconectado (Fuera de Servicio)</p>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Activa el botón de arriba para empezar a recibir viajes de pasajeros.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: HISTORIAL DE VIAJES REALIZADOS */}
          {activeTab === "history" && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-600" />
                  <span>Historial de Carreras</span>
                </h3>
                <span className="text-xs font-extrabold text-slate-400">
                  {completedRides.length} completadas
                </span>
              </div>

              {completedRides.length === 0 ? (
                <div className="p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-2">
                  <CarFront className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Aún no tienes viajes completados</p>
                  <p className="text-[11px] text-slate-400">Aquí podrás consultar todas las carreras que realices.</p>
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
                          minute: "2-digit"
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

          {/* TAB 3: BILLETERA Y GANANCIAS */}
          {activeTab === "wallet" && (
            <div className="p-4 space-y-4">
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

              {/* Botón Retirar / Ver Cuentas */}
              <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-2">
                <h4 className="text-xs font-black text-slate-900">Métodos de cobro del conductor</h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  Recibes pagos directamente de los pasajeros en efectivo o transferencias a tu Nequi / Daviplata.
                </p>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Teléfono vinculado para Nequi/Daviplata</span>
                  <span className="font-mono text-emerald-600">{profile?.phone || "Sin registrar"}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PERFIL Y AJUSTES DEL CONDUCTOR */}
          {activeTab === "profile" && (
            <div className="p-4 space-y-4">
              {saveSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{saveSuccessMsg}</span>
                </div>
              )}

              {/* Tarjeta de Información del Conductor */}
              <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3 shadow-xs">
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Datos del Conductor
                </h4>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl font-black text-slate-700">
                    🛺
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{profile?.full_name}</h3>
                    <p className="text-xs text-slate-500 font-semibold">{profile?.phone}</p>
                    <p className="text-[10px] text-emerald-600 font-bold uppercase mt-0.5">Conductor Verificado</p>
                  </div>
                </div>
              </div>

              {/* Datos del Mototaxi */}
              <form onSubmit={handleSaveVehicleInfo} className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3 shadow-xs">
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Vehículo de Trabajo
                </h4>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-400 mb-1">
                    Placa del Motocarro
                  </label>
                  <input
                    type="text"
                    value={plate}
                    onChange={(e) => setPlate(e.target.value.toUpperCase())}
                    placeholder="Ej: UER-482"
                    className="w-full bg-slate-50 border border-slate-200 font-mono font-black text-xs text-slate-900 uppercase px-3 py-2.5 rounded-xl outline-none focus:border-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-400 mb-1">
                    Modelo / Marca
                  </label>
                  <input
                    type="text"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="Ej: Bajaj RE Torito 205"
                    className="w-full bg-slate-50 border border-slate-200 font-bold text-xs text-slate-900 px-3 py-2.5 rounded-xl outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-400 mb-1">
                    Color del Vehículo
                  </label>
                  <input
                    type="text"
                    value={vehicleColor}
                    onChange={(e) => setVehicleColor(e.target.value)}
                    placeholder="Ej: Amarillo con franjas azules"
                    className="w-full bg-slate-50 border border-slate-200 font-bold text-xs text-slate-900 px-3 py-2.5 rounded-xl outline-none focus:border-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  className="tap w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-extrabold text-xs transition-colors cursor-pointer"
                >
                  Guardar Datos del Vehículo
                </button>
              </form>

              {/* Documentos del Conductor */}
              <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3 shadow-xs">
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Documentación Requerida
                </h4>

                <div className="space-y-2">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">Licencia de Conducción</p>
                        <p className="text-[10px] text-slate-400 font-medium">Categoría A2 / C1</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      {licenseUploaded ? "Vigente" : "Pendiente"}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-600" />
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">SOAT del Motocarro</p>
                        <p className="text-[10px] text-slate-400 font-medium">Póliza obligatoria</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      {soatUploaded ? "Vigente" : "Pendiente"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Botón Soporte por WhatsApp */}
              <button
                type="button"
                onClick={openSupportWhatsApp}
                className="tap w-full p-3.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl flex items-center justify-center gap-2 text-emerald-900 font-extrabold text-xs transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-emerald-600" />
                <span>Contactar a Soporte en Línea (WhatsApp)</span>
              </button>
            </div>
          )}

        </main>

        {/* ============================================================== */}
        {/* BOTTOM NAVIGATION BAR EXCLUSIVA DEL CONDUCTOR */}
        {/* ============================================================== */}
        <nav className="sticky bottom-0 z-30 bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-around shadow-lg">
          {[
            { id: "map", label: "Mapa", icon: Compass },
            { id: "history", label: "Mis Viajes", icon: History },
            { id: "wallet", label: "Ganancias", icon: DollarSign },
            { id: "profile", label: "Ajustes", icon: Settings },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as DriverTab)}
                className={`py-1.5 px-3 rounded-2xl flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  active ? "text-slate-900 font-black" : "text-slate-400 font-medium hover:text-slate-600"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "text-emerald-600 stroke-[2.5]" : "stroke-2"}`} />
                <span className="text-[10px]">{tab.label}</span>
              </button>
            );
          })}
        </nav>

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

              {/* Estrellas */}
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

              {/* Comentario */}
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
