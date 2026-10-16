import React from 'react';
import { motion } from 'framer-motion';
import { Bike, CarFront, UtensilsCrossed, Menu } from 'lucide-react';

export type NavTab = 'motos' | 'domicilios' | 'comida' | 'carros';

interface BottomNavBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenMenu?: () => void;
  hasActiveRide?: boolean;
  hasActiveDelivery?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onTabChange,
  onOpenMenu,
  hasActiveRide = false,
  hasActiveDelivery = false,
}) => {
  const isComidaActive = activeTab === 'domicilios' || activeTab === 'comida';

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto flex items-center gap-2.5 max-w-[96vw]"
    >
      {/* Botón de 3 rayas (Menú lateral) circular */}
      {onOpenMenu && (
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menú"
          className="tap shrink-0 h-13 w-13 sm:h-14 sm:w-14 rounded-full bg-white border border-slate-200/90 text-slate-800 shadow-[0_14px_40px_rgba(15,23,42,0.18)] grid place-items-center cursor-pointer active:scale-95 transition-all hover:bg-slate-50"
        >
          <Menu className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.2]" />
        </button>
      )}

      {/* Contenedor Barra: Dividido en 3 columnas exactamente iguales (33.33% cada una) */}
      <div className="relative grid grid-cols-3 items-center h-13 sm:h-14 w-[310px] sm:w-[350px] p-1.5 bg-white border border-slate-200/90 rounded-full shadow-[0_14px_40px_rgba(15,23,42,0.18)]">
        {/* Pestaña 1: Motos (33.33%) */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'motos'}
          onClick={() => onTabChange('motos')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-[13px] font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            activeTab === 'motos'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'motos' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-sm"
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
            <Bike
              className={`w-4.5 h-4.5 sm:w-5 sm:h-5 ${
                activeTab === 'motos'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Motos</span>
          </span>

          {/* Indicador de viaje activo */}
          {hasActiveRide && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 2: Comida (33.33%) */}
        <button
          type="button"
          role="tab"
          aria-selected={isComidaActive}
          onClick={() => onTabChange('domicilios')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-[13px] font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            isComidaActive
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isComidaActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-sm"
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
            <UtensilsCrossed
              className={`w-4.5 h-4.5 sm:w-5 sm:h-5 ${
                isComidaActive
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Comida</span>
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 3: Carros (33.33%) */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'carros'}
          onClick={() => onTabChange('carros')}
          className={`tap relative z-10 h-full w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-[13px] font-black tracking-tight transition-colors duration-200 cursor-pointer ${
            activeTab === 'carros'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'carros' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-sm"
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
            <CarFront
              className={`w-4.5 h-4.5 sm:w-5 sm:h-5 ${
                activeTab === 'carros'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Carros</span>
          </span>
        </button>
      </div>
    </nav>
  );
};
