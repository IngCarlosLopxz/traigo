import React from 'react';
import { motion } from 'framer-motion';
import { Bike, CarFront, UtensilsCrossed, Package } from 'lucide-react';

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
  const isComidaActive = activeTab === 'domicilios' || activeTab === 'comida';
  const isServiciosActive = activeTab === 'carros' || activeTab === 'entregas' || activeTab === 'servicios';

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto flex items-center justify-center max-w-[98vw]"
    >
      {/* Contenedor Barra: 3 pestañas principales (Motos, Comida, Carros & Envíos) */}
      <div className="relative grid grid-cols-3 items-center h-16 sm:h-18 w-[360px] sm:w-[440px] max-w-[98vw] p-1.5 bg-white border border-slate-200/90 rounded-full shadow-[0_25px_60px_rgba(15,23,42,0.35),0_10px_25px_rgba(15,23,42,0.18)]">
        {/* Pestaña 1: Motos */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'motos'}
          onClick={() => onTabChange('motos')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-sm font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            activeTab === 'motos'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'motos' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
            <Bike
              className={`w-5 h-5 sm:w-5.5 sm:h-5.5 ${
                activeTab === 'motos'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-[2.2]'
              }`}
            />
            <span>Motos</span>
          </span>

          {/* Indicador de viaje activo */}
          {hasActiveRide && (
            <span className="absolute top-2.5 right-2.5 z-20 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 2: Comida */}
        <button
          type="button"
          role="tab"
          aria-selected={isComidaActive}
          onClick={() => onTabChange('domicilios')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-sm font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            isComidaActive
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isComidaActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
            <UtensilsCrossed
              className={`w-5 h-5 sm:w-5.5 sm:h-5.5 ${
                isComidaActive
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-[2.2]'
              }`}
            />
            <span>Comida</span>
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-2.5 right-2.5 z-20 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 3: Carros & Envíos (Módulo combinado) */}
        <button
          type="button"
          role="tab"
          aria-selected={isServiciosActive}
          onClick={() => onTabChange('servicios')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-sm font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            isServiciosActive
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isServiciosActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
            <div className="flex items-center -space-x-1.5 shrink-0">
              <CarFront
                className={`w-4.5 h-4.5 sm:w-5 sm:h-5 ${
                  isServiciosActive
                    ? 'text-white stroke-[2.5]'
                    : 'text-slate-600 stroke-[2.2]'
                }`}
              />
              <Package
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  isServiciosActive
                    ? 'text-emerald-400 stroke-[2.5]'
                    : 'text-slate-500 stroke-[2.2]'
                }`}
              />
            </div>
            <span className="truncate">Carros & Envíos</span>
          </span>

          {/* Indicador de paquete o viaje activo */}
          {hasActivePackageDelivery && (
            <span className="absolute top-2.5 right-2.5 z-20 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
