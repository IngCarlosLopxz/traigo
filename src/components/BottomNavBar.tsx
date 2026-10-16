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
}

export const BottomNavBar: React.FC<BottomNavBarProps> = React.memo(({
  activeTab: controlledActiveTab,
  onTabChange,
  hasActiveRide = false,
  hasActiveDelivery = false,
  hasActivePackageDelivery = false,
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

  const navItems = useMemo(
    () => [
      {
        id: 'motos' as NavTab,
        label: 'Motos',
        icon: Bike,
        isActive: isMotosActive,
        hasDot: hasActiveRide,
        dotLabel: 'Viaje activo',
      },
      {
        id: 'comida' as NavTab,
        label: 'Comida',
        icon: Utensils,
        isActive: isComidaActive,
        hasDot: hasActiveDelivery,
        dotLabel: 'Pedido activo',
      },
      {
        id: 'carros' as NavTab,
        label: 'Carros',
        icon: Car,
        isActive: isCarrosActive,
        hasDot: false,
        dotLabel: '',
      },
      {
        id: 'entregas' as NavTab,
        label: 'Envíos',
        icon: Package,
        isActive: isEntregasActive,
        hasDot: hasActivePackageDelivery,
        dotLabel: 'Envío activo',
      },
    ],
    [
      isMotosActive,
      isComidaActive,
      isCarrosActive,
      isEntregasActive,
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
      {/* Contenedor flotante tipo cápsula (pill design) - Fondo blanco sólido, sin glassmorphism */}
      <div className="w-[340px] max-w-[calc(100vw-32px)] bg-white border border-gray-100 shadow-2xl rounded-full px-2 py-2 flex items-center justify-between">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.isActive}
              aria-label={item.label}
              title={item.label}
              onClick={() => handleSelectTab(item.id)}
              className={`relative flex-1 h-11 flex items-center justify-center rounded-full bg-transparent cursor-pointer transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black active:scale-95 ${
                item.isActive ? 'text-white' : 'text-gray-500 hover:text-black'
              }`}
            >
              {/* Píldora negra activa sólida con transición animada suave y puramente horizontal */}
              {item.isActive && (
                <motion.div
                  layoutId="active-pill"
                  layout="position"
                  className="absolute inset-0 bg-black rounded-full pointer-events-none"
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 32,
                    mass: 0.8,
                  }}
                />
              )}

              {/* Ícono centrado con flex-shrink-0 estricto para evitar cualquier deformación */}
              <div className="relative z-10 w-5 h-5 flex-shrink-0 shrink-0 flex items-center justify-center pointer-events-none">
                <Icon
                  className={`w-5 h-5 flex-shrink-0 shrink-0 transition-colors duration-200 ${
                    item.isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'
                  }`}
                  aria-hidden="true"
                />
              </div>

              {/* Indicador sutil de servicio activo si aplica */}
              {item.hasDot && (
                <span
                  className="absolute top-2 right-3 z-20 flex h-2 w-2"
                  aria-label={item.dotLabel}
                >
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
});

BottomNavBar.displayName = 'BottomNavBar';

export default BottomNavBar;
