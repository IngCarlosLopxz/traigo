import React, { useState } from 'react';
import { Search, X, Star, Plus, Store, Heart, Sparkles } from 'lucide-react';
import type { Dish, Merchant } from '../App';

// Banners promocionales dinámicos de alto impacto visual
const PROMO_BANNERS = [
  {
    id: 'banner-1',
    title: '50% Dcto en tu Primer Pedido',
    subtitle: 'Aplica en restaurantes aliados seleccionados',
    tag: 'PROMO FLASH',
    bgGradient: 'from-emerald-900 to-slate-900',
    accentColor: '#10B981',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'banner-2',
    title: 'Combo Familiar Sushi Zen',
    subtitle: 'Envío gratis directo a tu puerta hoy',
    tag: 'POPULAR',
    bgGradient: 'from-blue-950 to-slate-900',
    accentColor: '#3B82F6',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'banner-3',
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
  onOpenMenu: () => void;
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
}) => {
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);

  const categories = [
    { id: 'todas', label: 'Todo' },
    { id: 'comida_rapida', label: 'Hamburguesas & Pizzas' },
    { id: 'gourmet', label: 'Gourmet & Sushi' },
    { id: 'tiendas', label: 'Supermercados' },
    { id: 'guardadas', label: 'Favoritos' },
  ];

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

  return (
    <div
      className={`absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-36 pt-[max(env(safe-area-inset-top),16px)] px-4 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* 1. ENCABEZADO Y BUSCADOR STICKY CON FONDO SÓLIDO */}
      <div
        className={`sticky top-0 z-20 flex items-center gap-2.5 pt-1 pb-3 mb-3 -mx-4 px-4 transition-colors ${
          isDarkMode ? 'bg-slate-950' : 'bg-slate-50'
        }`}
      >
        <button
          type="button"
          onClick={onOpenMenu}
          className={`tap h-11 w-11 rounded-2xl grid place-items-center shadow-sm shrink-0 border cursor-pointer ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-white hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
          }`}
          aria-label="Abrir menú lateral"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div
          className={`flex-1 flex items-center gap-2.5 h-11 rounded-2xl px-3.5 border shadow-xs transition-all ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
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
      </div>

      {/* 2. COMPONENTE DE BANNERS DESLIZABLES (CAROUSEL / HORIZONTAL SCROLL) */}
      {!foodSearch.trim() && (
        <div className="mb-5">
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1">
            {PROMO_BANNERS.map((banner, idx) => (
              <div
                key={banner.id}
                onClick={() => setActiveBannerIdx(idx)}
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

          {/* Indicadores de Banners */}
          <div className="flex justify-center items-center gap-1.5 mt-2.5">
            {PROMO_BANNERS.map((_, i) => (
              <span
                key={i}
                className={`h-1 rounded-full transition-all duration-300 ${
                  activeBannerIdx === i ? 'w-5 bg-emerald-500' : 'w-1.5 bg-slate-700/60'
                }`}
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

      {/* 4. SECCIÓN: RESTAURANTES Y TIENDAS DESTACADAS */}
      {!foodSearch.trim() && (selectedCategory === 'todas' || selectedCategory === 'tiendas') && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-4 h-4 text-emerald-500" />
              <span>Locales Aliados</span>
            </h2>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {merchants.map((merchant) => (
              <div
                key={merchant.id}
                onClick={() => onSelectMerchant(merchant)}
                className={`tap shrink-0 w-[160px] rounded-2xl p-2.5 border shadow-sm cursor-pointer transition-all ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="relative h-24 rounded-xl overflow-hidden mb-2">
                  <img src={merchant.img} alt={merchant.name} className="w-full h-full object-cover" />
                  {merchant.promo && (
                    <span className="absolute top-1.5 left-1.5 bg-emerald-500 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full">
                      {merchant.promo}
                    </span>
                  )}
                </div>
                <h4 className="text-xs font-black truncate">{merchant.name}</h4>
                <p className="text-[10px] text-slate-400 font-medium truncate">{merchant.kind}</p>
                <div className="flex items-center gap-2 mt-1.5 text-[10px] font-bold text-slate-500">
                  <span className="flex items-center gap-0.5 text-amber-500">
                    <Star className="w-3 h-3 fill-amber-400" /> {merchant.rating}
                  </span>
                  <span>•</span>
                  <span>{merchant.time} min</span>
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
            <span>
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
          <div className="text-center py-12 px-4 rounded-3xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <Store className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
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
                  <div className="relative h-20 w-20 rounded-xl overflow-hidden shrink-0">
                    <img src={dish.img} alt={dish.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={(e) => onToggleLike(dish.id, e)}
                      className="tap absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/60 backdrop-blur-xs text-white"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : 'text-white'}`}
                      />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-xs truncate leading-tight">{dish.name}</h3>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{dish.restaurant_name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5 font-normal">
                      {dish.desc}
                    </p>
                    <span className="inline-block text-xs font-black text-emerald-500 mt-1">
                      {money(dish.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => onAddToCart(dish.id, dish.name, e)}
                    className="tap relative h-9 w-9 rounded-xl bg-slate-900 hover:bg-black dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white dark:text-slate-950 grid place-items-center shrink-0 shadow-md cursor-pointer"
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
