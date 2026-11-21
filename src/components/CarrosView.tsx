import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CarFront,
  Check,
  ArrowRight,
  X,
  CalendarCheck2,
  ShieldCheck,
  AlertCircle,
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

// Categorías de destinos frecuentes organizados por tipo de lugar
const DESTINATION_OPTIONS = [
  {
    group: 'Terminales & Aeropuertos',
    places: [
      'Terminal de Transportes de Sincelejo',
      'Aeropuerto Las Brujas (Corozal)',
      'Aeropuerto Los Garzones (Montería)',
    ],
  },
  {
    group: 'Centros Comerciales & Ocio',
    places: [
      'Centro Comercial Viva Sincelejo',
      'Parque Comercial Guacarí',
      'Centro Comercial San Francisco',
      'Plaza de Majagual (Centro)',
      'Mercado Público de Sincelejo',
    ],
  },
  {
    group: 'Hospitales & Salud',
    places: [
      'Hospital Universitario de Sincelejo',
      'Clínica Salud Social',
      'Clínica Santa María',
      'Clínica Las Peñitas',
      'Clínica Reina Sofía',
    ],
  },
  {
    group: 'Universidades & Educación',
    places: [
      'Universidad de Sucre (Puerta Roja)',
      'CECAR (Carretera a Corozal)',
      'SENA Regional Sucre',
      'CUN Sincelejo',
    ],
  },
  {
    group: 'Playas & Municipios Cercanos',
    places: [
      'Santiago de Tolú (Playas)',
      'Coveñas (Sector Playas)',
      'Corozal (Parque Principal)',
      'Sampués (Artesanías)',
      'Morroa',
    ],
  },
];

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
  const [isCustomDestination, setIsCustomDestination] = useState(false);
  const [destinationError, setDestinationError] = useState(false);
  const destinationSelectRef = useRef<HTMLSelectElement | null>(null);
  const destinationInputRef = useRef<HTMLInputElement | null>(null);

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
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setIsInitialLoading(false), 180);
    return () => window.clearTimeout(t);
  }, []);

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
      setDestinationError(true);
      if (isCustomDestination) {
        destinationInputRef.current?.focus();
      } else {
        destinationSelectRef.current?.focus();
      }
      showToast('⚠️ Selecciona o escribe el destino de tu viaje.');
      return;
    }
    setDestinationError(false);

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
      <div className="pb-2 mb-1">
        <h1 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Agendar Vehículo Público
        </h1>
        <p className="text-[11px] text-slate-400 font-medium">
          Programa tu viaje con anticipación de forma rápida y segura
        </p>
      </div>

      {isInitialLoading ? (
        <div className="space-y-3.5 animate-pulse" aria-busy="true" aria-label="Cargando carros">
          <div className={`h-10 w-full rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200/80'}`} />
          <div className={`p-4 rounded-3xl border space-y-3 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'}`}>
            <div className={`h-11 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
            <div className={`h-11 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
            <div className="grid grid-cols-2 gap-2.5">
              <div className={`h-11 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
              <div className={`h-11 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
            </div>
            <div className={`h-12 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200/80'}`} />
          </div>
        </div>
      ) : (
        <>

      {/* Pestañas: Agendar / Mis Viajes */}
      <div className="flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl mb-3 border border-slate-300/50 dark:border-slate-800">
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
        <div className="space-y-2.5">
          {/* 2. RUTA DEL VIAJE (ORIGEN Y DESTINO COMPACTO) */}
          <div
            className={`p-3 rounded-2xl border shadow-xs transition-all ${
              destinationError
                ? 'border-rose-500 ring-2 ring-rose-500/15 ' + (isDarkMode ? 'bg-slate-900' : 'bg-white')
                : isDarkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="space-y-2 relative">
              {/* Línea conectora entre origen y destino */}
              <div className="absolute left-[13px] top-[24px] bottom-[24px] w-0.5 border-l-2 border-dashed border-slate-300 dark:border-slate-700 pointer-events-none" />

              {/* Origen */}
              <div className="flex items-center gap-2.5">
                <div className="w-6.5 h-6.5 rounded-full bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 ring-3 ring-emerald-500/20" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block leading-none mb-0.5">Punto de partida</label>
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

              {/* Destino con selector de tipo de lugar / lugares frecuentes */}
              <div className="flex items-start gap-2.5 pt-1">
                <div className="w-6.5 h-6.5 rounded-full bg-rose-500/15 text-rose-500 grid place-items-center shrink-0 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block leading-none">
                      Destino
                    </label>
                    {destination && (
                      <button
                        type="button"
                        onClick={() => {
                          setDestination('');
                          setIsCustomDestination(false);
                        }}
                        className="text-[10px] font-bold text-rose-500 hover:underline flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> Limpiar
                      </button>
                    )}
                  </div>

                  <select
                    ref={destinationSelectRef}
                    value={
                      isCustomDestination
                        ? '__custom__'
                        : destination || ''
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setIsCustomDestination(true);
                        setDestination('');
                      } else {
                        setIsCustomDestination(false);
                        setDestination(val);
                        setDestinationError(false);
                      }
                    }}
                    className={`w-full bg-transparent outline-none text-xs font-bold py-0.5 border-b border-dashed border-slate-200 dark:border-slate-800 cursor-pointer ${
                      isDarkMode
                        ? 'text-white [&>option]:bg-slate-900 [&>optgroup]:bg-slate-900'
                        : 'text-slate-900 [&>option]:bg-white [&>optgroup]:bg-white'
                    }`}
                  >
                    <option value="" disabled>
                      Selecciona un destino…
                    </option>
                    {DESTINATION_OPTIONS.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.places.map((place) => (
                          <option key={place} value={place}>
                            {place}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="__custom__">
                      ✏️ Escribir otro destino / dirección…
                    </option>
                  </select>

                  {/* Input de texto para personalizar o escribir dirección libre */}
                  {isCustomDestination && (
                    <input
                      ref={destinationInputRef}
                      type="text"
                      autoFocus
                      value={destination}
                      onChange={(e) => {
                        setDestination(e.target.value);
                        if (destinationError && e.target.value.trim()) {
                          setDestinationError(false);
                        }
                      }}
                      placeholder="Escribe el barrio, calle o lugar exacto…"
                      className={`w-full bg-transparent outline-none text-xs font-bold pt-1.5 placeholder:font-normal placeholder:text-slate-400 ${
                        isDarkMode ? 'text-white' : 'text-slate-900'
                      }`}
                    />
                  )}

                  {destinationError && (
                    <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-rose-500">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Elige o escribe un destino para agendar.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. FECHA Y HORA (DIV DELGADITO MÁS PEQUEÑO Y COMPACTO) */}
          <div
            className={`px-3.5 py-2 rounded-2xl border shadow-2xs flex items-center justify-between gap-2.5 transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            {/* Fecha */}
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block leading-none mb-0.5">
                  Fecha
                </span>
                <input
                  type="date"
                  min={todayStr}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={`w-full bg-transparent outline-none text-xs font-black p-0 leading-none ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

            {/* Hora */}
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block leading-none mb-0.5">
                  Hora
                </span>
                <input
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className={`w-full bg-transparent outline-none text-xs font-black p-0 leading-none ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                />
              </div>
            </div>

            {/* Accesos rápidos Hoy / Mañana */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectQuickDate('hoy')}
                className={`tap px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-colors ${
                  selectedDate === todayStr
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : isDarkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => handleSelectQuickDate('manana')}
                className={`tap px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-colors ${
                  selectedDate !== todayStr
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : isDarkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Mañana
              </button>
            </div>
          </div>

          {/* 4. VEHÍCULO, PASAJEROS, TARIFA ESTIMADA Y BOTÓN AGENDAR (CONSOLIDADO EN UN MISMO DIV COMPACTO) */}
          <div
            className={`p-3 rounded-2xl border shadow-xs space-y-2.5 transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            {/* Fila superior: Tipo de vehículo y selector de pasajeros compacto */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950 grid place-items-center shrink-0 shadow-xs">
                  <CarFront className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className={`text-xs font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      Vehículo Público
                    </h4>
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded-full">
                      <ShieldCheck className="w-2.5 h-2.5" /> Oficial
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                    Transporte autorizado · Hasta 4 personas
                  </p>
                </div>
              </div>

              {/* Selector de pasajeros mini */}
              <div className="flex items-center gap-1 shrink-0 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800">
                {[1, 2, 3, 4].map((num) => {
                  const isSel = passengers === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPassengers(num)}
                      className={`tap w-6 h-6 rounded-lg text-[10px] font-black transition-all cursor-pointer flex items-center justify-center ${
                        isSel
                          ? isDarkMode
                            ? 'bg-white text-slate-950 shadow-xs'
                            : 'bg-slate-950 text-white shadow-xs'
                          : isDarkMode
                          ? 'text-slate-400 hover:text-white'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                      title={`${num} pasajero(s)`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fila inferior integrada: Tarifa estimada y botón Agendar en el mismo div */}
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block leading-tight">
                  Tarifa Estimada
                </span>
                <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 leading-tight">
                  {money(calculateEstimatedPrice())}
                </span>
              </div>

              <button
                type="button"
                onClick={handleBookTrip}
                disabled={bookingSuccess}
                className={`tap h-11 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-98 ${
                  bookingSuccess
                    ? 'bg-emerald-500 text-slate-950'
                    : isDarkMode
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black'
                    : 'bg-slate-950 hover:bg-black text-white shadow-slate-950/20'
                }`}
              >
                {bookingSuccess ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>¡Agendado con éxito!</span>
                  </>
                ) : (
                  <>
                    <CalendarCheck2 className="w-4 h-4" />
                    <span>Agendar Viaje</span>
                  </>
                )}
              </button>
            </div>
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
        </>
      )}
    </div>
  );
});
CarrosView.displayName = 'CarrosView';
