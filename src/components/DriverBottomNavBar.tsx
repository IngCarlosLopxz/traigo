import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Navigation, History, DollarSign, MessageCircle } from 'lucide-react';

export type DriverNavTab = 'map' | 'history' | 'wallet' | 'messages';

export interface DriverBottomNavBarProps {
  activeTab: DriverNavTab;
  onTabChange: (tab: DriverNavTab) => void;
  mapBadge?: number;
  tripsBadge?: number;
  earningsBadge?: number;
  messagesBadge?: number;
}

export const DriverBottomNavBar: React.FC<DriverBottomNavBarProps> = React.memo(({
  activeTab,
  onTabChange,
  mapBadge = 0,
  tripsBadge = 0,
  earningsBadge = 0,
  messagesBadge = 0,
}) => {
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
        id: 'messages' as DriverNavTab,
        label: 'Mensajes',
        icon: MessageCircle,
        isActive: activeTab === 'messages',
        badge: messagesBadge,
        showZero: false,
      },
    ],
    [activeTab, mapBadge, tripsBadge, earningsBadge, messagesBadge]
  );

  return (
    <nav
      role="tablist"
      aria-label="Navegación del conductor"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none pointer-events-auto"
    >
      {/* Contenedor flotante tipo cápsula (pill design) - Compacto y estilizado idéntico al cliente */}
      <div className="w-[350px] max-w-[calc(100vw-32px)] bg-white border border-gray-100 shadow-2xl shadow-black/10 rounded-full px-2 py-1.5 flex items-center justify-between gap-1">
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
              className={`group relative flex-1 h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black active:scale-95 ${
                item.isActive ? 'text-white' : 'text-gray-500 hover:text-black'
              }`}
            >
              {/* Píldora negra activa sólida con transición animada suave */}
              {item.isActive && (
                <motion.div
                  layoutId="driver-active-pill"
                  layout="position"
                  className="absolute inset-0 bg-black rounded-full pointer-events-none shadow-sm"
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
                    className={`absolute -top-1.5 -right-2.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black font-mono flex items-center justify-center leading-none text-white shadow-xs transition-all ${
                      item.isActive
                        ? 'bg-emerald-500 ring-2 ring-black'
                        : 'bg-emerald-500 ring-2 ring-white'
                    }`}
                    aria-label={`${item.label}: ${badgeValue}`}
                  >
                    {badgeValue}
                  </span>
                )}
              </div>

              {/* Texto descriptivo compacto debajo del ícono */}
              <span
                className={`relative z-10 text-[10px] leading-tight font-medium tracking-tight truncate max-w-full px-1 pointer-events-none transition-colors duration-200 ${
                  item.isActive ? 'text-white font-semibold' : 'text-gray-500 group-hover:text-black'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});

DriverBottomNavBar.displayName = 'DriverBottomNavBar';

export default DriverBottomNavBar;
