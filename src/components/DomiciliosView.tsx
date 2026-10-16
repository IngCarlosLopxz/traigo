import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Star,
  Plus,
  Store,
  Heart,
  Sparkles,
  ShoppingCart,
  Flame,
  ChevronDown,
  Bell,
  Clock,
  Bike,
  Copy,
  Check,
  RotateCcw,
  Compass,
  ArrowRight,
  ChevronRight,
  Menu,
} from 'lucide-react';
import type { Dish, Merchant, ActiveFoodOrder } from '../App';
import type { Order } from '../types/database.types';

// ==========================================
// 1. CONSTANTES & DATOS INICIALES (ICONOS SVG PROFESIONALES)
// ==========================================

export interface FoodCategoryItem {
  id: string;
  label: string;
  gradient: string;
  activeColor: string;
  renderIcon: (props: { className?: string; isSelected?: boolean }) => React.ReactNode;
}

const FOOD_CATEGORIES: FoodCategoryItem[] = [
  {
    id: 'todas',
    label: 'Todo',
    gradient: 'from-emerald-500 to-teal-600',
    activeColor: '#10b981',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2" />
        <path d="M15 2v18" />
        <path d="M4 2v7a4 4 0 0 0 4 4v7" />
        <path d="M4 2v2a2 2 0 0 0 4 0V2" />
      </svg>
    ),
  },
  {
    id: 'hamburguesas',
    label: 'Hamburguesas',
    gradient: 'from-amber-500 to-orange-600',
    activeColor: '#f59e0b',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11c0-4.4 4-8 9-8s9 3.6 9 8" />
        <rect x="2" y="19" width="20" height="3" rx="1.5" />
        <path d="M4 15h16" />
        <path d="M5 11h14" />
        <circle cx="8" cy="7" r="0.5" fill="currentColor" />
        <circle cx="12" cy="6" r="0.5" fill="currentColor" />
        <circle cx="16" cy="7" r="0.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'pizza',
    label: 'Pizza',
    gradient: 'from-rose-500 to-red-600',
    activeColor: '#f43f5e',
    renderIcon: ({ className = 'w-6 h-6' }) => (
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
    gradient: 'from-cyan-500 to-blue-600',
    activeColor: '#06b6d4',
    renderIcon: ({ className = 'w-6 h-6' }) => (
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
    gradient: 'from-yellow-500 to-amber-600',
    activeColor: '#eab308',
    renderIcon: ({ className = 'w-6 h-6' }) => (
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
    gradient: 'from-amber-400 to-orange-500',
    activeColor: '#fbbf24',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="12" rx="9" ry="7" />
        <path d="M6 11.5c3-1.5 9-1.5 12 0" />
        <path d="M7 14c2.5-1 7.5-1 10 0" />
        <circle cx="9" cy="9.5" r="0.7" fill="currentColor" />
        <circle cx="15" cy="9.5" r="0.7" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'saludable',
    label: 'Saludable',
    gradient: 'from-emerald-400 to-green-600',
    activeColor: '#34d399',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21a9 9 0 0 0 9-9c0-5-4-9-9-9a9 9 0 0 0-9 9c0 5 4 9 9 9z" />
        <path d="M12 3v18" />
        <path d="M12 8c2.5 1.5 4.5 4 4.5 7" />
        <path d="M12 12c-2.5 1.5-4.5 4-4.5 7" />
      </svg>
    ),
  },
  {
    id: 'postres',
    label: 'Postres',
    gradient: 'from-pink-400 to-rose-500',
    activeColor: '#f472b6',
    renderIcon: ({ className = 'w-6 h-6' }) => (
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
    label: 'Bebidas',
    gradient: 'from-sky-400 to-indigo-500',
    activeColor: '#38bdf8',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </svg>
    ),
  },
  {
    id: 'desayunos',
    label: 'Desayunos',
    gradient: 'from-orange-400 to-amber-500',
    activeColor: '#fb923c',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="3.5" fill="currentColor" fillOpacity="0.2" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    ),
  },
  {
    id: 'mercado',
    label: 'Mercado',
    gradient: 'from-emerald-600 to-teal-800',
    activeColor: '#059669',
    renderIcon: ({ className = 'w-6 h-6' }) => (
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
    gradient: 'from-purple-600 to-indigo-800',
    activeColor: '#9333ea',
    renderIcon: ({ className = 'w-6 h-6' }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 22h8" />
        <path d="M12 15v7" />
        <path d="M12 15a5 5 0 0 0 5-5V3H7v7a5 5 0 0 0 5 5z" />
        <line x1="7" y1="8" x2="17" y2="8" />
      </svg>
    ),
  },
];

interface QuickFilterItem {
  id: string;
  label: string;
  icon?: string;
}

const QUICK_FILTERS: QuickFilterItem[] = [
  { id: 'free_delivery', label: 'Envío gratis' },
  { id: 'fast_delivery', label: 'Menos de 30 min' },
  { id: 'top_rated', label: 'Mejor calificados (4.7+)' },
  { id: 'promos', label: 'Ofertas' },
  { id: 'open_now', label: 'Abierto ahora' },
];

const PROMO_COUPONS = [
  {
    code: 'BIENVENIDO',
    discount: '50% Dcto',
    desc: 'En tu primer pedido de restaurante',
    min: 'Válido hoy',
    tag: 'EXCLUSIVO',
    color: 'from-emerald-600 to-teal-700',
  },
  {
    code: 'TRAIGOYA',
    discount: 'Envío Gratis',
    desc: 'En pedidos mayores a $25.000',
    min: 'Todo el día',
    tag: 'POPULAR',
    color: 'from-indigo-600 to-purple-700',
  },
  {
    code: 'FINDE15',
    discount: '$15.000 OFF',
    desc: 'En compras familiares de fin de semana',
    min: 'Min $60.000',
    tag: 'FLASH',
    color: 'from-amber-600 to-orange-700',
  },
];

const PROMO_BANNERS = [
  {
    id: 'banner-sushi',
    title: 'Combo Familiar Sushi Zen',
    subtitle: 'Envío gratis directo a tu puerta hoy',
    tag: 'POPULAR',
    bgGradient: 'from-blue-950 to-slate-900',
    accentColor: '#10B981',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'banner-promo',
    title: '50% Dcto en tu Primer Pedido',
    subtitle: 'Aplica en restaurantes aliados seleccionados',
    tag: 'PROMO FLASH',
    bgGradient: 'from-emerald-900 to-slate-900',
    accentColor: '#10B981',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'banner-dessert',
    title: 'Postres & Cafés Especiales',
    subtitle: 'Recibe en menos de 20 minutos con Traigo',
    tag: 'RECOMENDADO',
    bgGradient: 'from-amber-950 to-slate-900',
    accentColor: '#F59E0B',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
  },
];

// Formateador moneda pesos colombianos
const money = (n: number) => '$' + n.toLocaleString('es-CO');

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
}> = ({ title, subtitle, icon, badge, isDarkMode, actionText, onAction }) => (
  <div className="flex items-center justify-between mb-3 px-0.5">
    <div className="flex items-center gap-2">
      {icon}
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
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
              {badge}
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
  onSelectMerchant: (merchant: Merchant) => void;
  onAddToCart: (dishId: string, dishName: string, e: React.MouseEvent) => void;
  cartItems: { [id: string]: number };
  likedDishes: { [id: string]: boolean };
  onToggleLike: (dishId: string, e: React.MouseEvent) => void;
  onOpenMenu?: () => void;
  cartCount?: number;
  cartTotal?: number;
  onOpenCart?: () => void;
  activeFoodOrder?: ActiveFoodOrder | null;
  onViewOrderTracking?: () => void;
  userOrders?: Order[];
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
  onAddToCart,
  cartItems,
  likedDishes,
  onToggleLike,
  onOpenMenu,
  cartCount = 0,
  cartTotal = 0,
  onOpenCart,
  activeFoodOrder,
  onViewOrderTracking,
  userOrders = [],
}) => {
  // Dirección de entrega simulada editable
  const [deliveryAddress, setDeliveryAddress] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('traigo_delivery_address') || 'Cra. 11 #93-07, Chicó';
    }
    return 'Cra. 11 #93-07, Chicó';
  });
  const [isChangingAddress, setIsChangingAddress] = useState<boolean>(false);
  const [tempAddress, setTempAddress] = useState<string>('');

  // Notificaciones
  const [showNotificationsModal, setShowNotificationsModal] = useState<boolean>(false);

  // Filtros rápidos activos combinables
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  // Cupón copiado
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  // Carrusel de banners auto-play cada 3s
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);
  const bannerScrollRef = useRef<HTMLDivElement>(null);
  const isInteractingRef = useRef<boolean>(false);

  // Paginación infinita de "Todos los restaurantes"
  const [visibleRestaurantsCount, setVisibleRestaurantsCount] = useState<number>(6);
  const [isLoadingMoreRestaurants, setIsLoadingMoreRestaurants] = useState<boolean>(false);

  useEffect(() => {
    if (PROMO_BANNERS.length <= 1) return;

    const interval = setInterval(() => {
      if (isInteractingRef.current) return;
      setActiveBannerIdx((prev) => {
        const next = (prev + 1) % PROMO_BANNERS.length;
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
  }, []);

  const toggleFilter = (filterId: string) => {
    setActiveFilters((prev) =>
      prev.includes(filterId) ? prev.filter((id) => id !== filterId) : [...prev, filterId]
    );
  };

  const handleCopyCoupon = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
    }
    setCopiedCoupon(code);
    setTimeout(() => {
      setCopiedCoupon(null);
    }, 2500);
  };

  // Guardar dirección
  const handleSaveAddress = () => {
    if (tempAddress.trim()) {
      setDeliveryAddress(tempAddress.trim());
      if (typeof window !== 'undefined') {
        localStorage.setItem('traigo_delivery_address', tempAddress.trim());
      }
    }
    setIsChangingAddress(false);
  };

  // Filtrado y deduplicación inteligente
  // Mapeo de categoría seleccionada a platos
  const isMatchesCategory = (dish: Dish, cat: string) => {
    if (cat === 'todas') return true;
    const catLower = cat.toLowerCase();
    const dishCat = (dish.dishCategory || dish.category || '').toLowerCase();
    const nameLower = dish.name.toLowerCase();

    if (catLower === 'hamburguesas') {
      return dishCat.includes('hamburguesa') || dishCat === 'comida_rapida' || nameLower.includes('burger') || nameLower.includes('hamburguesa');
    }
    if (catLower === 'pizza') {
      return dishCat.includes('pizza') || nameLower.includes('pizza');
    }
    if (catLower === 'sushi') {
      return dishCat.includes('sushi') || dishCat === 'gourmet' || nameLower.includes('sushi') || nameLower.includes('zen');
    }
    if (catLower === 'pollo') {
      return dishCat.includes('pollo') || nameLower.includes('pollo') || nameLower.includes('alitas');
    }
    if (catLower === 'arepas') {
      return dishCat.includes('arepa') || dishCat === 'tradicional' || nameLower.includes('arepa');
    }
    if (catLower === 'saludable') {
      return dishCat.includes('saludable') || nameLower.includes('poke') || nameLower.includes('ensalada');
    }
    if (catLower === 'postres') {
      return dishCat.includes('postre') || nameLower.includes('cheesecake') || nameLower.includes('brownie') || nameLower.includes('helado');
    }
    if (catLower === 'bebidas') {
      return dishCat.includes('bebida') || nameLower.includes('café') || nameLower.includes('malteada');
    }
    if (catLower === 'desayunos') {
      return dishCat.includes('desayuno') || nameLower.includes('desayuno') || nameLower.includes('huevos');
    }
    if (catLower === 'mercado') {
      return dishCat.includes('tienda') || dishCat.includes('mercado') || (dish.restaurant_name ? dish.restaurant_name.includes('Express') : false);
    }
    if (catLower === 'licores') {
      return dishCat.includes('licor') || nameLower.includes('vino') || nameLower.includes('cerveza') || nameLower.includes('corona');
    }
    return dishCat === catLower;
  };

  // Filtrar platos según texto de búsqueda y categoría
  const searchFilteredDishes = useMemo(() => {
    return dishes.filter((dish) => {
      const q = foodSearch.trim().toLowerCase();
      const matchesText =
        !q ||
        dish.name.toLowerCase().includes(q) ||
        dish.restaurant_name?.toLowerCase().includes(q) ||
        dish.desc?.toLowerCase().includes(q);

      if (!matchesText) return false;

      // Filtro de categoría
      if (!isMatchesCategory(dish, selectedCategory)) return false;

      // Filtros rápidos
      if (activeFilters.includes('promos') && !dish.discount && !dish.original_price) {
        return false;
      }
      if (activeFilters.includes('top_rated') && (dish.rating || 4.5) < 4.7) {
        return false;
      }

      return true;
    });
  }, [dishes, foodSearch, selectedCategory, activeFilters]);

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

  // 2. "Platos recomendados" (Deduplicados: SIN los de Más Vendidos)
  const recommendedDishesList = useMemo(() => {
    return searchFilteredDishes.filter((d) => !bestSellersIds.has(d.id));
  }, [searchFilteredDishes, bestSellersIds]);

  // 3. Restaurantes "Cerca de ti · 20–30 min"
  const nearbyRestaurants = useMemo(() => {
    return merchants
      .filter((m) => m.cat === 'comida')
      .filter((m) => {
        if (activeFilters.includes('free_delivery') && m.fee > 0) return false;
        if (activeFilters.includes('fast_delivery')) {
          const maxTime = parseInt(m.time.split('-')[1] || m.time) || 40;
          if (maxTime > 30) return false;
        }
        if (activeFilters.includes('top_rated') && m.rating < 4.7) return false;
        if (activeFilters.includes('open_now') && m.isOpen === false) return false;
        return true;
      });
  }, [merchants, activeFilters]);

  // 4. "Todos los restaurantes" con scroll infinito
  const allRestaurantsFiltered = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return merchants.filter((m) => {
      const matchesQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.kind.toLowerCase().includes(q) ||
        m.menu.some((it) => it.name.toLowerCase().includes(q));
      if (!matchesQ) return false;

      if (activeFilters.includes('free_delivery') && m.fee > 0) return false;
      if (activeFilters.includes('fast_delivery')) {
        const maxTime = parseInt(m.time.split('-')[1] || m.time) || 40;
        if (maxTime > 30) return false;
      }
      if (activeFilters.includes('top_rated') && m.rating < 4.7) return false;
      if (activeFilters.includes('open_now') && m.isOpen === false) return false;
      return true;
    });
  }, [merchants, foodSearch, activeFilters]);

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

  return (
    <div
      className={`absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-44 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* ======================================================== */}
      {/* 1. ENCABEZADO FIJO: DIRECCIÓN, NOTIFICACIONES Y BUSCADOR */}
      {/* ======================================================== */}
      <header
        className={`sticky top-0 z-40 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 border-b backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'bg-slate-950/95 border-slate-800/80'
            : 'bg-white/95 border-slate-200/90 shadow-2xs'
        }`}
      >
        {/* Fila 1: Selector de Dirección + Notificaciones + Carrito */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          {/* Dirección Tocable */}
          <button
            type="button"
            onClick={() => {
              setTempAddress(deliveryAddress);
              setIsChangingAddress(true);
            }}
            className="tap flex items-center gap-1.5 text-left max-w-[70%] sm:max-w-[75%] cursor-pointer group"
          >
            <div className="h-7 w-7 rounded-full bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
              <Bike className="w-3.5 h-3.5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block leading-none">
                Entregar en
              </span>
              <div className="flex items-center gap-1">
                <span className="text-xs sm:text-[13px] font-black truncate leading-tight group-hover:text-emerald-500 transition-colors">
                  {deliveryAddress}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 group-hover:translate-y-0.5 transition-transform" />
              </div>
            </div>
          </button>

          {/* Acciones Header: Menú (3 rayas) + Notificaciones + Carrito */}
          <div className="flex items-center gap-1.5">
            {onOpenMenu && (
              <button
                type="button"
                onClick={onOpenMenu}
                className={`tap h-9 w-9 rounded-2xl border grid place-items-center transition-colors ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-2xs'
                }`}
                title="Menú principal"
              >
                <Menu className="w-4 h-4 stroke-[2.2]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowNotificationsModal(true)}
              className={`tap h-9 w-9 rounded-2xl border grid place-items-center relative transition-colors ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-2xs'
              }`}
              title="Notificaciones"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </button>

            {cartCount > 0 && onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="tap h-9 px-3 rounded-2xl bg-slate-900 hover:bg-black dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                title="Ver carrito"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{cartCount}</span>
              </button>
            )}
          </div>
        </div>

        {/* Fila 2: Buscador que se mantiene visible al hacer scroll */}
        <div
          className={`flex items-center gap-2.5 h-11 rounded-2xl px-3.5 border transition-all ${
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
      </header>

      {/* Modal / Diálogo para cambiar dirección */}
      {isChangingAddress && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-5 rounded-3xl border shadow-2xl ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black uppercase tracking-wider">Cambiar dirección de entrega</h3>
              <button
                type="button"
                onClick={() => setIsChangingAddress(false)}
                className="tap text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Ingresa tu dirección exacta para calcular tiempos y tarifas de domiciliarios en tiempo real.
            </p>
            <input
              type="text"
              value={tempAddress}
              onChange={(e) => setTempAddress(e.target.value)}
              placeholder="Ej: Calle 72 # 10-34 Apto 302"
              className={`w-full h-11 px-3.5 rounded-2xl border text-xs font-bold outline-none mb-4 ${
                isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsChangingAddress(false)}
                className="tap flex-1 h-11 rounded-2xl border border-slate-200 dark:border-slate-800 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveAddress}
                className="tap flex-1 h-11 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-md"
              >
                Guardar Dirección
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Notificaciones */}
      {showNotificationsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm p-5 rounded-3xl border shadow-2xl ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-500" /> Notificaciones
              </h3>
              <button
                type="button"
                onClick={() => setShowNotificationsModal(false)}
                className="tap text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 my-3">
              <div
                className={`p-3 rounded-2xl border text-xs ${
                  isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-emerald-50/70 border-emerald-200/60'
                }`}
              >
                <p className="font-bold text-emerald-600 dark:text-emerald-400">Cupón activado 🎉</p>
                <p className="text-slate-500 dark:text-slate-300 text-[11px] mt-0.5">
                  Usa el código <strong className="font-black">BIENVENIDO</strong> para 50% de descuento en tu primer pedido.
                </p>
              </div>
              <div
                className={`p-3 rounded-2xl border text-xs ${
                  isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="font-bold">Restaurantes nuevos en tu zona</p>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                  Pollos Don Campo y Dulce Pecado ya están disponibles para entrega rápida.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowNotificationsModal(false)}
              className="tap w-full h-10 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-black text-xs mt-1"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CUERPO PRINCIPAL CON TODAS LAS SECCIONES ORGANIZADAS */}
      {/* ======================================================== */}
      <div className="p-4 space-y-6">
        {/* ======================================================== */}
        {/* 2. PEDIDO EN CURSO (SOLO SI EXISTE UNO ACTIVO) */}
        {/* ======================================================== */}
        {activeFoodOrder && (
          <div
            onClick={onViewOrderTracking}
            className="tap p-3.5 rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-slate-900 text-white shadow-lg cursor-pointer border border-emerald-400/30 flex items-center justify-between gap-3 relative overflow-hidden"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 rounded-2xl bg-white/20 backdrop-blur-md grid place-items-center shrink-0">
                <Bike className="w-5 h-5 text-white animate-bounce" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-200">
                    Tu pedido llega en 12–18 min
                  </span>
                </div>
                <h4 className="text-xs sm:text-sm font-black truncate leading-tight mt-0.5">
                  {activeFoodOrder.restaurantName}
                </h4>
                <p className="text-[10px] text-emerald-100 font-medium truncate">
                  {activeFoodOrder.items?.map((i) => `${i.qty}x ${i.name}`).join(', ') || 'Pedido en preparación'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onViewOrderTracking) onViewOrderTracking();
              }}
              className="tap shrink-0 h-9 px-3 rounded-xl bg-white text-slate-950 font-black text-xs shadow-md active:scale-95 transition-all flex items-center gap-1"
            >
              <span>Ver seguimiento</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* 3. CATEGORÍAS CON ÍCONO CIRCULAR EN SCROLL HORIZONTAL */}
        {/* ======================================================== */}
        <div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1">
            {FOOD_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`tap shrink-0 flex flex-col items-center gap-1.5 p-2 rounded-2xl transition-all cursor-pointer min-w-[70px] ${
                    isSelected
                      ? 'scale-105'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {/* Círculo con Ícono SVG */}
                  <div
                    className={`h-14 w-14 rounded-full grid place-items-center shadow-sm transition-all border ${
                      isSelected
                        ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-950 bg-gradient-to-br ' +
                          cat.gradient +
                          ' text-white border-transparent shadow-md'
                        : isDarkMode
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                        : 'bg-white border-slate-200/90 text-slate-700 hover:text-slate-950 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    {cat.renderIcon({
                      className: 'w-6 h-6 stroke-[2.2] transition-transform group-hover:scale-110',
                      isSelected,
                    })}
                  </div>
                  <span
                    className={`text-[11px] font-black text-center whitespace-nowrap ${
                      isSelected
                        ? isDarkMode
                          ? 'text-emerald-400 font-black'
                          : 'text-slate-950 font-black'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-600'
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ======================================================== */}
        {/* 4. FILTROS RÁPIDOS EN CHIPS COMBINABLES */}
        {/* ======================================================== */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-0.5">
          {QUICK_FILTERS.map((f) => {
            const isActive = activeFilters.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => toggleFilter(f.id)}
                className={`tap shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-xs font-black'
                    : isDarkMode
                    ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 shadow-2xs'
                }`}
              >
                {isActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>{f.label}</span>
              </button>
            );
          })}
          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveFilters([])}
              className="tap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold text-rose-500 hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {/* ======================================================== */}
        {/* 5. PROMOCIONES: CARRUSEL ACTUAL + FILA DE CUPONES */}
        {/* ======================================================== */}
        {!foodSearch.trim() && (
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
                  if (idx !== activeBannerIdx && idx >= 0 && idx < PROMO_BANNERS.length) {
                    setActiveBannerIdx(idx);
                  }
                }}
                className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1"
              >
                {PROMO_BANNERS.map((banner, idx) => (
                  <div
                    key={banner.id}
                    onClick={() => {
                      setActiveBannerIdx(idx);
                      const container = bannerScrollRef.current;
                      if (container) {
                        const itemWidth = container.clientWidth * 0.88 + 12;
                        container.scrollTo({ left: idx * itemWidth, behavior: 'smooth' });
                      }
                    }}
                    className={`tap snap-center shrink-0 w-[88%] sm:w-[320px] rounded-3xl p-4.5 overflow-hidden relative shadow-lg cursor-pointer bg-gradient-to-br ${banner.bgGradient} text-white flex flex-col justify-between min-h-[145px] border border-slate-800`}
                  >
                    <div className="relative z-10 max-w-[62%]">
                      <span
                        className="inline-block text-[10px] font-black tracking-wider uppercase px-2.5 py-0.5 rounded-full mb-1.5"
                        style={{ backgroundColor: banner.accentColor, color: '#0f172a' }}
                      >
                        {banner.tag}
                      </span>
                      <h3 className="text-sm font-black leading-snug line-clamp-2">{banner.title}</h3>
                      <p className="text-[11px] text-slate-300 font-medium mt-1 leading-tight line-clamp-2">
                        {banner.subtitle}
                      </p>
                    </div>

                    <div className="absolute right-0 bottom-0 top-0 w-[42%] overflow-hidden">
                      <img
                        src={banner.image}
                        alt={banner.title}
                        loading="lazy"
                        className="w-full h-full object-cover rounded-l-3xl shadow-md"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 to-transparent" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Indicadores */}
              <div className="flex justify-center items-center gap-1.5 mt-2">
                {PROMO_BANNERS.map((_, i) => (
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

            {/* Fila de Cupones con Botón Copiar */}
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1">
              {PROMO_COUPONS.map((cp) => {
                const isCopied = copiedCoupon === cp.code;
                return (
                  <div
                    key={cp.code}
                    className={`tap shrink-0 w-[240px] sm:w-[260px] p-3 rounded-2xl border shadow-xs flex items-center justify-between gap-2.5 ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-800'
                        : 'bg-white border-slate-200/90'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-xs text-emerald-600 dark:text-emerald-400">
                          {cp.code}
                        </span>
                        <span className="text-[9px] font-black uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.2 rounded">
                          {cp.discount}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{cp.desc}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(cp.code)}
                      className={`tap shrink-0 h-8 px-2.5 rounded-xl font-bold text-[11px] flex items-center gap-1 transition-all ${
                        isCopied
                          ? 'bg-emerald-500 text-slate-950 font-black'
                          : isDarkMode
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 6. "PIDE DE NUEVO" (SOLO SI TIENE HISTORIAL) */}
        {/* ======================================================== */}
        {previousOrders.length > 0 && !foodSearch.trim() && (
          <div>
            <SectionHeader
              title="Pide de nuevo"
              subtitle="Tus pedidos favoritos para repetir con 1 toque"
              icon={<RotateCcw className="w-4 h-4 text-emerald-500" />}
              isDarkMode={isDarkMode}
            />
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {previousOrders.map((order) => (
                <div
                  key={`reorder-${order.id}`}
                  className={`tap shrink-0 w-[210px] p-3 rounded-2xl border shadow-xs transition-all ${
                    isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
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
                      onClick={() => {
                        const m = merchants.find((x) => x.name === order.pickup_address) || merchants[0];
                        if (m) onSelectMerchant(m);
                      }}
                      className="tap h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[10px] flex items-center gap-1 shadow-xs"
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
        {/* 7. "CERCA DE TI · 20–30 MIN" (TARJETAS DE RESTAURANTES) */}
        {/* ======================================================== */}
        {nearbyRestaurants.length > 0 && (
          <div>
            <SectionHeader
              title="Cerca de ti · 20–30 min"
              subtitle="Restaurantes locales con entrega rápida garantizada"
              icon={<Compass className="w-4 h-4 text-emerald-500" />}
              badge="RÁPIDO"
              isDarkMode={isDarkMode}
            />

            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {nearbyRestaurants.map((merchant) => (
                <div
                  key={`nearby-${merchant.id}`}
                  onClick={() => onSelectMerchant(merchant)}
                  className={`tap shrink-0 w-[185px] sm:w-[200px] rounded-2xl p-2.5 border shadow-sm cursor-pointer transition-all flex flex-col justify-between ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="relative h-28 rounded-xl overflow-hidden mb-2">
                      <img
                        src={merchant.img}
                        alt={merchant.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      {/* Badge Abierto / Cerrado */}
                      <span
                        className={`absolute top-1.5 left-1.5 text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs ${
                          merchant.isOpen !== false
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {merchant.isOpen !== false ? 'Abierto' : 'Cerrado'}
                      </span>

                      {merchant.promo && (
                        <span className="absolute bottom-1.5 left-1.5 bg-slate-950/85 backdrop-blur-xs text-amber-400 font-black text-[9px] px-2 py-0.5 rounded-full">
                          {merchant.promo}
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-black truncate">{merchant.name}</h4>
                    <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                      {merchant.kind}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-500">
                    <span className="flex items-center gap-0.5 text-amber-500">
                      <Star className="w-3 h-3 fill-amber-400" /> {merchant.rating}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <Clock className="w-3 h-3 text-slate-400" /> {merchant.time} min
                    </span>
                    <span>•</span>
                    <span
                      className={`font-black ${
                        isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    >
                      {merchant.fee === 0 ? 'Gratis' : money(merchant.fee)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 8. "MÁS VENDIDOS" (PRODUCTOS CON FOTO, PRECIO Y BOTÓN +) */}
        {/* ======================================================== */}
        {bestSellersList.length > 0 && (
          <div>
            <SectionHeader
              title="Más vendidos"
              subtitle="Los favoritos de nuestra comunidad en tu municipio"
              icon={<Flame className="w-4 h-4 text-amber-500 fill-amber-500" />}
              badge="TOP VENTAS"
              isDarkMode={isDarkMode}
            />

            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {bestSellersList.map((dish) => {
                const qty = cartItems[dish.id] || 0;
                const isLiked = !!likedDishes[dish.id];

                return (
                  <div
                    key={`bestseller-${dish.id}`}
                    onClick={() => onSelectDish(dish)}
                    className={`tap shrink-0 w-[175px] sm:w-[190px] rounded-2xl p-2.5 border shadow-sm cursor-pointer transition-all flex flex-col justify-between ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      {/* Imagen con badges */}
                      <div className="relative h-28 rounded-xl overflow-hidden mb-2">
                        <img
                          src={dish.img}
                          alt={dish.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        {dish.discount ? (
                          <span className="absolute top-1.5 left-1.5 bg-rose-500 text-white font-black text-[9px] px-2 py-0.5 rounded-full shadow-xs">
                            {dish.discount}
                          </span>
                        ) : (
                          <span className="absolute top-1.5 left-1.5 bg-amber-500 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full shadow-xs flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5 fill-slate-950" /> TOP
                          </span>
                        )}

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
                      <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                        {dish.restaurant_name}
                      </p>

                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 font-semibold">
                        <span className="flex items-center gap-0.5 text-amber-500">
                          <Star className="w-3 h-3 fill-amber-400" /> {dish.rating || 4.8}
                        </span>
                        <span>•</span>
                        <span>{dish.prep_time || '15-20 min'}</span>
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
          </div>
        )}

        {/* ======================================================== */}
        {/* 9. "PLATOS RECOMENDADOS" (DEDUPLICADOS SIN REPETIR) */}
        {/* ======================================================== */}
        <div>
          <SectionHeader
            title={
              selectedCategory === 'guardadas'
                ? 'Platos Guardados'
                : foodSearch
                ? `Resultados para "${foodSearch}"`
                : 'Platos recomendados'
            }
            subtitle="Platos seleccionados por chefs y cocinas de autor"
            icon={<Sparkles className="w-4 h-4 text-emerald-500" />}
            badge={`${recommendedDishesList.length} opciones`}
            isDarkMode={isDarkMode}
          />

          {recommendedDishesList.length === 0 ? (
            <div
              className={`text-center py-10 px-4 rounded-3xl border ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Store className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold text-slate-400">
                No encontramos más platos en esta categoría o filtro.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('todas');
                  onSearchChange('');
                  setActiveFilters([]);
                }}
                className="tap text-xs font-black text-emerald-500 hover:underline mt-2"
              >
                Ver todo el menú
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recommendedDishesList.map((dish) => {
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
                        <img
                          src={dish.img}
                          alt={dish.name}
                          loading="lazy"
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
        </div>

        {/* ======================================================== */}
        {/* 10. "TODOS LOS RESTAURANTES" (LISTA VERTICAL CON PAGINACIÓN) */}
        {/* ======================================================== */}
        <div>
          <SectionHeader
            title="Todos los restaurantes"
            subtitle="Explora todos los comercios afiliados en tu zona"
            icon={<Store className="w-4 h-4 text-emerald-500" />}
            badge={`${allRestaurantsFiltered.length} locales`}
            isDarkMode={isDarkMode}
          />

          <div className="space-y-3">
            {paginatedRestaurants.map((merchant) => (
              <div
                key={`all-rest-${merchant.id}`}
                onClick={() => onSelectMerchant(merchant)}
                className={`tap rounded-3xl border shadow-sm cursor-pointer overflow-hidden transition-all ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Portada */}
                <div className="relative h-36 sm:h-44 w-full overflow-hidden">
                  <img
                    src={merchant.img}
                    alt={merchant.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                  {/* Badges superiores */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-sm ${
                        merchant.isOpen !== false
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {merchant.isOpen !== false ? 'Abierto ahora' : 'Cerrado'}
                    </span>
                    {merchant.promo && (
                      <span className="text-[10px] font-black bg-rose-500 text-white px-2 py-0.5 rounded-full shadow-sm">
                        {merchant.promo}
                      </span>
                    )}
                  </div>

                  {/* Rating sobre la imagen */}
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                    <div>
                      <h3 className="font-black text-sm sm:text-base leading-tight drop-shadow-sm">
                        {merchant.name}
                      </h3>
                      <p className="text-[11px] text-slate-200 font-medium truncate mt-0.5">
                        {merchant.kind}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950/80 backdrop-blur-xs px-2.5 py-1 rounded-xl font-bold text-xs">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{merchant.rating}</span>
                    </div>
                  </div>
                </div>

                {/* Info inferior */}
                <div className="p-3 flex items-center justify-between text-xs text-slate-500 font-bold">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{merchant.time} min</span>
                    </span>
                    <span>•</span>
                    <span
                      className={`font-black ${
                        isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    >
                      {merchant.fee === 0 ? 'Envío gratis' : `Envío ${money(merchant.fee)}`}
                    </span>
                  </div>

                  <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                    Ver menú <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Botón Cargar Más / Paginación Infinita */}
          {visibleRestaurantsCount < allRestaurantsFiltered.length && (
            <div className="text-center pt-3">
              <button
                type="button"
                onClick={handleLoadMoreRestaurants}
                disabled={isLoadingMoreRestaurants}
                className="tap px-6 py-2.5 rounded-2xl bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-black text-xs shadow-md transition-all cursor-pointer"
              >
                {isLoadingMoreRestaurants ? 'Cargando más locales...' : 'Ver más restaurantes'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 11. CARRITO FLOTANTE (SOBRE LA NAVEGACIÓN INFERIOR) */}
      {/* ======================================================== */}
      {cartCount > 0 && onOpenCart && (
        <div className="fixed bottom-24 left-4 right-4 z-40 max-w-lg mx-auto pointer-events-auto">
          <button
            type="button"
            onClick={onOpenCart}
            className="tap w-full h-14 rounded-2xl bg-slate-950 text-white shadow-[0_16px_40px_rgba(0,0,0,0.35)] flex items-center justify-between px-4 sm:px-5 border border-emerald-500/30 cursor-pointer active:scale-98 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="h-9 w-9 rounded-xl bg-emerald-500 text-slate-950 grid place-items-center font-black">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-rose-500 text-white font-black text-[9px] grid place-items-center shadow-xs">
                  {cartCount}
                </span>
              </div>
              <div className="text-left">
                <span className="text-xs font-black block leading-tight">Ver carrito</span>
                <span className="text-[10px] text-slate-400">
                  {cartCount} {cartCount === 1 ? 'producto' : 'productos'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-emerald-400">
                {money(cartTotal)}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
