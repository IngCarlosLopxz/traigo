import React from 'react';
import { motion } from 'framer-motion';
import { Bike, CarFront, UtensilsCrossed } from 'lucide-react';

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
  const isServiciosActive = activeTab === 'carros' || activeTab === 'entregas' || activeTab === 'servicios';

  return (
    <nav
      aria-label="Navegación principal de servicios"
      className="fixed left-0 right-0 z-40 select-none pointer-events-auto flex items-center justify-center px-4"
      style={{ bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Contenedor Barra: 3 pestañas con flex: 1 uniforme, fondo blanco, sombra difusa y esquinas pill */}
      <div className="relative grid grid-cols-3 items-center w-full max-w-[420px] h-[52px] sm:h-[56px] p-1.5 sm:p-2 bg-white rounded-full border border-slate-200/70 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
        {/* Pestaña 1: Motos */}
        <button
          type="button"
          role="tab"
          aria-selected={isMotosActive}
          aria-label="Servicio de Motos"
          onClick={() => onTabChange('motos')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] sm:min-h-[48px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 rounded-full text-[13px] sm:text-[14px] font-semibold tracking-tight transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.97] ${
            isMotosActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isMotosActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full"
              transition={{ type: 'tween', duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 min-w-0 truncate">
            <Bike
              className={`w-[22px] h-[22px] shrink-0 ${
                isMotosActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">Motos</span>
          </span>

          {/* Indicador de viaje en moto activo */}
          {hasActiveRide && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2" aria-label="Viaje en curso">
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
          aria-label="Servicio de Comida y Domicilios"
          onClick={() => onTabChange('domicilios')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] sm:min-h-[48px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 rounded-full text-[13px] sm:text-[14px] font-semibold tracking-tight transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.97] ${
            isComidaActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isComidaActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full"
              transition={{ type: 'tween', duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 min-w-0 truncate">
            <UtensilsCrossed
              className={`w-[22px] h-[22px] shrink-0 ${
                isComidaActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">Comida</span>
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2" aria-label="Pedido en curso">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 3: Carros y Envíos (Módulo combinado) */}
        <button
          type="button"
          role="tab"
          aria-selected={isServiciosActive}
          aria-label="Servicio de Carros y Envíos"
          title="Carros y Envíos"
          onClick={() => onTabChange('servicios')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] sm:min-h-[48px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 rounded-full text-[13px] sm:text-[14px] font-semibold tracking-tight transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.97] ${
            isServiciosActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isServiciosActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full"
              transition={{ type: 'tween', duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 min-w-0 truncate">
            <CarFront
              className={`w-[22px] h-[22px] shrink-0 ${
                isServiciosActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="hidden min-[410px]:inline">Carros y </span>Envíos
            </span>
          </span>

          {/* Indicador de paquete o viaje en carro activo */}
          {hasActivePackageDelivery && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2" aria-label="Envío o viaje activo">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
