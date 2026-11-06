import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Navigation, History, DollarSign, Users } from 'lucide-react';

export type DriverNavTab = 'map' | 'history' | 'wallet' | 'guilds' | 'messages';

export interface DriverBottomNavBarProps {
  activeTab: DriverNavTab;
  onTabChange: (tab: DriverNavTab) => void;
  mapBadge?: number;
  tripsBadge?: number;
  earningsBadge?: number;
  guildsBadge?: number;
  isDarkMode?: boolean;
}

export const DriverBottomNavBar: React.FC<DriverBottomNavBarProps> = React.memo(({
  activeTab,
  onTabChange,
  mapBadge = 0,
  tripsBadge = 0,
  earningsBadge = 0,
  guildsBadge = 0,
  isDarkMode,
}) => {
  // Detección reactiva e instantánea de modo oscuro
  const [htmlHasDark, setHtmlHasDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkDark = () => {
      setHtmlHasDark(document.documentElement.classList.contains('dark'));
    };
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const isDark = isDarkMode !== undefined ? isDarkMode : htmlHasDark;

  const navItems = useMemo(
    () => [
      {
        id: 'map' as DriverNavTab,
        label: 'Mapa',
        icon: Navigation,
        isActive: activeTab === 'map',
        badge: mapBadge,
        showZero: false,
      },
      {
        id: 'history' as DriverNavTab,
        label: 'Viajes',
        icon: History,
        isActive: activeTab === 'history',
        badge: tripsBadge,
        showZero: true,
      },
      {
        id: 'wallet' as DriverNavTab,
        label: 'Ganancias',
        icon: DollarSign,
        isActive: activeTab === 'wallet',
        badge: earningsBadge,
        showZero: true,
      },
      {
        id: 'guilds' as DriverNavTab,
        label: 'Gremios',
        icon: Users,
        isActive: activeTab === 'guilds',
        badge: guildsBadge,
        showZero: false,
      },
    ],
    [activeTab, mapBadge, tripsBadge, earningsBadge, guildsBadge]
  );

  return (
    <>
      {/* Difuminado de esquina a esquina desde la mitad de la barra hacia abajo */}
      <div
        aria-hidden="true"
        style={{
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '74px',
          zIndex: 49,
          background: isDark
            ? 'linear-gradient(to bottom, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.82) 38%, rgba(15, 23, 42, 0.98) 62%, #0f172a 100%)'
            : 'linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.82) 38%, rgba(255, 255, 255, 0.98) 62%, #ffffff 100%)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.85) 35%, black 60%, black 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.85) 35%, black 60%, black 100%)',
        }}
        className="fixed inset-x-0 bottom-0 pointer-events-none select-none transform-gpu transition-colors duration-200"
      />
      <nav
        role="tablist"
        aria-label="Navegación del conductor"
        style={{
          transform: 'translate3d(-50%, 0, 0)',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
        className="fixed bottom-6 left-1/2 z-50 select-none pointer-events-auto transform-gpu"
      >
      {/* Contenedor flotante tipo cápsula con soporte completo para modo claro y oscuro */}
      <div
        className={`w-[350px] max-w-[calc(100vw-32px)] border shadow-2xl rounded-full px-2 py-1.5 flex items-center justify-between gap-1 transition-colors duration-200 ${
          isDark
            ? 'bg-slate-900/95 backdrop-blur-md border-slate-800 shadow-black/60'
            : 'bg-white/95 backdrop-blur-md border-gray-100 shadow-black/10'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const shouldShowBadge = item.badge !== undefined && item.badge !== null && (item.badge > 0 || item.showZero);
          const badgeValue = item.badge !== undefined && item.badge > 99 ? '99+' : item.badge;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.isActive}
              aria-label={item.label}
              title={item.label}
              onClick={() => onTabChange(item.id)}
              className={`group relative transform-gpu flex-1 h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-95 ${
                item.isActive
                  ? (isDark ? 'text-slate-950 font-bold' : 'text-white font-bold')
                  : (isDark ? 'text-slate-400 hover:text-white' : 'text-gray-500 hover:text-black')
              }`}
            >
              {/* Píldora activa con contraste perfecto en modo claro y oscuro */}
              {item.isActive && (
                <motion.div
                  layoutId="driver-active-pill"
                  layout="position"
                  style={{
                    transform: 'translateZ(0)',
                    willChange: 'transform',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                  className={`absolute inset-0 rounded-full pointer-events-none shadow-sm transform-gpu ${
                    isDark ? 'bg-white' : 'bg-black'
                  }`}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 32,
                    mass: 0.8,
                  }}
                />
              )}

              {/* Contenedor de ícono centrado con flex-shrink-0 */}
              <div className="relative z-10 flex items-center justify-center flex-shrink-0 shrink-0 pointer-events-none mb-0.5">
                <Icon
                  className={`w-5 h-5 flex-shrink-0 shrink-0 transition-transform duration-200 ${
                    item.isActive ? 'stroke-[2.2] scale-105' : 'stroke-[1.8] group-hover:scale-105'
                  }`}
                  aria-hidden="true"
                />

                {/* Indicador numérico (Badge) en lugar del puntico */}
                {shouldShowBadge && (
                  <span
                    className="absolute -top-1.5 -right-2.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black font-mono flex items-center justify-center leading-none text-white bg-emerald-500 shadow-xs"
                    aria-label={`${item.label}: ${badgeValue}`}
                  >
                    {badgeValue}
                  </span>
                )}
              </div>

              {/* Texto descriptivo compacto debajo del ícono */}
              <span
                className={`relative z-10 text-[10px] leading-tight font-medium tracking-tight truncate max-w-full px-1 pointer-events-none transition-colors duration-200 ${
                  item.isActive
                    ? (isDark ? 'text-slate-950 font-bold' : 'text-white font-semibold')
                    : (isDark ? 'text-slate-400 group-hover:text-white' : 'text-gray-500 group-hover:text-black')
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
      </nav>
    </>
  );
});

DriverBottomNavBar.displayName = 'DriverBottomNavBar';

export default DriverBottomNavBar;
