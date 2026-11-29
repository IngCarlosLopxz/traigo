import React, { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  Plus,
  RefreshCw,
  ShoppingBag,
  CalendarDays,
  Star,
} from "lucide-react";
import type { AppEvent } from "../types/database.types";
import type { Dish } from "../features/client/types";

const FALLBACK_DISH_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=70";

export interface EventsViewProps {
  isOpen: boolean;
  isDarkMode?: boolean;
  events: AppEvent[];
  selectedEventId: string | null;
  onClose: () => void;
  onRefresh?: () => Promise<void> | void;
  isRefreshing?: boolean;
  dishes?: Dish[];
  onSelectDish?: (dish: Dish) => void;
  onAddToCart?: (dishId: string, dishName?: string, e?: React.MouseEvent) => void;
  cartItems?: Record<string, number>;
  cartCount?: number;
  cartTotal?: number;
  onOpenCart?: () => void;
  likedDishes?: Record<string, boolean>;
  onToggleLike?: (dishId: string, e?: React.MouseEvent) => void;
}

export const EventsView: React.FC<EventsViewProps> = ({
  isOpen,
  isDarkMode = true,
  events,
  selectedEventId,
  onClose,
  onRefresh,
  isRefreshing = false,
  dishes = [],
  onSelectDish,
  onAddToCart,
  cartItems = {},
  cartCount = 0,
  cartTotal = 0,
  onOpenCart,
  likedDishes = {},
  onToggleLike,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !selectedEventId) return;
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [isOpen, selectedEventId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const featuredEvent = useMemo(() => {
    if (events.length === 0) return null;
    if (selectedEventId) {
      const exact = events.find((e) => e.id === selectedEventId);
      if (exact) return exact;
    }
    return events[0];
  }, [events, selectedEventId]);

  const eventDishes = useMemo(() => {
    if (!featuredEvent || dishes.length === 0) return [];
    const assignedIds = Array.isArray(featuredEvent.product_ids)
      ? featuredEvent.product_ids.map(String)
      : [];
    if (assignedIds.length === 0) return [];

    const idSet = new Set(assignedIds);
    return dishes.filter((d) => idSet.has(String(d.id)));
  }, [featuredEvent, dishes]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={featuredEvent?.title || "Productos del evento"}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-0 z-[75] flex flex-col w-full h-[100dvh] overflow-hidden ${
            isDarkMode ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"
          }`}
        >
          {/* Cabecera limpia solo con título del evento y conteo de productos */}
          <header
            className={`shrink-0 sticky top-0 z-30 border-b backdrop-blur-xl px-4 pt-[max(env(safe-area-inset-top,14px),14px)] pb-3 ${
              isDarkMode
                ? "bg-slate-950/92 border-slate-800/90"
                : "bg-white/92 border-slate-200"
            }`}
          >
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Volver"
                  className={`tap h-10 w-10 rounded-full border grid place-items-center shrink-0 transition-colors cursor-pointer active:scale-95 ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800"
                      : "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200"
                  }`}
                >
                  <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-base sm:text-lg font-black tracking-tight truncate">
                      {featuredEvent?.title || "Productos del evento"}
                    </h1>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-[10px] font-black tabular-nums shrink-0">
                      {eventDishes.length}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] font-medium truncate ${
                      isDarkMode ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    Productos disponibles en este evento
                  </p>
                </div>
              </div>

              {onRefresh && (
                <button
                  type="button"
                  onClick={() => void onRefresh()}
                  disabled={isRefreshing}
                  aria-label="Actualizar productos"
                  title="Actualizar productos"
                  className={`tap h-10 w-10 rounded-full border grid place-items-center shrink-0 transition-colors cursor-pointer active:scale-95 disabled:opacity-50 ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
                      : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isRefreshing ? "animate-spin text-emerald-400" : ""}`}
                  />
                </button>
              )}
            </div>
          </header>

          {/* Lista / Grilla exclusiva de productos del evento */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+96px)]"
          >
            <div className="max-w-5xl mx-auto">
              {eventDishes.length === 0 ? (
                <div
                  className={`mt-6 rounded-3xl border p-8 sm:p-12 text-center space-y-4 ${
                    isDarkMode
                      ? "bg-slate-900/90 border-slate-800"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div
                    className={`mx-auto h-16 w-16 rounded-2xl grid place-items-center border ${
                      isDarkMode
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                        : "bg-emerald-50 border-emerald-200 text-emerald-600"
                    }`}
                  >
                    <CalendarDays className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5 max-w-sm mx-auto">
                    <h2 className="text-base sm:text-lg font-black">
                      No hay productos en este evento
                    </h2>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      Aún no hay productos disponibles vinculados a este evento.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="tap h-11 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer transition-all"
                  >
                    Volver
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {eventDishes.map((dish) => {
                    const qty = cartItems[dish.id] || 0;
                    const isLiked = Boolean(likedDishes[dish.id]);
                    const dishImage = dish.img?.trim() || FALLBACK_DISH_IMAGE;

                    return (
                      <div
                        key={dish.id}
                        onClick={() => onSelectDish?.(dish)}
                        className={`group rounded-3xl overflow-hidden border transition-all cursor-pointer flex flex-col ${
                          isDarkMode
                            ? "bg-slate-900 border-slate-800 hover:border-emerald-500/45"
                            : "bg-white border-slate-200 hover:border-emerald-400 shadow-xs"
                        }`}
                      >
                        <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                          <img
                            src={dishImage}
                            alt={dish.name}
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_DISH_IMAGE;
                            }}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {onToggleLike && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLike(dish.id, e);
                              }}
                              aria-label={isLiked ? "Quitar de favoritos" : "Guardar en favoritos"}
                              className="tap absolute top-3 right-3 h-9 w-9 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 grid place-items-center text-white cursor-pointer active:scale-90 transition-transform"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  isLiked ? "fill-rose-500 text-rose-500" : "text-white"
                                }`}
                              />
                            </button>
                          )}
                          {typeof dish.rating === "number" && dish.rating > 0 && (
                            <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-white/15 text-[11px] font-bold text-amber-400">
                              <Star className="w-3 h-3 fill-amber-400" />
                              {dish.rating.toFixed(1)}
                            </span>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1">
                            {dish.restaurant_name && (
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 truncate">
                                {dish.restaurant_name}
                              </p>
                            )}
                            <h3 className="text-sm font-black leading-snug line-clamp-2">
                              {dish.name}
                            </h3>
                            {dish.desc && (
                              <p
                                className={`text-xs line-clamp-2 leading-relaxed ${
                                  isDarkMode ? "text-slate-400" : "text-slate-500"
                                }`}
                              >
                                {dish.desc}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                            <span className="text-base font-black text-emerald-400 tabular-nums">
                              ${Number(dish.price || 0).toLocaleString("es-CO")}
                            </span>

                            {onAddToCart && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAddToCart(dish.id, dish.name, e);
                                }}
                                className="tap h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-sm shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
                                <span>{qty > 0 ? `Agregado (${qty})` : "Agregar"}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Botón flotante para ver el carrito si ya agregó productos */}
          {cartCount > 0 && onOpenCart && (
            <div className="fixed bottom-[max(env(safe-area-inset-bottom,16px),16px)] inset-x-4 z-40 max-w-md mx-auto">
              <button
                type="button"
                onClick={onOpenCart}
                className="tap w-full h-13 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-between shadow-2xl shadow-emerald-500/30 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 stroke-[2.4]" />
                  <span>Ver carrito ({cartCount})</span>
                </span>
                <span className="tabular-nums">
                  ${Number(cartTotal || 0).toLocaleString("es-CO")}
                </span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
