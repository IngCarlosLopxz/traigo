import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, Clock, Check, X, Loader2 } from 'lucide-react';
import { AlertService } from '../lib/alertService';

export interface RideOffer {
  id: string;
  client_name?: string;
  origin_name?: string;
  origin_lat?: number;
  origin_lng?: number;
  destination_name?: string;
  destination_lat?: number;
  destination_lng?: number;
  amount: number;
  distance_km?: number;
  created_at?: string;
  pickup_address?: string;
  delivery_address?: string;
  pickup_lat?: number;
  pickup_lng?: number;
  destination_latitude?: number;
  destination_longitude?: number;
}

interface DriverOfferModalProps {
  offer: RideOffer | null;
  driverCoords: [number, number]; // [lng, lat]
  onConfirm: (rideId: string, fare: number) => Promise<boolean>;
  onReject: (rideId: string) => void;
}

export const DriverOfferModal: React.FC<DriverOfferModalProps> = ({
  offer,
  onConfirm,
  onReject,
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [selectedFare, setSelectedFare] = useState<number>(offer?.amount || 8000);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!offer) return;

    setTimeLeft(15);
    const initialFare = Number(offer.amount) || 8000;
    setSelectedFare(initialFare);

    // Alerta auditiva y táctil inmediata
    AlertService.playTripAlertSound();

    const distanceDisplay = offer.distance_km
      ? `${offer.distance_km.toFixed(1)} km`
      : 'cerca de tu ubicación';

    AlertService.triggerBackgroundNotification('¡Nueva Solicitud de Mototaxi!', distanceDisplay);

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onReject(offer.id);
          return 0;
        }
        // Emitir un recordatorio auditivo cada 3 segundos si no ha decidido
        if (prev % 3 === 0) {
          AlertService.playTripAlertSound();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [offer?.id]);

  if (!offer) return null;

  const handleAccept = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onConfirm(offer.id, selectedFare);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressPercentage = (timeLeft / 15) * 100;
  const pickupLabel = offer.origin_name || offer.pickup_address || 'Punto de Recogida';
  const destLabel = offer.destination_name || offer.delivery_address || 'Destino del Pasajero';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 pointer-events-none flex items-end sm:items-center justify-center p-3 sm:p-4 bg-slate-950/40 backdrop-blur-xs">
        <motion.div
          initial={{ y: 150, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 150, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="pointer-events-auto w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border-0 overflow-hidden relative"
        >
          {/* Barra de Progreso Regresivo Superior */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-100 dark:bg-slate-800">
            <motion.div
              className="h-full bg-emerald-500"
              style={{ width: `${progressPercentage}%` }}
              transition={{ ease: 'linear', duration: 1 }}
            />
          </div>

          {/* Encabezado: Alerta y Cuenta Regresiva */}
          <div className="flex items-center justify-between mt-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-black tracking-wider uppercase text-emerald-600 dark:text-emerald-400">
                ¡Nuevo Viaje Cercano!
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-xs font-black text-slate-800 dark:text-slate-100">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{timeLeft}s</span>
            </div>
          </div>

          {/* Tarifa y Distancia */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl mb-4 border border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">Tarifa Ofrecida</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                ${selectedFare.toLocaleString('es-CO')}
              </span>
            </div>
            {offer.distance_km && (
              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">Distancia</span>
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                  {offer.distance_km.toFixed(1)} km
                </span>
              </div>
            )}
          </div>

          {/* Puntos de Recogida y Destino */}
          <div className="space-y-3 mb-5 text-xs">
            <div className="flex items-start gap-2.5">
              <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <Navigation className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Recoger a</p>
                <p className="font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {pickupLabel}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Llevar a</p>
                <p className="font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {destLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onReject(offer.id)}
              disabled={isSubmitting}
              className="tap py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Rechazar</span>
            </button>

            <button
              type="button"
              onClick={handleAccept}
              disabled={isSubmitting}
              className="tap py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4 stroke-[3]" />
              )}
              <span>Confirmar</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
