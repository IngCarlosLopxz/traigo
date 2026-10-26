import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPinOff, ArrowRight, Settings, X, RefreshCw } from "lucide-react";

interface LocationPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRetry: () => void;
  isDarkMode?: boolean;
}

export const LocationPermissionModal: React.FC<LocationPermissionModalProps> = ({
  isOpen,
  onClose,
  onRetry,
  isDarkMode = false,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-4 sm:p-6 overflow-hidden">
          {/* Backdrop con desenfoque suave */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Modal flotante minimalista */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={`relative w-full max-w-sm rounded-3xl p-6 shadow-2xl border ${
              isDarkMode
                ? "bg-slate-900 border-slate-800 text-white"
                : "bg-white border-slate-100 text-slate-900"
            }`}
          >
            {/* Botón cerrar X en esquina */}
            <button
              type="button"
              onClick={onClose}
              className={`absolute top-4 right-4 h-8 w-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isDarkMode
                  ? "bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700"
              }`}
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Ícono animado central */}
            <div className="flex flex-col items-center text-center space-y-3 pt-2">
              <div className="h-16 w-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center shadow-inner">
                <MapPinOff className="h-8 w-8 stroke-[2.2]" />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-black tracking-tight">
                  Activa la ubicación en tus configuraciones
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs">
                  Para mostrar los motocarros cercanos y fijar tu punto de recogida, Traigo necesita acceso a tu GPS.
                </p>
              </div>

              {/* Tarjeta de instrucciones rápidas según sistema */}
              <div
                className={`w-full p-3.5 rounded-2xl text-left text-xs space-y-2 border ${
                  isDarkMode
                    ? "bg-slate-800/60 border-slate-700/60 text-slate-300"
                    : "bg-slate-50 border-slate-200/70 text-slate-600"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="h-5 w-5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-bold text-[10px] mt-0.5">
                    1
                  </div>
                  <p className="leading-tight">
                    Ve a <strong>Ajustes / Configuración</strong> en tu teléfono.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="h-5 w-5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-bold text-[10px] mt-0.5">
                    2
                  </div>
                  <p className="leading-tight">
                    En <strong>Aplicaciones › Traigo › Permisos</strong> (Android) o <strong>Privacidad › Localización</strong> (iOS), activa la ubicación.
                  </p>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="w-full pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    onRetry();
                    onClose();
                  }}
                  className="tap w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Reintentar detectar ubicación</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className={`tap w-full h-10 rounded-2xl font-bold text-xs flex items-center justify-center transition-colors cursor-pointer ${
                    isDarkMode
                      ? "text-slate-400 hover:text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Continuar sin GPS por ahora
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
