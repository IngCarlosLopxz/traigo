import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, Star, Plus, Store, Heart, Sparkles, ShoppingCart, Flame, Award } from 'lucide-react';
import type { Dish, Merchant } from '../App';

// Banners promocionales dinámicos de alto impacto visual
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

interface DomiciliosViewProps {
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
  onOpenCart?: () => void;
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
  cartCount = 0,
  onOpenCart,
}) => {
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const bannerScrollRef = useRef<HTMLDivElement>(null);
  const isInteractingRef = useRef(false);

  // Auto-avance del carrusel de banners cada 3 segundos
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

  const categories = [
    { id: 'todas', label: 'Todo' },
    { id: 'comida_rapida', label: 'Hamburguesas & Pizzas' },
    { id: 'gourmet', label: 'Gourmet & Sushi' },
    { id: 'tiendas', label: 'Supermercados' },
    { id: 'guardadas', label: 'Favoritos' },
  ];

  // Productos más vendidos (bestsellers o con mayor número de likes)
  const bestSellers = useMemo(() => {
    return dishes
      .filter((d) => d.is_bestseller || (d.likes_count && d.likes_count > 250))
      .slice(0, 8);
  }, [dishes]);

  // Top Restaurantes ordenados por rating (más de 4.7 estrellas)
  const topMerchants = useMemo(() => {
    return [...merchants]
      .filter((m) => m.cat === 'comida')
      .sort((a, b) => b.rating - a.rating);
  }, [merchants]);

  // Filtrado de platos según categoría y búsqueda
  const filteredDishes = dishes.filter((dish) => {
    const matchesSearch =
      foodSearch.trim() === '' ||
      dish.name.toLowerCase().includes(foodSearch.toLowerCase()) ||
      dish.restaurant_name?.toLowerCase().includes(foodSearch.toLowerCase()) ||
      dish.desc?.toLowerCase().includes(foodSearch.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedCategory === 'todas') return true;
    if (selectedCategory === 'guardadas') return !!likedDishes[dish.id];
    return dish.category === selectedCategory;
  });

  const money = (n: number) => '$' + n.toLocaleString('es-CO');

  const scrollToBanner = (idx: number) => {
    setActiveBannerIdx(idx);
    const container = bannerScrollRef.current;
    if (container) {
      const itemWidth = container.clientWidth * 0.88 + 12;
      container.scrollTo({
        left: idx * itemWidth,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div
      className={`absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-36 pt-[max(env(safe-area-inset-top),16px)] px-4 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* 1. ENCABEZADO Y BUSCADOR (SIN FONDO CUADRADO, BORDE SUTIL) */}
      <div className="sticky top-0 z-20 flex items-center gap-2 pt-1 pb-3 mb-3 transition-colors">
        <div
          className={`flex-1 flex items-center gap-2.5 h-11 rounded-2xl px-3.5 border transition-all ${
            isDarkMode
              ? 'bg-slate-900 border-slate-800 text-white'
              : 'bg-white border-slate-200/90 text-slate-900 shadow-xs'
          }`}
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={foodSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar hamburguesas, sushi, restaurantes..."
            className="w-full bg-transparent outline-none text-xs font-semibold placeholder:text-slate-400 select-text"
          />
          {foodSearch && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="tap text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {cartCount > 0 && onOpenCart && (
          <button
            type="button"
            onClick={onOpenCart}
            className="tap shrink-0 h-11 px-3.5 rounded-2xl bg-slate-900 hover:bg-black dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
            title="Ver carrito"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{cartCount}</span>
          </button>
        )}
      </div>

      {/* 2. COMPONENTE DE BANNERS DESLIZABLES CON AUTO-PLAY CADA 3 SEGUNDOS */}
      {!foodSearch.trim() && (
        <div
          className="mb-5"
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
                onClick={() => scrollToBanner(idx)}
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

                {/* Imagen del Banner */}
                <div className="absolute right-0 bottom-0 top-0 w-[42%] overflow-hidden">
                  <img
                    src={banner.image}
                    alt={banner.title}
                    className="w-full h-full object-cover rounded-l-3xl shadow-md"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 to-transparent" />
                </div>
              </div>
            ))}
          </div>

          {/* Indicadores de Banners con clic directo y sombra */}
          <div className="flex justify-center items-center gap-1.5 mt-2.5">
            {PROMO_BANNERS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => scrollToBanner(i)}
                aria-label={`Banner ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  activeBannerIdx === i
                    ? 'w-6 bg-emerald-500'
                    : isDarkMode
                    ? 'w-2 bg-slate-600 hover:bg-slate-500'
                    : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
                style={{
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.22)',
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* 3. CATEGORÍAS */}
      <div className="mb-5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
          {categories.map((cat) => {
            const on = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`tap shrink-0 px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer border ${
                  on
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : isDarkMode
                    ? 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. SECCIÓN: PRODUCTOS MÁS VENDIDOS (CARRUSEL HORIZONTAL ELEGANTE) */}
      {!foodSearch.trim() && selectedCategory === 'todas' && bestSellers.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className={`text-sm font-black uppercase tracking-wider flex items-center gap-1.5 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>Productos Más Vendidos</span>
            </h2>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
              Top Ventas
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {bestSellers.map((dish) => {
              const qty = cartItems[dish.id] || 0;
              const isLiked = !!likedDishes[dish.id];

              return (
                <div
                  key={`bestseller-${dish.id}`}
                  onClick={() => onSelectDish(dish)}
                  className={`tap shrink-0 w-[170px] sm:w-[185px] rounded-2xl p-2.5 border shadow-sm cursor-pointer transition-all flex flex-col justify-between ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    {/* Imagen del plato con badge flotante de favorito y etiqueta TOP */}
                    <div className="relative h-28 rounded-xl overflow-hidden mb-2">
                      <img src={dish.img} alt={dish.name} className="w-full h-full object-cover" />
                      <span className="absolute top-1.5 left-1.5 bg-amber-500 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full shadow-xs flex items-center gap-0.5">
                        <Flame className="w-2.5 h-2.5 fill-slate-950" /> TOP
                      </span>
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
                          className={`w-3.5 h-3.5 transition-colors ${
                            isLiked ? 'fill-rose-500 text-rose-500' : 'stroke-[2.2]'
                          }`}
                        />
                      </button>
                    </div>

                    <h4 className={`text-xs font-black truncate leading-tight ${
                      isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}>
                      {dish.name}
                    </h4>
                    <p className={`text-[10px] font-medium truncate mt-0.5 ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      {dish.restaurant_name}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                    <span className={`text-xs font-black ${
                      isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                    }`}>
                      {money(dish.price)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => onAddToCart(dish.id, dish.name, e)}
                      className="tap relative h-7.5 w-7.5 rounded-lg bg-teal-600 hover:bg-teal-700 active:scale-90 text-white grid place-items-center shadow-xs cursor-pointer transition-all"
                      title="Agregar al pedido"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      {qty > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 h-3.5 min-w-3.5 px-0.5 rounded-full bg-rose-500 text-white font-black text-[8px] grid place-items-center">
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

      {/* 5. SECCIÓN: TOP RESTAURANTES (RESTAURANTES MEJOR CALIFICADOS) */}
      {!foodSearch.trim() && (selectedCategory === 'todas' || selectedCategory === 'comida_rapida' || selectedCategory === 'gourmet') && topMerchants.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className={`text-sm font-black uppercase tracking-wider flex items-center gap-1.5 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              <Award className="w-4 h-4 text-emerald-500" />
              <span>Top Restaurantes</span>
            </h2>
            <span className="text-[10px] font-bold text-slate-400 flex items-center gap-0.5">
              Mejor valorados
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {topMerchants.map((merchant, rank) => (
              <div
                key={merchant.id}
                onClick={() => onSelectMerchant(merchant)}
                className={`tap shrink-0 w-[165px] rounded-2xl p-2.5 border shadow-sm cursor-pointer transition-all ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="relative h-24 rounded-xl overflow-hidden mb-2">
                  <img src={merchant.img} alt={merchant.name} className="w-full h-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 bg-slate-950/85 backdrop-blur-xs text-amber-400 font-black text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    #{rank + 1}
                  </span>
                  {merchant.promo && (
                    <span className="absolute bottom-1.5 left-1.5 bg-emerald-500 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full">
                      {merchant.promo}
                    </span>
                  )}
                </div>
                <h4 className={`text-xs font-black truncate ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}>
                  {merchant.name}
                </h4>
                <p className={`text-[10px] font-medium truncate ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  {merchant.kind}
                </p>
                <div className="flex items-center justify-between mt-1.5 text-[10px] font-bold text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="flex items-center gap-0.5 text-amber-500">
                      <Star className="w-3 h-3 fill-amber-400" /> {merchant.rating}
                    </span>
                    <span>•</span>
                    <span>{merchant.time} min</span>
                  </div>
                  {merchant.fee !== undefined && (
                    <span className={`font-black ${
                      isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                    }`}>
                      {merchant.fee === 0 ? 'Gratis' : money(merchant.fee)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. LISTADO DE PLATOS Y PRODUCTOS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>
              {selectedCategory === 'guardadas'
                ? 'Platos Guardados'
                : foodSearch
                ? `Resultados para "${foodSearch}"`
                : 'Platos Recomendados'}
            </span>
          </h2>
          <span className="text-[11px] font-bold text-slate-400">{filteredDishes.length} opciones</span>
        </div>

        {filteredDishes.length === 0 ? (
          <div className={`text-center py-12 px-4 rounded-3xl border ${
            isDarkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-slate-100 border-slate-200'
          }`}>
            <Store className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
            <p className={`text-xs font-bold ${
              isDarkMode ? 'text-slate-300' : 'text-slate-600'
            }`}>
              No se encontraron platos en esta categoría
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDishes.map((dish) => {
              const qty = cartItems[dish.id] || 0;
              const isLiked = !!likedDishes[dish.id];

              return (
                <div
                  key={dish.id}
                  onClick={() => onSelectDish(dish)}
                  className={`tap flex items-center gap-3 p-3 rounded-2xl border shadow-sm transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Contenedor de imagen del plato con botón de favorito exterior destacado */}
                  <div className="relative shrink-0">
                    <div className={`h-19 w-19 rounded-2xl overflow-hidden border shadow-xs ${
                      isDarkMode ? 'border-slate-700/80' : 'border-slate-200/80'
                    }`}>
                      <img src={dish.img} alt={dish.name} className="w-full h-full object-cover" />
                    </div>
                    {/* Botón corazón para guardar favorito con buen tamaño, relieve y fácil acceso táctil */}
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
                        className={`w-3.5 h-3.5 transition-colors ${
                          isLiked ? 'fill-rose-500 text-rose-500' : 'stroke-[2.2]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className={`font-black text-xs truncate leading-tight ${
                      isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}>
                      {dish.name}
                    </h3>
                    <p className={`text-[11px] truncate mt-0.5 font-medium ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      {dish.restaurant_name}
                    </p>
                    <p className={`text-[11px] line-clamp-1 mt-0.5 font-normal ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      {dish.desc}
                    </p>
                    <span className={`inline-block text-xs font-black mt-1 ${
                      isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                    }`}>
                      {money(dish.price)}
                    </span>
                  </div>

                  {/* Botón '+' de color verde azulado (Teal) */}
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
    </div>
  );
};
