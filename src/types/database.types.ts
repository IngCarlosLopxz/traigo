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
  full_name: string;
  phone: string;
  role: UserRole;
  avatar_url?: string;
  vehicle_plate?: string;
  vehicle_type?: "motocarro" | "moto" | "bicicleta" | "carro";
  guild_code?: string;
  is_available: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  kind: string;
  category: "comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas";
  rating: number;
  delivery_time: string;
  delivery_fee: number;
  min_price: number;
  image_url: string;
  promo_text?: string;
  is_featured?: boolean;
}

export interface Product {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  category: "comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas";
  is_trending?: boolean;
  is_bestseller?: boolean;
  likes_count: number;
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
  contact_phone: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  amount: number;
  is_paid: boolean;
  created_at: string;
  updated_at: string;
  client?: Profile;
  driver?: Profile;
}
