import { supabase } from "./supabase";
import type { AppEvent, EventCategory } from "../types/database.types";

export const FALLBACK_EVENT_IMAGE =
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1000&q=75";

export const EVENT_CATEGORIES: Array<{
  id: EventCategory;
  label: string;
  shortLabel: string;
  defaultTag: string;
}> = [
  { id: "comida", label: "Comida", shortLabel: "Comida", defaultTag: "EVENTO GASTRONÓMICO" },
  { id: "festival", label: "Festival", shortLabel: "Festivales", defaultTag: "FESTIVAL" },
  { id: "promocion", label: "Promoción", shortLabel: "Promos", defaultTag: "PROMO ESPECIAL" },
  { id: "comunidad", label: "Comunidad", shortLabel: "Comunidad", defaultTag: "COMUNIDAD" },
  { id: "otro", label: "Otro", shortLabel: "Otros", defaultTag: "ANUNCIO" },
];

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  comida: "Comida",
  festival: "Festival",
  promocion: "Promoción",
  comunidad: "Comunidad",
  otro: "Otro",
};

const EVENT_SELECT_COLUMNS =
  "id,title,subtitle,tag,description,image_url,category,location,starts_at,ends_at,restaurant_id,restaurant_ids,product_ids,cta_label,accent_color,sort_order,is_active,show_as_popup,show_in_food,created_at,updated_at,restaurants(name)";

const ACTIVE_CACHE_KEY = "traigo_events_active_cache_v1";
const EVENTS_VERSION_KEY = "traigo_events_version_v1";
const DISMISSED_POPUPS_SESSION_KEY = "traigo_dismissed_event_popups_v1";
const EVENTS_UPDATED_DOM_EVENT = "traigo_events_updated";

// TTL de 4 minutos para minimizar lecturas en el plan Free de Supabase (sin Realtime).
// Si no había eventos en caché ([]), usar TTL corto de 10 s para detectar rápido nuevos anuncios.
const ACTIVE_EVENTS_TTL_MS = 4 * 60 * 1000;
const EMPTY_EVENTS_TTL_MS = 10 * 1000;
const ADMIN_EVENTS_TTL_MS = 60 * 1000;

let activeMemoryCache: { ts: number; data: AppEvent[] } | null = null;
let adminMemoryCache: { ts: number; data: AppEvent[] } | null = null;
let activeInFlight: Promise<AppEvent[]> | null = null;

const localListeners = new Set<() => void>();

export function cleanEventImageUrl(url?: string | null): string {
  if (!url) return FALLBACK_EVENT_IMAGE;
  const cleaned = url.replace(/[\r\n\s]+/g, "");
  return cleaned || FALLBACK_EVENT_IMAGE;
}

function normalizeCategory(raw: unknown): EventCategory {
  if (
    raw === "comida" ||
    raw === "festival" ||
    raw === "promocion" ||
    raw === "comunidad" ||
    raw === "otro"
  ) {
    return raw;
  }
  return "comida";
}

function mapEventRow(row: any): AppEvent {
  const joinedRestaurant = Array.isArray(row?.restaurants)
    ? row.restaurants[0]
    : row?.restaurants;

  return {
    id: String(row.id),
    title: String(row.title || "Evento Traigo"),
    subtitle: typeof row.subtitle === "string" ? row.subtitle : "",
    tag: typeof row.tag === "string" ? row.tag : "",
    description: typeof row.description === "string" ? row.description : "",
    image_url: cleanEventImageUrl(row.image_url),
    category: normalizeCategory(row.category),
    location: typeof row.location === "string" ? row.location : "",
    starts_at: row.starts_at || null,
    ends_at: row.ends_at || null,
    restaurant_id: row.restaurant_id ? String(row.restaurant_id) : null,
    restaurant_ids:
      Array.isArray(row.restaurant_ids) && row.restaurant_ids.length > 0
        ? Array.from(new Set(row.restaurant_ids.map((id: unknown) => String(id).trim()).filter(Boolean)))
        : row.restaurant_id
        ? [String(row.restaurant_id)]
        : [],
    restaurant_name:
      typeof joinedRestaurant?.name === "string"
        ? joinedRestaurant.name
        : typeof row.restaurant_name === "string"
        ? row.restaurant_name
        : null,
    product_ids: Array.isArray(row.product_ids) ? row.product_ids.map(String) : [],
    cta_label:
      typeof row.cta_label === "string" && row.cta_label.trim()
        ? row.cta_label.trim()
        : "Ver evento",
    accent_color:
      typeof row.accent_color === "string" && row.accent_color.trim()
        ? row.accent_color.trim()
        : "#10B981",
    sort_order: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : 1,
    is_active: row.is_active !== false,
    show_as_popup: Boolean(row.show_as_popup),
    show_in_food: Boolean(row.show_in_food),
    created_at: row.created_at || undefined,
    updated_at: row.updated_at || row.created_at || undefined,
  };
}

export function sortEvents(events: AppEvent[]): AppEvent[] {
  return [...events].sort((a, b) => {
    const orderDiff = (a.sort_order ?? 999) - (b.sort_order ?? 999);
    if (orderDiff !== 0) return orderDiff;

    const aStart = a.starts_at ? new Date(a.starts_at).getTime() : Number.MAX_SAFE_INTEGER;
    const bStart = b.starts_at ? new Date(b.starts_at).getTime() : Number.MAX_SAFE_INTEGER;
    if (aStart !== bStart) return aStart - bStart;

    const aUpdated = a.updated_at ? new Date(a.updated_at).getTime() : 0;
    const bUpdated = b.updated_at ? new Date(b.updated_at).getTime() : 0;
    return bUpdated - aUpdated;
  });
}

export function isEventVisibleToClient(event: AppEvent, nowMs = Date.now()): boolean {
  if (!event.is_active) return false;
  if (event.ends_at) {
    const endMs = new Date(event.ends_at).getTime();
    if (Number.isFinite(endMs) && endMs < nowMs) {
      return false;
    }
  }
  return true;
}

function isCacheFresh(entry: { ts: number; data: AppEvent[] } | null): boolean {
  if (!entry) return false;
  const ttl = entry.data.length > 0 ? ACTIVE_EVENTS_TTL_MS : EMPTY_EVENTS_TTL_MS;
  return Date.now() - entry.ts < ttl;
}

function readActiveCacheFromStorage(ignoreTtl = false): { ts: number; data: AppEvent[] } | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(ACTIVE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; data?: AppEvent[] };
    if (!parsed || !Array.isArray(parsed.data) || typeof parsed.ts !== "number") return null;
    const entry = { ts: parsed.ts, data: parsed.data };
    if (!ignoreTtl && !isCacheFresh(entry)) return null;
    return entry;
  } catch {
    return null;
  }
}

function writeActiveCache(data: AppEvent[]): void {
  const entry = { ts: Date.now(), data };
  activeMemoryCache = entry;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(ACTIVE_CACHE_KEY, JSON.stringify(entry));
    }
  } catch {
    // Ignorar cuotas llenas de almacenamiento
  }
}

function notifyLocalUpdates(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(EVENTS_VERSION_KEY, String(Date.now()));
    }
  } catch {}

  localListeners.forEach((cb) => {
    try {
      cb();
    } catch {}
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(EVENTS_UPDATED_DOM_EVENT));
  }
}

export function getPopupSignature(event: AppEvent): string {
  return `${event.id}::${event.updated_at || event.created_at || event.title}`;
}

export function isPopupDismissedForSession(event: AppEvent | null): boolean {
  if (!event) return true;
  try {
    if (typeof sessionStorage === "undefined") return false;
    const raw = sessionStorage.getItem(DISMISSED_POPUPS_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return false;
    return parsed.includes(getPopupSignature(event));
  } catch {
    return false;
  }
}

export function markPopupDismissedForSession(event: AppEvent | null): void {
  if (!event) return;
  try {
    if (typeof sessionStorage === "undefined") return;
    const sig = getPopupSignature(event);
    const raw = sessionStorage.getItem(DISMISSED_POPUPS_SESSION_KEY);
    const existing: string[] = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    if (!list.includes(sig)) {
      const trimmed = [...list.slice(-19), sig];
      sessionStorage.setItem(DISMISSED_POPUPS_SESSION_KEY, JSON.stringify(trimmed));
    }
  } catch {}
}

export function getEventStatusInfo(
  event: AppEvent,
  nowMs = Date.now()
): { label: string; tone: "live" | "upcoming" | "ended" | "paused" } {
  if (!event.is_active) {
    return { label: "Pausado", tone: "paused" };
  }
  const startMs = event.starts_at ? new Date(event.starts_at).getTime() : null;
  const endMs = event.ends_at ? new Date(event.ends_at).getTime() : null;

  if (endMs && Number.isFinite(endMs) && endMs < nowMs) {
    return { label: "Finalizado", tone: "ended" };
  }
  if (startMs && Number.isFinite(startMs) && startMs > nowMs) {
    return { label: "Próximamente", tone: "upcoming" };
  }
  return { label: "Activo", tone: "live" };
}

export function formatEventDateChip(startsAt?: string | null, endsAt?: string | null): string {
  if (!startsAt && !endsAt) return "";

  const fmtDay = (d: Date) =>
    d.toLocaleDateString("es-CO", {
      day: "numeric",
      month: "short",
    });

  const fmtTime = (d: Date) =>
    d.toLocaleTimeString("es-CO", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

  const start = startsAt ? new Date(startsAt) : null;
  const end = endsAt ? new Date(endsAt) : null;

  if (start && !Number.isNaN(start.getTime())) {
    if (end && !Number.isNaN(end.getTime())) {
      const sameDay =
        start.getFullYear() === end.getFullYear() &&
        start.getMonth() === end.getMonth() &&
        start.getDate() === end.getDate();
      if (sameDay) {
        return `${fmtDay(start)} · ${fmtTime(start)}`;
      }
      return `${fmtDay(start)} – ${fmtDay(end)}`;
    }
    return `${fmtDay(start)} · ${fmtTime(start)}`;
  }

  if (end && !Number.isNaN(end.getTime())) {
    return `Hasta ${fmtDay(end)}`;
  }

  return "";
}

export function formatEventScheduleFull(startsAt?: string | null, endsAt?: string | null): string {
  if (!startsAt && !endsAt) return "Disponible por tiempo limitado";

  const fmtFull = (d: Date) =>
    d.toLocaleDateString("es-CO", {
      weekday: "short",
      day: "numeric",
      month: "long",
    });

  const fmtTime = (d: Date) =>
    d.toLocaleTimeString("es-CO", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

  const start = startsAt ? new Date(startsAt) : null;
  const end = endsAt ? new Date(endsAt) : null;

  if (start && !Number.isNaN(start.getTime())) {
    if (end && !Number.isNaN(end.getTime())) {
      const sameDay =
        start.getFullYear() === end.getFullYear() &&
        start.getMonth() === end.getMonth() &&
        start.getDate() === end.getDate();
      if (sameDay) {
        return `${fmtFull(start)} · ${fmtTime(start)} a ${fmtTime(end)}`;
      }
      return `Del ${fmtFull(start)} (${fmtTime(start)}) al ${fmtFull(end)} (${fmtTime(end)})`;
    }
    return `${fmtFull(start)} · ${fmtTime(start)}`;
  }

  if (end && !Number.isNaN(end.getTime())) {
    return `Vigente hasta ${fmtFull(end)} · ${fmtTime(end)}`;
  }

  return "Disponible por tiempo limitado";
}

export function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocalValue(localStr?: string | null): string | null {
  if (!localStr || !localStr.trim()) return null;
  const d = new Date(localStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export const eventsService = {
  /**
   * Lectura síncrona inmediata desde caché (para pintar UI sin bloqueos).
   */
  getCachedActiveEventsSync(): AppEvent[] {
    if (activeMemoryCache) {
      return activeMemoryCache.data.filter((e) => isEventVisibleToClient(e));
    }
    const stored = readActiveCacheFromStorage(true);
    if (stored) {
      activeMemoryCache = stored;
      return stored.data.filter((e) => isEventVisibleToClient(e));
    }
    return [];
  },

  /**
   * Consulta ligera de eventos activos con caché temporal TTL (4 min) y sin Realtime.
   */
  async getActiveEvents(options?: { force?: boolean }): Promise<AppEvent[]> {
    const force = Boolean(options?.force);

    if (!force) {
      if (isCacheFresh(activeMemoryCache)) {
        return activeMemoryCache!.data.filter((e) => isEventVisibleToClient(e));
      }
      const stored = readActiveCacheFromStorage(false);
      if (stored) {
        activeMemoryCache = stored;
        return stored.data.filter((e) => isEventVisibleToClient(e));
      }
      if (activeInFlight) {
        return activeInFlight;
      }
    }

    const request = (async () => {
      try {
        const { data, error } = await supabase
          .from("events")
          .select(EVENT_SELECT_COLUMNS)
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("starts_at", { ascending: true, nullsFirst: false });

        if (error) {
          console.warn("Aviso al consultar eventos en Supabase:", error.message);
          return this.getCachedActiveEventsSync();
        }

        const mapped = sortEvents((data || []).map(mapEventRow));
        writeActiveCache(mapped);
        return mapped.filter((e) => isEventVisibleToClient(e));
      } catch (err) {
        console.warn("Aviso de red al consultar eventos:", err);
        return this.getCachedActiveEventsSync();
      } finally {
        activeInFlight = null;
      }
    })();

    if (!force) {
      activeInFlight = request;
    }

    return request;
  },

  /**
   * Obtiene el evento principal configurado como anuncio emergente de inicio.
   */
  getPopupEvent(events: AppEvent[]): AppEvent | null {
    const visible = sortEvents(events.filter((e) => isEventVisibleToClient(e)));
    return visible.find((e) => e.show_as_popup) || null;
  },

  /**
   * Filtra los eventos activos marcados para mostrarse dentro de la vista de Comida.
   */
  getFoodEvents(events: AppEvent[]): AppEvent[] {
    return sortEvents(events.filter((e) => isEventVisibleToClient(e) && e.show_in_food));
  },

  /**
   * Consulta completa para el panel de Administrador (activos, pausados y finalizados).
   */
  async getAllEventsAdmin(options?: { force?: boolean }): Promise<AppEvent[]> {
    const force = Boolean(options?.force);
    if (!force && adminMemoryCache && Date.now() - adminMemoryCache.ts < ADMIN_EVENTS_TTL_MS) {
      return adminMemoryCache.data;
    }

    const { data, error } = await supabase
      .from("events")
      .select(EVENT_SELECT_COLUMNS)
      .order("sort_order", { ascending: true })
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Error consultando eventos en admin:", error.message);
      return adminMemoryCache?.data || [];
    }

    const mapped = sortEvents((data || []).map(mapEventRow));
    adminMemoryCache = { ts: Date.now(), data: mapped };

    // Sincronizar también la caché del cliente con los eventos activos vigentes
    const activeOnly = mapped.filter((e) => e.is_active);
    writeActiveCache(activeOnly);

    return mapped;
  },

  /**
   * Crea o actualiza un evento desde el panel de administrador y refresca la caché al instante.
   */
  async saveEvent(input: Partial<AppEvent>): Promise<AppEvent> {
    const nowIso = new Date().toISOString();
    const isEdit = Boolean(input.id);

    const normalizedRestaurantIds = Array.isArray(input.restaurant_ids)
      ? Array.from(new Set(input.restaurant_ids.map((id) => String(id).trim()).filter(Boolean)))
      : input.restaurant_id
      ? [String(input.restaurant_id).trim()].filter(Boolean)
      : [];

    const payload = {
      ...(isEdit ? { id: input.id } : {}),
      title: (input.title || "").trim() || (input.location || "").trim() || "Evento Traigo",
      subtitle: (input.subtitle || "").trim(),
      tag: (input.tag ?? "").trim(),
      description: (input.description || "").trim(),
      image_url: cleanEventImageUrl(input.image_url),
      category: normalizeCategory(input.category),
      location: (input.location || "").trim(),
      starts_at: input.starts_at || null,
      ends_at: input.ends_at || null,
      restaurant_id: normalizedRestaurantIds[0] || null,
      restaurant_ids: normalizedRestaurantIds,
      product_ids: Array.isArray(input.product_ids)
        ? Array.from(new Set(input.product_ids.map((id) => String(id).trim()).filter(Boolean)))
        : [],
      cta_label: (input.cta_label || "").trim() || "Ver evento",
      accent_color: (input.accent_color || "#10B981").trim(),
      sort_order: Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 1,
      is_active: input.is_active ?? true,
      show_as_popup: Boolean(input.show_as_popup),
      show_in_food: Boolean(input.show_in_food),
      updated_at: nowIso,
    };

    const query = isEdit
      ? supabase
          .from("events")
          .update(payload)
          .eq("id", input.id!)
          .select(EVENT_SELECT_COLUMNS)
          .single()
      : supabase
          .from("events")
          .insert(payload)
          .select(EVENT_SELECT_COLUMNS)
          .single();

    const { data, error } = await query;

    if (error || !data) {
      throw new Error(error?.message || "No se pudo guardar el evento en Supabase");
    }

    const saved = mapEventRow(data);
    this.invalidateCache();
    notifyLocalUpdates();
    return saved;
  },

  /**
   * Actualización rápida de interruptores (activo, popup, comida) sin reenviar todo el registro.
   */
  async patchEvent(
    eventId: string,
    patch: Partial<Pick<AppEvent, "is_active" | "show_as_popup" | "show_in_food" | "sort_order">>
  ): Promise<AppEvent> {
    const { data, error } = await supabase
      .from("events")
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq("id", eventId)
      .select(EVENT_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(error?.message || "No se pudo actualizar el evento");
    }

    const saved = mapEventRow(data);
    this.invalidateCache();
    notifyLocalUpdates();
    return saved;
  },

  /**
   * Elimina un evento y limpia cachés locales.
   */
  async deleteEvent(eventId: string): Promise<void> {
    const { error } = await supabase.from("events").delete().eq("id", eventId);
    if (error) {
      throw new Error(error.message || "No se pudo eliminar el evento");
    }
    this.invalidateCache();
    notifyLocalUpdates();
  },

  /**
   * Reordena la prioridad de eventos en bloque.
   */
  async reorderEvents(ordered: AppEvent[]): Promise<AppEvent[]> {
    const updated = ordered.map((ev, index) => ({
      ...ev,
      sort_order: index + 1,
    }));

    const results = await Promise.all(
      updated.map((ev) =>
        supabase
          .from("events")
          .update({ sort_order: ev.sort_order })
          .eq("id", ev.id)
      )
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) {
      throw new Error(failed.error.message || "Error al reordenar eventos");
    }

    this.invalidateCache();
    notifyLocalUpdates();
    return updated;
  },

  /**
   * Invalida las cachés en memoria y localStorage para forzar refresco limpio.
   */
  invalidateCache(): void {
    activeMemoryCache = null;
    adminMemoryCache = null;
    activeInFlight = null;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(ACTIVE_CACHE_KEY);
      }
    } catch {}
  },

  /**
   * Escucha refrescos locales tras cambios en el panel admin (misma pestaña o entre pestañas del navegador).
   * Cero canales Realtime de Supabase.
   */
  subscribeLocalUpdates(callback: () => void): () => void {
    localListeners.add(callback);

    const handleDomEvent = () => callback();
    const handleStorage = (e: StorageEvent) => {
      if (e.key === EVENTS_VERSION_KEY) {
        this.invalidateCache();
        callback();
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener(EVENTS_UPDATED_DOM_EVENT, handleDomEvent);
      window.addEventListener("storage", handleStorage);
    }

    return () => {
      localListeners.delete(callback);
      if (typeof window !== "undefined") {
        window.removeEventListener(EVENTS_UPDATED_DOM_EVENT, handleDomEvent);
        window.removeEventListener("storage", handleStorage);
      }
    };
  },
};
