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
    <div className="h-[100dvh] w-full bg-slate-950 text-slate-100 flex flex-col justify-between items-center px-6 pt-[max(env(safe-area-inset-top,44px),44px)] pb-6 relative overflow-hidden select-none">
      {/* Alerta de acceso denegado a no-administradores durante mantenimiento */}
      {deniedNotice && (
        <div className="fixed top-[max(env(safe-area-inset-top,44px),44px)] left-4 right-4 z-50 max-w-sm mx-auto p-3.5 rounded-2xl bg-rose-600 text-white text-xs font-bold shadow-xl border border-rose-500 flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4">
          <Shield className="w-4 h-4 shrink-0 text-white" />
          <span className="leading-snug">{deniedNotice}</span>
        </div>
      )}

      {/* 1. Header Superior: Logo de Traigo arriba con separación total del notch */}
      <header className="w-full max-w-sm flex items-center justify-center shrink-0 pt-2 pb-2">
        <button
          type="button"
          onClick={handleLogoTap}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="focus:outline-none cursor-default active:opacity-95 transition-opacity select-none p-2"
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
          className="text-emerald-400 mb-5 flex items-center justify-center drop-shadow-xs"
        >
          <Cog className="w-16 h-16 sm:w-20 sm:h-20 stroke-[1.6]" />
        </motion.div>

        {/* Título de estado */}
        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug mb-2">
          El sistema se encuentra en mantenimiento
        </h1>

        {/* Mensaje descriptivo */}
        <p className="text-xs sm:text-sm font-medium text-slate-400 leading-relaxed max-w-xs">
          {message || "La plataforma se encuentra en mantenimiento."}
        </p>
      </main>

      {/* 3. Footer: From leapcol (idéntico al Splash y Login) */}
      <footer className="w-full max-w-sm flex items-center justify-center pt-4 pb-2 shrink-0">
        <img
          src="/leapcolplash.png"
          alt="From leapcol"
          className="h-8 w-auto max-w-[98px] object-contain opacity-95 select-none pointer-events-none"
        />
      </footer>
    </div>
  );
}
