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

  return (
    <nav
      aria-label="Navegación principal de servicios"
      className="fixed left-0 right-0 z-40 select-none pointer-events-auto flex items-center justify-center px-4"
      style={{ bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Contenedor Barra: 4 íconos distribuidos uniformemente, esquinas pill, fondo blanco y sombra difusa */}
      <div className="relative grid grid-cols-4 items-center w-full max-w-[320px] sm:max-w-[340px] h-[52px] sm:h-[56px] p-1.5 bg-white rounded-full border border-slate-200/80 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
        {/* Pestaña 1: Motos */}
        <button
          type="button"
          role="tab"
          aria-selected={isMotosActive}
          aria-label="Motos"
          title="Motos"
          onClick={() => onTabChange('motos')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] flex items-center justify-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-95 ${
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

          <span className="relative z-10 flex items-center justify-center">
            <Bike
              className={`w-[23px] h-[23px] shrink-0 ${
                isMotosActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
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
          aria-label="Comida y Domicilios"
          title="Comida"
          onClick={() => onTabChange('domicilios')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] flex items-center justify-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-95 ${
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

          <span className="relative z-10 flex items-center justify-center">
            <UtensilsCrossed
              className={`w-[23px] h-[23px] shrink-0 ${
                isComidaActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
          </span>

          {/* Indicador de pedido activo */}
          {hasActiveDelivery && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2" aria-label="Pedido en curso">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>

        {/* Pestaña 3: Carros */}
        <button
          type="button"
          role="tab"
          aria-selected={isCarrosActive}
          aria-label="Carros"
          title="Carros"
          onClick={() => onTabChange('carros')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] flex items-center justify-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-95 ${
            isCarrosActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isCarrosActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full"
              transition={{ type: 'tween', duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center">
            <CarFront
              className={`w-[23px] h-[23px] shrink-0 ${
                isCarrosActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {/* Pestaña 4: Envíos y Entregas */}
        <button
          type="button"
          role="tab"
          aria-selected={isEntregasActive}
          aria-label="Envíos y Mensajería"
          title="Envíos"
          onClick={() => onTabChange('entregas')}
          className={`relative z-10 flex-1 min-w-0 h-full min-h-[44px] flex items-center justify-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-95 ${
            isEntregasActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isEntregasActive && (
            <motion.div
              layoutId="bottom-nav-active-pill"
              className="absolute inset-0 bg-slate-950 rounded-full"
              transition={{ type: 'tween', duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            />
          )}

          <span className="relative z-10 flex items-center justify-center">
            <Package
              className={`w-[23px] h-[23px] shrink-0 ${
                isEntregasActive ? 'text-white stroke-[2.4]' : 'text-slate-600 stroke-[2.2]'
              }`}
              aria-hidden="true"
            />
          </span>

          {/* Indicador de paquete o envío activo */}
          {hasActivePackageDelivery && (
            <span className="absolute top-2 right-2.5 z-20 flex h-2 w-2" aria-label="Envío activo">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};
