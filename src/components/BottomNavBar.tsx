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
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto flex items-center gap-2 max-w-[94vw]"
    >
      {/* Botón de 3 rayas (Menú lateral) en la parte inferior */}
      {onOpenMenu && (
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menú"
          className="tap shrink-0 h-12 w-12 rounded-full bg-white border border-slate-200/90 text-slate-800 shadow-[0_12px_36px_rgba(15,23,42,0.18)] grid place-items-center cursor-pointer active:scale-95 transition-all hover:bg-slate-50"
        >
          <Menu className="h-5 w-5 stroke-[2.2]" />
        </button>
      )}

      {/* Contenedor Píldora: Fondo blanco sólido con sombra suave y limpia */}
      <div className="relative flex items-center p-1.5 bg-white border border-slate-200/90 rounded-full shadow-[0_12px_36px_rgba(15,23,42,0.18)]">
        {/* Pestaña: Viajes */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'viajes'}
          onClick={() => onTabChange('viajes')}
          className={`tap relative z-10 flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-black transition-colors duration-200 cursor-pointer ${
            activeTab === 'viajes'
              ? 'text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'viajes' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-md"
              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
            />
          )}

          <span className="relative z-10 flex items-center gap-2">
            <CarFront
              className={`w-4 h-4 ${
                activeTab === 'viajes'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Viajes</span>
          </span>

          {/* Indicador de viaje activo */}
          {hasActiveRide && (
            <span className="absolute top-1 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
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
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {activeTab === 'domicilios' && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full shadow-md"
              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
            />
          )}

          <span className="relative z-10 flex items-center gap-2">
            <UtensilsCrossed
              className={`w-4 h-4 ${
                activeTab === 'domicilios'
                  ? 'text-white stroke-[2.5]'
                  : 'text-slate-600 stroke-2'
              }`}
            />
            <span>Domicilios</span>
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-1 right-2 z-20 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
