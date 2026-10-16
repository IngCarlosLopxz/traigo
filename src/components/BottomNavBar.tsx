import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Bike, UtensilsCrossed, CarFront, Package } from 'lucide-react';

export type NavTab = 'motos' | 'domicilios' | 'comida' | 'carros' | 'entregas' | 'servicios';

interface BottomNavBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenMenu?: () => void;
  hasActiveRide?: boolean;
  hasActiveDelivery?: boolean;
  hasActivePackageDelivery?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = React.memo(({
  activeTab,
  onTabChange,
  hasActiveRide = false,
  hasActiveDelivery = false,
  hasActivePackageDelivery = false,
}) => {
  const isMotosActive = activeTab === 'motos';
  const isComidaActive = activeTab === 'domicilios' || activeTab === 'comida';
  const isCarrosActive = activeTab === 'carros';
  const isEntregasActive = activeTab === 'entregas' || activeTab === 'servicios';

  const tabs = useMemo(() => [
    {
      id: 'motos' as NavTab,
      label: 'Motos',
      isActive: isMotosActive,
      onClick: () => onTabChange('motos'),
      icon: Bike,
      hasDot: hasActiveRide,
      dotLabel: 'Viaje en curso',
    },
    {
      id: 'domicilios' as NavTab,
      label: 'Comida',
      isActive: isComidaActive,
      onClick: () => onTabChange('domicilios'),
      icon: UtensilsCrossed,
      hasDot: hasActiveDelivery,
      dotLabel: 'Pedido en curso',
    },
    {
      id: 'carros' as NavTab,
      label: 'Carros',
      isActive: isCarrosActive,
      onClick: () => onTabChange('carros'),
      icon: CarFront,
      hasDot: false,
      dotLabel: '',
    },
    {
      id: 'entregas' as NavTab,
      label: 'Envíos',
      isActive: isEntregasActive,
      onClick: () => onTabChange('entregas'),
      icon: Package,
      hasDot: hasActivePackageDelivery,
      dotLabel: 'Envío activo',
    },
  ], [isMotosActive, isComidaActive, isCarrosActive, isEntregasActive, hasActiveRide, hasActiveDelivery, hasActivePackageDelivery, onTabChange]);

  return (
    <nav
      aria-label="Navegación principal de servicios"
      className="fixed left-0 right-0 z-40 select-none pointer-events-auto flex items-center justify-center px-4 gpu-layer"
      style={{
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        transform: 'translate3d(0, 0, 0)',
      }}
    >
      {/* Contenedor Barra: 4 íconos con aceleración GPU composited */}
      <div className="relative grid grid-cols-4 items-center w-[calc(100%-24px)] max-w-[380px] sm:max-w-[420px] h-[54px] sm:h-[58px] p-1.5 bg-white rounded-full border border-slate-200/80 shadow-[0_8px_24px_rgba(0,0,0,0.12)] gap-1 gpu-layer">
        {tabs.map((tab) => {
          const IconComponent = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.isActive}
              aria-label={tab.label}
              title={tab.label}
              onClick={tab.onClick}
              className="tap relative z-10 w-full h-full flex items-center justify-center p-0 m-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 active:scale-[0.98] transition-transform"
            >
              {/* Selector negro ocupando todo el espacio del ítem seleccionado */}
              {tab.isActive && (
                <motion.div
                  layoutId="bottom-nav-active-pill"
                  className="absolute inset-0 bg-slate-950 rounded-full shadow-sm gpu-layer"
                  transition={{ type: 'tween', duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
                />
              )}

              {/* Ícono centrado dentro del selector */}
              <IconComponent
                className={`relative z-10 w-[22px] h-[22px] shrink-0 transition-colors duration-150 ${
                  tab.isActive ? 'text-white stroke-[2.3]' : 'text-slate-600 hover:text-slate-900 stroke-[2]'
                }`}
                aria-hidden="true"
              />

              {/* Indicador de servicio activo */}
              {tab.hasDot && (
                <span
                  className="absolute top-2 right-3 z-20 flex h-2 w-2"
                  aria-label={tab.dotLabel}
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
