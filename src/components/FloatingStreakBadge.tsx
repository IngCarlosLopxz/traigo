import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, X, Calendar, Award, Sparkles } from 'lucide-react';
import {
  type StreakState,
  getSavedStreak,
  saveStreak,
  recordTodayOrder,
  getLocalDateString,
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

  // Posición guardada para que el usuario pueda moverlo libremente por la pantalla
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
          triggerIgnitionEffect();
        }
      }
    };

    window.addEventListener('traigo_streak_updated', handleUpdate);
    return () => window.removeEventListener('traigo_streak_updated', handleUpdate);
  }, []);

  // Función que dispara la animación visual de encendido
  const triggerIgnitionEffect = () => {
    setIsIgniting(true);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([60, 40, 100]);
      } catch {}
    }
    onIgnited?.();
    setTimeout(() => {
      setIsIgniting(false);
    }, 2200);
  };

  // Simular encendido o acción manual para pruebas
  const handleToggleStreakForTesting = () => {
    if (streak.isLitToday) {
      // Apagar para probar
      const newState: StreakState = {
        ...streak,
        isLitToday: false,
        lastOrderDate: null,
      };
      saveStreak(newState);
      setStreak(newState);
    } else {
      // Encender con animación
      const newState = recordTodayOrder();
      setStreak(newState);
      triggerIgnitionEffect();
    }
  };

  // Guardar posición al soltar el drag
  const handleDragEnd = (_: any, info: any) => {
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 100);

    const newPos = {
      x: Math.max(8, Math.min(window.innerWidth - 120, position.x + info.offset.x)),
      y: Math.max(50, Math.min(window.innerHeight - 120, position.y + info.offset.y)),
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
    // lunes como día 1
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
      {/* BOTÓN FLOTANTE Y MOVIBLE POR TODA LA PANTALLA */}
      <motion.div
        drag
        dragMomentum={false}
        dragElastic={0.1}
        onDragStart={() => {
          isDraggingRef.current = true;
        }}
        onDragEnd={handleDragEnd}
        animate={{
          x: position.x,
          y: position.y,
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          zIndex: 45,
          touchAction: 'none',
        }}
        className="select-none cursor-grab active:cursor-grabbing"
      >
        <div className="relative">
          {/* ONDA DE CHOQUE / RESPLANDOR EXPANSIVO AL ENCENDERSE */}
          <AnimatePresence>
            {isIgniting && (
              <>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0.9 }}
                  animate={{ scale: 2.4, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 -z-10 blur-md pointer-events-none"
                />
                <motion.div
                  initial={{ scale: 0.9, opacity: 1 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-full border-2 border-amber-300 -z-10 pointer-events-none"
                />
                {/* Chispas de fuego que flotan hacia arriba */}
                {[...Array(6)].map((_, i) => (
                  <motion.span
                    key={`spark-${i}`}
                    initial={{
                      x: 0,
                      y: 0,
                      opacity: 1,
                      scale: Math.random() * 0.8 + 0.6,
                    }}
                    animate={{
                      x: (Math.random() - 0.5) * 50,
                      y: -Math.random() * 45 - 20,
                      opacity: 0,
                      scale: 0.2,
                    }}
                    transition={{ duration: 0.9 + Math.random() * 0.5, ease: 'easeOut' }}
                    className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-amber-300 pointer-events-none shadow-[0_0_8px_#f59e0b]"
                  />
                ))}
              </>
            )}
          </AnimatePresence>

          {/* BOTÓN PÍLDORA */}
          <motion.button
            type="button"
            onClick={handleBadgeClick}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            animate={
              isIgniting
                ? {
                    scale: [1, 1.28, 0.95, 1.12, 1],
                    rotate: [0, -5, 5, -3, 0],
                  }
                : streak.isLitToday
                ? {
                    boxShadow: [
                      '0 0 12px rgba(249,115,22,0.4)',
                      '0 0 20px rgba(239,68,68,0.6)',
                      '0 0 12px rgba(249,115,22,0.4)',
                    ],
                  }
                : {}
            }
            transition={
              streak.isLitToday && !isIgniting
                ? { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.3 }
            }
            style={{
              willChange: 'transform, box-shadow',
              transform: 'translateZ(0)',
            }}
            className={`tap group flex items-center gap-1.5 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md transition-all duration-300 cursor-pointer ${
              streak.isLitToday
                ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 border-amber-300/60 text-white font-black'
                : isDarkMode
                ? 'bg-slate-900/90 border-slate-700/70 text-slate-400 hover:text-slate-200'
                : 'bg-white/90 border-slate-200/90 text-slate-500 hover:text-slate-800'
            }`}
            title={
              streak.isLitToday
                ? `¡Racha encendida! ${streak.count} ${streak.count === 1 ? 'día' : 'días'} seguidos`
                : 'Racha apagada hoy. ¡Haz un pedido para encenderla!'
            }
          >
            {/* Ícono de llama animada / apagada */}
            <div className="relative flex items-center justify-center">
              {streak.isLitToday ? (
                <motion.div
                  animate={{
                    scale: [1, 1.15, 1],
                    rotate: [-3, 3, -3],
                  }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <Flame className="w-4.5 h-4.5 text-amber-200 fill-amber-300 drop-shadow-[0_2px_6px_rgba(245,158,11,0.8)]" />
                </motion.div>
              ) : (
                <Flame className="w-4.5 h-4.5 text-slate-400/70 stroke-[1.8]" />
              )}
            </div>

            {/* Número de racha y estado */}
            <span className="text-xs font-black tracking-tight font-mono">
              {streak.count}
            </span>

            {/* Pequeño texto o punto de estado */}
            {streak.isLitToday ? (
              <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-100 hidden sm:inline">
                Racha
              </span>
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400/60 shrink-0" />
            )}
          </motion.button>
        </div>
      </motion.div>

      {/* MODAL DETALLADO DE RACHA DE PEDIDOS */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop con desenfoque suave */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Contenedor del Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: 'spring', damping: 28, stiffness: 360 }}
              className={`relative z-10 w-full max-w-sm rounded-3xl p-6 shadow-2xl border select-none overflow-hidden ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 text-white'
                  : 'bg-white border-slate-100 text-slate-900'
              }`}
            >
              {/* Resplandor decorativo de fondo */}
              <div
                className={`absolute -top-20 -right-20 w-44 h-44 rounded-full blur-3xl pointer-events-none opacity-40 ${
                  streak.isLitToday
                    ? 'bg-orange-500'
                    : isDarkMode
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              />

              {/* Botón cerrar */}
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={`tap absolute top-4 right-4 p-2 rounded-full transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-black hover:bg-slate-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              {/* Fuego visual central grande */}
              <div className="flex flex-col items-center text-center mt-2 mb-4">
                <div className="relative mb-3">
                  <motion.div
                    animate={
                      streak.isLitToday
                        ? {
                            scale: [1, 1.1, 1],
                            rotate: [-2, 2, -2],
                          }
                        : {}
                    }
                    transition={{
                      duration: 1.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className={`w-20 h-20 rounded-3xl flex items-center justify-center shadow-inner ${
                      streak.isLitToday
                        ? 'bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 shadow-orange-500/50'
                        : isDarkMode
                        ? 'bg-slate-800/80 border border-slate-700/80'
                        : 'bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Flame
                      className={`w-12 h-12 transition-all ${
                        streak.isLitToday
                          ? 'text-white fill-amber-200 drop-shadow-[0_4px_12px_rgba(251,146,60,0.9)]'
                          : 'text-slate-400 stroke-[1.8]'
                      }`}
                    />
                  </motion.div>

                  {/* Badge de estado en el ícono */}
                  <span
                    className={`absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${
                      streak.isLitToday
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-600 text-slate-200'
                    }`}
                  >
                    {streak.isLitToday ? 'Encendida' : 'Apagada'}
                  </span>
                </div>

                <h3 className="text-xl font-black tracking-tight">
                  {streak.count === 0
                    ? 'Sin racha activa'
                    : `${streak.count} ${streak.count === 1 ? 'Día de racha' : 'Días de racha'}`}
                </h3>

                <p
                  className={`text-xs mt-1 max-w-[260px] leading-relaxed ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {streak.isLitToday
                    ? '¡Felicidades! Has completado tu racha de hoy. Vuelve mañana para que no se apague tu fuego.'
                    : 'Tu racha está apagada. Realiza cualquier pedido (moto, motocarro, comida o encomienda) hoy para encenderla.'}
                </p>
              </div>

              {/* RASTREADOR SEMANAL (LUN A DOM) */}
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
                    <div
                      key={`day-${i}`}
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
                        <Flame className="w-4 h-4 fill-white text-white" />
                      ) : (
                        <span className="text-xs font-extrabold">{d.dayNum}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* BENEFICIOS DE LA RACHA */}
              <div
                className={`p-3 rounded-2xl mb-4 text-xs space-y-1.5 ${
                  isDarkMode ? 'bg-slate-800/30' : 'bg-slate-100/60'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-amber-500">
                  <Award className="w-4 h-4" />
                  <span>Beneficios por mantener tu racha</span>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  • Cada día que pidas acumulas Puntos Go adicionales para canjear por viajes gratis o descuentos.
                </p>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  • Puedes arrastrar el botón flotante con el dedo para ubicarlo donde no te moleste en pantalla.
                </p>
              </div>

              {/* BOTONES DE ACCIÓN: PROBAR ENCENDIDO MANUAL */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleStreakForTesting}
                  className="tap flex-1 py-3 px-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-xs shadow-lg shadow-orange-500/30 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {streak.isLitToday ? 'Reiniciar prueba (Apagar)' : '¡Probar encendido! 🔥'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={`tap py-3 px-4 rounded-2xl text-xs font-bold cursor-pointer transition-colors ${
                    isDarkMode
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  }`}
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingStreakBadge;
