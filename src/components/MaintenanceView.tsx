import React, { useState } from "react";
import { motion } from "framer-motion";
import { Cog, Power, Shield, RefreshCw } from "lucide-react";
import logoImg from "../assets/traigo-logo-transparent.png";
import { adminService } from "../lib/adminService";

interface MaintenanceViewProps {
  message?: string;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onOpenLogin?: () => void;
  onActivateSuccess?: () => void;
}

export function MaintenanceView({
  message = "La plataforma se encuentra en mantenimiento.",
  isAdmin = false,
  onOpenAdmin,
  onOpenLogin,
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
    <div className="min-h-screen w-full bg-slate-950 text-white flex flex-col justify-between items-center p-6 relative overflow-hidden select-none">
      {/* Luces de fondo difusas estilo Traigo */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header superior: Marca */}
      <header className="w-full max-w-md flex items-center justify-center pt-2 z-10">
        <div className="flex items-center gap-2">
          <img
            src={logoImg}
            alt="Traigo"
            className="h-9 w-auto object-contain drop-shadow-md brightness-110"
          />
        </div>
      </header>

      {/* Contenido central: Estilo minimalista / como pantalla de conexión */}
      <main className="w-full max-w-sm flex flex-col items-center text-center my-auto z-10">
        {/* Contenedor de la tuerquita animada */}
        <div className="relative mb-8">
          <div className="w-32 h-32 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.5)] flex items-center justify-center relative backdrop-blur-xl">
            {/* Tuerquita principal con giro suave continuo */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 9, ease: "linear" }}
              className="flex items-center justify-center text-emerald-400"
            >
              <Cog className="w-16 h-16 stroke-[1.8]" />
            </motion.div>

            {/* Segunda tuerquita pequeña de engranaje complementario */}
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
              className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-slate-900 border border-slate-700/80 text-emerald-500/80 flex items-center justify-center shadow-md"
            >
              <Cog className="w-5 h-5 stroke-[2]" />
            </motion.div>
          </div>
        </div>

        {/* Título de estado */}
        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug mb-3">
          El sistema se encuentra en mantenimiento
        </h1>

        {/* Mensaje descriptivo */}
        <p className="text-sm font-medium text-slate-400 leading-relaxed max-w-xs mb-6">
          {message || "La plataforma se encuentra en mantenimiento."}
        </p>

        {/* Indicador en tiempo real (cero consumo de datos / sin polling) */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] font-semibold text-slate-300 shadow-inner">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>Tiempo real activo • Reconexión automática</span>
        </div>
      </main>

      {/* Footer / Opciones para Administrador */}
      <footer className="w-full max-w-sm flex flex-col items-center gap-2.5 z-10 pb-2">
        {isAdmin && (
          <div className="w-full p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 backdrop-blur-md shadow-lg space-y-2">
            <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-400">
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
                  className="tap py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 active:scale-95 transition-all cursor-pointer"
                >
                  <span>Panel Admin</span>
                </button>
              )}
            </div>
          </div>
        )}

        {!isAdmin && onOpenLogin && (
          <button
            type="button"
            onClick={onOpenLogin}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-300 transition-colors py-1 cursor-pointer"
          >
            Acceso administrativo
          </button>
        )}

        <p className="text-[10px] text-slate-400 font-medium">
          Traigo Express © {new Date().getFullYear()} • Todos los servicios protegidos
        </p>
      </footer>
    </div>
  );
}
