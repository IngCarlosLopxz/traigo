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
  is_available: boolean;
  created_at?: string;
  updated_at?: string;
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
