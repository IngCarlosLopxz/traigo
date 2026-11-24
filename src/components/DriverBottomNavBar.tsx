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

  const count = navItems.length;
  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.isActive)
  );
  const leftPct = (activeIndex * 100) / count;
  const rightPct = ((count - 1 - activeIndex) * 100) / count;
  const clipPathValue = `inset(0% ${rightPct.toFixed(4)}% 0% ${leftPct.toFixed(4)}% round 9999px)`;
  const gridColsStyle = { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` };

  return (
    <>
      {/* Efecto blur igualado a la altura de la barra de navegación, con menor tonalidad y oculto en modo horizontal/expandido */}
      <div
        aria-hidden="true"
        style={{
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: 'calc(108px + env(safe-area-inset-bottom, 0px))',
          zIndex: 49,
          background: isDark
            ? 'rgba(15, 23, 42, 0.15)'
            : 'rgba(255, 255, 255, 0.15)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.4) 18%, black 45%, black 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.4) 18%, black 45%, black 100%)',
        }}
        className="fixed inset-x-0 bottom-0 pointer-events-none select-none transition-colors duration-200 landscape:hidden md:hidden"
      />
      <nav
        role="tablist"
        aria-label="Navegación del conductor"
        style={{
          bottom: 'calc(34px + env(safe-area-inset-bottom, 0px))',
          transform: 'translate3d(-50%, 0, 0)',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
        className="fixed left-1/2 z-50 select-none pointer-events-auto"
      >
        {/* Contenedor flotante tipo cápsula con soporte completo para modo claro y oscuro */}
        <div
          className={`w-[350px] max-w-[calc(100vw-32px)] border shadow-2xl rounded-full px-2 py-1.5 transition-colors duration-200 ${
            isDark
              ? 'bg-slate-900/95 backdrop-blur-md border-slate-800 shadow-black/60'
              : 'bg-white/95 backdrop-blur-md border-gray-100 shadow-black/10'
          }`}
        >
          <div className="relative w-full">
            {/* Capa base: Botones interactivos con íconos y texto inactivos */}
            <div className="relative z-10 grid w-full items-center" style={gridColsStyle}>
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
                    onPointerDown={(e) => {
                      if (e.button === 0 || e.pointerType === 'touch') {
                        onTabChange(item.id);
                      }
                    }}
                    onClick={() => onTabChange(item.id)}
                    className={`group relative h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isDark ? 'text-slate-400 hover:text-white' : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    <div className="relative flex items-center justify-center flex-shrink-0 shrink-0 pointer-events-none mb-0.5">
                      <Icon
                        className="w-5 h-5 flex-shrink-0 shrink-0 stroke-[1.8]"
                        aria-hidden="true"
                      />

                      {shouldShowBadge && (
                        <span
                          className="absolute -top-1.5 -right-2.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black font-mono flex items-center justify-center leading-none text-white bg-emerald-500 shadow-xs"
                          aria-label={`${item.label}: ${badgeValue}`}
                        >
                          {badgeValue}
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] leading-tight py-0.5 font-medium tracking-tight truncate max-w-full px-1 pointer-events-none">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Capa superior recortada por clip-path: píldora activa de ancho constante sin pausas ni deformaciones */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{ clipPath: clipPathValue }}
              transition={{
                type: 'spring',
                stiffness: 460,
                damping: 38,
                mass: 0.75,
              }}
              style={{
                ...gridColsStyle,
                willChange: 'clip-path',
              }}
              className={`pointer-events-none absolute inset-0 z-20 grid w-full items-center shadow-sm ${
                isDark ? 'bg-white text-slate-950' : 'bg-black text-white'
              }`}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const shouldShowBadge = item.badge !== undefined && item.badge !== null && (item.badge > 0 || item.showZero);
                const badgeValue = item.badge !== undefined && item.badge > 99 ? '99+' : item.badge;

                return (
                  <div
                    key={`active-overlay-${item.id}`}
                    className="h-[52px] min-w-0 flex flex-col items-center justify-center"
                  >
                    <div className="relative flex items-center justify-center flex-shrink-0 shrink-0 mb-0.5">
                      <Icon
                        className="w-5 h-5 flex-shrink-0 shrink-0 stroke-[2.2]"
                        aria-hidden="true"
                      />

                      {shouldShowBadge && (
                        <span
                          className="absolute -top-1.5 -right-2.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black font-mono flex items-center justify-center leading-none text-white bg-emerald-500 shadow-xs"
                        >
                          {badgeValue}
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] leading-tight py-0.5 font-bold tracking-tight truncate max-w-full px-1">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </nav>
    </>
  );
});

DriverBottomNavBar.displayName = 'DriverBottomNavBar';

export default DriverBottomNavBar;
