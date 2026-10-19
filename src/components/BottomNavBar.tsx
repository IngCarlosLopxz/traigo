import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Bike, Utensils, Car, Package } from 'lucide-react';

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
}) => {
  // Estado interno para interactividad independiente (Motos activa por defecto)
  const [internalTab, setInternalTab] = useState<NavTab>('motos');

  const currentTab = controlledActiveTab !== undefined ? controlledActiveTab : internalTab;

  const handleSelectTab = (tabId: NavTab) => {
    setInternalTab(tabId);
    onTabChange?.(tabId);
  };

  const isMotosActive = currentTab === 'motos';
  const isComidaActive = currentTab === 'comida' || currentTab === 'domicilios';
  const isCarrosActive = currentTab === 'carros';
  const isEntregasActive = currentTab === 'entregas' || currentTab === 'servicios';

  // Si se proveen badges numéricos explícitos o valores visuales simulados (comida, carros, envíos)
  const motosBadgeCount = ridesBadge !== undefined ? ridesBadge : (hasActiveRide ? 1 : 0);
  const comidaBadgeCount = deliveryBadge !== undefined ? deliveryBadge : (hasActiveDelivery ? 1 : 3);
  const carrosBadgeCount = carsBadge !== undefined ? carsBadge : 2;
  const entregasBadgeCount = packageBadge !== undefined ? packageBadge : (hasActivePackageDelivery ? 1 : 1);

  const navItems = useMemo(
    () => [
      {
        id: 'motos' as NavTab,
        label: 'Motos',
        icon: Bike,
        isActive: isMotosActive,
        badgeCount: motosBadgeCount,
        hasDot: motosBadgeCount > 0 || hasActiveRide,
        dotLabel: 'Viaje activo',
      },
      {
        id: 'comida' as NavTab,
        label: 'Comida',
        icon: Utensils,
        isActive: isComidaActive,
        badgeCount: comidaBadgeCount,
        hasDot: comidaBadgeCount > 0 || hasActiveDelivery,
        dotLabel: 'Pedido activo',
      },
      {
        id: 'carros' as NavTab,
        label: 'Carros',
        icon: Car,
        isActive: isCarrosActive,
        badgeCount: carrosBadgeCount,
        hasDot: carrosBadgeCount > 0,
        dotLabel: 'Viajes programados',
      },
      {
        id: 'entregas' as NavTab,
        label: 'Envíos',
        icon: Package,
        isActive: isEntregasActive,
        badgeCount: entregasBadgeCount,
        hasDot: entregasBadgeCount > 0 || hasActivePackageDelivery,
        dotLabel: 'Envío activo',
      },
    ],
    [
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

  return (
    <nav
      role="tablist"
      aria-label="Navegación de servicios"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none pointer-events-auto"
    >
      {/* Contenedor flotante tipo cápsula (pill design) - Compacto y estilizado */}
      <div className="w-[350px] max-w-[calc(100vw-32px)] bg-white border border-gray-100 shadow-2xl shadow-black/10 rounded-full px-2 py-1.5 flex items-center justify-between gap-1">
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
              className={`group relative flex-1 h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black active:scale-95 ${
                item.isActive ? 'text-white' : 'text-gray-500 hover:text-black'
              }`}
            >
              {/* Píldora negra activa sólida con transición animada suave */}
              {item.isActive && (
                <motion.div
                  layoutId="active-pill"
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

                {/* Bolita verde arriba con número visible */}
                {item.hasDot && (
                  showNumericBadge ? (
                    <span
                      className={`absolute -top-1.5 -right-2.5 z-20 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black font-mono flex items-center justify-center leading-none text-white shadow-xs transition-[box-shadow] ${
                        item.isActive
                          ? 'bg-emerald-500 ring-2 ring-black duration-150 delay-200'
                          : 'bg-emerald-500 ring-2 ring-white duration-100 delay-0'
                      }`}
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
                      <span
                        className={`relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 transition-[box-shadow] ${
                          item.isActive
                            ? 'ring-black duration-150 delay-200'
                            : 'ring-white duration-100 delay-0'
                        }`}
                      />
                    </span>
                  )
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

BottomNavBar.displayName = 'BottomNavBar';

export default BottomNavBar;
