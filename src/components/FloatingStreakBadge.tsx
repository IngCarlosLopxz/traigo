import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Award } from 'lucide-react';
import { StreakFlame } from './StreakFlame';
import {
  type StreakState,
  getSavedStreak,
  getLocalDateString,
  playFlameIgnitionSound,
} from '../lib/streakService';

interface FloatingStreakBadgeProps {
  isDarkMode?: boolean;
  onIgnited?: () => void;
  /** Cuando es true, se alinea en columna junto a los botones flotantes del mapa en lugar de ser flotante libre */
  inline?: boolean;
}

export const FloatingStreakBadge: React.FC<FloatingStreakBadgeProps> = ({
  isDarkMode = false,
  onIgnited,
  inline = false,
}) => {
  const [streak, setStreak] = useState<StreakState>(() => getSavedStreak());
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [isIgniting, setIsIgniting] = useState<boolean>(false);

  // Función para garantizar que la posición no se salga nunca de los bordes visibles
  const getSafePosition = (pos: { x: number; y: number }) => {
    if (typeof window === 'undefined') return pos;
    const maxX = Math.max(12, window.innerWidth - 64);
    const maxY = Math.max(64, window.innerHeight - 130);
    return {
      x: Math.max(12, Math.min(maxX, pos.x)),
      y: Math.max(64, Math.min(maxY, pos.y)),
    };
  };

  // Posición guardada para que el usuario pueda mover el fuego libremente por el mapa sin salirse
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    let initial = { x: 16, y: 80 };
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('traigo_streak_badge_pos');
        if (saved) initial = JSON.parse(saved);
      } catch {}
      return getSafePosition(initial);
    }
    return initial;
  });

  // Límites estrictos para que el drag no pueda traspasar la pantalla en ningún momento
  const [constraints, setConstraints] = useState(() => ({
    left: 12,
    right: typeof window !== 'undefined' ? Math.max(12, window.innerWidth - 64) : 320,
    top: 64,
    bottom: typeof window !== 'undefined' ? Math.max(64, window.innerHeight - 130) : 600,
  }));

  useEffect(() => {
    const handleResize = () => {
      const bounds = {
        left: 12,
        right: Math.max(12, window.innerWidth - 64),
        top: 64,
        bottom: Math.max(64, window.innerHeight - 130),
      };
      setConstraints(bounds);
      setPosition((prev) => getSafePosition(prev));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDraggingRef = useRef<boolean>(false);

  // Escuchar eventos globales de actualización de racha
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const custom = e as CustomEvent<StreakState>;
      if (custom.detail) {
        setStreak(custom.detail);
        if (custom.detail.justIgnited) {
          triggerStreakIgnition();
        }
      }
    };

    window.addEventListener('traigo_streak_updated', handleUpdate);
    return () => window.removeEventListener('traigo_streak_updated', handleUpdate);
  }, []);

  // Animación de encendido de racha con chispas y resplandor
  const triggerStreakIgnition = () => {
    setIsIgniting(true);
    playFlameIgnitionSound();

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([70, 40, 120]);
      } catch {}
    }

    onIgnited?.();

    setTimeout(() => {
      setIsIgniting(false);
    }, 2400);
  };

  // Guardar posición al soltar el drag con límites estrictos
  const handleDragEnd = (_: any, info: any) => {
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);

    const newPos = getSafePosition({
      x: position.x + info.offset.x,
      y: position.y + info.offset.y,
    });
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

  const badgeContent = (
    <div className="relative flex items-center justify-center">
      {/* ONDA DE CHOQUE Y CHISPAS AL ENCENDERSE */}
      <AnimatePresence>
        {isIgniting && (
          <>
            {/* Anillo de fuego exterior expansivo */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0.95 }}
              animate={{ scale: 2.8, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              style={{
                willChange: 'transform, opacity',
                transform: 'translateZ(0)',
              }}
              className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-red-500 blur-lg pointer-events-none -z-10"
            />

            {/* Anillo de choque brillante */}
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

            {/* Chispas de fuego que flotan */}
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
                    y: Math.sin(rad) * dist - 18,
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

      {/* BOTÓN LIMPIO SIN FONDO NEGRO: FLAMA PURA VIBRANTE CON NÚMERO */}
      <motion.button
        id={inline ? 'btn-streak-inline' : undefined}
        type="button"
        onClick={handleBadgeClick}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.9 }}
        animate={
          isIgniting
            ? {
                scale: [1, 1.48, 0.9, 1.18, 0.98, 1],
                rotate: [0, -8, 8, -4, 0],
              }
            : streak.isLitToday
            ? {
                // Animación orgánica de flama que baila y brilla en las puntas
                scaleY: [1, 1.05, 0.98, 1.04, 1],
                scaleX: [1, 0.98, 1.02, 0.99, 1],
                rotate: [-1.5, 1.5, -1, 2, -1.5],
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
          willChange: 'transform, filter',
          transform: 'translateZ(0)',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
          filter: streak.isLitToday
            ? 'drop-shadow(0 0 10px rgba(230, 149, 0, 0.85)) drop-shadow(0 0 18px rgba(248, 194, 0, 0.65)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45))'
            : 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45))',
        }}
        className={`tap group relative flex items-center justify-center p-0 bg-transparent border-0 shadow-none cursor-pointer outline-none focus:outline-none transform-gpu ${
          inline ? 'w-[clamp(38px,10.5vw,48px)] h-[clamp(38px,10.5vw,48px)] max-w-[6.2dvh] max-h-[6.2dvh]' : ''
        }`}
        title={
          streak.isLitToday
            ? `🔥 Racha encendida: ${streak.count} ${streak.count === 1 ? 'día' : 'días'}`
            : '💤 Racha apagada. Pide hoy para encenderla.'
        }
      >
        {/* Llama más grande y ancha (casi del mismo ancho del botón circular de abajo y adaptable a pantallas pequeñas) */}
        <div className="relative w-full h-full flex items-center justify-center leading-none">
          <StreakFlame
            isLit={streak.isLitToday}
            className={`${inline ? 'w-[96%] h-full' : 'w-14 h-15'} transition-all duration-300`}
          />

          {/* Número en blanco con borde oscuro, centrado y DENTRO de la llama ancha */}
          <span
            style={{
              WebkitTextStroke: '3.5px #18202c',
              paintOrder: 'stroke fill',
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
            className={`absolute ${inline ? 'bottom-[12%] text-[clamp(11px,3vw,14px)]' : 'bottom-2 text-[15px]'} inset-x-0 flex items-center justify-center font-black text-white select-none pointer-events-none tracking-tight leading-none`}
          >
            {streak.count}
          </span>
        </div>
      </motion.button>
    </div>
  );

  const modalContent = (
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

              {/* Llama gigante central sin caja negra detrás */}
              <div className="flex flex-col items-center text-center mt-2 mb-4">
                <motion.div
                  initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', damping: 18, stiffness: 320, delay: 0.08 }}
                  onClick={triggerStreakIgnition}
                  className="relative mb-3 cursor-pointer group select-none"
                  title="Toca para revivir el fuego 🔥"
                >
                  <motion.div
                    animate={
                      streak.isLitToday
                        ? {
                            scaleY: [1, 1.06, 0.98, 1.04, 1],
                            scaleX: [1, 0.98, 1.02, 0.99, 1],
                            rotate: [-1.5, 1.5, -1, 2, -1.5],
                          }
                        : {}
                    }
                    transition={{
                      duration: 1.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    style={{
                      filter: streak.isLitToday
                        ? 'drop-shadow(0 0 14px rgba(230, 149, 0, 0.9)) drop-shadow(0 0 28px rgba(248, 194, 0, 0.7))'
                        : 'none',
                    }}
                    className="relative flex items-center justify-center p-2"
                  >
                    <StreakFlame isLit={streak.isLitToday} className="w-24 h-28" />
                    <span
                      style={{
                        WebkitTextStroke: '4.5px #18202c',
                        paintOrder: 'stroke fill',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                      }}
                      className="absolute bottom-3 inset-x-0 flex items-center justify-center text-3xl font-black text-white select-none pointer-events-none tracking-tight leading-none"
                    >
                      {streak.count}
                    </span>
                  </motion.div>

                  {/* Badge de estado en el ícono */}
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${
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
                        <StreakFlame isLit={true} className="w-4 h-4.5" />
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
                  • Puedes arrastrar libremente el fuego con el dedo a cualquier parte del mapa.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
  );

  return (
    <>
      {inline ? (
        <div className="relative h-12 w-12 flex items-center justify-center select-none">
          {badgeContent}
        </div>
      ) : (
        <motion.div
          drag
          dragConstraints={constraints}
          dragMomentum={false}
          dragElastic={0}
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
          {badgeContent}
        </motion.div>
      )}

      {typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent}
    </>
  );
};

export default FloatingStreakBadge;
