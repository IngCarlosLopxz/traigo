import React from 'react';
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

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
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

  const tabs = [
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
  ];

  return (
    <nav
      aria-label="Navegación principal de servicios"
      className="fixed left-0 right-0 z-40 select-none pointer-events-auto flex items-center justify-center px-4"
      style={{ bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Contenedor Barra: 4 íconos perfectamente simétricos con selector alargado */}
      <div className="relative grid grid-cols-4 place-items-center w-full max-w-[300px] sm:max-w-[320px] h-14 p-1.5 bg-white rounded-full border border-slate-200/80 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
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
              className="relative z-10 w-full h-full flex items-center justify-center p-0 m-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 active:scale-95 transition-transform"
            >
              {/* Contenedor alargado tipo cápsula del selector negro (no redondo sino alargado como antes) */}
              <div className="relative flex items-center justify-center w-[56px] h-[38px] rounded-full">
                {tab.isActive && (
                  <motion.div
                    layoutId="bottom-nav-active-pill"
                    className="absolute inset-0 bg-slate-950 rounded-full shadow-sm"
                    transition={{ type: 'tween', duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                  />
                )}

                <IconComponent
                  className={`relative z-10 w-[22px] h-[22px] shrink-0 transition-colors duration-150 ${
                    tab.isActive ? 'text-white stroke-[2.3]' : 'text-slate-600 hover:text-slate-900 stroke-[2]'
                  }`}
                  aria-hidden="true"
                />

                {/* Indicador de servicio activo */}
                {tab.hasDot && (
                  <span
                    className="absolute top-1 right-2 z-20 flex h-2 w-2"
                    aria-label={tab.dotLabel}
                  >
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
