import React from 'react';
import { motion } from 'framer-motion';
import { Bike, CarFront, UtensilsCrossed, Package } from 'lucide-react';

export type NavTab = 'motos' | 'domicilios' | 'comida' | 'carros' | 'entregas';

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
  const isComidaActive = activeTab === 'domicilios' || activeTab === 'comida';

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto flex items-center justify-center max-w-[98vw]"
    >
      {/* Contenedor Barra: 4 columnas con cápsula exterior redondeada y sombra flotante profunda */}
      <div className="relative grid grid-cols-4 items-center h-14 sm:h-16 w-[360px] sm:w-[420px] max-w-[97vw] p-1 bg-white border border-slate-200/90 rounded-full shadow-[0_22px_55px_rgba(15,23,42,0.32),0_8px_22px_rgba(15,23,42,0.16)]">
        {/* Pestaña 1: Motos */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'motos'}
          onClick={() => onTabChange('motos')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1 sm:gap-1.5 rounded-full text-[11px] sm:text-xs font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            activeTab === 'motos'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'motos' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-1.5">
            <Bike
              className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                activeTab === 'motos'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Motos</span>
          </span>

          {/* Indicador de viaje activo */}
          {hasActiveRide && (
            <span className="absolute top-2 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 2: Comida */}
        <button
          type="button"
          role="tab"
          aria-selected={isComidaActive}
          onClick={() => onTabChange('domicilios')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1 sm:gap-1.5 rounded-full text-[11px] sm:text-xs font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            isComidaActive
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isComidaActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-1.5">
            <UtensilsCrossed
              className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                isComidaActive
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Comida</span>
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-2 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 3: Carros */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'carros'}
          onClick={() => onTabChange('carros')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1 sm:gap-1.5 rounded-full text-[11px] sm:text-xs font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            activeTab === 'carros'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'carros' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-1.5">
            <CarFront
              className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                activeTab === 'carros'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Carros</span>
          </span>
        </button>

        {/* Pestaña 4: Entregas */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'entregas'}
          onClick={() => onTabChange('entregas')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1 sm:gap-1.5 rounded-full text-[11px] sm:text-xs font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            activeTab === 'entregas'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'entregas' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-1.5">
            <Package
              className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                activeTab === 'entregas'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Entregas</span>
          </span>

          {/* Indicador de paquete activo */}
          {hasActivePackageDelivery && (
            <span className="absolute top-2 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
