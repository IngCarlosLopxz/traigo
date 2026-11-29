import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { AppEvent } from "../types/database.types";
import { cleanEventImageUrl, FALLBACK_EVENT_IMAGE } from "../lib/eventsService";

export interface EventPopupCardProps {
  event: Partial<AppEvent>;
  isDarkMode?: boolean;
  onClose?: () => void;
  onAction?: () => void;
  previewMode?: boolean;
  restaurantNameOverride?: string | null;
}

/**
 * Tarjeta visual del anuncio emergente a pantalla completa:
 * Usa la misma imagen difuminada de fondo para llenar el 100% del viewport (incluso en
 * pantallas altas 20:9) y renderiza la imagen principal con `object-contain` para que
 * nunca se recorten los textos ni los bordes laterales.
 */
export const EventPopupCard: React.FC<EventPopupCardProps> = ({
  event,
  onClose,
  onAction,
  previewMode = false,
}) => {
  const imageSrc = cleanEventImageUrl(event.image_url);
  const altText = event.title?.trim() || "Anuncio de evento Traigo";

  return (
    <div
      onClick={() => {
        if (!previewMode && onAction) onAction();
      }}
      className={`relative overflow-hidden bg-slate-950 ${
        previewMode
          ? "aspect-[9/16] w-[230px] sm:w-[250px] rounded-[26px] border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.88)]"
          : "w-full h-[100dvh] sm:max-w-[480px] rounded-none"
      } ${!previewMode && onAction ? "cursor-pointer group" : ""}`}
    >
      {/* Fondo ambiental difuminado para cubrir el 100% de pantallas altas sin bordes vacíos */}
      <img
        src={imageSrc}
        alt=""
        aria-hidden="true"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = FALLBACK_EVENT_IMAGE;
        }}
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-55 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45 pointer-events-none"
      />

      {/* Botón X elegante y visible en la esquina superior derecha */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!previewMode && onClose) onClose();
        }}
        aria-label="Cerrar anuncio"
        title="Cerrar anuncio"
        className={`tap absolute right-4 z-30 h-11 w-11 rounded-full bg-slate-950/80 hover:bg-slate-900 text-white border border-white/25 backdrop-blur-md shadow-xl grid place-items-center transition-all active:scale-90 cursor-pointer ${
          previewMode
            ? "top-3.5"
            : "top-[max(env(safe-area-inset-top,16px),16px)]"
        }`}
      >
        <X className="w-5 h-5 stroke-[2.5]" />
      </button>

      {/* Contenedor centrado que ajusta su alto exactamente al tamaño real de la imagen */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        <img
          src={imageSrc}
          alt={altText}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_EVENT_IMAGE;
          }}
          style={
            !previewMode
              ? {
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
                }
              : undefined
          }
          className={`block select-none transition-transform duration-300 ${
            previewMode
              ? "w-full h-full object-cover"
              : "w-full h-auto max-h-[100dvh] object-contain group-active:scale-[0.995]"
          }`}
        />
      </div>
    </div>
  );
};

interface EventAnnouncementModalProps {
  event: AppEvent | null;
  isOpen: boolean;
  isDarkMode?: boolean;
  onClose: () => void;
  onOpenEvent: (event: AppEvent) => void;
}

export const EventAnnouncementModal: React.FC<EventAnnouncementModalProps> = ({
  event,
  isOpen,
  isDarkMode = true,
  onClose,
  onOpenEvent,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const modalContent = (
    <AnimatePresence>
      {isOpen && event && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={event.title || "Anuncio de evento"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-0 bg-black"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[100dvh] flex items-center justify-center"
          >
            <EventPopupCard
              event={event}
              isDarkMode={isDarkMode}
              onClose={onClose}
              onAction={() => onOpenEvent(event)}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === "undefined") return modalContent;
  return createPortal(modalContent, document.body);
};
