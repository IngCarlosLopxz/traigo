import React, { useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  MapPin,
  Megaphone,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { AppEvent, EventCategory, Product, Restaurant } from "../../types/database.types";
import { adminService, type MediaFolder } from "../../lib/adminService";
import {
  cleanEventImageUrl,
  EVENT_CATEGORIES,
  EVENT_CATEGORY_LABELS,
  eventsService,
  FALLBACK_EVENT_IMAGE,
  formatEventDateChip,
  fromDatetimeLocalValue,
  getEventStatusInfo,
  sortEvents,
  toDatetimeLocalValue,
} from "../../lib/eventsService";
import { EventPopupCard } from "../../components/EventAnnouncementModal";
import { FullScreenModal } from "./FullScreenModal";

const ACCENT_PALETTE = [
  { label: "Esmeralda", hex: "#10B981" },
  { label: "Esmeralda oscuro", hex: "#059669" },
  { label: "Ámbar", hex: "#F59E0B" },
  { label: "Rojo", hex: "#EF4444" },
  { label: "Azul", hex: "#0EA5E9" },
  { label: "Negro", hex: "#0F172A" },
  { label: "Blanco", hex: "#FFFFFF" },
];

const INPUT_CLASS =
  "w-full bg-slate-950/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors";

const LABEL_CLASS = "block text-xs font-semibold text-slate-300 mb-1.5";

const MiniSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
}> = ({ checked, onChange, ariaLabel, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
      checked ? "bg-emerald-500" : "bg-slate-700"
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
        checked ? "translate-x-4.5" : "translate-x-1"
      }`}
    />
  </button>
);

type EventFilter = "all" | "active" | "popup" | "food" | "paused";

interface EventDraft extends Partial<AppEvent> {
  starts_at_local?: string;
  ends_at_local?: string;
}

export interface AdminEventsSectionProps {
  events: AppEvent[];
  setEvents: React.Dispatch<React.SetStateAction<AppEvent[]>>;
  restaurants: Restaurant[];
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  showSkeleton: boolean;
  uploadingFolder: MediaFolder | null;
  onUploadImage: (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: MediaFolder,
    onUploaded: (publicUrl: string) => void
  ) => Promise<void>;
  showToast: (msg: string) => void;
  onRequestConfirm: (opts: {
    title: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => Promise<void> | void;
  }) => void;
}

export const AdminEventsSection: React.FC<AdminEventsSectionProps> = ({
  events,
  setEvents,
  restaurants,
  products,
  setProducts,
  showSkeleton,
  uploadingFolder,
  onUploadImage,
  showToast,
  onRequestConfirm,
}) => {
  const [filter, setFilter] = useState<EventFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [productPickerFilter, setProductPickerFilter] = useState<"all" | "promo">("all");
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState<{
    name: string;
    restaurant_id: string;
    price: string;
    description: string;
    image_url: string;
    category: string;
    is_trending: boolean;
  }>({
    name: "",
    restaurant_id: "",
    price: "",
    description: "",
    image_url: "",
    category: "comida_rapida",
    is_trending: true,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newProductFileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const active = events.filter((e) => e.is_active).length;
    const popup = events.filter((e) => e.is_active && e.show_as_popup).length;
    const food = events.filter((e) => e.is_active && e.show_in_food).length;
    return { total: events.length, active, popup, food };
  }, [events]);

  const filteredEvents = useMemo(() => {
    switch (filter) {
      case "active":
        return events.filter((e) => e.is_active);
      case "popup":
        return events.filter((e) => e.show_as_popup);
      case "food":
        return events.filter((e) => e.show_in_food);
      case "paused":
        return events.filter((e) => !e.is_active);
      default:
        return events;
    }
  }, [events, filter]);

  const refreshEvents = async () => {
    setIsRefreshing(true);
    try {
      const fresh = await eventsService.getAllEventsAdmin({ force: true });
      setEvents(fresh);
      showToast("Eventos actualizados");
    } catch {
      showToast("No se pudieron actualizar los eventos");
    } finally {
      setIsRefreshing(false);
    }
  };

  const openNewModal = () => {
    setProductSearch("");
    setProductPickerFilter("all");
    setShowCreateProduct(false);
    setNewProduct({
      name: "",
      restaurant_id: restaurants[0]?.id || "",
      price: "",
      description: "",
      image_url: "",
      category: "comida_rapida",
      is_trending: true,
    });
    setDraft({
      title: "",
      subtitle: "",
      tag: "FESTIVAL",
      description: "",
      image_url: "",
      category: "comida",
      location: "",
      starts_at: null,
      ends_at: null,
      starts_at_local: "",
      ends_at_local: "",
      restaurant_id: null,
      product_ids: [],
      cta_label: "Ver evento",
      accent_color: "#10B981",
      sort_order: events.length + 1,
      is_active: true,
      show_as_popup: true,
      show_in_food: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (ev: AppEvent) => {
    setProductSearch("");
    setProductPickerFilter("all");
    setShowCreateProduct(false);
    setNewProduct({
      name: "",
      restaurant_id: ev.restaurant_id || restaurants[0]?.id || "",
      price: "",
      description: "",
      image_url: "",
      category: "comida_rapida",
      is_trending: true,
    });
    setDraft({
      ...ev,
      product_ids: Array.isArray(ev.product_ids) ? ev.product_ids.map(String) : [],
      starts_at_local: toDatetimeLocalValue(ev.starts_at),
      ends_at_local: toDatetimeLocalValue(ev.ends_at),
    });
    setModalOpen(true);
  };

  const selectedProductIds = useMemo(
    () => (Array.isArray(draft?.product_ids) ? draft.product_ids.map(String) : []),
    [draft?.product_ids]
  );

  const toggleProductInEvent = (productId: string) => {
    const pid = String(productId);
    setDraft((prev) => {
      if (!prev) return null;
      const current = Array.isArray(prev.product_ids) ? prev.product_ids.map(String) : [];
      const exists = current.includes(pid);
      return {
        ...prev,
        product_ids: exists ? current.filter((id) => id !== pid) : [...current, pid],
      };
    });
  };

  const catalogProductsFiltered = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productPickerFilter === "promo" && !p.is_trending && !p.is_bestseller) {
        return false;
      }
      if (!q) return true;
      const restName =
        p.restaurant_name ||
        restaurants.find((r) => String(r.id) === String(p.restaurant_id))?.name ||
        "";
      return (
        p.name.toLowerCase().includes(q) ||
        restName.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      );
    });
  }, [products, restaurants, productSearch, productPickerFilter]);

  const handleCreateProductForEvent = async () => {
    if (!newProduct.name.trim()) {
      showToast("Ingresa el nombre del producto");
      return;
    }
    const targetRestaurantId =
      newProduct.restaurant_id || draft?.restaurant_id || restaurants[0]?.id || "";
    if (!targetRestaurantId) {
      showToast("Selecciona un restaurante para el producto");
      return;
    }
    const numericPrice = Number(newProduct.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      showToast("Ingresa un precio válido");
      return;
    }

    setIsCreatingProduct(true);
    try {
      const savedProd = await adminService.saveProduct({
        name: newProduct.name.trim(),
        restaurant_id: targetRestaurantId,
        price: numericPrice,
        description: newProduct.description.trim(),
        image_url:
          newProduct.image_url.trim() ||
          "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=70",
        category: newProduct.category || "comida_rapida",
        is_trending: newProduct.is_trending,
        is_bestseller: false,
      });

      setProducts((prev) => [savedProd, ...prev.filter((p) => p.id !== savedProd.id)]);
      setDraft((prev) => {
        if (!prev) return null;
        const current = Array.isArray(prev.product_ids) ? prev.product_ids.map(String) : [];
        return {
          ...prev,
          product_ids: current.includes(savedProd.id) ? current : [savedProd.id, ...current],
        };
      });
      setNewProduct({
        name: "",
        restaurant_id: targetRestaurantId,
        price: "",
        description: "",
        image_url: "",
        category: "comida_rapida",
        is_trending: true,
      });
      setShowCreateProduct(false);
      showToast("Producto creado y agregado al evento");
    } catch (err: any) {
      showToast(err?.message || "No se pudo crear el producto");
    } finally {
      setIsCreatingProduct(false);
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    if (!draft.image_url?.trim()) {
      showToast("Sube una imagen para el evento");
      return;
    }
    if (!draft.title?.trim()) {
      showToast("Ingresa un título para el evento");
      return;
    }

    const startsIso = fromDatetimeLocalValue(draft.starts_at_local);
    const endsIso = fromDatetimeLocalValue(draft.ends_at_local);

    if (startsIso && endsIso && new Date(endsIso).getTime() < new Date(startsIso).getTime()) {
      showToast("La fecha de fin debe ser posterior a la de inicio");
      return;
    }

    setIsSaving(true);
    try {
      const saved = await eventsService.saveEvent({
        ...draft,
        starts_at: startsIso,
        ends_at: endsIso,
      });

      setEvents((prev) => {
        const next = prev.filter((item) => item.id !== saved.id);
        next.push(saved);
        return sortEvents(next);
      });
      setModalOpen(false);
      showToast(draft.id ? "Evento actualizado" : "Evento creado");
    } catch (err: any) {
      showToast(err?.message || "No se pudo guardar el evento");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickPatch = async (
    ev: AppEvent,
    patch: Partial<Pick<AppEvent, "is_active" | "show_as_popup" | "show_in_food">>,
    successMsg: string
  ) => {
    setBusyEventId(ev.id);
    try {
      const saved = await eventsService.patchEvent(ev.id, patch);
      setEvents((prev) => sortEvents(prev.map((item) => (item.id === saved.id ? saved : item))));
      showToast(successMsg);
    } catch (err: any) {
      showToast(err?.message || "Error al actualizar");
    } finally {
      setBusyEventId(null);
    }
  };

  const handleMove = async (indexInAll: number, direction: -1 | 1) => {
    const target = indexInAll + direction;
    if (target < 0 || target >= events.length) return;
    const next = [...events];
    const [moved] = next.splice(indexInAll, 1);
    next.splice(target, 0, moved);
    try {
      const reordered = await eventsService.reorderEvents(next);
      setEvents(reordered);
      showToast("Prioridad actualizada");
    } catch (err: any) {
      showToast(err?.message || "No se pudo reordenar");
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Cabecera de sección */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Eventos y Anuncios ({stats.total})</span>
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {stats.active} activos · {stats.popup} anuncio inicial · {stats.food} en Comida
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isRefreshing}
            onClick={refreshEvents}
            aria-label="Refrescar eventos"
            className="tap h-9 w-9 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 grid place-items-center cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-emerald-400" : ""}`} />
          </button>
          <button
            type="button"
            onClick={openNewModal}
            className="tap h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Nuevo evento</span>
          </button>
        </div>
      </div>

      {/* Filtros rápidos */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { id: "all", label: `Todos (${stats.total})` },
            { id: "active", label: `Activos (${stats.active})` },
            { id: "popup", label: `Anuncio inicial (${stats.popup})` },
            { id: "food", label: `En Comida (${stats.food})` },
            { id: "paused", label: `Pausados (${stats.total - stats.active})` },
          ] as Array<{ id: EventFilter; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`tap shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
              filter === item.id
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Listado de eventos */}
      {showSkeleton ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-3">
              <div className="h-32 w-full rounded-xl bg-slate-800" />
              <div className="h-4 w-2/3 rounded bg-slate-800" />
              <div className="h-8 w-full rounded-xl bg-slate-800" />
            </div>
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="py-12 px-4 text-center bg-slate-900 rounded-2xl border border-slate-800 space-y-2.5">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 grid place-items-center mx-auto">
            <Calendar className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-white">
            {events.length === 0 ? "Aún no hay eventos publicados" : "Sin eventos en este filtro"}
          </p>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
            Crea festivales gastronómicos, anuncios emergentes de bienvenida o promociones ligadas a restaurantes.
          </p>
          {events.length === 0 && (
            <button
              type="button"
              onClick={openNewModal}
              className="tap mt-1 h-9 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Crear primer evento</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredEvents.map((ev) => {
            const indexInAll = events.findIndex((x) => x.id === ev.id);
            const status = getEventStatusInfo(ev);
            const dateChip = formatEventDateChip(ev.starts_at, ev.ends_at);
            const restName =
              restaurants.find((r) => String(r.id) === String(ev.restaurant_id))?.name ||
              ev.restaurant_name;
            const isBusy = busyEventId === ev.id;

            return (
              <div
                key={ev.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-3 flex flex-col justify-between"
              >
                {/* Portada + info */}
                <div className="space-y-2.5">
                  <div className="relative h-32 w-full rounded-xl overflow-hidden bg-slate-950 flex flex-col justify-between p-3">
                    <img
                      src={cleanEventImageUrl(ev.image_url)}
                      alt={ev.title}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_EVENT_IMAGE;
                      }}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/30" />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {ev.tag?.trim() && (
                          <span
                            className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase"
                            style={{
                              backgroundColor: ev.accent_color || "#10B981",
                              color:
                                (ev.accent_color || "").toLowerCase() === "#0f172a"
                                  ? "#ffffff"
                                  : "#0f172a",
                            }}
                          >
                            {ev.tag}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/75 text-slate-200 text-[10px] font-semibold">
                          {EVENT_CATEGORY_LABELS[ev.category] || "Evento"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            status.tone === "live"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                              : status.tone === "upcoming"
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/35"
                              : status.tone === "ended"
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/35"
                              : "bg-slate-800/90 text-slate-300 border border-slate-700"
                          }`}
                        >
                          {status.label}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-950/75 text-white text-[10px] font-mono tabular-nums">
                          #{ev.sort_order}
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 text-white">
                      <h3 className="text-sm font-black line-clamp-1">{ev.title}</h3>
                      {ev.subtitle?.trim() && (
                        <p className="text-[11px] text-slate-200 line-clamp-1">{ev.subtitle}</p>
                      )}
                    </div>
                  </div>

                  {/* Metadatos (fecha, lugar, restaurante) */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 px-0.5">
                    {dateChip && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{dateChip}</span>
                      </span>
                    )}
                    {ev.location?.trim() && (
                      <span className="inline-flex items-center gap-1 truncate max-w-full">
                        <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </span>
                    )}
                    {restName && (
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold truncate max-w-full">
                        <Store className="w-3 h-3 shrink-0" />
                        <span className="truncate">{restName}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Interruptores rápidos independientes + acciones */}
                <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="px-2 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-300 truncate">
                        Activo
                      </span>
                      <MiniSwitch
                        checked={ev.is_active}
                        disabled={isBusy}
                        onChange={(next) =>
                          handleQuickPatch(
                            ev,
                            { is_active: next },
                            next ? "Evento activado" : "Evento pausado"
                          )
                        }
                        ariaLabel={`Activar o pausar ${ev.title}`}
                      />
                    </div>

                    <div className="px-2 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-300 truncate flex items-center gap-1">
                        <Megaphone className="w-3 h-3 text-amber-400 shrink-0" />
                        Popup
                      </span>
                      <MiniSwitch
                        checked={ev.show_as_popup}
                        disabled={isBusy}
                        onChange={(next) =>
                          handleQuickPatch(
                            ev,
                            { show_as_popup: next },
                            next
                              ? "Activado como anuncio inicial"
                              : "Quitado de anuncio inicial"
                          )
                        }
                        ariaLabel={`Mostrar ${ev.title} como anuncio inicial`}
                      />
                    </div>

                    <div className="px-2 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-300 truncate flex items-center gap-1">
                        <UtensilsCrossed className="w-3 h-3 text-emerald-400 shrink-0" />
                        Comida
                      </span>
                      <MiniSwitch
                        checked={ev.show_in_food}
                        disabled={isBusy}
                        onChange={(next) =>
                          handleQuickPatch(
                            ev,
                            { show_in_food: next },
                            next
                              ? "Visible en vista de Comida"
                              : "Oculto en vista de Comida"
                          )
                        }
                        ariaLabel={`Mostrar ${ev.title} en vista de Comida`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center border border-slate-800 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        disabled={filter !== "all" || indexInAll <= 0}
                        onClick={() => handleMove(indexInAll, -1)}
                        aria-label="Subir prioridad"
                        title="Subir prioridad"
                        className="h-7 w-7 grid place-items-center text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={filter !== "all" || indexInAll === -1 || indexInAll >= events.length - 1}
                        onClick={() => handleMove(indexInAll, 1)}
                        aria-label="Bajar prioridad"
                        title="Bajar prioridad"
                        className="h-7 w-7 grid place-items-center text-slate-300 hover:bg-slate-800 disabled:opacity-30 border-l border-slate-800 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="tap h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestConfirm({
                            title: `¿Eliminar el evento "${ev.title}"?`,
                            onConfirm: async () => {
                              await eventsService.deleteEvent(ev.id);
                              setEvents((prev) => prev.filter((item) => item.id !== ev.id));
                              showToast("Evento eliminado");
                            },
                          })
                        }
                        aria-label={`Eliminar ${ev.title}`}
                        className="tap h-8 w-8 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 grid place-items-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL FULL-SCREEN: CREAR / EDITAR EVENTO CON VISTA PREVIA EN VIVO */}
      <FullScreenModal
        open={Boolean(modalOpen && draft)}
        onClose={() => !isSaving && setModalOpen(false)}
        title={draft?.id ? "Editar evento" : "Nuevo evento"}
        footer={
          <>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setModalOpen(false)}
              className="tap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Guardando..." : draft?.id ? "Guardar cambios" : "Publicar evento"}
            </button>
          </>
        }
      >
        {draft && (
          <>
            {/* VISTA PREVIA RÁPIDA DEL ANUNCIO EMERGENTE (FORMATO 9:16) */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <span>Vista previa del anuncio (9:16)</span>
                </div>
              </div>

              <div className="flex justify-center">
                {draft.image_url?.trim() ? (
                  <EventPopupCard
                    event={draft}
                    previewMode
                  />
                ) : (
                  <button
                    type="button"
                    disabled={uploadingFolder === "events"}
                    onClick={() => fileInputRef.current?.click()}
                    className="tap w-[230px] aspect-[9/16] rounded-[26px] border-2 border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-950/70 flex flex-col items-center justify-center gap-2.5 p-5 text-center text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <Upload className="w-7 h-7 text-emerald-400" />
                    <span className="text-xs font-bold">
                      {uploadingFolder === "events"
                        ? "Optimizando y subiendo..."
                        : "Toca aquí para cargar el afiche 9:16"}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Formato vertical pantalla larga (9:16)
                    </span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold">
                <span
                  className={`px-2 py-0.5 rounded-full border ${
                    draft.is_active !== false
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                      : "bg-slate-800 border-slate-700 text-slate-400"
                  }`}
                >
                  {draft.is_active !== false ? "Visible en Eventos" : "Pausado"}
                </span>
                {draft.show_as_popup && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    Anuncio emergente al entrar
                  </span>
                )}
                {draft.show_in_food && (
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300">
                    Destacado en Comida
                  </span>
                )}
              </div>
            </div>

            {/* IMAGEN (SOLO CARGA DESDE DISPOSITIVO, SIN URL MANUAL) */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-2.5">
              <label className={LABEL_CLASS}>Imagen del evento *</label>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  onUploadImage(e, "events", (url) =>
                    setDraft((prev) => (prev ? { ...prev, image_url: url } : null))
                  )
                }
              />
              <button
                type="button"
                disabled={uploadingFolder === "events"}
                onClick={() => fileInputRef.current?.click()}
                className="tap w-full h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>
                  {uploadingFolder === "events"
                    ? "Optimizando y subiendo..."
                    : draft.image_url?.trim()
                    ? "Cambiar imagen"
                    : "Seleccionar imagen"}
                </span>
              </button>
              <p className="text-[11px] text-slate-400">
                Recomendado vertical 9:16 (1080×1920) · Máx. 8 MB · Carpeta events (traigo-media)
              </p>
            </div>

            {/* INFORMACIÓN PRINCIPAL */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3.5">
              <div>
                <label className={LABEL_CLASS}>Título *</label>
                <input
                  type="text"
                  value={draft.title || ""}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, title: e.target.value } : null))
                  }
                  placeholder="Ej: Festival de Hamburguesas de La Jagua"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Subtítulo breve</label>
                <input
                  type="text"
                  value={draft.subtitle || ""}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, subtitle: e.target.value } : null))
                  }
                  placeholder="Ej: 2x1 en combos participantes todo el fin de semana"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Categoría</label>
                  <select
                    value={draft.category || "comida"}
                    onChange={(e) => {
                      const nextCat = e.target.value as EventCategory;
                      setDraft((prev) => (prev ? { ...prev, category: nextCat } : null));
                    }}
                    className={INPUT_CLASS}
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Etiqueta / Badge</label>
                  <input
                    type="text"
                    value={draft.tag ?? ""}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, tag: e.target.value } : null))
                    }
                    placeholder="Ej: FESTIVAL, PROMO"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Descripción completa</label>
                <textarea
                  rows={4}
                  value={draft.description || ""}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, description: e.target.value } : null))
                  }
                  placeholder="Cuenta todos los detalles del evento, platos destacados, condiciones o actividades..."
                  className={`${INPUT_CLASS} resize-y min-h-[96px]`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Ubicación / Lugar</label>
                <input
                  type="text"
                  value={draft.location || ""}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, location: e.target.value } : null))
                  }
                  placeholder="Ej: Parque Central de La Jagua de Ibirico"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Fecha y hora de inicio</label>
                  <input
                    type="datetime-local"
                    value={draft.starts_at_local || ""}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev ? { ...prev, starts_at_local: e.target.value } : null
                      )
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Fecha y hora de fin</label>
                  <input
                    type="datetime-local"
                    value={draft.ends_at_local || ""}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev ? { ...prev, ends_at_local: e.target.value } : null
                      )
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Restaurante asociado (opcional)</label>
                <select
                  value={draft.restaurant_id || ""}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev ? { ...prev, restaurant_id: e.target.value || null } : null
                    )
                  }
                  className={INPUT_CLASS}
                >
                  <option value="">Ninguno (evento general)</option>
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Opcional: referencia del comercio principal del evento.
                </p>
              </div>

              {/* PRODUCTOS DEL EVENTO (ELEGIR EXISTENTES / EN PROMOCIÓN O CREAR NUEVO) */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Productos del evento ({selectedProductIds.length})</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Si agregas productos aquí, el cliente los verá al abrir el evento. Si lo dejas vacío, no aparecerá ninguno.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateProduct((v) => !v)}
                    className="tap px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>{showCreateProduct ? "Cerrar creación" : "Crear producto nuevo"}</span>
                  </button>
                </div>

                {/* Mini-formulario para crear producto directamente para este evento */}
                {showCreateProduct && (
                  <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-3">
                    <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                      Nuevo producto para este evento
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={LABEL_CLASS}>Nombre *</label>
                        <input
                          type="text"
                          value={newProduct.name}
                          onChange={(e) =>
                            setNewProduct((p) => ({ ...p, name: e.target.value }))
                          }
                          placeholder="Ej: Combo Festival 2x1"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Precio (COP) *</label>
                        <input
                          type="number"
                          min="0"
                          value={newProduct.price}
                          onChange={(e) =>
                            setNewProduct((p) => ({ ...p, price: e.target.value }))
                          }
                          placeholder="25000"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={LABEL_CLASS}>Restaurante *</label>
                        <select
                          value={newProduct.restaurant_id}
                          onChange={(e) =>
                            setNewProduct((p) => ({ ...p, restaurant_id: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="">Selecciona restaurante...</option>
                          {restaurants.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Imagen del producto</label>
                        <div className="flex items-center gap-2">
                          <input
                            ref={newProductFileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void onUploadImage(e, "products", (url) =>
                                setNewProduct((p) => ({ ...p, image_url: url }))
                              )
                            }
                          />
                          <button
                            type="button"
                            onClick={() => newProductFileRef.current?.click()}
                            disabled={uploadingFolder === "products"}
                            className="tap px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingFolder === "products"
                                ? "Subiendo..."
                                : newProduct.image_url
                                ? "Cambiar foto"
                                : "Subir foto"}
                            </span>
                          </button>
                          {newProduct.image_url && (
                            <img
                              src={newProduct.image_url}
                              alt="Preview"
                              className="h-8 w-8 rounded-lg object-cover border border-slate-700"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>Descripción corta</label>
                      <input
                        type="text"
                        value={newProduct.description}
                        onChange={(e) =>
                          setNewProduct((p) => ({ ...p, description: e.target.value }))
                        }
                        placeholder="Ej: Incluye 2 hamburguesas + gaseosa"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newProduct.is_trending}
                          onChange={(e) =>
                            setNewProduct((p) => ({ ...p, is_trending: e.target.checked }))
                          }
                          className="accent-emerald-500"
                        />
                        <span>Marcar como promoción / destacado</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleCreateProductForEvent()}
                        disabled={isCreatingProduct}
                        className="tap px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
                      >
                        {isCreatingProduct ? "Guardando..." : "Guardar y agregar"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Chips de productos seleccionados actualmente */}
                {selectedProductIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProductIds.map((pid) => {
                      const prod = products.find((p) => String(p.id) === pid);
                      if (!prod) return null;
                      return (
                        <span
                          key={pid}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold"
                        >
                          <span className="truncate max-w-[160px]">{prod.name}</span>
                          <button
                            type="button"
                            onClick={() => toggleProductInEvent(pid)}
                            className="hover:text-white cursor-pointer"
                            aria-label={`Quitar ${prod.name}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Buscador y filtro (Todos vs En promoción / Destacados) */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Buscar producto o restaurante..."
                      className={`${INPUT_CLASS} pl-8`}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setProductPickerFilter("all")}
                      className={`tap px-3 py-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                        productPickerFilter === "all"
                          ? "bg-emerald-500 text-slate-950 border-emerald-400"
                          : "bg-slate-950/80 text-slate-300 border-slate-700"
                      }`}
                    >
                      Todos ({products.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductPickerFilter("promo")}
                      className={`tap px-3 py-2 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
                        productPickerFilter === "promo"
                          ? "bg-amber-500 text-slate-950 border-amber-400"
                          : "bg-slate-950/80 text-slate-300 border-slate-700"
                      }`}
                    >
                      <Tag className="w-3 h-3" />
                      <span>En promoción</span>
                    </button>
                  </div>
                </div>

                {/* Lista seleccionable de productos */}
                <div className="max-h-56 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/80">
                  {catalogProductsFiltered.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      {products.length === 0
                        ? "No hay productos en el catálogo todavía. Crea uno nuevo arriba."
                        : "No hay productos que coincidan con el filtro."}
                    </div>
                  ) : (
                    catalogProductsFiltered.map((prod) => {
                      const isSelected = selectedProductIds.includes(String(prod.id));
                      const restName =
                        prod.restaurant_name ||
                        restaurants.find((r) => String(r.id) === String(prod.restaurant_id))?.name ||
                        "Comercio";
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => toggleProductInEvent(prod.id)}
                          className={`w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                            isSelected ? "bg-emerald-500/10" : "hover:bg-slate-900/80"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={prod.image_url || FALLBACK_EVENT_IMAGE}
                              alt={prod.name}
                              className="h-9 w-9 rounded-xl object-cover shrink-0 border border-slate-800"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-white truncate">
                                  {prod.name}
                                </p>
                                {(prod.is_trending || prod.is_bestseller) && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-black uppercase shrink-0">
                                    Promo
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-400 truncate">
                                {restName} · ${Number(prod.price || 0).toLocaleString("es-CO")}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`h-5 w-5 rounded-md border grid place-items-center shrink-0 ${
                              isSelected
                                ? "bg-emerald-500 border-emerald-400 text-slate-950"
                                : "bg-slate-900 border-slate-700 text-transparent"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Texto del botón</label>
                  <input
                    type="text"
                    value={draft.cta_label || ""}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, cta_label: e.target.value } : null))
                    }
                    placeholder="Ver evento"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Prioridad / Orden</label>
                  <input
                    type="number"
                    min="1"
                    value={draft.sort_order ?? events.length + 1}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev ? { ...prev, sort_order: Number(e.target.value) || 1 } : null
                      )
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Color de acento */}
              <div>
                <label className={LABEL_CLASS}>Color de acento</label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PALETTE.map((c) => {
                    const active =
                      (draft.accent_color || "#10B981").toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.label}
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, accent_color: c.hex } : null))
                        }
                        className={`h-7 w-7 rounded-full border-2 cursor-pointer transition-transform ${
                          active ? "scale-110 border-white ring-2 ring-emerald-400/60" : "border-slate-700"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* INTERRUPTORES DE VISIBILIDAD INDEPENDIENTES */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3">
              <p className="text-xs font-bold text-white">Visibilidad y ubicación</p>

              <div className="flex items-center justify-between gap-3 py-1">
                <div>
                  <p className="text-xs font-semibold text-slate-100">Evento activo</p>
                  <p className="text-[11px] text-slate-400">
                    Si se desactiva, se oculta por completo para los clientes.
                  </p>
                </div>
                <MiniSwitch
                  checked={draft.is_active !== false}
                  onChange={(next) =>
                    setDraft((prev) => (prev ? { ...prev, is_active: next } : null))
                  }
                  ariaLabel="Activar evento"
                />
              </div>

              <div className="flex items-center justify-between gap-3 py-2 border-t border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-amber-400" />
                    <span>Mostrar como anuncio emergente al entrar a la app</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Aparece al abrir la pantalla principal del cliente (el de mayor prioridad).
                  </p>
                </div>
                <MiniSwitch
                  checked={Boolean(draft.show_as_popup)}
                  onChange={(next) =>
                    setDraft((prev) => (prev ? { ...prev, show_as_popup: next } : null))
                  }
                  ariaLabel="Mostrar como anuncio emergente"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Mostrar dentro de la vista de Comida</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Aparece en el carrusel de Eventos gastronómicos dentro de Comida.
                  </p>
                </div>
                <MiniSwitch
                  checked={Boolean(draft.show_in_food)}
                  onChange={(next) =>
                    setDraft((prev) => (prev ? { ...prev, show_in_food: next } : null))
                  }
                  ariaLabel="Mostrar en vista de Comida"
                />
              </div>
            </div>
          </>
        )}
      </FullScreenModal>
    </div>
  );
};
