import React from 'react';
import { CarFront, UtensilsCrossed } from 'lucide-react';

export type NavTab = 'viajes' | 'domicilios';

interface BottomNavBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  hasActiveRide?: boolean;
  hasActiveDelivery?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onTabChange,
  hasActiveRide = false,
  hasActiveDelivery = false,
}) => {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto"
    >
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-900 border border-slate-800 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        {/* Pestaña: Viajes */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'viajes'}
          onClick={() => onTabChange('viajes')}
          className={`tap relative flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-black transition-all duration-200 cursor-pointer ${
            activeTab === 'viajes'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <CarFront className={`w-4 h-4 ${activeTab === 'viajes' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span>Viajes</span>

          {/* Indicador de viaje en curso */}
          {hasActiveRide && (
            <span className="absolute top-1 right-2 flex h-2 w-2">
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
          className={`tap relative flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-black transition-all duration-200 cursor-pointer ${
            activeTab === 'domicilios'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <UtensilsCrossed className={`w-4 h-4 ${activeTab === 'domicilios' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span>Domicilios</span>

          {/* Indicador de domicilio en curso */}
          {hasActiveDelivery && (
            <span className="absolute top-1 right-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 ring-2 ring-slate-900" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
