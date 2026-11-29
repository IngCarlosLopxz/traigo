import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Star,
  Plus,
  Store,
  Heart,
  CalendarDays,
  ShoppingCart,
  Flame,
  Clock,
  Bike,
  RotateCcw,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Utensils,
  Calendar,
  MapPin,
} from 'lucide-react';
import type { Dish, Merchant, ActiveFoodOrder } from '../App';
import type { Order, Banner, AppEvent } from '../types/database.types';
import { supabase } from '../lib/supabase';
import { DEFAULT_BANNERS } from '../lib/adminService';
import {
  cleanEventImageUrl,
  EVENT_CATEGORY_LABELS,
  formatEventDateChip,
} from '../lib/eventsService';
import { RestaurantCardSkeleton } from './RestaurantCardSkeleton';

// ==========================================
// 1. CONSTANTES & DATOS INICIALES (ICONOS SVG PROFESIONALES)
// ==========================================

export interface FoodCategoryItem {
  id: string;
  label: string;
  renderIcon: (props: { className?: string; isSelected?: boolean }) => React.ReactNode;
}

const FOOD_CATEGORIES: FoodCategoryItem[] = [
  {
    id: 'todas',
    label: 'Todo',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2" />
        <path d="M15 2v18" />
        <path d="M4 2v7a4 4 0 0 0 4 4v7" />
        <path d="M4 2v2a2 2 0 0 0 4 0V2" />
      </svg>
    ),
  },
  {
    id: 'almuerzos',
    label: 'Almuerzos',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" />
        <path d="M18 12h-2" />
        <path d="M8 12H6" />
      </svg>
    ),
  },
  {
    id: 'cenas',
    label: 'Cenas',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        <path d="M19 3v4" />
        <path d="M21 5h-4" />
      </svg>
    ),
  },
  {
    id: 'desayunos',
    label: 'Desayunos',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="3.5" />
      </svg>
    ),
  },
  {
    id: 'hamburguesas',
    label: 'Hamburguesas',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11c0-4.4 4-8 9-8s9 3.6 9 8" />
        <rect x="2" y="19" width="20" height="3" rx="1.5" />
        <path d="M4 15h16" />
        <path d="M5 11h14" />
        <circle cx="8" cy="7" r="0.6" fill="currentColor" />
        <circle cx="12" cy="6" r="0.6" fill="currentColor" />
        <circle cx="16" cy="7" r="0.6" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'pizza',
    label: 'Pizza',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21 2.5 7.5A13.5 13.5 0 0 1 21.5 7.5L12 21z" />
        <circle cx="10" cy="11" r="1.5" fill="currentColor" />
        <circle cx="14" cy="14" r="1" fill="currentColor" />
        <circle cx="14" cy="9" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'sushi',
    label: 'Sushi',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="8" width="20" height="11" rx="4" />
        <ellipse cx="12" cy="13.5" rx="5" ry="3.5" />
        <circle cx="12" cy="13.5" r="1.5" fill="currentColor" />
        <path d="M18 4l-4 4" />
        <path d="M21 5l-5 5" />
      </svg>
    ),
  },
  {
    id: 'pollo',
    label: 'Pollo',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15.5 13.5c2-2 3.5-5 2.5-7.5s-5.5-.5-7.5 1.5c-2.5 2.5-3 6.5-1 8.5 1.5 1.5 4.5 1.5 6-2.5z" />
        <path d="M8.5 17.5 5 21" />
        <circle cx="4" cy="21" r="1" />
        <circle cx="6" cy="21" r="1" />
      </svg>
    ),
  },
  {
    id: 'arepas',
    label: 'Arepas',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="12" rx="9" ry="7" />
        <path d="M6 11.5c3-1.5 9-1.5 12 0" />
        <path d="M7 14c2.5-1 7.5-1 10 0" />
      </svg>
    ),
  },
  {
    id: 'saludable',
    label: 'Saludable',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21a9 9 0 0 0 9-9c0-5-4-9-9-9a9 9 0 0 0-9 9c0 5 4 9 9 9z" />
        <path d="M12 3v18" />
        <path d="M12 8c2.5 1.5 4.5 4 4.5 7" />
      </svg>
    ),
  },
  {
    id: 'postres',
    label: 'Postres',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21H4v-8l8-4 8 4v8z" />
        <path d="M4 13c2.5 1.5 5.5 1.5 8 0 2.5 1.5 5.5 1.5 8 0" />
        <path d="M12 9V5" />
        <circle cx="12" cy="4" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'bebidas',
    label: 'Bebidas & Café',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
      </svg>
    ),
  },
  {
    id: 'mercado',
    label: 'Mercado',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="21" r="1" />
        <circle cx="19" cy="21" r="1" />
        <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
      </svg>
    ),
  },
  {
    id: 'licores',
    label: 'Licores',
    renderIcon: ({ className = 'w-5 h-5' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 22h8" />
        <path d="M12 15v7" />
        <path d="M12 15a5 5 0 0 0 5-5V3H7v7a5 5 0 0 0 5 5z" />
        <line x1="7" y1="8" x2="17" y2="8" />
      </svg>
    ),
  },
];

const FALLBACK_BANNERS: Banner[] = DEFAULT_BANNERS;

// Formateador moneda pesos colombianos
const money = (n: number) => '$' + n.toLocaleString('es-CO');

/**
 * Imagen diferida con esqueleto de carga individual:
 * - No bloquea la transición de pestaña al entrar a Comida (monta el esqueleto en 0ms).
 * - Solo inicia la descarga de la imagen después de que la vista ya se pintó en pantalla.
 * - Mantiene el esqueleto animado mientras la imagen descarga y hace fade-in suave al terminar.
 */
const DeferredFoodImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  isDarkMode?: boolean;
}> = React.memo(({ src, alt, className = '', containerClassName = '', isDarkMode = false }) => {
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    if (!src) {
      setHasError(true);
      return;
    }

    let rafId: number | undefined;
    let observer: IntersectionObserver | undefined;

    const triggerLoad = () => {
      rafId = requestAnimationFrame(() => {
        setShouldLoad(true);
      });
    };

    if (typeof IntersectionObserver !== 'undefined' && containerRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            triggerLoad();
            observer?.disconnect();
          }
        },
        { rootMargin: '180px' }
      );
      observer.observe(containerRef.current);
    } else {
      triggerLoad();
    }

    return () => {
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [src]);

  const hasPositionClass = /\b(absolute|fixed|sticky|static)\b/.test(containerClassName);

  return (
    <div
      ref={containerRef}
      className={`${hasPositionClass ? '' : 'relative'} overflow-hidden ${
        isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
      } ${containerClassName}`}
    >
      {!isLoaded && !hasError && (
        <div
          className={`absolute inset-0 animate-pulse flex items-center justify-center z-0 ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
          }`}
        >
          <div
            className={`h-5 w-5 rounded-full border-2 animate-spin opacity-60 ${
              isDarkMode
                ? 'border-slate-700 border-t-emerald-400'
                : 'border-slate-300 border-t-slate-500'
            }`}
          />
        </div>
      )}
      {hasError ? (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center p-2 text-center ${
            isDarkMode ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'
          }`}
        >
          <Utensils className="h-5 w-5 opacity-30 mb-0.5" />
          <span className="text-[10px] font-bold opacity-60">Sin imagen</span>
        </div>
      ) : (
        shouldLoad && (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            ref={(el) => {
              if (el && el.complete && el.naturalWidth > 0) {
                setIsLoaded(true);
              }
            }}
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            className={`${className} transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )
      )}
    </div>
  );
});
DeferredFoodImage.displayName = 'DeferredFoodImage';

/**
 * Valida si un restaurante está abierto en tiempo real.
 * Si tiene horario configurado (open y close en formato 24h), revisa la hora actual local.
 * Soporta horarios normales (ej. 11 a 23) y trasnochadores (ej. 18 a 03).
 */
export const checkRestaurantOpen = (
  merchant: Merchant
): { isOpen: boolean; statusText: string; scheduleText: string } => {
  const schedule = merchant.openingHours;
  const label = schedule?.label || (merchant.isOpen !== false ? 'Abierto ahora' : 'Cerrado');

  if (!schedule) {
    const open = merchant.isOpen !== false;
    return {
      isOpen: open,
      statusText: open ? 'Abierto ahora' : 'Cerrado',
      scheduleText: label,
    };
  }

  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const { open, close } = schedule;

  let isOpenNow = false;
  if (open === 0 && close === 24) {
    isOpenNow = true;
  } else if (open < close) {
    // Horario regular diurno / vespertino (ej. 11:00 a 23:00)
    isOpenNow = currentHour >= open && currentHour < close;
  } else {
    // Horario trasnochador que pasa la medianoche (ej. 18:00 a 03:00)
    isOpenNow = currentHour >= open || currentHour < close;
  }

  return {
    isOpen: isOpenNow,
    statusText: isOpenNow ? 'Abierto ahora' : 'Cerrado',
    scheduleText: label,
  };
};

/**
 * Vista independiente del restaurante con su menú completo, información de apertura,
 * calificación, costo de envío y opciones para agregar productos al carrito.
 */
export const RestaurantDetailView: React.FC<{
  merchant: Merchant;
  dishes: Dish[];
  isDarkMode: boolean;
  onBack: () => void;
  onSelectDish: (dish: Dish) => void;
  onAddToCart: (dishId: string, dishName: string, e: React.MouseEvent) => void;
  cartItems: { [id: string]: number };
  likedDishes: { [id: string]: boolean };
  onToggleLike: (dishId: string, e: React.MouseEvent) => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart?: () => void;
}> = ({
  merchant,
  dishes,
  isDarkMode,
  onBack,
  onSelectDish,
  onAddToCart,
  cartItems,
  likedDishes,
  onToggleLike,
  cartCount,
  cartTotal,
  onOpenCart,
}) => {
  const { isOpen, statusText, scheduleText } = checkRestaurantOpen(merchant);
  const accent = merchant.accent_color || '#10B981';

  // Platos combinados del restaurante (dishes de base de datos + menú del restaurante)
  const restaurantDishes = useMemo(() => {
    const list = dishes.filter((d) => String(d.restaurant_id) === String(merchant.id));
    const extraMenu = (merchant.menu || [])
      .filter((mItem) => !list.some((d) => d.id === mItem.id))
      .map((mItem) => ({
        id: mItem.id,
        restaurant_id: merchant.id,
        restaurant_name: merchant.name,
        name: mItem.name,
        desc: mItem.desc,
        price: mItem.price,
        img: mItem.img,
        category: 'comida_rapida',
        likes_count: 95,
      } as Dish));
    return [...list, ...extraMenu];
  }, [dishes, merchant]);

  return (
    <div
      className={`absolute inset-0 z-40 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-36 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="max-w-5xl mx-auto w-full">
        {/* Portada y datos del comercio */}
        <div className="relative">
        <div className="relative h-64 w-full overflow-hidden bg-slate-900">
          <DeferredFoodImage
            src={merchant.img}
            alt={merchant.name}
            isDarkMode={isDarkMode}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(0,0,0,0.3) 0%, ${accent}38 55%, rgba(15,23,42,0.88) 100%)`,
            }}
          />

          {/* Botón flotante volver y carrito superior fijos arriba para que siempre estén accesibles */}
          <div className="fixed top-[max(env(safe-area-inset-top),14px)] left-4 right-4 z-50 max-w-5xl mx-auto flex items-center justify-between pointer-events-none">
            <button
              type="button"
              onClick={onBack}
              className="tap h-10 w-10 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-white/20 shadow-xl grid place-items-center active:scale-95 transition-all cursor-pointer pointer-events-auto"
              title="Volver al catálogo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className={`tap relative h-11 w-11 rounded-2xl border grid place-items-center shrink-0 transition-all cursor-pointer pointer-events-auto shadow-xl active:scale-95 ${
                  cartCount > 0
                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-md'
                    : isDarkMode
                    ? 'bg-slate-900/90 border-slate-700 text-white hover:bg-slate-800'
                    : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-white'
                }`}
                title="Ver carrito"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-slate-950 text-white font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-950 shadow-xs">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Badges sobre la portada */}
          <div className="absolute top-16 right-4 flex flex-col items-end gap-1.5">
            <span
              style={isOpen ? { backgroundColor: accent } : undefined}
              className={`text-[11px] font-black px-3 py-1 rounded-full shadow-md flex items-center gap-1.5 ${
                isOpen
                  ? 'text-white border border-white/20'
                  : 'bg-rose-500 text-white'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isOpen ? 'bg-white animate-pulse' : 'bg-white'
                }`}
              />
              {statusText}
            </span>

            {merchant.promo && (
              <span
                className="text-[10px] font-black text-white px-2.5 py-0.5 rounded-full shadow-md border border-white/20"
                style={{ backgroundColor: accent }}
              >
                {merchant.promo}
              </span>
            )}
          </div>
        </div>

        {/* Tarjeta de información del restaurante */}
        <div className="px-4 -mt-10 relative z-20">
          <div
            style={{
              borderColor: `${accent}50`,
              boxShadow: `0 16px 36px -16px ${accent}55`,
            }}
            className={`p-4 rounded-3xl border-2 shadow-xl ${
              isDarkMode
                ? 'bg-slate-900/95'
                : 'bg-white/95 backdrop-blur-sm'
            }`}
          >
            <h1 className="text-xl sm:text-2xl font-black leading-tight drop-shadow-xs">
              {merchant.name}
            </h1>
            <p className="text-xs font-bold mt-1" style={{ color: accent }}>
              {merchant.kind}
            </p>

            {/* Fila de métricas clave */}
            <div className="flex flex-wrap items-center gap-3 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-bold text-slate-500">
              <span className="flex items-center gap-1 text-amber-500">
                <Star className="w-4 h-4 fill-amber-400" />
                <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>
                  {merchant.rating}
                </strong>
                <span className="text-slate-400 font-medium">(250+)</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" style={{ color: accent }} />
                <span>{merchant.time} min</span>
              </span>
              <span>•</span>
              <span className="font-black" style={{ color: accent }}>
                {merchant.fee === 0 ? 'Envío gratis' : money(merchant.fee)}
              </span>
            </div>

            {/* Aviso de horario con detección en tiempo real */}
            <div
              style={
                isOpen
                  ? {
                      backgroundColor: `${accent}18`,
                      borderColor: `${accent}45`,
                      color: isDarkMode ? '#F8FAFC' : '#0F172A',
                    }
                  : undefined
              }
              className={`mt-3 p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
                isOpen
                  ? ''
                  : isDarkMode
                  ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 shrink-0" style={isOpen ? { color: accent } : undefined} />
                <div className="min-w-0">
                  <span className="font-black block leading-tight" style={isOpen ? { color: accent } : undefined}>
                    {isOpen ? '¡Abierto para domicilios!' : 'Restaurante cerrado en este momento'}
                  </span>
                  <span className="text-[11px] opacity-80 truncate block">
                    Horario: {scheduleText}
                  </span>
                </div>
              </div>

              {!isOpen && (
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500 text-white shrink-0">
                  Cerrado
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Catálogo de platos y especialidades */}
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-1.5 rounded-full shrink-0" style={{ backgroundColor: accent }} />
            <div>
              <h2
                className={`text-base font-black uppercase tracking-wider ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                Menú y Especialidades
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                {restaurantDishes.length} platos disponibles para ordenar
              </p>
            </div>
          </div>
        </div>

        {restaurantDishes.length === 0 ? (
          <div
            className={`text-center py-12 px-4 rounded-3xl border ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <Store className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-bold text-slate-400">
              No hay productos registrados en este restaurante todavía.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {restaurantDishes.map((dish) => {
              const qty = cartItems[dish.id] || 0;
              const isLiked = !!likedDishes[dish.id];

  return (
                <div
                  key={`menu-dish-${dish.id}`}
                  onClick={() => onSelectDish(dish)}
                  style={{
                    borderColor: qty > 0 ? accent : `${accent}35`,
                  }}
                  className={`tap flex items-center gap-3 p-3.5 rounded-2xl border shadow-sm transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900'
                      : 'bg-white'
                  }`}
                >
                  {/* Foto con botón de Me Gusta */}
                  <div className="relative shrink-0">
                    <div className="h-20 w-20 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                      <DeferredFoodImage
                        src={dish.img}
                        alt={dish.name}
                        isDarkMode={isDarkMode}
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => onToggleLike(dish.id, e)}
                      className={`tap absolute -top-1.5 -right-1.5 h-7 w-7 rounded-full shadow-md border grid place-items-center cursor-pointer active:scale-90 transition-all z-10 ${
                        isLiked
                          ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-500'
                          : isDarkMode
                          ? 'bg-slate-800/95 border-slate-700 text-slate-300 hover:text-white'
                          : 'bg-white/95 border-slate-200/90 text-slate-500 hover:text-rose-500'
                      }`}
                      title={isLiked ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isLiked ? 'fill-rose-500 text-rose-500' : 'stroke-[2.2]'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Descripción del plato */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-xs sm:text-sm truncate leading-tight">
                      {dish.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                      {dish.desc}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-xs font-black" style={{ color: accent }}>
                        {money(dish.price)}
                      </span>
                      {dish.original_price && (
                        <span className="text-[10px] text-slate-400 line-through">
                          {money(dish.original_price)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Botón de añadir al carrito */}
                  <button
                    type="button"
                    onClick={(e) => onAddToCart(dish.id, dish.name, e)}
                    disabled={!isOpen}
                    style={isOpen ? { backgroundColor: accent } : undefined}
                    className={`tap relative h-10 w-10 rounded-2xl grid place-items-center shrink-0 shadow-md transition-all ${
                      isOpen
                        ? 'text-white cursor-pointer active:scale-95'
                        : 'bg-slate-300 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-60'
                    }`}
                    title={isOpen ? 'Agregar al pedido' : 'Restaurante cerrado'}
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                    {qty > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 h-4.5 min-w-4.5 px-1 rounded-full bg-rose-500 text-white font-black text-[9px] grid place-items-center shadow-xs">
                        {qty}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

// ==========================================
// 2. SUBCOMPONENTES REUTILIZABLES
// ==========================================

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: string;
  isDarkMode: boolean;
  actionText?: string;
  onAction?: () => void;
}> = ({ title, subtitle, badge, isDarkMode, actionText, onAction }) => (
  <div className="flex items-center justify-between mb-3 px-0.5">
    <div className="flex items-center gap-2">
      <div>
        <div className="flex items-center gap-2">
          <h2
            className={`text-sm sm:text-base font-black uppercase tracking-wider ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}
          >
            {title}
          </h2>
          {badge && (
            <span className="text-[11px] font-semibold text-slate-400">
              · {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[11px] font-medium text-slate-400 leading-tight mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
    </div>
    {actionText && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="tap text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
      >
        <span>{actionText}</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);

export const ProductSkeleton: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => (
  <div
    className={`p-3 rounded-2xl border flex items-center gap-3 animate-pulse ${
      isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
    }`}
  >
    <div className={`h-20 w-20 rounded-2xl shrink-0 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
    <div className="flex-1 space-y-2">
      <div className={`h-3 w-3/4 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
      <div className={`h-2.5 w-1/2 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
      <div className={`h-3 w-1/4 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
    </div>
  </div>
);

// ==========================================
// 3. COMPONENTE PRINCIPAL
// ==========================================

export interface DomiciliosViewProps {
  isDarkMode: boolean;
  dishes: Dish[];
  merchants: Merchant[];
  foodSearch: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onSelectDish: (dish: Dish) => void;
  onSelectMerchant: (merchant: Merchant | null) => void;
  selectedMerchant?: Merchant | null;
  onAddToCart: (dishId: string, dishName: string, e: React.MouseEvent) => void;
  cartItems: { [id: string]: number };
  likedDishes: { [id: string]: boolean };
  onToggleLike: (dishId: string, e: React.MouseEvent) => void;
  onOpenMenu?: () => void;
  onSwitchToRide?: () => void;
  cartCount?: number;
  cartTotal?: number;
  onOpenCart?: () => void;
  activeFoodOrder?: ActiveFoodOrder | null;
  onViewOrderTracking?: () => void;
  onViewOrderDetails?: (order: ActiveFoodOrder | Order) => void;
  userOrders?: Order[];
  isLoading?: boolean;
  onMerchantActiveChange?: (isActive: boolean) => void;
  foodEvents?: AppEvent[];
  onOpenEvent?: (event: AppEvent) => void;
  onOpenAllEvents?: () => void;
}

export const DomiciliosView: React.FC<DomiciliosViewProps> = ({
  isDarkMode,
  dishes,
  merchants,
  foodSearch,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onSelectDish,
  onSelectMerchant,
  selectedMerchant,
  onAddToCart,
  cartItems,
  likedDishes,
  onToggleLike,
  cartCount = 0,
  cartTotal = 0,
  onOpenCart,
  activeFoodOrder,
  onViewOrderTracking,
  onViewOrderDetails,
  userOrders = [],
  isLoading,
  onMerchantActiveChange,
  onSwitchToRide,
  foodEvents = [],
  onOpenEvent,
  onOpenAllEvents,
}) => {
  // Estado de carga para pintar la vista instantáneamente con skeletons antes de renderizar tarjetas e imágenes
  const [internalLoading, setInternalLoading] = useState<boolean>(true);
  const [bannersLoading, setBannersLoading] = useState<boolean>(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const raf1 = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        React.startTransition(() => {
          setInternalLoading(false);
        });
      }, 110);
    });

    return () => {
      cancelAnimationFrame(raf1);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  const showSkeletons = Boolean(isLoading) || internalLoading;

  // Restaurante seleccionado para la vista independiente
  const [internalMerchant, setInternalMerchant] = useState<Merchant | null>(null);

  // Sincronización transparente: prop externa o estado interno
  const currentMerchant = selectedMerchant !== undefined ? selectedMerchant : internalMerchant;

  const handleSelectMerchant = (m: Merchant | null) => {
    setInternalMerchant(m);
    onSelectMerchant?.(m);
  };

  useEffect(() => {
    onMerchantActiveChange?.(!!currentMerchant);
  }, [currentMerchant, onMerchantActiveChange]);

  // Banners traídos en tiempo real desde la base de datos de Supabase
  const [promoBanners, setPromoBanners] = useState<Banner[]>(() => {
    try {
      const cached = localStorage.getItem("traigo_banners_cache");
      return cached ? JSON.parse(cached) : FALLBACK_BANNERS;
    } catch {
      return FALLBACK_BANNERS;
    }
  });

  useEffect(() => {
    let isMounted = true;
    const BANNERS_TTL_MS = 5 * 60 * 1000; // 5 minutos
    const BANNERS_TS_KEY = "traigo_banners_cache_ts";

    const isBannerCacheFresh = () => {
      try {
        const rawTs = sessionStorage.getItem(BANNERS_TS_KEY);
        const hasCached = Boolean(localStorage.getItem("traigo_banners_cache"));
        if (rawTs && hasCached) {
          return Date.now() - Number(rawTs) < BANNERS_TTL_MS;
        }
      } catch {}
      return false;
    };

    const fetchBannersFromDb = async (force = false) => {
      if (!force && isBannerCacheFresh()) {
        if (isMounted) setBannersLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("banners")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (!error && data && data.length > 0 && isMounted) {
          setPromoBanners(data);
          try {
            localStorage.setItem("traigo_banners_cache", JSON.stringify(data));
            sessionStorage.setItem(BANNERS_TS_KEY, String(Date.now()));
          } catch {}
        }
      } catch (err) {
        console.warn("Aviso al consultar banners en Supabase:", err);
      } finally {
        if (isMounted) setBannersLoading(false);
      }
    };

    // Diferir consulta para que el cambio a la pestaña Comida sea 100% instantáneo (sin canal Realtime)
    const initTimer = setTimeout(() => {
      if (!isMounted) return;
      void fetchBannersFromDb(false);
    }, 180);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchBannersFromDb(false);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      clearTimeout(initTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Carrusel de banners auto-play cada 3s
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);
  const bannerScrollRef = useRef<HTMLDivElement>(null);
  const isInteractingRef = useRef<boolean>(false);

  // Paginación infinita de "Todos los restaurantes"
  const [visibleRestaurantsCount, setVisibleRestaurantsCount] = useState<number>(6);
  const [isLoadingMoreRestaurants, setIsLoadingMoreRestaurants] = useState<boolean>(false);

  useEffect(() => {
    if (promoBanners.length <= 1) return;

    const interval = setInterval(() => {
      if (isInteractingRef.current) return;
      setActiveBannerIdx((prev) => {
        const next = (prev + 1) % promoBanners.length;
        const container = bannerScrollRef.current;
        if (container) {
          const itemWidth = container.clientWidth * 0.88 + 12;
          container.scrollTo({
            left: next * itemWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 3000);

  return () => clearInterval(interval);
  }, [promoBanners.length]);

  // ==========================================
  // CARRUSEL DE CATEGORÍAS CON TOPE AL INICIO Y AL FINAL
  // ==========================================
  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const isMouseDownCategoriesRef = useRef<boolean>(false);
  const startXCategoriesRef = useRef<number>(0);
  const startScrollLeftCategoriesRef = useRef<number>(0);
  const hasDraggedCategoriesRef = useRef<boolean>(false);

  // Soporte fluido de arrastre con mouse (desktop drag-to-scroll)
  const handleCategoriesMouseDown = (e: React.MouseEvent) => {
    const container = categoriesScrollRef.current;
    if (!container) return;
    isMouseDownCategoriesRef.current = true;
    startXCategoriesRef.current = e.pageX;
    startScrollLeftCategoriesRef.current = container.scrollLeft;
    hasDraggedCategoriesRef.current = false;
  };

  const handleCategoriesMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDownCategoriesRef.current) return;
    const container = categoriesScrollRef.current;
    if (!container) return;

    const deltaX = e.pageX - startXCategoriesRef.current;
    if (Math.abs(deltaX) > 4) {
      hasDraggedCategoriesRef.current = true;
    }
    container.scrollLeft = startScrollLeftCategoriesRef.current - deltaX;
  };

  const handleCategoriesMouseUp = () => {
    isMouseDownCategoriesRef.current = false;
    setTimeout(() => {
      hasDraggedCategoriesRef.current = false;
    }, 60);
  };

  const scrollCategoriesBy = (offset: number) => {
    const container = categoriesScrollRef.current;
    if (!container) return;
    container.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Filtrado y deduplicación inteligente
  // Mapeo de categoría seleccionada a platos
  const isMatchesCategory = (dish: Dish, cat: string) => {
    if (cat === 'todas') return true;
    const catLower = cat.toLowerCase();
    if (catLower === 'guardadas') return !!likedDishes[dish.id];

    const dishCat = (dish.dishCategory || dish.category || '').toLowerCase();
    const text = `${dish.name} ${dish.desc || ''} ${dish.restaurant_name || ''}`.toLowerCase();

    if (catLower === 'almuerzos') {

  return (
        dishCat.includes('almuerzo') ||
        dishCat.includes('tradicional') ||
        dishCat.includes('gourmet') ||
        /\b(pollo|almuerzo|carne|cerdo|pechuga|churrasco|lomito|lomo|costilla|arroz|bandeja|ceviche|sopa|picada)\b/.test(text)
      );
    }
    if (catLower === 'cenas') {

  return (
        dishCat.includes('cena') ||
        dishCat.includes('gourmet') ||
        dishCat === 'comida_rapida' ||
        /\b(pizza|hamburguesa|burger|perro|salchipapa|lasaña|lasana|desgranado|picada|patac[oó]n|asado|sushi)\b/.test(text)
      );
    }
    if (catLower === 'desayunos') {

  return (
        dishCat.includes('desayuno') ||
        /\b(desayuno|arepa|huevo|calentado|caf[eé]|capuccino|croissant|dedito|pan|empanada)\b/.test(text)
      );
    }
    if (catLower === 'hamburguesas') {
      return dishCat.includes('hamburguesa') || /\b(hamburguesa|burger|cheeseburger|smash)\b/.test(text);
    }
    if (catLower === 'pizza') {
      return dishCat.includes('pizza') || /\b(pizza|calzone)\b/.test(text);
    }
    if (catLower === 'sushi') {
      return dishCat.includes('sushi') || /\b(sushi|roll|makis|nigiri)\b/.test(text);
    }
    if (catLower === 'pollo') {
      return dishCat.includes('pollo') || /\b(pollo|pechuga|alitas|ala|broaster|salchipollo|nugget)\b/.test(text);
    }
    if (catLower === 'arepas') {
      return dishCat.includes('arepa') || /\b(arepa|patac[oó]n|empanada)\b/.test(text);
    }
    if (catLower === 'saludable') {
      return dishCat.includes('saludable') || /\b(saludable|ensalada|poke|bowl|fit|verde)\b/.test(text);
    }
    if (catLower === 'postres') {

  return (
        dishCat.includes('postre') ||
        dishCat === 'postres_bebidas' ||
        /\b(postre|helado|torta|cheesecake|brownie|fresa|copa|malteada|sundae|banana|waffle|oblea|cholado|chamoy)\b/.test(text)
      );
    }
    if (catLower === 'bebidas') {

  return (
        dishCat.includes('bebida') ||
        dishCat === 'postres_bebidas' ||
        /\b(bebida|jugo|limonada|malteada|caf[eé]|capuccino|granizado|michelada|soda|gaseosa|agua)\b/.test(text)
      );
    }
    if (catLower === 'mercado') {
      return dishCat.includes('tienda') || dishCat.includes('mercado') || /\b(express|supermercado|tienda|panader[ií]a)\b/.test(text);
    }
    if (catLower === 'licores') {
      return dishCat.includes('licor') || /\b(licor|cerveza|michelada|corona|vino|aguardiente|ron|whisky|c[oó]ctel|smirnoff)\b/.test(text);
    }
    return dishCat === catLower;
  };

  // Filtrar platos según texto de búsqueda y categoría (omitido en el primer frame de skeletons)
  const searchFilteredDishes = useMemo(() => {
    if (showSkeletons) return [];
    return dishes.filter((dish) => {
      const q = foodSearch.trim().toLowerCase();
      const matchesText =
        !q ||
        dish.name.toLowerCase().includes(q) ||
        dish.restaurant_name?.toLowerCase().includes(q) ||
        dish.desc?.toLowerCase().includes(q);

      if (!matchesText) return false;

      // Si el usuario escribe una búsqueda, buscar globalmente en todos los platos
      if (q) return true;

      // Filtro de categoría cuando no hay búsqueda de texto
      return isMatchesCategory(dish, selectedCategory);
    });
  }, [dishes, foodSearch, selectedCategory, showSkeletons, likedDishes]);

  // 0. Platos marcados como "Me encanta" (Favoritos)
  const likedDishesList = useMemo(() => {
    if (showSkeletons) return [];
    return dishes.filter((d) => !!likedDishes[d.id]);
  }, [dishes, likedDishes, showSkeletons]);

  // 1. "Más vendidos" (Top 6)
  const bestSellersList = useMemo(() => {
    return searchFilteredDishes
      .filter((d) => d.is_bestseller || (d.likes_count && d.likes_count > 200))
      .slice(0, 6);
  }, [searchFilteredDishes]);

  // IDs de los platos ya mostrados en "Más vendidos" para DEDUPLICAR
  const bestSellersIds = useMemo(() => {
    return new Set(bestSellersList.map((d) => d.id));
  }, [bestSellersList]);

  // 2. "Platos recomendados" y filtros (intercalados por restaurante para variedad)
  const recommendedDishesList = useMemo(() => {
    const base =
      foodSearch.trim() || selectedCategory !== 'todas'
        ? searchFilteredDishes
        : searchFilteredDishes.filter((d) => !bestSellersIds.has(d.id));

    if (base.length <= 1) return base;

    const buckets = new Map<string, Dish[]>();
    for (const d of base) {
      const key = String(d.restaurant_id || d.restaurant_name || 'other');
      const arr = buckets.get(key);
      if (arr) arr.push(d);
      else buckets.set(key, [d]);
    }

    const interleaved: Dish[] = [];
    const queues = Array.from(buckets.values());
    let idx = 0;
    let added = true;
    while (added) {
      added = false;
      for (const q of queues) {
        if (idx < q.length) {
          interleaved.push(q[idx]);
          added = true;
        }
      }
      idx++;
    }
    return interleaved;
  }, [searchFilteredDishes, bestSellersIds, foodSearch, selectedCategory]);

  // Paginación explícita con botón "Ver más" (sin scroll infinito automático)
  const DISHES_PAGE_SIZE = 8;
  const FAVORITES_PAGE_SIZE = 8;
  const [visibleDishesCount, setVisibleDishesCount] = useState(DISHES_PAGE_SIZE);
  const [favoritesPage, setFavoritesPage] = useState(1);

  useEffect(() => {
    setVisibleDishesCount(DISHES_PAGE_SIZE);
    setFavoritesPage(1);
  }, [foodSearch, selectedCategory]);

  const totalFavoritesPages = useMemo(() => {
    if (selectedCategory !== 'guardadas') return 1;
    return Math.max(1, Math.ceil(recommendedDishesList.length / FAVORITES_PAGE_SIZE));
  }, [recommendedDishesList.length, selectedCategory]);

  useEffect(() => {
    if (favoritesPage > totalFavoritesPages) {
      setFavoritesPage(totalFavoritesPages);
    }
  }, [favoritesPage, totalFavoritesPages]);

  const paginatedDishes = useMemo(() => {
    if (selectedCategory === 'guardadas') {
      const start = (favoritesPage - 1) * FAVORITES_PAGE_SIZE;
      return recommendedDishesList.slice(start, start + FAVORITES_PAGE_SIZE);
    }
    return recommendedDishesList.slice(0, visibleDishesCount);
  }, [recommendedDishesList, visibleDishesCount, selectedCategory, favoritesPage]);

  // 3. Restaurantes "Cerca de ti · 20–30 min"
  const nearbyRestaurants = useMemo(() => {
    if (showSkeletons) return [];
    return merchants
      .filter((m) => m.cat === 'comida')
      .slice(0, 6);
  }, [merchants, showSkeletons]);

  // 4. "Todos los restaurantes" ordenados por más utilizados / calificación (enumerados #1..N)
  const allRestaurantsFiltered = useMemo(() => {
    if (showSkeletons) return [];
    const q = foodSearch.trim().toLowerCase();
    return merchants
      .filter((m) => {
        const matchesQ =
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.kind.toLowerCase().includes(q) ||
          m.menu.some((it) => it.name.toLowerCase().includes(q));
        return matchesQ;
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name));
  }, [merchants, foodSearch, showSkeletons]);

  // Paginación de restaurantes visibles
  const paginatedRestaurants = useMemo(() => {
    return allRestaurantsFiltered.slice(0, visibleRestaurantsCount);
  }, [allRestaurantsFiltered, visibleRestaurantsCount]);

  const handleLoadMoreRestaurants = () => {
    if (visibleRestaurantsCount >= allRestaurantsFiltered.length) return;
    setIsLoadingMoreRestaurants(true);
    setTimeout(() => {
      setVisibleRestaurantsCount((prev) => prev + 4);
      setIsLoadingMoreRestaurants(false);
    }, 450);
  };

  // Historial del usuario con pedidos previos para "Pide de nuevo"
  const previousOrders = useMemo(() => {
    return userOrders.filter((o) => o.order_type === 'domicilio').slice(0, 4);
  }, [userOrders]);

  // Si el usuario seleccionó un restaurante, mostramos su vista independiente con su menú
  if (currentMerchant) {

  return (
      <RestaurantDetailView
        merchant={currentMerchant}
        dishes={dishes}
        isDarkMode={isDarkMode}
        onBack={() => handleSelectMerchant(null)}
        onSelectDish={onSelectDish}
        onAddToCart={onAddToCart}
        cartItems={cartItems}
        likedDishes={likedDishes}
        onToggleLike={onToggleLike}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={onOpenCart}
      />
    );
  }

  const handleBannerClick = (banner: Banner, idx: number) => {
    setActiveBannerIdx(idx);
    const linkUrl = (banner as any).link_url as string | undefined;
    if (linkUrl && linkUrl.startsWith('restaurant:')) {
      const targetId = linkUrl.slice('restaurant:'.length).trim();
      const targetMerchant = merchants.find((m) => m.id === targetId);
      if (targetMerchant) {
        handleSelectMerchant(targetMerchant);
        return;
      }
    }
    if (linkUrl && /^https?:\/\//i.test(linkUrl)) {
      window.open(linkUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const text = `${banner.title || ''} ${banner.subtitle || ''} ${banner.tag || ''}`.toLowerCase();

    if (text.includes('motocarro') || text.includes('transporte')) {
      onSwitchToRide?.();
      return;
    }

    const matchedMerchant = merchants.find((m) =>
      text.includes(m.name.toLowerCase())
    );
    if (matchedMerchant) {
      handleSelectMerchant(matchedMerchant);
      return;
    }

    const catKeywords: Array<[string, string[]]> = [
      ['postres', ['postre', 'reposter', 'dulce', 'helado', 'torta']],
      ['pizza', ['pizza']],
      ['hamburguesas', ['hamburguesa', 'burger']],
      ['sushi', ['sushi']],
      ['pollo', ['pollo', 'alitas']],
      ['arepas', ['arepa']],
      ['bebidas', ['bebida', 'café', 'cafe', 'jugo']],
      ['licores', ['licor', 'cerveza', 'michelada']],
      ['desayunos', ['desayuno']],
      ['almuerzos', ['almuerzo']],
      ['cenas', ['cena']],
    ];
    for (const [catId, words] of catKeywords) {
      if (words.some((w) => text.includes(w))) {
        onSearchChange('');
        onSelectCategory(catId);
        return;
      }
    }

    if (banner.title) {
      onSearchChange(banner.title);
    }
  };

  return (
    <div
      className={`absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-44 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* ======================================================== */}
      {/* 1. ENCABEZADO FIJO: BUSCADOR Y CARRITO */}
      {/* ======================================================== */}
      <header
        className={`sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top),14px)] pb-3 border-b backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'bg-slate-950/95 border-slate-800/80'
            : 'bg-white/95 border-slate-200/90 shadow-2xs'
        }`}
      >
        <div className="max-w-7xl mx-auto w-full flex items-center gap-2.5">
          <div
            className={`flex-1 flex items-center gap-2.5 h-11 rounded-2xl px-3.5 border transition-all ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800 text-white focus-within:border-emerald-500'
                : 'bg-slate-100/90 border-slate-200 text-slate-900 shadow-2xs focus-within:border-emerald-500 focus-within:bg-white'
            }`}
          >
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={foodSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar hamburguesas, pizza, sushi, pollo..."
              className="w-full bg-transparent outline-none text-xs font-semibold placeholder:text-slate-400 select-text"
            />
            {foodSearch && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="tap text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory(selectedCategory === 'guardadas' ? 'todas' : 'guardadas');
            }}
            className={`tap relative h-11 w-11 rounded-2xl border grid place-items-center shrink-0 transition-all cursor-pointer ${
              selectedCategory === 'guardadas'
                ? 'bg-rose-500 border-rose-500 text-white shadow-md'
                : isDarkMode
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-rose-400 hover:border-slate-700'
                : 'bg-slate-100/90 border-slate-200 text-slate-600 hover:text-rose-500 hover:bg-white'
            }`}
            title="Ver platos que te encantan"
          >
            <Heart
              className={`w-5 h-5 ${
                selectedCategory === 'guardadas'
                  ? 'fill-white text-white'
                  : likedDishesList.length > 0
                  ? 'fill-rose-500 text-rose-500'
                  : ''
              }`}
            />
            {likedDishesList.length > 0 && selectedCategory !== 'guardadas' && (
              <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-rose-500 text-white font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-950 shadow-xs">
                {likedDishesList.length}
              </span>
            )}
          </button>

          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className={`tap relative h-11 w-11 rounded-2xl border grid place-items-center shrink-0 transition-all cursor-pointer ${
                cartCount > 0
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-md'
                  : isDarkMode
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                  : 'bg-slate-100/90 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Ver carrito"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-slate-950 text-white font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-950 shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* ======================================================== */}
      {/* CUERPO PRINCIPAL CON TODAS LAS SECCIONES ORGANIZADAS */}
      {/* ======================================================== */}
      <div className="max-w-7xl mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
        {/* ======================================================== */}
        {/* 2. PEDIDO EN CURSO (SOLO SI EXISTE UNO ACTIVO) */}
        {/* ======================================================== */}
        {activeFoodOrder && !foodSearch.trim() && selectedCategory !== 'guardadas' && (() => {
          const dbStat = (activeFoodOrder.dbStatus || "").toLowerCase();
          const isOrderAccepted = Boolean(
            activeFoodOrder.driverId ||
              (dbStat && dbStat !== "solicitado" && !dbStat.includes("pendiente"))
          );

          return (
          <div
            onClick={() => {
              if (onViewOrderDetails) {
                onViewOrderDetails(activeFoodOrder);
              } else if (onViewOrderTracking) {
                onViewOrderTracking();
              }
            }}
            className={`tap p-4 rounded-2xl cursor-pointer border transition-colors flex flex-col gap-3 shadow-sm ${
              isDarkMode
                ? "bg-slate-900 border-slate-800 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Fila superior: Icono, estado, restaurante y total sin amontonarse */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 border ${
                    isDarkMode
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-600"
                  }`}
                >
                  <Bike className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[11px] font-black uppercase tracking-wider ${
                        isDarkMode ? "text-emerald-400" : "text-emerald-600"
                      }`}
                    >
                      {activeFoodOrder.status || "En preparación y camino"}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                      #{activeFoodOrder.trackingCode || String(activeFoodOrder.id).slice(0, 8).toUpperCase()}
                    </span>
                  </div>
                  <h4 className="text-sm font-black truncate leading-snug mt-0.5">
                    {activeFoodOrder.restaurantName}
                  </h4>
                </div>
              </div>

              <span className="text-xs font-black text-emerald-500 shrink-0 tabular-nums pt-0.5">
                ${(Number(activeFoodOrder.total) || 0).toLocaleString("es-CO")}
              </span>
            </div>

            {/* Fila inferior: Productos y botón de seguimiento */}
            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
              <p
                className={`text-xs font-medium truncate min-w-0 ${
                  isDarkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {activeFoodOrder.items?.map((i) => `${i.qty}x ${i.name}`).join(", ") ||
                  "Pedido en preparación"}
              </p>

              {isOrderAccepted ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onViewOrderDetails) {
                      onViewOrderDetails(activeFoodOrder);
                    } else if (onViewOrderTracking) {
                      onViewOrderTracking();
                    }
                  }}
                  className="tap shrink-0 h-9 px-3.5 rounded-xl font-black text-xs shadow-sm active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                >
                  <span>Ver seguimiento</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onViewOrderDetails) {
                      onViewOrderDetails(activeFoodOrder);
                    } else if (onViewOrderTracking) {
                      onViewOrderTracking();
                    }
                  }}
                  className={`tap shrink-0 h-9 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all border ${
                    isDarkMode
                      ? "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800"
                      : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200/80"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Sin aceptar</span>
                </button>
              )}
            </div>
          </div>
          );
        })()}

        {/* ======================================================== */}
        {/* 2. PROMOCIONES: CARRUSEL DE BANNERS (ARRIBA) */}
        {/* ======================================================== */}
        {!foodSearch.trim() && selectedCategory === 'todas' && (
          <div className="space-y-3">
            {/* Carrusel de Banners Promocionales */}
            <div
              className="relative"
              onTouchStart={() => {
                isInteractingRef.current = true;
              }}
              onTouchEnd={() => {
                setTimeout(() => {
                  isInteractingRef.current = false;
                }, 2000);
              }}
              onMouseEnter={() => {
                isInteractingRef.current = true;
              }}
              onMouseLeave={() => {
                isInteractingRef.current = false;
              }}
            >
              <div
                ref={bannerScrollRef}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const idx = Math.round(el.scrollLeft / (el.clientWidth * 0.88 + 12));
                  if (idx !== activeBannerIdx && idx >= 0 && idx < promoBanners.length) {
                    setActiveBannerIdx(idx);
                  }
                }}
                className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1 md:grid md:grid-cols-3"
              >
                {(internalLoading || (bannersLoading && promoBanners.length === 0)) ? (
                  [1, 2, 3].map((i) => (
                    <div
                      key={`banner-skeleton-${i}`}
                      className={`snap-center shrink-0 w-[88%] sm:w-[340px] md:w-auto md:shrink aspect-[21/9] min-h-[145px] sm:min-h-[160px] rounded-3xl animate-pulse border ${
                        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-200 border-slate-200'
                      }`}
                    />
                  ))
                ) : promoBanners.map((banner, idx) => {
                  const bannerImage =
                    (banner as any).image_url ||
                    (banner as any).image ||
                    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=70";
                  const accentColor =
                    (banner as any).accent_color ||
                    (banner as any).accentColor ||
                    "#10B981";
                  const tagText = banner.tag ? banner.tag.trim() : "";

  return (
                    <div
                      key={banner.id || idx}
                      onClick={() => handleBannerClick(banner, idx)}
                      className="tap snap-center shrink-0 w-[88%] sm:w-[340px] md:w-auto md:shrink aspect-[21/9] min-h-[145px] sm:min-h-[160px] rounded-3xl overflow-hidden relative shadow-lg cursor-pointer text-white flex flex-col justify-end group"
                    >
                      {/* Imagen ocupando el 100% del espacio con esqueleto mientras descarga */}
                      <DeferredFoodImage
                        src={bannerImage}
                        alt={banner.title}
                        isDarkMode={isDarkMode}
                        containerClassName="absolute inset-0 w-full h-full"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Gradiente sutil únicamente en la parte inferior para legibilidad del texto */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />

                      {/* Contenido sobre la imagen en la parte inferior */}
                      <div className="relative z-10 p-4 sm:p-5">
                        {tagText && (
                          <span
                            className="inline-block text-[10px] font-black tracking-wider uppercase px-2.5 py-0.5 rounded-full mb-1.5 shadow-sm"
                            style={{ backgroundColor: accentColor, color: '#0f172a' }}
                          >
                            {tagText}
                          </span>
                        )}
                        {banner.title && (
                          <h3 className="text-sm sm:text-base font-black leading-snug line-clamp-1 text-white drop-shadow-md">
                            {banner.title}
                          </h3>
                        )}
                        {banner.subtitle && (
                          <p className="text-[11px] text-slate-200 font-medium mt-0.5 leading-tight line-clamp-1 drop-shadow-sm">
                            {banner.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Indicadores (visibles solo en móvil cuando hay carrusel deslizable) */}
              <div className="flex md:hidden justify-center items-center gap-1.5 mt-2">
                {promoBanners.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setActiveBannerIdx(i);
                      const container = bannerScrollRef.current;
                      if (container) {
                        const itemWidth = container.clientWidth * 0.88 + 12;
                        container.scrollTo({ left: i * itemWidth, behavior: 'smooth' });
                      }
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      activeBannerIdx === i
                        ? 'w-6 bg-emerald-500'
                        : isDarkMode
                        ? 'w-2 bg-slate-700'
                        : 'w-2 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 2.5. EVENTOS DE COMIDA DESTACADOS (OCULTOS SI NO HAY ACTIVOS) */}
        {/* ======================================================== */}
        {!foodSearch.trim() && selectedCategory === 'todas' && foodEvents.length > 0 && (
          <section className="space-y-3" aria-label="Eventos gastronómicos">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`h-8 w-8 rounded-xl grid place-items-center border shrink-0 ${
                    isDarkMode
                      ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  }`}
                >
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black tracking-tight truncate">
                    Eventos gastronómicos
                  </h2>
                  <p
                    className={`text-[11px] font-medium truncate ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Festivales y planes especiales activos ahora
                  </p>
                </div>
              </div>

              {onOpenAllEvents && (
                <button
                  type="button"
                  onClick={onOpenAllEvents}
                  className="tap shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                >
                  <span>Ver todos</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1">
              {foodEvents.map((ev) => {
                const dateChip = formatEventDateChip(ev.starts_at, ev.ends_at);
                const accent = ev.accent_color || '#10B981';
                const tagLabel = ev.tag?.trim() || EVENT_CATEGORY_LABELS[ev.category] || 'EVENTO';
                const linkedRestName =
                  merchants.find((m) => String(m.id) === String(ev.restaurant_id))?.name ||
                  ev.restaurant_name;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onOpenEvent?.(ev)}
                    className={`tap snap-start shrink-0 w-[82%] sm:w-[300px] text-left rounded-3xl overflow-hidden border transition-all group cursor-pointer flex flex-col shadow-md ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/50'
                        : 'bg-white border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <div className="relative h-32 w-full overflow-hidden bg-slate-950">
                      <DeferredFoodImage
                        src={cleanEventImageUrl(ev.image_url)}
                        alt={ev.title}
                        isDarkMode={isDarkMode}
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent pointer-events-none" />

                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm"
                          style={{
                            backgroundColor: accent,
                            color:
                              accent.toLowerCase() === '#0f172a' ||
                              accent.toLowerCase() === '#ef4444' ||
                              accent.toLowerCase() === '#059669'
                                ? '#ffffff'
                                : '#0f172a',
                          }}
                        >
                          {tagLabel}
                        </span>
                        {dateChip && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/15 backdrop-blur-xs text-[10px] font-bold text-slate-100">
                            <Calendar className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate max-w-[125px]">{dateChip}</span>
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-2.5 left-3 right-3">
                        <h3 className="text-sm font-black text-white leading-snug line-clamp-1 drop-shadow-sm">
                          {ev.title}
                        </h3>
                        {ev.subtitle?.trim() && (
                          <p className="text-[11px] text-slate-200 font-medium line-clamp-1">
                            {ev.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 truncate min-w-0 font-semibold ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {ev.location?.trim() ? (
                          <>
                            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </>
                        ) : linkedRestName ? (
                          <>
                            <Store className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{linkedRestName}</span>
                          </>
                        ) : (
                          <span>Toca para ver detalles</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-black text-emerald-400 shrink-0">
                        <span>{ev.cta_label?.trim() || 'Ver'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ======================================================== */}
        {/* 3. CATEGORÍAS CON CARRUSEL INFINITO 360° (OCULTAS EN FAVORITOS) */}
        {/* ======================================================== */}
        {!foodSearch.trim() && selectedCategory !== 'guardadas' && (
          internalLoading ? (
            <div className="flex gap-2.5 overflow-hidden py-1">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={`cat-skeleton-${i}`} className="shrink-0 flex flex-col items-center gap-1.5 p-2 min-w-[70px] animate-pulse">
                  <div className={`h-13 w-13 rounded-2xl ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`} />
                  <div className={`h-2.5 w-12 rounded ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`} />
                </div>
              ))}
            </div>
          ) : (
          <div className="relative group/categories">
            {/* Botón flecha izquierda (solo desktop con hover para mayor comodidad) */}
            <button
              type="button"
              onClick={() => scrollCategoriesBy(-240)}
              className="tap hidden md:flex absolute -left-3.5 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-white/95 dark:bg-slate-900/95 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-white border border-slate-200/80 dark:border-slate-700/80 shadow-md items-center justify-center opacity-0 group-hover/categories:opacity-100 transition-all cursor-pointer backdrop-blur-xs active:scale-90"
              aria-label="Desplazar categorías hacia la izquierda"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Contenedor de scroll horizontal normal (se detiene al inicio y al final) */}
            <div
              ref={categoriesScrollRef}
              onMouseDown={handleCategoriesMouseDown}
              onMouseMove={handleCategoriesMouseMove}
              onMouseUp={handleCategoriesMouseUp}
              onMouseLeave={handleCategoriesMouseUp}
              className="flex overflow-x-auto no-scrollbar py-1 select-none cursor-grab active:cursor-grabbing touch-pan-x"
              style={{
                WebkitOverflowScrolling: 'touch',
                scrollBehavior: 'smooth',
              }}
            >
              <div className="flex gap-2.5 shrink-0">
                    {FOOD_CATEGORIES.map((cat) => {
                      const isSelected = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            if (!hasDraggedCategoriesRef.current) {
                              onSelectCategory(cat.id);
                            }
                          }}
                          className={`tap shrink-0 flex flex-col items-center gap-1.5 p-2 rounded-2xl transition-all cursor-pointer min-w-[70px] ${
                            isSelected ? 'scale-102' : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          {/* Círculo con Ícono SVG en diseño minimalista elegante */}
                          <div
                            className={`h-13 w-13 rounded-2xl grid place-items-center transition-all ${
                              isSelected
                                ? isDarkMode
                                  ? 'bg-emerald-500 text-slate-950 shadow-md ring-2 ring-emerald-400/40 ring-offset-2 ring-offset-slate-950'
                                  : 'bg-slate-900 text-white shadow-md ring-2 ring-slate-900/20 ring-offset-2 ring-offset-white'
                                : isDarkMode
                                ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border border-slate-200/90 text-slate-700 hover:text-slate-950 hover:border-slate-300 shadow-2xs'
                            }`}
                          >
                            {cat.renderIcon({
                              className: `w-5 h-5 stroke-[2] transition-transform ${isSelected ? 'scale-110' : ''}`,
                              isSelected,
                            })}
                          </div>
                          <span
                            className={`text-[11px] text-center whitespace-nowrap transition-colors ${
                              isSelected
                                ? isDarkMode
                                  ? 'text-emerald-400 font-black'
                                  : 'text-slate-950 font-black'
                                : isDarkMode
                                ? 'text-slate-400 font-semibold'
                                : 'text-slate-600 font-semibold'
                            }`}
                          >
                            {cat.label}
                          </span>
                        </button>
                      );
                    })}
              </div>
            </div>

            {/* Botón flecha derecha (solo desktop con hover para mayor comodidad) */}
            <button
              type="button"
              onClick={() => scrollCategoriesBy(240)}
              className="tap hidden md:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-white/95 dark:bg-slate-900/95 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-white border border-slate-200/80 dark:border-slate-700/80 shadow-md items-center justify-center opacity-0 group-hover/categories:opacity-100 transition-all cursor-pointer backdrop-blur-xs active:scale-90"
              aria-label="Desplazar categorías hacia la derecha"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          )
        )}

        {/* ======================================================== */}
        {/* 4. "PIDE DE NUEVO" (SOLO SI TIENE HISTORIAL) */}
        {/* ======================================================== */}
        {previousOrders.length > 0 && !foodSearch.trim() && selectedCategory !== 'guardadas' && (
          <div>
            <SectionHeader
              title="Pide de nuevo"
              subtitle="Tus pedidos favoritos para repetir con 1 toque"
              icon={<RotateCcw className="w-4 h-4 text-emerald-500" />}
              isDarkMode={isDarkMode}
            />
            <div className="flex gap-3 overflow-x-auto lg:grid lg:grid-cols-4 no-scrollbar pb-1">
              {previousOrders.map((order) => (
                <div
                  key={`reorder-${order.id}`}
                  onClick={() => onViewOrderDetails?.(order)}
                  className={`tap shrink-0 w-[210px] lg:w-auto p-3 rounded-2xl border shadow-xs transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/40'
                      : 'bg-white border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="h-8 w-8 rounded-xl bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black truncate">
                        {order.pickup_address || 'Restaurante Aliado'}
                      </h4>
                      <p className="text-[10px] text-slate-400">
                        {order.created_at ? new Date(order.created_at).toLocaleDateString('es-CO') : 'Pedido anterior'}
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-300 font-medium line-clamp-1 mb-2.5">
                    {order.description || 'Menú seleccionado'}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                      {money(order.amount || 25000)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const m = merchants.find((x) => x.name === order.pickup_address) || merchants[0];
                        if (m) onSelectMerchant(m);
                      }}
                      className="tap h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[10px] flex items-center gap-1 shadow-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Repetir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 5. "TODOS LOS RESTAURANTES" (ENUMERADOS POR MÁS UTILIZADOS) */}
        {/* ======================================================== */}
        {!foodSearch.trim() && selectedCategory === 'todas' && (
          <div>
            <SectionHeader
              title="Todos los restaurantes"
              subtitle="Ordenados por los más utilizados del #1 en adelante"
              icon={<Store className="w-4 h-4 text-emerald-500" />}
              badge={showSkeletons ? 'Cargando...' : `${allRestaurantsFiltered.length} locales`}
              isDarkMode={isDarkMode}
            />

            {showSkeletons ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <RestaurantCardSkeleton
                    key={`skeleton-all-${i}`}
                    variant="vertical"
                    isDarkMode={isDarkMode}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 fade-in">
                {paginatedRestaurants.map((merchant, idx) => {
                  const { isOpen, statusText } = checkRestaurantOpen(merchant);
                  const rankNumber = idx + 1;

  return (
                    <div
                      key={`all-rest-${merchant.id}`}
                      onClick={() => {
                        handleSelectMerchant(merchant);
                      }}
                      className={`tap rounded-2xl border shadow-sm cursor-pointer overflow-hidden transition-all flex flex-col justify-between ${
                        isDarkMode
                          ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`relative h-28 sm:h-32 w-full overflow-hidden ${
                          isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                        }`}
                      >
                        <DeferredFoodImage
                          src={merchant.img}
                          alt={merchant.name}
                          isDarkMode={isDarkMode}
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-black/20 to-transparent" />

                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold bg-black/60 backdrop-blur-xs text-white px-2 py-0.5 rounded-md">
                            #{rankNumber}
                          </span>
                          {!isOpen && (
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-black/75 text-white">
                              {statusText}
                            </span>
                          )}
                        </div>

                        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-1.5 text-white">
                          <div className="min-w-0">
                            <h3 className="font-black text-xs sm:text-sm leading-tight truncate drop-shadow-sm">
                              {merchant.name}
                            </h3>
                            <p className="text-[10px] text-slate-200 font-medium truncate mt-0.5">
                              {merchant.kind}
                            </p>
                          </div>

                          <div className="flex items-center gap-0.5 bg-slate-950/80 backdrop-blur-xs px-1.5 py-0.5 rounded-lg font-bold text-[10px] shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>{merchant.rating}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!showSkeletons && visibleRestaurantsCount < allRestaurantsFiltered.length && (
              <div className="text-center pt-3">
                <button
                  type="button"
                  onClick={handleLoadMoreRestaurants}
                  disabled={isLoadingMoreRestaurants}
                  className="tap px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer"
                >
                  {isLoadingMoreRestaurants
                    ? 'Cargando más locales...'
                    : `Ver más restaurantes (${allRestaurantsFiltered.length - visibleRestaurantsCount} restantes)`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 8. "MÁS VENDIDOS" (PRODUCTOS CON FOTO, PRECIO Y BOTÓN +) */}
        {/* ======================================================== */}
        {(showSkeletons || bestSellersList.length > 0) && !foodSearch.trim() && selectedCategory === 'todas' && (
          <div>
            <SectionHeader
              title="Más vendidos"
              subtitle="Los favoritos de nuestra comunidad en tu municipio"
              icon={<Flame className="w-4 h-4 text-amber-500 fill-amber-500" />}
              isDarkMode={isDarkMode}
            />

            {showSkeletons ? (
              <div className="flex gap-3 overflow-x-auto lg:grid lg:grid-cols-6 no-scrollbar pb-1">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={`skeleton-bs-${i}`} className="shrink-0 w-[175px] sm:w-[190px] lg:w-auto">
                    <ProductSkeleton isDarkMode={isDarkMode} />
                  </div>
                ))}
              </div>
            ) : (
            <div className="flex gap-3 overflow-x-auto lg:grid lg:grid-cols-6 no-scrollbar pb-1">
              {bestSellersList.map((dish, idx) => {
                const qty = cartItems[dish.id] || 0;
                const isLiked = !!likedDishes[dish.id];

  return (
                  <div
                    key={`bestseller-${dish.id}`}
                    onClick={() => onSelectDish(dish)}
                    className={`tap shrink-0 w-[175px] sm:w-[190px] lg:w-auto rounded-2xl p-2.5 border shadow-sm cursor-pointer transition-all flex flex-col justify-between ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      {/* Imagen con badges y esqueleto individual */}
                      <div className="relative h-28 rounded-xl overflow-hidden mb-2">
                        <DeferredFoodImage
                          src={dish.img}
                          alt={dish.name}
                          isDarkMode={isDarkMode}
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-1.5 left-1.5 flex flex-col gap-1 items-start">
                          <span className="bg-amber-500 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full shadow-xs flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5 fill-slate-950" /> Top {idx + 1}
                          </span>
                          {dish.discount && (
                            <span className="bg-rose-500 text-white font-black text-[8px] px-1.5 py-0.5 rounded-full shadow-xs">
                              {dish.discount}
                            </span>
                          )}
                        </div>

                        {/* Corazón favorito */}
                        <button
                          type="button"
                          onClick={(e) => onToggleLike(dish.id, e)}
                          className={`tap absolute top-1.5 right-1.5 h-6.5 w-6.5 rounded-full shadow-sm border grid place-items-center cursor-pointer active:scale-90 transition-all z-10 ${
                            isLiked
                              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-500'
                              : 'bg-white/95 dark:bg-slate-900/90 border-slate-200/90 dark:border-slate-700 text-slate-500 hover:text-rose-500'
                          }`}
                          title={isLiked ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              isLiked ? 'fill-rose-500 text-rose-500' : 'stroke-[2.2]'
                            }`}
                          />
                        </button>
                      </div>

                      <h4 className="text-xs font-black truncate leading-tight">{dish.name}</h4>
                      <div className="flex items-center justify-between gap-1.5 mt-0.5">
                        <p className="text-[10px] text-slate-400 font-medium truncate">
                          {dish.restaurant_name}
                        </p>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold shrink-0 text-amber-500">
                          <Star
                            className={`w-3 h-3 ${
                              dish.rating && dish.rating > 0
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-400'
                            }`}
                          />
                          <span className={dish.rating && dish.rating > 0 ? 'text-amber-500' : 'text-slate-400'}>
                            {dish.rating && dish.rating > 0 ? Number(dish.rating).toFixed(1) : '0'}
                          </span>
                          {dish.rating_count && dish.rating_count > 0 ? (
                            <span className="text-[9px] font-semibold text-slate-400">
                              ({dish.rating_count})
                            </span>
                          ) : null}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <span
                          className={`text-xs font-black block leading-none ${
                            isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                          }`}
                        >
                          {money(dish.price)}
                        </span>
                        {dish.original_price && (
                          <span className="text-[10px] text-slate-400 line-through">
                            {money(dish.original_price)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => onAddToCart(dish.id, dish.name, e)}
                        className="tap relative h-8 w-8 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-90 text-white grid place-items-center shadow-xs cursor-pointer transition-all"
                        title="Agregar al pedido"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        {qty > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 rounded-full bg-rose-500 text-white font-black text-[9px] grid place-items-center">
                            {qty}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 9. "PLATOS RECOMENDADOS" O RESULTADOS DE BÚSQUEDA */}
        {/* ======================================================== */}
        <div
          key={`dishes-section-${selectedCategory}-${foodSearch ? 'search' : 'browse'}`}
          className="animate-in fade-in slide-in-from-bottom-2 duration-200 ease-out"
        >
          <SectionHeader
            title={
              foodSearch.trim()
                ? `Platos encontrados para "${foodSearch.trim()}"`
                : selectedCategory === 'guardadas'
                ? 'Tus platos favoritos'
                : selectedCategory !== 'todas'
                ? FOOD_CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'Platos filtrados'
                : 'Platos recomendados'
            }
            subtitle={
              foodSearch.trim()
                ? `Mostrando ${recommendedDishesList.length} platos disponibles`
                : selectedCategory === 'guardadas'
                ? 'Platos que marcaste con Me encanta'
                : selectedCategory !== 'todas'
                ? `${recommendedDishesList.length} platos en esta categoría`
                : 'Platos seleccionados por chefs y cocinas de autor'
            }
            badge={showSkeletons ? 'Cargando...' : `${recommendedDishesList.length} platos`}
            actionText={
              selectedCategory !== 'todas' && selectedCategory !== 'guardadas'
                ? 'Ver todos'
                : undefined
            }
            onAction={
              selectedCategory !== 'todas' && selectedCategory !== 'guardadas'
                ? () => onSelectCategory('todas')
                : undefined
            }
            isDarkMode={isDarkMode}
          />

          {showSkeletons ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <ProductSkeleton key={`skeleton-rec-${i}`} isDarkMode={isDarkMode} />
              ))}
            </div>
          ) : recommendedDishesList.length === 0 ? (
            <div
              className={`text-center py-12 px-4 rounded-3xl border ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Utensils className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold text-slate-400">
                {foodSearch.trim()
                  ? `No encontramos ningún plato que coincida con "${foodSearch.trim()}".`
                  : 'No encontramos más platos en esta categoría o filtro.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('todas');
                  onSearchChange('');
                }}
                className="tap text-xs font-black text-emerald-500 hover:underline mt-2"
              >
                {foodSearch.trim() ? 'Limpiar búsqueda y ver todo el menú' : 'Ver todo el menú'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {paginatedDishes.map((dish) => {
                const qty = cartItems[dish.id] || 0;
                const isLiked = !!likedDishes[dish.id];

  return (
                  <div
                    key={`rec-${dish.id}`}
                    onClick={() => onSelectDish(dish)}
                    className={`tap flex items-center gap-3 p-3 rounded-2xl border shadow-2xs transition-all cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Imagen y Favorito */}
                    <div className="relative shrink-0">
                      <div
                        className={`h-20 w-20 rounded-2xl overflow-hidden border shadow-xs ${
                          isDarkMode ? 'border-slate-700/80' : 'border-slate-200/80'
                        }`}
                      >
                        <DeferredFoodImage
                          src={dish.img}
                          alt={dish.name}
                          isDarkMode={isDarkMode}
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => onToggleLike(dish.id, e)}
                        className={`tap absolute -top-1.5 -right-1.5 h-7 w-7 rounded-full shadow-md border grid place-items-center cursor-pointer active:scale-90 transition-all z-10 ${
                          isLiked
                            ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-500'
                            : isDarkMode
                            ? 'bg-slate-800/95 border-slate-700 text-slate-300 hover:text-white'
                            : 'bg-white/95 border-slate-200/90 text-slate-500 hover:text-rose-500'
                        }`}
                        title={isLiked ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            isLiked ? 'fill-rose-500 text-rose-500' : 'stroke-[2.2]'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-black text-xs truncate leading-tight">{dish.name}</h4>
                        {dish.discount && (
                          <span className="text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.2 rounded shrink-0">
                            {dish.discount}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] truncate mt-0.5 text-slate-400 font-medium">
                        {dish.restaurant_name}
                      </p>
                      <p className="text-[11px] line-clamp-1 mt-0.5 text-slate-500 dark:text-slate-400 font-normal">
                        {dish.desc}
                      </p>

                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-xs font-black ${
                            isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                          }`}
                        >
                          {money(dish.price)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold">
                          <Star
                            className={`w-3 h-3 ${
                              dish.rating && dish.rating > 0
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-400'
                            }`}
                          />
                          <span className={dish.rating && dish.rating > 0 ? 'text-amber-500' : 'text-slate-400'}>
                            {dish.rating && dish.rating > 0 ? Number(dish.rating).toFixed(1) : '0'}
                          </span>
                          {dish.rating_count && dish.rating_count > 0 ? (
                            <span className="text-[9px] font-semibold text-slate-400">
                              ({dish.rating_count})
                            </span>
                          ) : null}
                        </span>
                        {dish.original_price && (
                          <span className="text-[10px] text-slate-400 line-through">
                            {money(dish.original_price)}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => onAddToCart(dish.id, dish.name, e)}
                      className="tap relative h-9 w-9 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-95 text-white grid place-items-center shrink-0 shadow-md cursor-pointer transition-all"
                      title="Agregar al pedido"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      {qty > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 rounded-full bg-rose-500 text-white font-black text-[9px] grid place-items-center">
                          {qty}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {selectedCategory === 'guardadas' && totalFavoritesPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={favoritesPage <= 1}
                onClick={() => setFavoritesPage((p) => Math.max(1, p - 1))}
                className={`tap h-9 px-3 rounded-xl border text-xs font-black transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 shadow-xs'
                }`}
              >
                Anterior
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalFavoritesPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={`fav-page-${pageNum}`}
                    type="button"
                    onClick={() => setFavoritesPage(pageNum)}
                    className={`tap h-9 w-9 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      pageNum === favoritesPage
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : isDarkMode
                        ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={favoritesPage >= totalFavoritesPages}
                onClick={() => setFavoritesPage((p) => Math.min(totalFavoritesPages, p + 1))}
                className={`tap h-9 px-3 rounded-xl border text-xs font-black transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 shadow-xs'
                }`}
              >
                Siguiente
              </button>
            </div>
          )}

          {selectedCategory !== 'guardadas' && visibleDishesCount < recommendedDishesList.length && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() =>
                  setVisibleDishesCount((prev) =>
                    Math.min(prev + DISHES_PAGE_SIZE, recommendedDishesList.length)
                  )
                }
                className={`tap px-5 py-2.5 rounded-2xl border text-xs font-black transition-all cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 shadow-xs'
                }`}
              >
                Ver más platos ({recommendedDishesList.length - visibleDishesCount} disponibles)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
