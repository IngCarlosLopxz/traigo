import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Award } from 'lucide-react';
import { DuolingoFlameSvg } from './DuolingoFlameSvg';
import {
  type StreakState,
  getSavedStreak,
  getLocalDateString,
  playFlameIgnitionSound,
} from '../lib/streakService';

interface FloatingStreakBadgeProps {
  isDarkMode?: boolean;
  onIgnited?: () => void;
}

export const FloatingStreakBadge: React.FC<FloatingStreakBadgeProps> = ({
  isDarkMode = false,
  onIgnited,
}) => {
  const [streak, setStreak] = useState<StreakState>(() => getSavedStreak());
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [isIgniting, setIsIgniting] = useState<boolean>(false);

  // Posición guardada para que el usuario pueda mover el botón redondo libremente por el mapa
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('traigo_streak_badge_pos');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return { x: 16, y: 76 };
  });

  const isDraggingRef = useRef<boolean>(false);

  // Escuchar eventos globales de actualización de racha
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const custom = e as CustomEvent<StreakState>;
      if (custom.detail) {
        setStreak(custom.detail);
        if (custom.detail.justIgnited) {
          triggerDuolingoIgnition();
        }
      }
    };

    window.addEventListener('traigo_streak_updated', handleUpdate);
    return () => window.removeEventListener('traigo_streak_updated', handleUpdate);
  }, []);

  // Animación espectacular de encendido estilo Duolingo
  const triggerDuolingoIgnition = () => {
    setIsIgniting(true);
    playFlameIgnitionSound();

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([70, 40, 110]);
      } catch {}
    }

    onIgnited?.();

    setTimeout(() => {
      setIsIgniting(false);
    }, 2400);
  };

  // Guardar posición al soltar el drag
  const handleDragEnd = (_: any, info: any) => {
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);

    const newPos = {
      x: Math.max(10, Math.min(window.innerWidth - 65, position.x + info.offset.x)),
      y: Math.max(50, Math.min(window.innerHeight - 130, position.y + info.offset.y)),
    };
    setPosition(newPos);
    try {
      localStorage.setItem('traigo_streak_badge_pos', JSON.stringify(newPos));
    } catch {}
  };

  const handleBadgeClick = () => {
    if (isDraggingRef.current) return;
    setModalOpen(true);
  };

  // Días de la semana actual para el calendario del modal
  const weekDays = useMemo(() => {
    const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek);

    return days.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const dateStr = getLocalDateString(d);
      const isToday = dateStr === getLocalDateString();
      const isPast = d < now && !isToday;
      const isDone = streak.history.includes(dateStr) || (isToday && streak.isLitToday);

      return {
        label,
        dateStr,
        dayNum: d.getDate(),
        isToday,
        isPast,
        isDone,
      };
    });
  }, [streak]);

  return (
    <>
      {/* BOTÓN FLOTANTE Y MOVIBLE ESTILO DUOLINGO (ACELERADO POR GPU) */}
      <motion.div
        drag
        dragMomentum={false}
        dragElastic={0.12}
        onDragStart={() => {
          isDraggingRef.current = true;
        }}
        onDragEnd={handleDragEnd}
        animate={{
          x: position.x,
          y: position.y,
        }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          zIndex: 45,
          touchAction: 'none',
          willChange: 'transform',
          transform: 'translateZ(0)',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
        className="select-none cursor-grab active:cursor-grabbing transform-gpu"
      >
        <div className="relative">
          {/* ONDA DE CHOQUE Y CHISPAS ESTILO DUOLINGO AL ENCENDERSE */}
          <AnimatePresence>
            {isIgniting && (
              <>
                {/* 1. Anillo de fuego expansivo exterior */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0.95 }}
                  animate={{ scale: 2.8, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    willChange: 'transform, opacity',
                    transform: 'translateZ(0)',
                  }}
                  className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-red-500 blur-md pointer-events-none -z-10"
                />

                {/* 2. Anillo nítido de choque */}
                <motion.div
                  initial={{ scale: 0.9, opacity: 1 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  style={{
                    willChange: 'transform, opacity',
                    transform: 'translateZ(0)',
                  }}
                  className="absolute inset-0 rounded-full border-2 border-amber-300 pointer-events-none -z-10"
                />

                {/* 3. Chispas que explotan hacia afuera en 360 grados */}
                {[...Array(8)].map((_, i) => {
                  const angle = (i * 360) / 8;
                  const rad = (angle * Math.PI) / 180;
                  const dist = 32 + (i % 3) * 10;
                  return (
                    <motion.span
                      key={`spark-${i}`}
                      initial={{
                        x: 0,
                        y: 0,
                        scale: 1,
                        opacity: 1,
                      }}
                      animate={{
                        x: Math.cos(rad) * dist,
                        y: Math.sin(rad) * dist - 16,
                        scale: 0,
                        opacity: 0,
                      }}
                      transition={{ duration: 0.85 + (i % 2) * 0.2, ease: 'easeOut' }}
                      style={{
                        willChange: 'transform, opacity',
                        transform: 'translateZ(0)',
                      }}
                      className="absolute top-1/2 left-1/2 w-2 h-2 -mt-1 -ml-1 rounded-full bg-amber-300 pointer-events-none shadow-[0_0_8px_#f59e0b]"
                    />
                  );
                })}
              </>
            )}
          </AnimatePresence>

          {/* BOTÓN REDONDO CON LLAMA Y NÚMERO SUPERPUESTO ESTILO DUOLINGO */}
          <motion.button
            type="button"
            onClick={handleBadgeClick}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            animate={
              isIgniting
                ? {
                    scale: [1, 1.48, 0.9, 1.18, 0.98, 1],
                    rotate: [0, -8, 8, -4, 0],
                  }
                : streak.isLitToday
                ? {
                    scale: [1, 1.03, 1],
                  }
                : {}
            }
            transition={
              isIgniting
                ? { duration: 1.6, ease: [0.16, 1, 0.3, 1] }
                : streak.isLitToday
                ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
            }
            style={{
              willChange: 'transform, box-shadow',
              transform: 'translateZ(0)',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
            className={`tap group w-14 h-14 rounded-full flex items-center justify-center p-1 border shadow-xl backdrop-blur-md cursor-pointer transition-colors duration-300 transform-gpu ${
              streak.isLitToday
                ? 'bg-slate-950/80 border-amber-500/50 shadow-[0_0_20px_rgba(249,115,22,0.45)]'
                : isDarkMode
                ? 'bg-slate-950/85 border-slate-700/80 shadow-black/50'
                : 'bg-white/90 border-slate-200/90 shadow-black/10'
            }`}
            title={
              streak.isLitToday
                ? `🔥 Racha encendida: ${streak.count} ${streak.count === 1 ? 'día' : 'días'}`
                : '💤 Racha apagada. Pide hoy para encenderla.'
            }
          >
            {/* Ícono de fuego Duolingo con número blanco sobre el borde inferior */}
            <div className="relative flex items-center justify-center w-full h-full leading-none">
              {streak.isLitToday ? (
                <motion.div
                  animate={{
                    scale: [1, 1.05, 1],
                    rotate: [-1.5, 1.5, -1.5],
                  }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="relative flex items-center justify-center"
                >
                  <DuolingoFlameSvg isLit={true} className="w-10 h-11 drop-shadow-md" />
                  {/* Número blanco en la parte de abajo con borde oscuro tipo sticker */}
                  <span
                    style={{
                      WebkitTextStroke: '3px #18202c',
                      paintOrder: 'stroke fill',
                    }}
                    className="absolute -bottom-1.5 inset-x-0 flex items-center justify-center text-[15px] font-black font-sans leading-none text-white select-none pointer-events-none drop-shadow-sm tracking-tight"
                  >
                    {streak.count}
                  </span>
                </motion.div>
              ) : (
                <div className="relative flex items-center justify-center">
                  <DuolingoFlameSvg isLit={false} className="w-10 h-11 opacity-60" />
                  <span
                    style={{
                      WebkitTextStroke: '3px #18202c',
                      paintOrder: 'stroke fill',
                    }}
                    className="absolute -bottom-1.5 inset-x-0 flex items-center justify-center text-[15px] font-black font-sans leading-none text-white select-none pointer-events-none drop-shadow-sm tracking-tight"
                  >
                    {streak.count}
                  </span>
                </div>
              )}
            </div>
          </motion.button>
        </div>
      </motion.div>

      {/* MODAL DETALLADO DE RACHA DE PEDIDOS (CON ENTRADA ANIMADA ELEGANTE) */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop con animación suave y blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />

            {/* Diálogo con entrada elástica de Framer Motion y aceleración por GPU */}
            <motion.div
              initial={{ opacity: 0, scale: 0.76, y: 35 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 25, transition: { duration: 0.15 } }}
              transition={{ type: 'spring', damping: 25, stiffness: 360, mass: 0.9 }}
              style={{
                willChange: 'transform, opacity',
                transform: 'translateZ(0)',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
              className={`relative z-10 w-full max-w-sm rounded-3xl p-6 shadow-2xl border select-none overflow-hidden transform-gpu ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 text-white'
                  : 'bg-white border-slate-100 text-slate-900'
              }`}
            >
              {/* Resplandor decorativo de fondo */}
              <div
                className={`absolute -top-24 -right-24 w-52 h-52 rounded-full blur-3xl pointer-events-none opacity-45 ${
                  streak.isLitToday
                    ? 'bg-orange-500'
                    : isDarkMode
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              />

              {/* Botón cerrar X en la esquina */}
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={`tap absolute top-4 right-4 p-2 rounded-full transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-black hover:bg-slate-100'
                }`}
                title="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Llama gigante central con animación al abrir el modal */}
              <div className="flex flex-col items-center text-center mt-2 mb-4">
                <motion.div
                  initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', damping: 18, stiffness: 320, delay: 0.08 }}
                  onClick={triggerDuolingoIgnition}
                  className="relative mb-3 cursor-pointer group"
                  title="Toca para revivir el fuego 🔥"
                >
                  <motion.div
                    animate={
                      streak.isLitToday
                        ? {
                            scale: [1, 1.08, 1],
                            rotate: [-2, 2, -2],
                          }
                        : {}
                    }
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className={`w-24 h-24 rounded-3xl flex items-center justify-center shadow-inner transition-transform group-hover:scale-105 active:scale-95 ${
                      streak.isLitToday
                        ? 'bg-slate-950/80 border border-amber-500/40 shadow-orange-500/30'
                        : isDarkMode
                        ? 'bg-slate-800/80 border border-slate-700/80'
                        : 'bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <div className="relative flex items-center justify-center">
                      <DuolingoFlameSvg isLit={streak.isLitToday} className="w-16 h-18 drop-shadow-lg" />
                      <span
                        style={{
                          WebkitTextStroke: '4px #18202c',
                          paintOrder: 'stroke fill',
                        }}
                        className="absolute -bottom-2 inset-x-0 flex items-center justify-center text-2xl font-black font-sans leading-none text-white drop-shadow-md select-none tracking-tight"
                      >
                        {streak.count}
                      </span>
                    </div>
                  </motion.div>

                  {/* Badge de estado en el ícono */}
                  <span
                    className={`absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${
                      streak.isLitToday
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-600 text-slate-200'
                    }`}
                  >
                    {streak.isLitToday ? 'Encendida' : 'Apagada'}
                  </span>
                </motion.div>

                <h3 className="text-xl font-black tracking-tight">
                  {streak.count === 0
                    ? 'Sin racha activa'
                    : `${streak.count} ${streak.count === 1 ? 'Día de racha' : 'Días de racha'}`}
                </h3>

                <p
                  className={`text-xs mt-1.5 max-w-[260px] leading-relaxed ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {streak.isLitToday
                    ? '¡Felicidades! Has completado tu racha de hoy. Pide mañana para que no se apague tu fuego.'
                    : 'Tu racha está apagada hoy. Pide una moto, motocarro o domicilio para encenderla.'}
                </p>
              </div>

              {/* RASTREADOR SEMANAL (LUN A DOM) CON ENTRADA ESCALONADA */}
              <div
                className={`p-3.5 rounded-2xl mb-4 border ${
                  isDarkMode
                    ? 'bg-slate-800/50 border-slate-800'
                    : 'bg-slate-50 border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-2.5 px-0.5">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    Esta semana
                  </span>
                  <span
                    className={`text-[11px] font-black ${
                      streak.isLitToday ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  >
                    {streak.isLitToday ? 'Fuego activo hoy 🔥' : 'Falta el pedido de hoy'}
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((d, i) => (
                    <motion.div
                      key={`day-${i}`}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.12 + i * 0.04, type: 'spring', damping: 20 }}
                      className={`flex flex-col items-center py-2 px-1 rounded-xl transition-all ${
                        d.isDone
                          ? 'bg-gradient-to-b from-orange-500 to-amber-500 text-white shadow-xs'
                          : d.isToday
                          ? isDarkMode
                            ? 'bg-slate-700/60 border border-dashed border-amber-400/50 text-white'
                            : 'bg-white border border-dashed border-amber-500 text-slate-800'
                          : isDarkMode
                          ? 'bg-slate-900/60 text-slate-500'
                          : 'bg-slate-200/60 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase mb-1">{d.label}</span>
                      {d.isDone ? (
                        <DuolingoFlameSvg isLit={true} className="w-4 h-4.5" />
                      ) : (
                        <span className="text-xs font-extrabold">{d.dayNum}</span>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* BENEFICIOS DE LA RACHA */}
              <div
                className={`p-3 rounded-2xl text-xs space-y-1.5 ${
                  isDarkMode ? 'bg-slate-800/30' : 'bg-slate-100/60'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-amber-500">
                  <Award className="w-4 h-4" />
                  <span>Beneficios por mantener tu racha</span>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  • Cada día consecutivo acumulas Puntos Go adicionales para canjear en viajes y domicilios.
                </p>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  • Puedes arrastrar libremente el botón redondo con el dedo a cualquier parte del mapa.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingStreakBadge;
