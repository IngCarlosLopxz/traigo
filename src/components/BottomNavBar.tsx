import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CarTaxiFront, Utensils, Car, Package } from 'lucide-react';

export type NavTab = 'motos' | 'domicilios' | 'comida' | 'carros' | 'entregas' | 'servicios';

export interface BottomNavBarProps {
  activeTab?: NavTab;
  onTabChange?: (tab: NavTab) => void;
  onOpenMenu?: () => void;
  hasActiveRide?: boolean;
  hasActiveDelivery?: boolean;
  hasActivePackageDelivery?: boolean;
  ridesBadge?: number;
  deliveryBadge?: number;
  carsBadge?: number;
  packageBadge?: number;
  isDarkMode?: boolean;
  motocarroEnabled?: boolean;
  foodEnabled?: boolean;
  carsEnabled?: boolean;
  deliveryEnabled?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = React.memo(({
  activeTab: controlledActiveTab,
  onTabChange,
  hasActiveRide = false,
  hasActiveDelivery = false,
  hasActivePackageDelivery = false,
  ridesBadge,
  deliveryBadge,
  carsBadge,
  packageBadge,
  isDarkMode,
  motocarroEnabled = true,
  foodEnabled = true,
  carsEnabled = true,
  deliveryEnabled = true,
}) => {
  // Estado interno para interactividad independiente (Motos activa por defecto)
  const [internalTab, setInternalTab] = useState<NavTab>('motos');

  const currentTab = controlledActiveTab !== undefined ? controlledActiveTab : internalTab;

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

  const handleSelectTab = (tabId: NavTab) => {
    setInternalTab(tabId);
    onTabChange?.(tabId);
  };

  const isMotosActive = currentTab === 'motos';
  const isComidaActive = currentTab === 'comida' || currentTab === 'domicilios';
  const isCarrosActive = currentTab === 'carros';
  const isEntregasActive = currentTab === 'entregas' || currentTab === 'servicios';

  // Badges numéricos o indicadores de estado activo
  const motosBadgeCount = ridesBadge !== undefined ? ridesBadge : (hasActiveRide ? 1 : 0);
  const comidaBadgeCount = deliveryBadge !== undefined ? deliveryBadge : (hasActiveDelivery ? 1 : 0);
  const carrosBadgeCount = carsBadge !== undefined ? carsBadge : 0;
  const entregasBadgeCount = packageBadge !== undefined ? packageBadge : (hasActivePackageDelivery ? 1 : 0);

  const navItems = useMemo(
    () => {
      const items = [];
      if (motocarroEnabled !== false) {
        items.push({
          id: 'motos' as NavTab,
          label: 'Vehículos',
          icon: CarTaxiFront,
          isActive: isMotosActive,
          badgeCount: motosBadgeCount,
          hasDot: motosBadgeCount > 0 || hasActiveRide,
          dotLabel: 'Viaje activo',
        });
      }
      if (foodEnabled !== false) {
        items.push({
          id: 'comida' as NavTab,
          label: 'Comida',
          icon: Utensils,
          isActive: isComidaActive,
          badgeCount: comidaBadgeCount,
          hasDot: comidaBadgeCount > 0 || hasActiveDelivery,
          dotLabel: 'Pedido activo',
        });
      }
      if (carsEnabled !== false) {
        items.push({
          id: 'carros' as NavTab,
          label: 'Carros',
          icon: Car,
          isActive: isCarrosActive,
          badgeCount: carrosBadgeCount,
          hasDot: carrosBadgeCount > 0,
          dotLabel: 'Viajes programados',
        });
      }
      if (deliveryEnabled !== false) {
        items.push({
          id: 'entregas' as NavTab,
          label: 'Envíos',
          icon: Package,
          isActive: isEntregasActive,
          badgeCount: entregasBadgeCount,
          hasDot: entregasBadgeCount > 0 || hasActivePackageDelivery,
          dotLabel: 'Envío activo',
        });
      }
      return items;
    },
    [
      motocarroEnabled,
      foodEnabled,
      carsEnabled,
      deliveryEnabled,
      isMotosActive,
      isComidaActive,
      isCarrosActive,
      isEntregasActive,
      motosBadgeCount,
      comidaBadgeCount,
      carrosBadgeCount,
      entregasBadgeCount,
      hasActiveRide,
      hasActiveDelivery,
      hasActivePackageDelivery,
    ]
  );

  if (navItems.length === 0) return null;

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
        aria-label="Navegación de servicios"
        style={{
          transform: 'translate3d(-50%, 0, 0)',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
        className="fixed bottom-6 left-1/2 z-50 select-none pointer-events-auto transform-gpu"
      >
      {/* Contenedor flotante tipo cápsula (pill design) con soporte completo para modo claro y oscuro */}
      <div
        className={`w-[350px] max-w-[calc(100vw-32px)] border shadow-2xl rounded-full px-2 py-1.5 flex items-center justify-between gap-1 transition-colors duration-200 ${
          isDark
            ? 'bg-slate-900/95 backdrop-blur-md border-slate-800 shadow-black/60'
            : 'bg-white/95 backdrop-blur-md border-gray-100 shadow-black/10'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const showNumericBadge = item.badgeCount > 0;
          const displayBadgeValue = item.badgeCount > 99 ? '99+' : item.badgeCount;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.isActive}
              aria-label={item.label}
              title={item.label}
              onClick={() => handleSelectTab(item.id)}
              className={`group relative transform-gpu flex-1 h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-95 ${
                item.isActive
                  ? (isDark ? 'text-slate-950 font-bold' : 'text-white font-bold')
                  : (isDark ? 'text-slate-400 hover:text-white' : 'text-gray-500 hover:text-black')
              }`}
            >
              {/* Píldora activa con contraste perfecto en modo claro y oscuro */}
              {item.isActive && (
                <motion.div
                  layoutId="active-pill"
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

                {/* Bolita verde arriba con número visible */}
                {item.hasDot && (
                  showNumericBadge ? (
                    <span
                      className="absolute -top-1.5 -right-2.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black font-mono flex items-center justify-center leading-none text-white bg-emerald-500 shadow-xs"
                      aria-label={`${item.label}: ${displayBadgeValue}`}
                    >
                      {displayBadgeValue}
                    </span>
                  ) : (
                    <span
                      className="absolute -top-1 -right-1.5 z-20 flex h-2 w-2"
                      aria-label={item.dotLabel}
                    >
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                  )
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

BottomNavBar.displayName = 'BottomNavBar';

export default BottomNavBar;
