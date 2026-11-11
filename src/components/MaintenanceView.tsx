import React, { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Cog, Power, Shield, RefreshCw } from "lucide-react";
import logoImg from "../assets/traigo-logo-transparent.png";
import { adminService } from "../lib/adminService";

interface MaintenanceViewProps {
  message?: string;
  isAdmin?: boolean;
  deniedNotice?: string | null;
  onOpenAdmin?: () => void;
  onOpenLogin?: () => void;
  onActivateSuccess?: () => void;
}

export function MaintenanceView({
  message = "La plataforma se encuentra en mantenimiento.",
  isAdmin = false,
  deniedNotice = null,
  onOpenAdmin,
  onOpenLogin,
  onActivateSuccess,
}: MaintenanceViewProps) {
  const [isActivating, setIsActivating] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const lastTapRef = useRef<number>(0);
  const longPressTimerRef = useRef<any>(null);

  // Gesto secreto: 5 toques rápidos o mantener presionado 3s para abrir el acceso de administrador
  const handleLogoTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current > 1500) {
      setTapCount(1);
    } else {
      const nextCount = tapCount + 1;
      setTapCount(nextCount);
      if (nextCount >= 5) {
        setTapCount(0);
        onOpenLogin?.();
      }
    }
    lastTapRef.current = now;
  };

  const handleTouchStart = () => {
    longPressTimerRef.current = setTimeout(() => {
      onOpenLogin?.();
    }, 3000);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
  };

  const handleActivateSystem = async () => {
    try {
      setIsActivating(true);
      await adminService.updateSettings({ app_active: true });
      onActivateSuccess?.();
    } catch (e) {
      console.error("Error al reactivar sistema:", e);
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-white text-slate-900 flex flex-col justify-between items-center px-6 py-5 sm:py-7 relative overflow-hidden select-none">
      {/* Alerta de acceso denegado a no-administradores durante mantenimiento */}
      {deniedNotice && (
        <div className="fixed top-4 left-4 right-4 z-50 max-w-sm mx-auto p-3.5 rounded-2xl bg-rose-600 text-white text-xs font-bold shadow-xl border border-rose-500 flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4">
          <Shield className="w-4 h-4 shrink-0 text-white" />
          <span className="leading-snug">{deniedNotice}</span>
        </div>
      )}

      {/* 1. Header Superior: Logo de Traigo arriba con gesto secreto oculto */}
      <header className="w-full max-w-sm flex items-center justify-center shrink-0 pt-1 sm:pt-2">
        <button
          type="button"
          onClick={handleLogoTap}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="focus:outline-none cursor-default active:opacity-95 transition-opacity select-none p-1"
          aria-label="Logo Traigo"
        >
          <img
            src={logoImg}
            alt="Traigo"
            className="h-8 sm:h-9 w-auto object-contain pointer-events-none"
          />
        </button>
      </header>

      {/* 2. Contenido Central: Minimalista, tuerquita libre sin caja/div */}
      <main className="w-full max-w-sm flex flex-col items-center text-center my-auto px-2">
        {/* Ruedita minimalista giratoria sin contenedor/div cerrado */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
          className="text-emerald-500 mb-5 flex items-center justify-center drop-shadow-xs"
        >
          <Cog className="w-16 h-16 sm:w-20 sm:h-20 stroke-[1.6]" />
        </motion.div>

        {/* Título de estado */}
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug mb-2">
          El sistema se encuentra en mantenimiento
        </h1>

        {/* Mensaje descriptivo */}
        <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed max-w-xs">
          {message || "La plataforma se encuentra en mantenimiento."}
        </p>
      </main>

      {/* 3. Footer: Siempre visible en móviles (Leapco 2026) */}
      <footer className="w-full max-w-sm flex flex-col items-center gap-2 shrink-0 pb-1 sm:pb-3">
        {isAdmin && (
          <div className="w-full max-w-xs p-2.5 sm:p-3 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs space-y-1.5 mb-1">
            <div className="flex items-center justify-between px-1 text-[10px] sm:text-[11px] font-bold text-slate-500">
              <span className="flex items-center gap-1.5 text-emerald-600">
                <Shield className="w-3.5 h-3.5" /> Modo Administrador
              </span>
              <span>Acción rápida</span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleActivateSystem}
                disabled={isActivating}
                className="tap flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-60"
              >
                {isActivating ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Power className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
                <span>Activar Sistema</span>
              </button>

              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="tap py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                  <span>Panel Admin</span>
                </button>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-slate-400 font-bold tracking-wide">
          Leapcol 2026
        </p>
      </footer>
    </div>
  );
}
