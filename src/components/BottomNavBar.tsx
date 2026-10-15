import React from 'react';
import { motion } from 'framer-motion';
import { CarFront, UtensilsCrossed, Menu } from 'lucide-react';

export type NavTab = 'viajes' | 'domicilios';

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
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto flex items-center gap-2.5 max-w-[92vw]"
    >
      {/* Botón de 3 rayas (Menú lateral de ajustes/perfil) */}
      {onOpenMenu && (
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menú"
          className="tap shrink-0 h-12 w-12 rounded-full bg-slate-900 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-800 shadow-[0_12px_36px_rgba(0,0,0,0.45)] grid place-items-center cursor-pointer active:scale-95 transition-transform"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Píldora de navegación con deslizamiento fluido de pestaña */}
      <div className="relative flex items-center p-1.5 bg-slate-900 border border-slate-800 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        {/* Pestaña: Viajes */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'viajes'}
          onClick={() => onTabChange('viajes')}
          className={`tap relative z-10 flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-black transition-colors duration-200 cursor-pointer ${
            activeTab === 'viajes'
              ? 'text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {activeTab === 'viajes' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-800 border border-slate-700/80 rounded-full shadow-inner"
              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
            />
          )}

          <span className="relative z-10 flex items-center gap-2">
            <CarFront
              className={`w-4 h-4 ${
                activeTab === 'viajes'
                  ? 'text-emerald-400 stroke-[2.5]'
                  : 'text-slate-400 stroke-2'
              }`}
            />
            <span>Viajes</span>
          </span>

          {/* Indicador de viaje activo */}
          {hasActiveRide && (
            <span className="absolute top-1 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 ring-2 ring-slate-900" />
            </span>
          )}
        </button>

        {/* Pestaña: Domicilios */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'domicilios'}
          onClick={() => onTabChange('domicilios')}
          className={`tap relative z-10 flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-black transition-colors duration-200 cursor-pointer ${
            activeTab === 'domicilios'
              ? 'text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {activeTab === 'domicilios' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-800 border border-slate-700/80 rounded-full shadow-inner"
              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
            />
          )}

          <span className="relative z-10 flex items-center gap-2">
            <UtensilsCrossed
              className={`w-4 h-4 ${
                activeTab === 'domicilios'
                  ? 'text-emerald-400 stroke-[2.5]'
                  : 'text-slate-400 stroke-2'
              }`}
            />
            <span>Domicilios</span>
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-1 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 ring-2 ring-slate-900" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
