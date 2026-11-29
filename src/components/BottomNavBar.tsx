import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CarTaxiFront, Utensils, Car, Package, Sparkles } from 'lucide-react';

export type NavTab = 'motos' | 'domicilios' | 'comida' | 'carros' | 'entregas' | 'servicios';

export interface BottomNavBarProps {
  activeTab?: NavTab;
  onTabChange?: (tab: NavTab) => void;
  onOpenMenu?: () => void;
  hasActiveRide?: boolean;
  hasActiveDelivery?: boolean;
  hasActivePackageDelivery?: boolean;
  hasFoodEvents?: boolean;
  foodEventsCount?: number;
  ridesBadge?: number;
  deliveryBadge?: number;
  carsBadge?: number;
  packageBadge?: number;
  isDarkMode?: boolean;
  motocarroEnabled?: boolean;
  foodEnabled?: boolean;
  carsEnabled?: boolean;
  deliveryEnabled?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = React.memo(({
  activeTab: controlledActiveTab,
  onTabChange,
  hasActiveRide = false,
  hasActiveDelivery = false,
  hasActivePackageDelivery = false,
  hasFoodEvents = false,
  foodEventsCount = 0,
  ridesBadge,
  deliveryBadge,
  carsBadge,
  packageBadge,
  isDarkMode,
  motocarroEnabled = true,
  foodEnabled = true,
  carsEnabled = true,
  deliveryEnabled = true,
}) => {
  // Estado interno optimista para respuesta instantánea al toque (sincronizado con prop controlada)
  const [internalTab, setInternalTab] = useState<NavTab>(controlledActiveTab ?? 'motos');

  useEffect(() => {
    if (controlledActiveTab !== undefined) {
      setInternalTab(controlledActiveTab);
    }
  }, [controlledActiveTab]);

  const currentTab = internalTab;

  // Modo oscuro global por defecto
  const isDark = isDarkMode ?? true;

  const handleSelectTab = (tabId: NavTab) => {
    setInternalTab(tabId);
    onTabChange?.(tabId);
  };

  const isMotosActive = currentTab === 'motos';
  const isComidaActive = currentTab === 'comida' || currentTab === 'domicilios';
  const isCarrosActive = currentTab === 'carros';
  const isEntregasActive = currentTab === 'entregas' || currentTab === 'servicios';

  // Badges numéricos o indicadores de estado activo
  const motosBadgeCount = ridesBadge !== undefined ? ridesBadge : (hasActiveRide ? 1 : 0);
  const comidaBadgeCount = deliveryBadge !== undefined ? deliveryBadge : (hasActiveDelivery ? 1 : 0);
  const carrosBadgeCount = carsBadge !== undefined ? carsBadge : 0;
  const entregasBadgeCount = packageBadge !== undefined ? packageBadge : (hasActivePackageDelivery ? 1 : 0);

  const showFoodEventGlow = hasFoodEvents || foodEventsCount > 0;

  const navItems = useMemo(
    () => {
      const items = [];
      if (motocarroEnabled !== false) {
        items.push({
          id: 'motos' as NavTab,
          label: 'Vehículos',
          icon: CarTaxiFront,
          isActive: isMotosActive,
          badgeCount: motosBadgeCount,
          hasDot: motosBadgeCount > 0 || hasActiveRide,
          hasEventGlow: false,
          dotLabel: 'Viaje activo',
        });
      }
      if (foodEnabled !== false) {
        items.push({
          id: 'comida' as NavTab,
          label: 'Comida',
          icon: Utensils,
          isActive: isComidaActive,
          badgeCount: comidaBadgeCount,
          hasDot: comidaBadgeCount > 0 || hasActiveDelivery,
          hasEventGlow: showFoodEventGlow,
          dotLabel: 'Pedido activo',
        });
      }
      if (carsEnabled !== false) {
        items.push({
          id: 'carros' as NavTab,
          label: 'Carros',
          icon: Car,
          isActive: isCarrosActive,
          badgeCount: carrosBadgeCount,
          hasDot: carrosBadgeCount > 0,
          hasEventGlow: false,
          dotLabel: 'Viajes programados',
        });
      }
      if (deliveryEnabled !== false) {
        items.push({
          id: 'entregas' as NavTab,
          label: 'Envíos',
          icon: Package,
          isActive: isEntregasActive,
          badgeCount: entregasBadgeCount,
          hasDot: entregasBadgeCount > 0 || hasActivePackageDelivery,
          hasEventGlow: false,
          dotLabel: 'Envío activo',
        });
      }
      return items;
    },
    [
      motocarroEnabled,
      foodEnabled,
      carsEnabled,
      deliveryEnabled,
      isMotosActive,
      isComidaActive,
      isCarrosActive,
      isEntregasActive,
      motosBadgeCount,
      comidaBadgeCount,
      carrosBadgeCount,
      entregasBadgeCount,
      hasActiveRide,
      hasActiveDelivery,
      hasActivePackageDelivery,
      showFoodEventGlow,
    ]
  );

  if (navItems.length === 0) return null;

  const count = navItems.length;
  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.isActive)
  );
  const leftPct = (activeIndex * 100) / count;
  const rightPct = ((count - 1 - activeIndex) * 100) / count;
  const clipPathValue = `inset(0% ${rightPct.toFixed(4)}% 0% ${leftPct.toFixed(4)}% round 9999px)`;
  const gridColsStyle = { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` };

  return (
    <>
      {/* Efecto blur igualado a la altura de la barra de navegación, con menor tonalidad y oculto en modo horizontal/expandido */}
      <div
        aria-hidden="true"
        style={{
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '92px',
          zIndex: 49,
          background: isDark
            ? 'rgba(12, 12, 14, 0.28)'
            : 'rgba(255, 255, 255, 0.15)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.4) 18%, black 45%, black 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.4) 18%, black 45%, black 100%)',
        }}
        className="fixed inset-x-0 bottom-0 pointer-events-none select-none transition-colors duration-200 landscape:hidden md:hidden"
      />
      <nav
        role="tablist"
        aria-label="Navegación de servicios"
        style={{
          transform: 'translate3d(-50%, 0, 0)',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
        className="fixed bottom-6 left-1/2 z-50 select-none pointer-events-auto"
      >
        {/* Contenedor flotante tipo cápsula (pill design) con soporte completo para modo claro y oscuro */}
        <div
          className={`w-[350px] max-w-[calc(100vw-32px)] border shadow-2xl rounded-full px-2 py-1.5 transition-colors duration-200 ${
            isDark
              ? 'bg-slate-900/95 backdrop-blur-md border-white/12 shadow-black/70'
              : 'bg-white/95 backdrop-blur-md border-gray-100 shadow-black/10'
          }`}
        >
          <div className="relative w-full">
            {/* Capa base: Botones interactivos con íconos y texto inactivos */}
            <div className="relative z-10 grid w-full items-center" style={gridColsStyle}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const showNumericBadge = item.badgeCount > 0;
                const displayBadgeValue = item.badgeCount > 99 ? '99+' : item.badgeCount;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={item.isActive}
                    aria-label={item.label}
                    title={item.label}
                    onPointerDown={(e) => {
                      if (e.button === 0 || e.pointerType === 'touch') {
                        handleSelectTab(item.id);
                      }
                    }}
                    onClick={() => handleSelectTab(item.id)}
                    className={`group relative h-[52px] min-w-0 flex flex-col items-center justify-center rounded-full bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isDark ? 'text-slate-400 hover:text-white' : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    <div className="relative flex items-center justify-center flex-shrink-0 shrink-0 pointer-events-none mt-0.5 mb-0.5">
                      {item.hasEventGlow && !item.isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-2 rounded-full bg-gradient-to-tr from-amber-400/25 via-emerald-400/25 to-yellow-300/25 blur-md animate-pulse"
                        />
                      )}
                      <Icon
                        className={`w-5 h-5 flex-shrink-0 shrink-0 stroke-[1.8] relative z-10 ${
                          item.hasEventGlow && !item.isActive ? 'text-emerald-300' : ''
                        }`}
                        aria-hidden="true"
                      />

                      {item.hasDot && (
                        showNumericBadge ? (
                          <span
                            className={`absolute -top-1 z-30 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-extrabold tabular-nums flex items-center justify-center leading-none text-white bg-emerald-500 shadow-xs ring-[1.5px] ring-slate-900 ${
                              item.hasEventGlow ? '-right-3' : '-right-2.5'
                            }`}
                            aria-label={`${item.label}: ${displayBadgeValue}`}
                          >
                            {displayBadgeValue}
                          </span>
                        ) : (
                          <span
                            className={`absolute -top-0.5 z-30 flex h-2 w-2 ${
                              item.hasEventGlow ? '-right-2.5' : '-right-1.5'
                            }`}
                            aria-label={item.dotLabel}
                          >
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                          </span>
                        )
                      )}

                      {item.hasEventGlow && (
                        <span
                          className={`absolute z-20 flex items-center justify-center ${
                            item.hasDot ? '-top-1 -left-3' : '-top-1 -right-2.5'
                          }`}
                          aria-label="Eventos activos en Comida"
                        >
                          <span className="animate-ping absolute inline-flex h-3.5 w-3.5 rounded-full bg-amber-300/80 opacity-85" />
                          <span className="relative inline-flex items-center justify-center h-[15px] w-[15px] rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-emerald-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.95),0_0_16px_rgba(16,185,129,0.6)] ring-[1.5px] ring-slate-900">
                            <Sparkles className="w-2.5 h-2.5 stroke-[2.8]" />
                          </span>
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] leading-tight py-0.5 font-medium tracking-tight truncate max-w-full px-1 pointer-events-none">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Capa superior recortada por clip-path: píldora activa de ancho constante sin pausas ni deformaciones */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{ clipPath: clipPathValue }}
              transition={{
                type: 'spring',
                stiffness: 460,
                damping: 38,
                mass: 0.75,
              }}
              style={{
                ...gridColsStyle,
                willChange: 'clip-path',
              }}
              className={`pointer-events-none absolute inset-0 z-20 grid w-full items-center shadow-sm ${
                isDark ? 'bg-white text-slate-950' : 'bg-black text-white'
              }`}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const showNumericBadge = item.badgeCount > 0;
                const displayBadgeValue = item.badgeCount > 99 ? '99+' : item.badgeCount;

                return (
                  <div
                    key={`active-overlay-${item.id}`}
                    className="h-[52px] min-w-0 flex flex-col items-center justify-center"
                  >
                    <div className="relative flex items-center justify-center flex-shrink-0 shrink-0 mt-0.5 mb-0.5">
                      <Icon
                        className="w-5 h-5 flex-shrink-0 shrink-0 stroke-[2.2]"
                        aria-hidden="true"
                      />

                      {item.hasDot && (
                        showNumericBadge ? (
                          <span
                            className={`absolute -top-1 z-30 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-extrabold tabular-nums flex items-center justify-center leading-none text-white bg-emerald-500 shadow-xs ring-[1.5px] ring-white ${
                              item.hasEventGlow ? '-right-3' : '-right-2.5'
                            }`}
                          >
                            {displayBadgeValue}
                          </span>
                        ) : (
                          <span
                            className={`absolute -top-0.5 z-30 flex h-2 w-2 ${
                              item.hasEventGlow ? '-right-2.5' : '-right-1.5'
                            }`}
                          >
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                          </span>
                        )
                      )}

                      {item.hasEventGlow && (
                        <span
                          className={`absolute z-20 flex items-center justify-center ${
                            item.hasDot ? '-top-1 -left-3' : '-top-1 -right-2.5'
                          }`}
                        >
                          <span className="relative inline-flex items-center justify-center h-[15px] w-[15px] rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-emerald-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.9)] ring-[1.5px] ring-white">
                            <Sparkles className="w-2.5 h-2.5 stroke-[2.8]" />
                          </span>
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] leading-tight py-0.5 font-bold tracking-tight truncate max-w-full px-1">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </nav>
    </>
  );
});

BottomNavBar.displayName = 'BottomNavBar';

export default BottomNavBar;
