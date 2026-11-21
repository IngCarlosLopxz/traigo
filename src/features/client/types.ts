export type Mode = "ride" | "food" | "cars" | "delivery";
export type FoodCategory = "comida" | "tiendas" | "envios";
export type SheetSnap = "full" | "mid" | "peek";

export interface ActiveFoodOrderItem {
  name: string;
  qty: number;
  img: string;
  price: number;
}

export interface ActiveFoodOrder {
  id: string;
  trackingCode?: string;
  items: ActiveFoodOrderItem[];
  restaurantName: string;
  total: number;
  status: string;
  dbStatus?: "solicitado" | "confirmado" | "en_camino" | "en_sitio" | "finalizado" | "cancelado";
  createdAt: string;
  startTime?: number;
  deliveryAddress?: string;
  driverId?: string | null;
  driverName?: string;
  driverPhone?: string;
  driverVehicle?: string;
  driverAvatar?: string;
  driverRating?: number;
  courierCoords?: [number, number];
}

export interface MenuItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  img: string;
}

export interface Merchant {
  id: string | number;
  cat: FoodCategory;
  foodCategory?: "comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas" | string;
  name: string;
  kind: string;
  rating: number;
  time: string;
  fee: number;
  price: number;
  img: string;
  promo?: string;
  accent_color?: string;
  isOpen?: boolean;
  openingHours?: {
    open: number;
    close: number;
    label?: string;
  };
  menu: MenuItem[];
}

export interface ChatMessage {
  id: string;
  sender: "user" | "driver";
  text: string;
  time: string;
}

export interface PendingOrder {
  id: string;
  merchantName: string;
  merchantImg: string;
  itemsCount: number;
  total: number;
  courierName: string;
  courierPlate: string;
  courierPhone: string;
  status: "pickup" | "on_the_way" | "delivered";
  statusText: string;
  eta: string;
}

export interface Dish {
  id: string;
  restaurant_id: string | number;
  restaurant_name: string;
  name: string;
  desc: string;
  price: number;
  original_price?: number;
  discount?: string;
  img: string;
  images?: string[];
  category:
    | "comida_rapida"
    | "gourmet"
    | "tradicional"
    | "postres_bebidas"
    | "saludable"
    | "tiendas"
    | "pollo"
    | "postres"
    | "bebidas"
    | "desayunos"
    | "mercado"
    | "licores"
    | string;
  dishCategory?:
    | "hamburguesas"
    | "pizza"
    | "sushi"
    | "pollo"
    | "arepas"
    | "saludable"
    | "postres"
    | "bebidas"
    | "desayunos"
    | "mercado"
    | "licores"
    | string;
  ingredients?: string[];
  prep_time?: string;
  is_trending?: boolean;
  is_bestseller?: boolean;
  likes_count: number;
  rating?: number;
  rating_count?: number;
}
