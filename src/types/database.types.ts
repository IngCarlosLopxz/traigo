export type UserRole =
  | "cliente"
  | "repartidor"
  | "conductor_motocarro"
  | "comercio"
  | "administrador";

export type OrderStatus =
  | "solicitado"
  | "confirmado"
  | "en_camino"
  | "en_sitio"
  | "finalizado"
  | "cancelado";

export type OrderType = "domicilio" | "motocarro";

export type PaymentMethod = "efectivo" | "transferencia";

export interface Profile {
  id: string;
  email?: string;
  full_name: string;
  phone: string;
  role: UserRole;
  id_number?: string;
  avatar_url?: string;
  vehicle_plate?: string;
  vehicle_type?: "motocarro" | "moto" | "bicicleta" | "carro";
  guild_code?: string;
  vehicle_model?: string;
  vehicle_color?: string;
  vehicle_photo_url?: string;
  driver_rating?: number;
  total_rides_count?: number;
  license_doc_url?: string;
  soat_doc_url?: string;
  current_lat?: number;
  current_lng?: number;
  active_session_id?: string;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  verification_status?: "pending_verification" | "verified" | "rejected" | "suspended" | null;
  is_available: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  kind: string;
  category: "comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas" | string;
  rating: number;
  delivery_time: string;
  delivery_fee: number;
  min_price: number;
  image_url: string;
  promo_text?: string;
  is_featured?: boolean;
  accent_color?: string;
}

export interface Product {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  category: "comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas" | string;
  is_trending?: boolean;
  is_bestseller?: boolean;
  likes_count: number;
  rating?: number;
  rating_count?: number;
  sales_count?: number;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_percent?: number;
  discount_amount?: number;
  service_type: "all" | "comida" | "viajes";
  valid_until?: string;
  is_active: boolean;
}

export interface Order {
  id: string;
  order_type: OrderType;
  client_id: string;
  driver_id: string | null;
  description: string;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat?: number;
  pickup_lng?: number;
  dropoff_lat?: number;
  dropoff_lng?: number;
  contact_phone: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  amount: number;
  is_paid: boolean;
  client_rating?: number;
  driver_rating?: number;
  rating_comment?: string;
  is_errand?: boolean;
  audio_url?: string | null;
  audio_duration_sec?: number | null;
  image_urls?: string[] | null;
  created_at: string;
  updated_at: string;
  client?: Profile;
  driver?: Profile;
}


export interface DeliveryFeeCategory {
  id: string;
  label: string;
  amount: number;
  description?: string;
}

export interface SystemSettings {
  id: string;
  app_active: boolean;
  maintenance_message: string;
  // Barra de navegación (4 principales)
  motocarro_module_enabled: boolean;
  food_module_enabled: boolean;
  cars_module_enabled?: boolean;
  delivery_module_enabled?: boolean;
  // Menú lateral y opciones
  points_module_enabled?: boolean;
  trips_module_enabled?: boolean;
  orders_module_enabled?: boolean;
  promos_module_enabled: boolean;
  chat_module_enabled?: boolean;
  streak_module_enabled?: boolean;
  permissions_module_enabled?: boolean;
  support_module_enabled?: boolean;
  settings_module_enabled?: boolean;
  // Otros / legacy
  persons_module_enabled?: boolean;
  guilds_module_enabled?: boolean;
  restaurant_registration_enabled?: boolean;
  restaurant_categories?: Array<{ id: string; label: string }> | null;
  restaurant_registration_token?: string;
  // Tarifas de entrega categorizadas en tiempo real
  delivery_fee_categories?: DeliveryFeeCategory[] | null;
  active_delivery_fee_id?: string | null;
  points_per_thousand_cop: number;
  point_exchange_value_cop: number;
  min_points_redemption: number;
  support_phone: string;
  updated_at?: string;
}

export interface Guild {
  id: string;
  code: string;
  name: string;
  city: string;
  leader_name?: string;
  image_url?: string;
  member_count: number;
  rating: number;
  ranking_position: number;
  is_active: boolean;
  created_at?: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  tag: string;
  image_url: string;
  accent_color: string;
  link_url?: string;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
}

export type EventCategory = "comida" | "festival" | "promocion" | "comunidad" | "otro";

export interface AppEvent {
  id: string;
  title: string;
  subtitle?: string;
  tag: string;
  description: string;
  image_url: string;
  category: EventCategory;
  location?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  restaurant_id?: string | null;
  restaurant_ids?: string[];
  restaurant_name?: string | null;
  product_ids?: string[];
  cta_label?: string;
  accent_color: string;
  sort_order: number;
  is_active: boolean;
  show_as_popup: boolean;
  show_in_food: boolean;
  created_at?: string;
  updated_at?: string;
}


export interface UserPoints {
  id: string;
  user_id: string;
  balance: number;
  updated_at?: string;
}

export interface PointsHistory {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  order_id?: string;
  created_at?: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  driver_id?: string;
  last_message?: string;
  last_message_time?: string;
  created_at?: string;
}

export interface Message {
  id: string;
  conversation_id?: string;
  sender_id: string;
  receiver_id?: string;
  text: string;
  is_read: boolean;
  created_at?: string;
}

export interface CallLog {
  id: string;
  user_id: string;
  driver_name?: string;
  driver_phone?: string;
  call_type: "incoming" | "outgoing" | "missed";
  duration?: string;
  created_at?: string;
}
