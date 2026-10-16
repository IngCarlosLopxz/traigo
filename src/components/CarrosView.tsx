import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CarFront,
  Users,
  Check,
  ArrowRight,
  X,
  CalendarCheck2,
  ShieldCheck,
} from 'lucide-react';

export interface ScheduledCarTrip {
  id: string;
  origin: string;
  destination: string;
  date: string;
  time: string;
  carType?: string;
  vehicleType?: string;
  passengers: number;
  luggage?: number;
  estimatedPrice: number;
  status: 'programado' | 'en_camino' | 'completado';
  createdAt: string;
}

interface CarrosViewProps {
  isDarkMode: boolean;
  onOpenMenu?: () => void;
  showToast: (msg: string) => void;
}

export const CarrosView: React.FC<CarrosViewProps> = React.memo(({
  isDarkMode,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'agendar' | 'mis_viajes'>('agendar');

  // Formulario de reserva
  const [origin, setOrigin] = useState('Tu ubicación actual');
  const [destination, setDestination] = useState('');

  // Fecha por defecto: hoy
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedTime, setSelectedTime] = useState('08:00');
  const [passengers, setPassengers] = useState<number>(1);

  // Historial de viajes agendados guardados en localStorage
  const [scheduledTrips, setScheduledTrips] = useState<ScheduledCarTrip[]>(() => {
    try {
      const saved = localStorage.getItem('traigo_scheduled_trips');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('traigo_scheduled_trips', JSON.stringify(scheduledTrips));
    } catch (e) {
      console.warn('No se pudo guardar viajes agendados:', e);
    }
  }, [scheduledTrips]);

  const money = (n: number) => '$' + n.toLocaleString('es-CO');

  // Tarifa estimada para vehículo público
  const calculateEstimatedPrice = () => {
    const base = 14000;
    const paxAddon = passengers > 2 ? 3000 : 0;
    return base + paxAddon;
  };

  const handleSelectQuickDate = (type: 'hoy' | 'manana') => {
    const d = new Date();
    if (type === 'manana') {
      d.setDate(d.getDate() + 1);
    }
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleBookTrip = () => {
    if (!destination.trim()) {
      showToast('⚠️ Por favor ingresa el destino de tu viaje');
      return;
    }

    const newTrip: ScheduledCarTrip = {
      id: Date.now().toString(),
      origin,
      destination,
      date: selectedDate,
      time: selectedTime,
      vehicleType: 'Vehículo Público',
      passengers,
      estimatedPrice: calculateEstimatedPrice(),
      status: 'programado',
      createdAt: new Date().toLocaleDateString('es-CO'),
    };

    setScheduledTrips((prev) => [newTrip, ...prev]);
    setBookingSuccess(true);
    showToast('🎉 ¡Viaje agendado con éxito! Un conductor te contactará antes de la hora.');

    setTimeout(() => {
      setBookingSuccess(false);
      setActiveTab('mis_viajes');
    }, 1500);
  };

  const handleCancelTrip = (id: string) => {
    setScheduledTrips((prev) => prev.filter((t) => t.id !== id));
    showToast('Viaje cancelado correctamente');
  };

  return (
    <div
      className={`absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-36 pt-[max(env(safe-area-inset-top),16px)] px-4 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* 1. ENCABEZADO MINIMALISTA */}
      <div className="pt-1 pb-3 mb-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-black uppercase tracking-wider mb-1">
          <CarFront className="w-3 h-3" />
          <span>Vehículo Público</span>
        </span>
        <h1 className={`text-lg sm:text-xl font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Agendar Vehículo Público
        </h1>
        <p className="text-xs text-slate-400 font-medium">
          Programa tu viaje con anticipación de forma rápida y segura
        </p>
      </div>

      {/* Pestañas: Agendar / Mis Viajes */}
      <div className="flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl mb-4.5 border border-slate-300/50 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('agendar')}
          className={`tap flex-1 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeTab === 'agendar'
              ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Programar Viaje
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mis_viajes')}
          className={`tap flex-1 py-2 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'mis_viajes'
              ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <span>Mis Viajes</span>
          {scheduledTrips.length > 0 && (
            <span className="px-1.5 py-0.2 bg-emerald-500 text-slate-950 text-[10px] font-black rounded-full">
              {scheduledTrips.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'agendar' ? (
        <div className="space-y-4">
          {/* 2. RUTA DEL VIAJE (ORIGEN Y DESTINO) */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3 className={`text-xs font-black uppercase tracking-wider mb-3 flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <MapPin className="w-3.5 h-3.5 text-emerald-500" />
              <span>Ruta del Viaje</span>
            </h3>

            <div className="space-y-3 relative">
              {/* Línea conectora entre origen y destino */}
              <div className="absolute left-[15px] top-[26px] bottom-[26px] w-0.5 border-l-2 border-dashed border-slate-300 dark:border-slate-700 pointer-events-none" />

              {/* Origen */}
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Punto de partida</label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Tu ubicación de recogida"
                    className={`w-full bg-transparent outline-none text-xs font-bold ${
                      isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* Destino */}
              <div className="flex items-center gap-3 pt-1">
                <div className="w-7 h-7 rounded-full bg-rose-500/15 text-rose-500 grid place-items-center shrink-0">
                  <MapPin className="w-4 h-4 text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Destino</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="¿A dónde vas?"
                    className={`w-full bg-transparent outline-none text-xs font-bold placeholder:font-normal placeholder:text-slate-400 ${
                      isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}
                  />
                </div>
                {destination && (
                  <button
                    type="button"
                    onClick={() => setDestination('')}
                    className="p-1 text-slate-400 hover:text-slate-600"
                    title="Borrar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 3. FECHA Y HORA */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                <span>Fecha y Hora</span>
              </h3>
              <div className="flex gap-1.5">
                {[
                  { id: 'hoy' as const, label: 'Hoy' },
                  { id: 'manana' as const, label: 'Mañana' },
                ].map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleSelectQuickDate(q.id)}
                    className={`tap py-1 px-2.5 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className={`p-2.5 rounded-2xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3 text-emerald-500" />
                  <span>Día</span>
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={`w-full bg-transparent outline-none text-xs font-black ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                />
              </div>

              <div className={`p-2.5 rounded-2xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-emerald-500" />
                  <span>Hora</span>
                </label>
                <input
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className={`w-full bg-transparent outline-none text-xs font-black ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* 4. TIPO DE VEHÍCULO: VEHÍCULO PÚBLICO & PASAJEROS */}
          <div
            className={`p-4 rounded-3xl border shadow-xs ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            {/* Tipo de vehículo fijo y claro */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 mb-3.5">
              <div className="w-10 h-10 rounded-xl bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950 grid place-items-center shrink-0 shadow-sm">
                <CarFront className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className={`text-xs font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    Vehículo Público
                  </h4>
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded-full">
                    <ShieldCheck className="w-2.5 h-2.5" /> Oficial
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                  Transporte público autorizado · Hasta 4 pasajeros
                </p>
              </div>
            </div>

            {/* Selector de Pasajeros */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Cantidad de Pasajeros
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((num) => {
                  const isSel = passengers === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPassengers(num)}
                      className={`tap py-2 rounded-xl text-xs font-black transition-all cursor-pointer border flex flex-col items-center justify-center ${
                        isSel
                          ? isDarkMode
                            ? 'bg-white text-slate-950 border-white shadow-sm'
                            : 'bg-slate-950 text-white border-slate-950 shadow-sm'
                          : isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Users className="w-3 h-3 mb-0.5 opacity-70" />
                      <span>{num} {num === 1 ? 'pax' : 'pax'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. RESUMEN Y BOTÓN AGENDAR (NO FLOTANTE, INTEGRADO AL FLUJO) */}
          <div
            className={`p-4 rounded-3xl border shadow-sm space-y-3 ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Tarifa Estimada
                </span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {money(calculateEstimatedPrice())}
                </span>
              </div>
              <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                <span className="block">{selectedDate} · {selectedTime}</span>
                <span className="text-slate-400 font-normal">Vehículo Público ({passengers} pax)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBookTrip}
              disabled={bookingSuccess}
              className={`tap w-full h-13 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-98 ${
                bookingSuccess
                  ? 'bg-emerald-500 text-slate-950'
                  : isDarkMode
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black'
                  : 'bg-slate-950 hover:bg-black text-white shadow-slate-950/20'
              }`}
            >
              {bookingSuccess ? (
                <>
                  <Check className="w-5 h-5 stroke-[2.5]" />
                  <span>¡Viaje Agendado con Éxito!</span>
                </>
              ) : (
                <>
                  <CalendarCheck2 className="w-5 h-5" />
                  <span>Agendar Viaje</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* VISTA DE MIS VIAJES AGENDADOS */
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Viajes Programados
            </h3>
            <span className="text-[11px] font-bold text-slate-400">{scheduledTrips.length} registrados</span>
          </div>

          {scheduledTrips.length === 0 ? (
            <div
              className={`text-center py-14 px-4 rounded-3xl border ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <CarFront className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-40" />
              <h4 className={`text-sm font-black mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Aún no tienes viajes agendados
              </h4>
              <p className="text-xs text-slate-400 max-w-xs mx-auto mb-4">
                Programa un viaje en vehículo público para la fecha y hora que necesites.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('agendar')}
                className="tap px-5 py-2.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-black cursor-pointer shadow-sm"
              >
                Programar mi primer viaje
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledTrips.map((trip) => (
                <div
                  key={trip.id}
                  className={`p-4 rounded-2xl border shadow-sm space-y-3 ${
                    isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                      <Check className="w-3 h-3" /> {trip.status}
                    </span>
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                      {money(trip.estimatedPrice)}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-black">
                      <span className="text-slate-400 truncate max-w-[120px]">{trip.origin}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className={`truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{trip.destination}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" /> {trip.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {trip.time}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCancelTrip(trip.id)}
                      className="text-rose-500 hover:text-rose-600 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
CarrosView.displayName = 'CarrosView';
