import React, { useState } from "react";
import { motion } from "framer-motion";
import { Cog, Power, Shield, RefreshCw } from "lucide-react";
import logoImg from "../assets/traigo-logo-transparent.png";
import { adminService } from "../lib/adminService";

interface MaintenanceViewProps {
  message?: string;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onActivateSuccess?: () => void;
}

export function MaintenanceView({
  message = "La plataforma se encuentra en mantenimiento.",
  isAdmin = false,
  onOpenAdmin,
  onActivateSuccess,
}: MaintenanceViewProps) {
  const [isActivating, setIsActivating] = useState(false);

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
    <div className="min-h-screen w-full bg-white text-slate-900 flex flex-col justify-between items-center p-6 relative overflow-hidden select-none">
      {/* Espaciador superior para centrado perfecto */}
      <div className="h-4" />

      {/* Contenido central */}
      <main className="w-full max-w-sm flex flex-col items-center text-center my-auto z-10">
        {/* Contenedor con una sola tuerquita grande en la mitad */}
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-slate-50 border border-slate-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.06)] flex items-center justify-center relative mb-7">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 9, ease: "linear" }}
            className="flex items-center justify-center text-emerald-600"
          >
            <Cog className="w-16 h-16 stroke-[1.8]" />
          </motion.div>
        </div>

        {/* Título de estado */}
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug mb-2.5">
          El sistema se encuentra en mantenimiento
        </h1>

        {/* Mensaje descriptivo */}
        <p className="text-sm font-medium text-slate-500 leading-relaxed max-w-xs mb-5">
          {message || "La plataforma se encuentra en mantenimiento."}
        </p>

        {/* Logo ubicado abajo en la zona del texto */}
        <div className="flex items-center justify-center pt-1">
          <img
            src={logoImg}
            alt="Traigo"
            className="h-8 sm:h-9 w-auto object-contain opacity-90"
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-sm flex flex-col items-center gap-2.5 z-10 pb-3">
        {isAdmin && (
          <div className="w-full max-w-xs p-3 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm space-y-2 mb-2">
            <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-500">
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
                className="tap flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-60"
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
                  className="tap py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 transition-all cursor-pointer shadow-xs"
                >
                  <span>Panel Admin</span>
                </button>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-slate-400 font-bold tracking-wide">
          Leapco 2026
        </p>
      </footer>
    </div>
  );
}
