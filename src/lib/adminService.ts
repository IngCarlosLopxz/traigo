import { supabase } from "./supabase";
import type {
  SystemSettings,
  Guild,
  Banner,
  Restaurant,
  Product,
  Promotion,
  Profile,
  Order,
} from "../types/database.types";

// ==============================================================================
// VALORES POR DEFECTO Y MOCK LOCAL (FALLBACK INMEDIATO)
// ==============================================================================
export const DEFAULT_SETTINGS: SystemSettings = {
  id: "current",
  app_active: true,
  maintenance_message: "La plataforma se encuentra en mantenimiento.",
  motocarro_module_enabled: true,
  food_module_enabled: true,
  cars_module_enabled: true,
  delivery_module_enabled: true,
  points_module_enabled: true,
  trips_module_enabled: true,
  orders_module_enabled: true,
  promos_module_enabled: true,
  chat_module_enabled: true,
  streak_module_enabled: true,
  permissions_module_enabled: true,
  support_module_enabled: true,
  settings_module_enabled: true,
  persons_module_enabled: true,
  guilds_module_enabled: true,
  restaurant_registration_enabled: true,
  restaurant_categories: [],
  restaurant_registration_token: "registro-restaurante-traigo",
  points_per_thousand_cop: 10,
  point_exchange_value_cop: 10,
  min_points_redemption: 500,
  support_phone: "+57 318 159 8293",
};

export const DEFAULT_GUILDS: Guild[] = [
  {
    id: "g-1",
    code: "GREMIO-SINCELEJO",
    name: "Motocarros Unidos Sincelejo",
    city: "Sincelejo",
    leader_name: "Carlos Márquez",
    member_count: 48,
    rating: 4.9,
    ranking_position: 1,
    is_active: true,
  },
  {
    id: "g-2",
    code: "MOTO-PRO",
    name: "Asociación Motocarristas Pro",
    city: "Sincelejo",
    leader_name: "Hernán Gómez",
    member_count: 32,
    rating: 4.7,
    ranking_position: 2,
    is_active: true,
  },
  {
    id: "g-3",
    code: "TRAIGO-OFFICIAL",
    name: "Flota Oficial Traigo Express",
    city: "Sincelejo",
    leader_name: "Coordinación Traigo",
    member_count: 65,
    rating: 5.0,
    ranking_position: 3,
    is_active: true,
  },
  {
    id: "g-4",
    code: "GREMIO-COROZAL",
    name: "Línea Intermunicipal Corozal",
    city: "Corozal",
    leader_name: "Jorge Pérez",
    member_count: 19,
    rating: 4.6,
    ranking_position: 4,
    is_active: true,
  },
];

export const DEFAULT_BANNERS: Banner[] = [
  {
    id: "1ba25a64-a79c-433e-889d-a704f2eceaa6",
    title: "20% DCTO en Sushi Zen",
    subtitle: "En todos los combos familiares de fin de semana",
    tag: "DESTACADO",
    image_url:
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=70",
    accent_color: "#e0e7ff",
    is_active: true,
    sort_order: 1,
  },
  {
    id: "aa00598f-6cdc-4dbe-91ed-1b0525e156b2",
    title: "Pide tu Motocarro en 2 min",
    subtitle: "Tarifa preferencial sin cobro dinámico en Sincelejo",
    tag: "TRANSPORTE",
    image_url:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=70",
    accent_color: "#fef08a",
    is_active: true,
    sort_order: 2,
  },
  {
    id: "a902e81f-1a07-41c8-95c0-c93aa63a7520",
    title: "Super Descuento Droguería",
    subtitle: "Envíos express de medicinas hasta tu puerta",
    tag: "FARMACIA",
    image_url:
      "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=70",
    accent_color: "#d1fae5",
    is_active: true,
    sort_order: 3,
  },
];

// Helper seguro para localStorage
function getLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`traigo_${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, data: T) {
  try {
    localStorage.setItem(`traigo_${key}`, JSON.stringify(data));
  } catch (e) {
    console.warn("Error guardando en localStorage:", e);
  }
}

export const DEFAULT_RESTAURANT_CATEGORIES = [
  { id: "comida_rapida", label: "Comida rápida" },
  { id: "gourmet", label: "Gourmet" },
  { id: "tradicional", label: "Tradicional" },
  { id: "postres_bebidas", label: "Postres y bebidas" },
  { id: "saludable", label: "Saludable" },
  { id: "tiendas", label: "Tiendas y supermercados" },
];

function sanitizeUrl(url?: string | null): string {
  if (!url) return "";
  return url.replace(/[\r\n\s]+/g, "");
}

const settingsListeners = new Set<(settings: SystemSettings) => void>();
let settingsChannel: ReturnType<typeof supabase.channel> | null = null;
let settingsChannelSeq = 0;
let settingsCleanupWindow: (() => void) | null = null;

export const adminService = {
  getLocalSettings(): SystemSettings {
    return getLocal("system_settings", DEFAULT_SETTINGS);
  },

  subscribeToRestaurants(callback: () => void): () => void {
    const channel = supabase
      .channel("restaurants_realtime_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "restaurants" },
        () => {
          callback();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToProducts(callback: () => void): () => void {
    const channel = supabase
      .channel("products_realtime_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => {
          callback();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToSettings(callback: (settings: SystemSettings) => void): () => void {
    settingsListeners.add(callback);

    if (!settingsChannel) {
      const notifyAll = (next: SystemSettings) => {
        settingsListeners.forEach((cb) => cb(next));
      };

      settingsChannel = supabase
        .channel(`system_settings_realtime_${++settingsChannelSeq}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "system_settings" },
          (payload) => {
            if (payload.new && typeof payload.new === "object") {
              const updated = { ...DEFAULT_SETTINGS, ...payload.new } as SystemSettings;
              setLocal("system_settings", updated);
              notifyAll(updated);
            }
          }
        )
        .subscribe();

      const handleStorage = (e: StorageEvent) => {
        if (e.key === "traigo_system_settings" && e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue);
            notifyAll({ ...DEFAULT_SETTINGS, ...parsed });
          } catch {}
        }
      };

      const handleCustom = (e: Event) => {
        const customEvent = e as CustomEvent<SystemSettings>;
        if (customEvent.detail) {
          notifyAll(customEvent.detail);
        }
      };

      if (typeof window !== "undefined") {
        window.addEventListener("storage", handleStorage);
        window.addEventListener("traigo_settings_updated", handleCustom);
        settingsCleanupWindow = () => {
          window.removeEventListener("storage", handleStorage);
          window.removeEventListener("traigo_settings_updated", handleCustom);
        };
      }
    }

    return () => {
      settingsListeners.delete(callback);
      if (settingsListeners.size === 0) {
        if (settingsChannel) {
          supabase.removeChannel(settingsChannel);
          settingsChannel = null;
        }
        if (settingsCleanupWindow) {
          settingsCleanupWindow();
          settingsCleanupWindow = null;
        }
      }
    };
  },

  async getSettings(): Promise<SystemSettings> {
    try {
      const { data, error } = await supabase
        .from("system_settings")
        .select("*")
        .eq("id", "current")
        .maybeSingle();

      if (!error && data) {
        const merged = { ...DEFAULT_SETTINGS, ...data };
        setLocal("system_settings", merged);
        return merged as SystemSettings;
      }
    } catch (e) {
      console.warn("Supabase system_settings no disponible, usando fallback local:", e);
    }
    return getLocal("system_settings", DEFAULT_SETTINGS);
  },

  async updateSettings(updates: Partial<SystemSettings>): Promise<SystemSettings> {
    const current = await this.getSettings();
    const merged = { ...current, ...updates, updated_at: new Date().toISOString() };

    setLocal("system_settings", merged);

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("traigo_settings_updated", { detail: merged })
      );
    }

    try {
      const { error } = await supabase
        .from("system_settings")
        .upsert({ ...merged, id: "current" });
      if (error) {
        console.warn("Error guardando system_settings en Supabase:", error);
      }
    } catch (e) {
      console.warn("Aviso al guardar en system_settings de Supabase:", e);
    }

    return merged;
  },
  async getGuilds(): Promise<Guild[]> {
    try {
      const { data, error } = await supabase
        .from("guilds")
        .select("*")
        .order("ranking_position", { ascending: true });

      if (!error && data) {
        setLocal("guilds", data);
        return data as Guild[];
      }
    } catch (e) {
      console.warn("Supabase guilds no disponible:", e);
    }
    return [];
  },

  async saveGuild(guild: Partial<Guild>): Promise<Guild> {
    const guilds = await this.getGuilds();
    let updatedGuild: Guild;

    if (guild.id) {
      updatedGuild = { ...guilds.find((g) => g.id === guild.id)!, ...guild } as Guild;
      const idx = guilds.findIndex((g) => g.id === guild.id);
      if (idx !== -1) guilds[idx] = updatedGuild;
    } else {
      updatedGuild = {
        id: crypto.randomUUID(),
        code: guild.code?.toUpperCase() || `GREMIO-${Date.now()}`,
        name: guild.name || "Nuevo Gremio",
        city: guild.city || "Sincelejo",
        leader_name: guild.leader_name || "",
        member_count: Number(guild.member_count) || 0,
        rating: Number(guild.rating) || 5.0,
        ranking_position: guilds.length + 1,
        is_active: guild.is_active ?? true,
      };
      guilds.push(updatedGuild);
    }

    setLocal("guilds", guilds);

    try {
      await supabase.from("guilds").upsert(updatedGuild);
    } catch (e) {
      console.warn("Aviso al persistir gremio en Supabase:", e);
    }

    return updatedGuild;
  },

  async deleteGuild(guildId: string): Promise<boolean> {
    const guilds = await this.getGuilds();
    const filtered = guilds.filter((g) => g.id !== guildId);
    setLocal("guilds", filtered);

    try {
      await supabase.from("guilds").delete().eq("id", guildId);
    } catch {}

    return true;
  },

  async getBanners(): Promise<Banner[]> {
    try {
      const { data, error } = await supabase
        .from("banners")
        .select("*")
        .order("sort_order", { ascending: true });

      if (!error && data) {
        setLocal("banners", data);
        try {
          localStorage.setItem("traigo_banners_cache", JSON.stringify(data));
        } catch {}
        return data as Banner[];
      }
    } catch (e) {
      console.warn("Supabase banners no disponible:", e);
    }
    return [];
  },

  async saveBanner(banner: Partial<Banner>): Promise<Banner> {
    const banners = await this.getBanners();
    const id = banner.id && !banner.id.startsWith("b-") ? banner.id : crypto.randomUUID();

    const payload: Banner = {
      id,
      title: banner.title || "Nuevo Banner",
      subtitle: banner.subtitle || "",
      tag: banner.tag !== undefined ? banner.tag : "",
      image_url:
        banner.image_url ||
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=70",
      accent_color: banner.accent_color || "#10B981",
      link_url: banner.link_url || (null as any),
      is_active: banner.is_active ?? true,
      sort_order: banner.sort_order ?? (banners.length + 1),
    };

    try {
      const { data, error } = await supabase
        .from("banners")
        .upsert(payload)
        .select()
        .single();

      if (!error && data) {
        const updated = banners.filter((b) => b.id !== id);
        updated.push(data as Banner);
        updated.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        setLocal("banners", updated);
        try {
          localStorage.setItem("traigo_banners_cache", JSON.stringify(updated));
        } catch {}
        return data as Banner;
      }
      if (error) {
        console.error("Error al persistir banner en Supabase:", error);
      }
    } catch (e) {
      console.warn("Aviso al guardar banner en Supabase:", e);
    }

    const idx = banners.findIndex((b) => b.id === id);
    if (idx !== -1) {
      banners[idx] = payload;
    } else {
      banners.push(payload);
    }
    setLocal("banners", banners);
    try {
      localStorage.setItem("traigo_banners_cache", JSON.stringify(banners));
    } catch {}
    return payload;
  },

  async deleteBanner(bannerId: string): Promise<boolean> {
    const banners = await this.getBanners();
    const filtered = banners.filter((b) => b.id !== bannerId);
    setLocal("banners", filtered);
    try {
      localStorage.setItem("traigo_banners_cache", JSON.stringify(filtered));
    } catch {}

    try {
      await supabase.from("banners").delete().eq("id", bannerId);
    } catch (e) {
      console.warn("Aviso al eliminar banner en Supabase:", e);
    }

    return true;
  },

  // ----------------------------------------------------------------------------
  // 4. RESTAURANTES Y PLATOS
  // ----------------------------------------------------------------------------
  async getCategories(): Promise<Array<{ id: string; label: string }>> {
    const settings = await this.getSettings();
    if (Array.isArray(settings.restaurant_categories) && settings.restaurant_categories.length > 0) {
      return settings.restaurant_categories;
    }
    return DEFAULT_RESTAURANT_CATEGORIES;
  },

  async addCategory(name: string): Promise<Array<{ id: string; label: string }>> {
    const cleanName = name.trim();
    if (!cleanName) return this.getCategories();
    const current = await this.getCategories();
    const id = cleanName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "cat_" + Date.now();
    const exists = current.some((c) => c.id === id);
    if (!exists) {
      const updated = [...current, { id, label: cleanName }];
      await this.updateSettings({ restaurant_categories: updated });
      return updated;
    }
    return current;
  },

  async deleteCategory(id: string): Promise<Array<{ id: string; label: string }>> {
    const current = await this.getCategories();
    const updated = current.filter((c) => c.id !== id);
    await this.updateSettings({ restaurant_categories: updated });
    return updated;
  },

  async resetDefaultCategories(): Promise<Array<{ id: string; label: string }>> {
    await this.updateSettings({ restaurant_categories: DEFAULT_RESTAURANT_CATEGORIES });
    return DEFAULT_RESTAURANT_CATEGORIES;
  },

  async getRestaurants(): Promise<Restaurant[]> {
    try {
      const { data, error } = await supabase.from("restaurants").select("*");
      if (!error && data) {
        return data.map((r: any) => ({
          ...r,
          image_url: sanitizeUrl(r.image_url),
        })) as Restaurant[];
      }
    } catch {}
    return [];
  },

  async saveRestaurant(restaurant: Partial<Restaurant>): Promise<Restaurant> {
    try {
      const payload = {
        ...restaurant,
        id: restaurant.id || crypto.randomUUID(),
      };
      const { data, error } = await supabase
        .from("restaurants")
        .upsert(payload)
        .select()
        .single();
      if (!error && data) return data as Restaurant;
      if (error) console.error("Error upserting restaurant:", error);
    } catch (e) {
      console.warn("Error en saveRestaurant:", e);
    }
    return restaurant as Restaurant;
  },

  async deleteRestaurant(restaurantId: string): Promise<boolean> {
    try {
      await supabase.from("restaurants").delete().eq("id", restaurantId);
      return true;
    } catch {
      return false;
    }
  },

  async getProducts(restaurantId?: string): Promise<Product[]> {
    try {
      let query = supabase.from("products").select("*, restaurants(name)").order("created_at", { ascending: false });
      if (restaurantId) query = query.eq("restaurant_id", restaurantId);
      const { data, error } = await query;
      if (!error && data) {
        return data.map((p: any) => ({
          ...p,
          restaurant_name: p.restaurants?.name || p.restaurant_name || "Restaurante Aliado",
        })) as Product[];
      }
    } catch {}
    return [];
  },

  async saveProduct(product: Partial<Product>): Promise<Product> {
    try {
      const payload = {
        ...product,
        id: product.id || crypto.randomUUID(),
        likes_count: product.likes_count ?? 0,
      };
      const { restaurant_name, restaurants, ...cleanPayload } = payload as any;
      const { data, error } = await supabase
        .from("products")
        .upsert(cleanPayload)
        .select("*, restaurants(name)")
        .single();
      if (!error && data) {
        return {
          ...data,
          restaurant_name: data.restaurants?.name || product.restaurant_name || "Restaurante Aliado",
        } as Product;
      }
      if (error) console.error("Error upserting product:", error);
    } catch (e) {
      console.warn("Error en saveProduct:", e);
    }
    return product as Product;
  },

  async registerNewRestaurant(params: {
    name: string;
    kind: string;
    category: string;
    delivery_time?: string;
    delivery_fee?: number;
    min_price?: number;
    image_url?: string;
    promo_text?: string;
    products?: Array<{
      name: string;
      description?: string;
      price: number;
      image_url?: string;
    }>;
  }): Promise<{ data: any; error: string | null }> {
    try {
      const { data, error } = await supabase.rpc("register_new_restaurant", {
        p_name: params.name,
        p_kind: params.kind,
        p_category: params.category,
        p_delivery_time: params.delivery_time || "25-35",
        p_delivery_fee: params.delivery_fee || 0,
        p_min_price: params.min_price || 15000,
        p_image_url: params.image_url || "",
        p_promo_text: params.promo_text || null,
        p_products: params.products || [],
      });
      if (error) return { data: null, error: error.message };
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message || "Error al registrar restaurante" };
    }
  },

  async deleteProduct(productId: string): Promise<boolean> {
    try {
      await supabase.from("products").delete().eq("id", productId);
      return true;
    } catch {
      return false;
    }
  },

  // ----------------------------------------------------------------------------
  // 5. PROMOCIONES Y TIQUETES
  // ----------------------------------------------------------------------------
  async getPromotions(): Promise<Promotion[]> {
    try {
      const { data, error } = await supabase
        .from("promotions")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) return data as Promotion[];
    } catch {}
    return [];
  },

  async savePromotion(promo: Partial<Promotion>): Promise<Promotion> {
    try {
      const { data, error } = await supabase
        .from("promotions")
        .upsert(promo)
        .select()
        .single();
      if (!error && data) return data as Promotion;
    } catch (e) {
      console.warn("Error en savePromotion:", e);
    }
    return promo as Promotion;
  },

  async deletePromotion(promoId: string): Promise<boolean> {
    try {
      await supabase.from("promotions").delete().eq("id", promoId);
      return true;
    } catch {
      return false;
    }
  },

  // ----------------------------------------------------------------------------
  // 6. PERSONAS / USUARIOS (PROFILES)
  // ----------------------------------------------------------------------------
  async getUsers(): Promise<Profile[]> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (!error && data && data.length > 0) {
        return data as Profile[];
      }
    } catch (e) {
      console.warn("Error consultando profiles:", e);
    }
    return [];
  },

  async updateUserRole(userId: string, newRole: Profile["role"]): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ role: newRole })
        .eq("id", userId);
      return !error;
    } catch {
      return false;
    }
  },

  async toggleUserAvailability(userId: string, isAvailable: boolean): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_available: isAvailable })
        .eq("id", userId);
      return !error;
    } catch {
      return false;
    }
  },

  // ----------------------------------------------------------------------------
  // 7. MÉTRICAS Y ESTADÍSTICAS DEL SISTEMA (100% REALES DESDE SUPABASE)
  // ----------------------------------------------------------------------------
  async getMetrics(): Promise<{
    totalUsers: number;
    totalClients: number;
    totalDrivers: number;
    connectedDrivers: number;
    totalCouriers: number;
    totalOrders: number;
    totalRides: number;
    completedOrders: number;
    activeOrders: number;
    totalGrossCop: number;
    avgRideCop: number;
    totalMessagesCount: number;
    weeklyData: Array<{ day: string; motos: number; food: number; hM: string; hF: string }>;
    distribution: { motocarroPct: number; foodPct: number; deliveryPct: number };
    peakHours: { morningPct: number; middayPct: number; nightPct: number };
  }> {
    let users: Profile[] = [];
    let orders: Order[] = [];

    try {
      const { data: u } = await supabase.from("profiles").select("id, role, is_available");
      if (u) users = u as Profile[];
    } catch {}

    try {
      const { data: o } = await supabase
        .from("orders")
        .select("id, order_type, status, amount, created_at");
      if (o) orders = o as Order[];
    } catch {}

    const totalUsers = users.length;
    const totalClients = users.filter((u) => u.role === "cliente").length;
    const totalDrivers = users.filter(
      (u) => u.role === "conductor_motocarro" || u.role === "repartidor"
    ).length;
    const connectedDrivers = users.filter(
      (u) =>
        (u.role === "conductor_motocarro" || u.role === "repartidor") &&
        Boolean(u.is_available)
    ).length;
    const totalCouriers = users.filter((u) => u.role === "repartidor").length;

    const totalOrders = orders.filter((o) => o.order_type === "domicilio").length;
    const totalRides = orders.filter((o) => o.order_type === "motocarro").length;
    const completedOrders = orders.filter((o) => o.status === "finalizado").length;
    const activeOrders = orders.filter((o) =>
      ["solicitado", "confirmado", "en_camino", "en_sitio"].includes(o.status)
    ).length;

    const totalGrossCop = orders.reduce(
      (sum, o) => (o.status === "finalizado" ? sum + (Number(o.amount) || 0) : sum),
      0
    );

    const finalizedRides = orders.filter(
      (o) => o.order_type === "motocarro" && o.status === "finalizado"
    );
    const avgRideCop =
      finalizedRides.length > 0
        ? Math.round(
            finalizedRides.reduce((sum, o) => sum + (Number(o.amount) || 0), 0) /
              finalizedRides.length
          )
        : 0;

    // Gráfica semanal real (Lun-Dom de los últimos 7 días)
    const dayLabels = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const orderedDayIndices = [1, 2, 3, 4, 5, 6, 0];
    const countsByDay: Record<number, { motos: number; food: number }> = {
      0: { motos: 0, food: 0 },
      1: { motos: 0, food: 0 },
      2: { motos: 0, food: 0 },
      3: { motos: 0, food: 0 },
      4: { motos: 0, food: 0 },
      5: { motos: 0, food: 0 },
      6: { motos: 0, food: 0 },
    };

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const o of orders) {
      if (!o.created_at) continue;
      const ts = new Date(o.created_at).getTime();
      if (Number.isNaN(ts) || ts < sevenDaysAgo) continue;
      const dayIdx = new Date(ts).getDay();
      if (o.order_type === "motocarro") {
        countsByDay[dayIdx].motos += 1;
      } else {
        countsByDay[dayIdx].food += 1;
      }
    }

    const maxWeeklyCount = Math.max(
      1,
      ...orderedDayIndices.flatMap((d) => [countsByDay[d].motos, countsByDay[d].food])
    );

    const weeklyData = orderedDayIndices.map((dayIdx) => {
      const motos = countsByDay[dayIdx].motos;
      const food = countsByDay[dayIdx].food;
      return {
        day: dayLabels[dayIdx],
        motos,
        food,
        hM: motos > 0 ? `${Math.round((motos / maxWeeklyCount) * 100)}%` : "0%",
        hF: food > 0 ? `${Math.round((food / maxWeeklyCount) * 100)}%` : "0%",
      };
    });

    // Distribución de ingresos/servicios real
    const totalAllOrders = orders.length;
    const motocarroPct =
      totalAllOrders > 0 ? Math.round((totalRides / totalAllOrders) * 100) : 0;
    const foodPct =
      totalAllOrders > 0 ? Math.round((totalOrders / totalAllOrders) * 100) : 0;
    const deliveryPct =
      totalAllOrders > 0 ? Math.max(0, 100 - motocarroPct - foodPct) : 0;

    // Horas pico reales
    let morningCount = 0;
    let middayCount = 0;
    let nightCount = 0;
    for (const o of orders) {
      if (!o.created_at) continue;
      const h = new Date(o.created_at).getHours();
      if (h >= 6 && h < 11) morningCount += 1;
      else if (h >= 11 && h < 16) middayCount += 1;
      else if (h >= 17 && h < 22) nightCount += 1;
    }
    const maxPeak = Math.max(1, morningCount, middayCount, nightCount);
    const peakHours = {
      morningPct: morningCount > 0 ? Math.round((morningCount / maxPeak) * 100) : 0,
      middayPct: middayCount > 0 ? Math.round((middayCount / maxPeak) * 100) : 0,
      nightPct: nightCount > 0 ? Math.round((nightCount / maxPeak) * 100) : 0,
    };

    const totalMessagesCount = 0;

    return {
      totalUsers,
      totalClients,
      totalDrivers,
      connectedDrivers,
      totalCouriers,
      totalOrders,
      totalRides,
      completedOrders,
      activeOrders,
      totalGrossCop,
      avgRideCop,
      totalMessagesCount,
      weeklyData,
      distribution: { motocarroPct, foodPct, deliveryPct },
      peakHours,
    };
  },

  // ----------------------------------------------------------------------------
  // 8. DIAGNÓSTICO EN VIVO DE TABLAS EN SUPABASE
  // ----------------------------------------------------------------------------
  async checkTablesHealth(): Promise<
    Array<{
      table: string;
      status: "connected" | "missing_or_error";
      recordsCount?: number;
      details: string;
      isFunctional: boolean;
    }>
  > {
    const tables = [
      { name: "profiles", desc: "Usuarios, conductores y clientes con sus datos y roles" },
      { name: "orders", desc: "Viajes de motocarro y pedidos de domicilios en tiempo real" },
      { name: "restaurants", desc: "Restaurantes y comercios aliados" },
      { name: "products", desc: "Platos, comidas y productos" },
      { name: "promotions", desc: "Tiquetes de descuento y cupones promocionales" },
      { name: "guilds", desc: "Gremios y sindicatos de motocarros" },
      { name: "banners", desc: "Banners publicitarios del carrusel" },
      { name: "system_settings", desc: "Configuración global, kill switch y control de módulos" },
    ];

    const results = [];

    for (const t of tables) {
      try {
        const { data, error, count } = await supabase
          .from(t.name)
          .select("*", { count: "exact", head: true });

        if (!error) {
          results.push({
            table: t.name,
            status: "connected" as const,
            recordsCount: count ?? 0,
            details: t.desc,
            isFunctional: true,
          });
        } else {
          results.push({
            table: t.name,
            status: "missing_or_error" as const,
            details: `${t.desc} (Aviso: ${error.message})`,
            isFunctional: false,
          });
        }
      } catch (err: any) {
        results.push({
          table: t.name,
          status: "missing_or_error" as const,
          details: `${t.desc} (Error de conexión)`,
          isFunctional: false,
        });
      }
    }

    return results;
  },
};
