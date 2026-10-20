"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, animate, type PanInfo } from "framer-motion";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);

import Fuse from "fuse.js";
import { useAuth } from "./context/AuthContext";
import { supabase } from "./lib/supabase";
import type { Order, UserRole } from "./types/database.types";
import { AuthScreen } from "./features/auth/AuthScreen";
import { RepartidorDashboard, MotocarroDashboard } from "./features/driver";
import { getStreetRoute } from "./lib/routingService";
import logoImg from "./assets/traigo-logo-transparent.png";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { LocalNotifications } from "@capacitor/local-notifications";
import { AlertService } from "./lib/alertService";
import { SplashScreen } from "@capacitor/splash-screen";
import { useAppPermissions } from "./hooks/useAppPermissions";
import { BottomNavBar, type NavTab } from "./components/BottomNavBar";
import { DomiciliosView } from "./components/DomiciliosView";
import { CarrosView } from "./components/CarrosView";
import { EntregasView } from "./components/EntregasView";
import { CustomerMessagesModal } from "./components/CustomerMessagesModal";

import {
  Menu,
  CarFront,
  UtensilsCrossed,
  Store,
  LocateFixed,
  Plus,
  Minus,
  User,
  Bike,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  History,
  Receipt,
  TicketPercent,
  LifeBuoy,
  LogOut,
  Search,
  Heart,
  Star,
  Clock,
  CircleCheck,
  Sparkles,
  Users,
  Phone,
  MessageSquare,
  Send,
  X,
  Trash2,
  Settings,
  Loader2,
  Sun,
  Moon,
  Copy,
  Check,
  MessageCircle,
  ShoppingBag,
  RefreshCw,
  Award,
  Camera,
  Upload,
  ArrowRight,
  Shield,
  ShieldCheck,
  Volume2,
  Mic,
  Bell,
  Navigation,
} from "lucide-react";

type Mode = "ride" | "food" | "cars" | "delivery";
type FoodCategory = "comida" | "tiendas" | "envios";
type SheetSnap = "full" | "mid" | "peek";

interface ActiveFoodOrderItem {
  name: string;
  qty: number;
  img: string;
  price: number;
}

export interface ActiveFoodOrder {
  id: string;
  items: ActiveFoodOrderItem[];
  restaurantName: string;
  total: number;
  status: string;
  createdAt: string;
  startTime?: number;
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
  foodCategory?: "comida_rapida" | "gourmet";
  name: string;
  kind: string;
  rating: number;
  time: string;
  fee: number;
  price: number;
  img: string;
  promo?: string;
  isOpen?: boolean;
  openingHours?: {
    open: number; // e.g. 11 for 11:00 AM
    close: number; // e.g. 23 for 11:00 PM
    label?: string; // e.g. "11:00 AM - 11:00 PM"
  };
  menu: MenuItem[];
}

interface ChatMessage {
  id: string;
  sender: "user" | "driver";
  text: string;
  time: string;
}

interface PendingOrder {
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

const money = (n: number) => "$" + n.toLocaleString("es-CO");

function ImageWithSkeleton({
  src,
  alt,
  className = "",
  containerClassName = "",
}: {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${containerClassName}`}>
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 animate-pulse flex items-center justify-center z-0">
          <div className="h-5 w-5 rounded-full border-2 border-slate-300 dark:border-slate-600 border-t-slate-500 animate-spin opacity-50" />
        </div>
      )}
      {hasError ? (
        <div className="absolute inset-0 bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center text-slate-400 p-2 text-center">
          <UtensilsCrossed className="h-5 w-5 opacity-30 mb-0.5" />
          <span className="text-[10px] font-bold opacity-60">Sin imagen</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`${className} transition-opacity duration-300 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}

const MERCHANTS: Merchant[] = [
  {
    id: 1,
    cat: "comida",
    foodCategory: "comida_rapida",
    name: "Burger Lab",
    kind: "Hamburguesas gourmet & papas",
    rating: 4.8,
    time: "20-30",
    fee: 0,
    price: 18900,
    img: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=75",
    promo: "Envío gratis",
    openingHours: { open: 11, close: 23, label: "11:00 AM - 11:00 PM" },
    menu: [
      { id: "bl-1", name: "Classic Double Smash", desc: "Doble carne madurada 100g, queso cheddar fundido, cebolla caramelizada y salsa de la casa", price: 23900, img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=70" },
      { id: "bl-2", name: "Bacon Truffle Burger", desc: "Carne angus, tocineta ahumada crujiente, mayonesa trufada en pan brioche", price: 28500, img: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=400&q=70" },
      { id: "bl-3", name: "Papas Rústicas Lab", desc: "Papas sazonadas con paprika, romero y dip de queso artesanal", price: 9500, img: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=400&q=70" },
      { id: "bl-4", name: "Malteada de Caramelo Salado", desc: "Helado artesanal de vainilla con sirope de caramelo y sal marina", price: 12900, img: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 2,
    cat: "comida",
    foodCategory: "gourmet",
    name: "Sushi Zen",
    kind: "Japonesa & Poke Bowls",
    rating: 4.7,
    time: "30-40",
    fee: 3500,
    price: 32000,
    img: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=75",
    openingHours: { open: 12, close: 23, label: "12:00 PM - 11:00 PM" },
    menu: [
      { id: "sz-1", name: "Combo Zen 20 Piezas", desc: "Salmón roll, Philadelphia roll, Nigiris de atún fresco y palmitos crocantes", price: 38000, img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=70" },
      { id: "sz-2", name: "Poke Bowl Salmón Fresco", desc: "Arroz shari, salmón, aguacate hass, edamames, algas nori y salsa ponzu", price: 32000, img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=70" },
      { id: "sz-3", name: "Gyozas de Cerdo al Vapor", desc: "5 empanaditas japonesas artesanales rellenas de cerdo con salsa teriyaki", price: 14500, img: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 3,
    cat: "comida",
    foodCategory: "comida_rapida",
    name: "Pizzería Napoli",
    kind: "Pizza artesanal a la leña",
    rating: 4.6,
    time: "25-35",
    fee: 2500,
    price: 24500,
    img: "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=75",
    promo: "2x1 hoy",
    openingHours: { open: 12, close: 23, label: "12:00 PM - 11:00 PM" },
    menu: [
      { id: "pn-1", name: "Pizza Margarita Napolitana", desc: "Masa madre 48h, salsa pomodoro San Marzano, mozzarella fresca y albahaca", price: 24500, img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=70" },
      { id: "pn-2", name: "Pizza Pepperoni Picante", desc: "Pepperoni importado, queso mozzarella hilado y toque de orégano campesino", price: 29000, img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=400&q=70" },
      { id: "pn-3", name: "Pan de Ajo con Mozzarella", desc: "Bocados de masa madre tostada con mantequilla de ajo y queso gratinado", price: 11000, img: "https://images.unsplash.com/photo-1573821663912-569905455b1a?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 4,
    cat: "comida",
    foodCategory: "gourmet",
    name: "Arepas & Café",
    kind: "Típica Colombiana de Autor",
    rating: 4.9,
    time: "15-25",
    fee: 1500,
    price: 12000,
    img: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=75",
    openingHours: { open: 6, close: 21, label: "6:00 AM - 9:00 PM" },
    menu: [
      { id: "ac-1", name: "Arepa de Chócolo con Queso", desc: "Arepa dulce de maíz tierno con abundante queso campesino derretido", price: 11500, img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=70" },
      { id: "ac-2", name: "Arepa Rellena con Pollo y Aguacate", desc: "Arepa blanca asada rellena de pechuga desmechada con guiso criollo", price: 14500, img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=400&q=70" },
      { id: "ac-3", name: "Café Filtrado Especial 12oz", desc: "Café origen Huila notas chocolate y frutos rojos recién preparado", price: 5800, img: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 10,
    cat: "comida",
    foodCategory: "comida_rapida",
    name: "Tacos El Patrón",
    kind: "Tacos artesanales & quesadillas",
    rating: 4.7,
    time: "20-30",
    fee: 2000,
    price: 16500,
    img: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=75",
    promo: "Envío rápido",
    openingHours: { open: 12, close: 23, label: "12:00 PM - 11:00 PM" },
    menu: [
      { id: "tp-1", name: "Tacos al Pastor x3", desc: "Carne marinada con piña asada, cilantro fresco y cebolla en tortilla de maíz", price: 16500, img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=400&q=70" },
      { id: "tp-2", name: "Quesadilla con Guacamole", desc: "Tortilla de trigo tostada con abundante queso fundido y guacamole", price: 13900, img: "https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=400&q=70" }
    ]
  },
  {
    id: 11,
    cat: "comida",
    foodCategory: "gourmet",
    name: "Bistro Francés",
    kind: "Cortes de carne & alta cocina",
    rating: 4.9,
    time: "35-45",
    fee: 3000,
    price: 38000,
    img: "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=75",
    promo: "Recomendado",
    openingHours: { open: 12, close: 23, label: "12:00 PM - 11:00 PM" },
    menu: [
      { id: "bf-1", name: "Bife de Chorizo Angus", desc: "Corte premium 350g con papas rústicas y mantequilla de hierbas", price: 42000, img: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=70" },
      { id: "bf-2", name: "Pasta Trufada con Hongos", desc: "Fettuccine en crema de trufas negras y champiñones salteados", price: 34500, img: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=400&q=70" }
    ]
  },
  {
    id: 5,
    cat: "tiendas",
    name: "Súper Express",
    kind: "Supermercado & Despensa",
    rating: 4.5,
    time: "35-45",
    fee: 4000,
    price: 15000,
    img: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=70",
    openingHours: { open: 6, close: 22, label: "6:00 AM - 10:00 PM" },
    menu: [
      { id: "se-1", name: "Pack Desayuno Básico", desc: "Leche entera 1L + Huevos x12 + Pan tajado integral", price: 17800, img: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=70" },
      { id: "se-2", name: "Canasta Frutas Frescas", desc: "Manzanas, bananos y naranjas seleccionadas (1.5 kg)", price: 14200, img: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=70" },
      { id: "se-3", name: "Six Pack Cerveza Club Colombia", desc: "6 latas 330ml Club Colombia Dorada bien fría", price: 21900, img: "https://images.unsplash.com/photo-1608270191295-82b132845c47?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 6,
    cat: "tiendas",
    name: "Farmacia Vida",
    kind: "Salud & Bienestar",
    rating: 4.8,
    time: "20-30",
    fee: 2000,
    price: 9500,
    img: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=600&q=70",
    openingHours: { open: 0, close: 24, label: "24 Horas" },
    menu: [
      { id: "fv-1", name: "Kit Alivio Rápido", desc: "Acetaminofén 500mg x10 + Suero oral rehidratante sabor fresa", price: 9500, img: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=70" },
      { id: "fv-2", name: "Bloqueador Solar SPF 50+", desc: "Protector solar facial toque seco sin grasa 50ml", price: 34900, img: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 7,
    cat: "tiendas",
    name: "Flores del Valle",
    kind: "Regalos & Floristería",
    rating: 4.9,
    time: "40-50",
    fee: 5000,
    price: 45000,
    img: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=70",
    openingHours: { open: 8, close: 19, label: "8:00 AM - 7:00 PM" },
    menu: [
      { id: "fl-1", name: "Ramo Rosas Rojas x12", desc: "Rosas frescas de exportación con follaje verde y dedicatoria", price: 45000, img: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=400&q=70" },
      { id: "fl-2", name: "Caja Chocolates Premium Ferrero", desc: "Caja de regalo de bombones x16 unidades", price: 28000, img: "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 8,
    cat: "envios",
    name: "Envío exprés",
    kind: "Mismo día · hasta 5 km",
    rating: 4.7,
    time: "30-45",
    fee: 0,
    price: 8900,
    img: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=600&q=70",
    promo: "Desde",
    openingHours: { open: 7, close: 21, label: "7:00 AM - 9:00 PM" },
    menu: [
      { id: "en-1", name: "Servicio de Entrega Básica", desc: "Paquetes y sobres de hasta 3 kg con mensajero en moto", price: 8900, img: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 9,
    cat: "envios",
    name: "Mensajería programada",
    kind: "Recogida a tu hora",
    rating: 4.6,
    time: "60-90",
    fee: 0,
    price: 6500,
    img: "https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&w=600&q=70",
    openingHours: { open: 7, close: 21, label: "7:00 AM - 9:00 PM" },
    menu: [
      { id: "en-2", name: "Recogida Programada", desc: "Recogida puntual con seguimiento en tiempo real y código PIN", price: 6500, img: "https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 12,
    cat: "comida",
    name: "Pollos Don Campo",
    kind: "Pollo asado, broaster & combos",
    rating: 4.8,
    time: "20-30",
    fee: 0,
    price: 22000,
    img: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=75",
    promo: "Envío gratis",
    openingHours: { open: 10, close: 22, label: "10:00 AM - 10:00 PM" },
    menu: [
      { id: "po-1", name: "Medio Pollo Asado Criollo", desc: "Acompañado de papas saladas, arepa y plátano asado con queso", price: 22000, img: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=400&q=70" },
      { id: "po-2", name: "Combo Alitas BBQ x10", desc: "10 alitas crujientes bañadas en salsa BBQ ahumada con bastones de apio", price: 26000, img: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 13,
    cat: "comida",
    name: "Dulce Pecado Pastelería",
    kind: "Tortas, Cheesecakes & Postres",
    rating: 4.9,
    time: "15-25",
    fee: 2000,
    price: 13500,
    img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=75",
    promo: "Postre del día",
    openingHours: { open: 8, close: 20, label: "8:00 AM - 8:00 PM" },
    menu: [
      { id: "dp-1", name: "Cheesecake de Frutos Rojos", desc: "Base crocante de galleta con crema de queso suave y coulis de frutos del bosque", price: 13500, img: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=400&q=70" },
      { id: "dp-2", name: "Brownie Melcochudo con Helado", desc: "Brownie tibio de chocolate 70% cacao con helado de vainilla artesanal", price: 12500, img: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 14,
    cat: "comida",
    name: "Licor Express 24/7",
    kind: "Cervezas, Vinos & Licores Fríos",
    rating: 4.7,
    time: "15-25",
    fee: 0,
    price: 28000,
    img: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=75",
    promo: "Envío gratis",
    openingHours: { open: 0, close: 24, label: "24 Horas" },
    menu: [
      { id: "li-1", name: "Vino Tinto Malbec Reserva", desc: "Botella 750ml cosecha seleccionada, cuerpo medio y notas a frutos negros", price: 39000, img: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&w=400&q=70" },
      { id: "li-2", name: "Six Pack Corona Extra", desc: "6 botellas 355ml frías listas para disfrutar con limones incluidos", price: 28000, img: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=400&q=70" },
    ]
  },
];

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
  category: "comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas" | "pollo" | "postres" | "bebidas" | "desayunos" | "mercado" | "licores" | string;
  dishCategory?: "hamburguesas" | "pizza" | "sushi" | "pollo" | "arepas" | "saludable" | "postres" | "bebidas" | "desayunos" | "mercado" | "licores" | string;
  ingredients?: string[];
  prep_time?: string;
  is_trending?: boolean;
  is_bestseller?: boolean;
  likes_count: number;
  rating?: number;
}

export const FOOD_FILTER_TYPES = [
  { id: "todas", label: "Todas las comidas" },
  { id: "tiendas", label: "Tiendas y Supermercados" },
  { id: "comida_rapida", label: "Comidas Rápidas" },
  { id: "gourmet", label: "Comidas Gourmet" },
  { id: "guardadas", label: "Guardadas", icon: Heart },
];

export const INITIAL_DISHES: Dish[] = [
  {
    id: "bl-1",
    restaurant_id: 1,
    restaurant_name: "Burger Lab",
    name: "Classic Double Smash",
    desc: "Doble carne madurada 100g, queso cheddar fundido, cebolla caramelizada y salsa especial",
    price: 23900,
    img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=75",
    images: [
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=75",
      "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=75",
      "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=75",
    ],
    category: "comida_rapida",
    ingredients: ["Carne de res madurada 200g (2x100g)", "Queso cheddar fundido", "Cebolla caramelizada al vino tinto", "Pan brioche artesanal tostado", "Salsa secreta Lab"],
    prep_time: "15-20 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 342,
  },
  {
    id: "bl-2",
    restaurant_id: 1,
    restaurant_name: "Burger Lab",
    name: "Bacon Truffle Burger",
    desc: "Carne angus, tocineta ahumada crujiente, mayonesa trufada en pan brioche artesanal",
    price: 28500,
    img: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=75",
    images: [
      "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=75",
      "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=800&q=75",
    ],
    category: "gourmet",
    ingredients: ["Carne Angus certificada 180g", "Tocineta ahumada crujiente", "Mayonesa trufada artesanal", "Queso gouda madurado", "Rúcula fresca", "Pan brioche con ajonjolí"],
    prep_time: "18-22 min",
    is_trending: true,
    is_bestseller: false,
    likes_count: 289,
  },
  {
    id: "sz-1",
    restaurant_id: 2,
    restaurant_name: "Sushi Zen",
    name: "Combo Zen 20 Piezas",
    desc: "Salmón roll, Philadelphia roll, Nigiris de atún fresco y palmitos crocantes",
    price: 38000,
    img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=75",
    images: [
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=75",
      "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=800&q=75",
      "https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=800&q=75",
    ],
    category: "gourmet",
    ingredients: ["Salmón fresco noruego", "Atún rojo calidad sashimi", "Queso Philadelphia", "Palmitos de cangrejo tempura", "Arroz shari avinagrado", "Alga nori tostada", "Sésamo tostado y salsa unagi"],
    prep_time: "20-25 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 310,
  },
  {
    id: "sz-2",
    restaurant_id: 2,
    restaurant_name: "Sushi Zen",
    name: "Poke Bowl Salmón Fresco",
    desc: "Arroz shari, salmón fresco, aguacate hass, edamames, algas nori y salsa ponzu",
    price: 32000,
    img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=75",
    category: "saludable",
    ingredients: ["Salmón en cubos marinado", "Base de arroz shari japonés", "Aguacate Hass en láminas", "Edamames frescos", "Pepino japonés crocante", "Algas nori en tiras", "Salsa ponzu cítrica artesanal"],
    prep_time: "12-15 min",
    is_trending: true,
    is_bestseller: false,
    likes_count: 245,
  },
  {
    id: "pn-1",
    restaurant_id: 3,
    restaurant_name: "Pizzería Napoli",
    name: "Pizza Margarita Napolitana",
    desc: "Masa madre 48h, salsa pomodoro San Marzano, mozzarella fresca y albahaca",
    price: 24500,
    img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=75",
    category: "tradicional",
    ingredients: ["Masa fermentada 48 horas en frío", "Tomates San Marzano D.O.P.", "Mozzarella fior di latte", "Hojas de albahaca fresca del huerto", "Aceite de oliva extra virgen prensado en frío"],
    prep_time: "15-20 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 198,
  },
  {
    id: "pn-2",
    restaurant_id: 3,
    restaurant_name: "Pizzería Napoli",
    name: "Pizza Pepperoni Picante",
    desc: "Pepperoni importado, queso mozzarella hilado y toque de orégano campesino",
    price: 29000,
    img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=75",
    category: "comida_rapida",
    ingredients: ["Masa madre artesanal crujiente", "Salsa pomodoro casera", "Queso mozzarella hilado", "Pepperoni curado de res y cerdo", "Hojuelas de chile rojo suave", "Orégano seco campesino"],
    prep_time: "15-20 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 264,
  },
  {
    id: "ac-1",
    restaurant_id: 4,
    restaurant_name: "Arepas & Café",
    name: "Arepa de Chócolo con Queso",
    desc: "Arepa dulce de maíz tierno con abundante queso campesino derretido",
    price: 11500,
    img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=75",
    category: "tradicional",
    ingredients: ["Maíz dulce chócolo molido fresco", "Mantequilla criolla artesanal", "Toque de panela natural", "Queso campesino doble crema derretido"],
    prep_time: "10-12 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 185,
  },
  {
    id: "ac-2",
    restaurant_id: 4,
    restaurant_name: "Arepas & Café",
    name: "Arepa Rellena Pollo y Aguacate",
    desc: "Arepa blanca asada rellena de pechuga desmechada con guiso criollo y aguacate",
    price: 14500,
    img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=75",
    category: "tradicional",
    ingredients: ["Masa blanca de maíz peto asada al carbón", "Pechuga de pollo tierna desmechada", "Guiso criollo (tomate chonto, cebolla y cilantro)", "Láminas de aguacate maduro", "Mantequilla"],
    prep_time: "12-15 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 215,
  },
  {
    id: "bl-3",
    restaurant_id: 1,
    restaurant_name: "Burger Lab",
    name: "Papas Rústicas Lab",
    desc: "Papas sazonadas con paprika, romero y dip de queso artesanal",
    price: 9500,
    img: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=75",
    category: "comida_rapida",
    ingredients: ["Papas pastusas con cáscara cortadas a mano", "Paprika dulce ahumada", "Romero fresco picado", "Sal marina gruesa", "Dip de queso cheddar con jalapeños suaves"],
    prep_time: "10-15 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 140,
  },
  {
    id: "bl-4",
    restaurant_id: 1,
    restaurant_name: "Burger Lab",
    name: "Malteada Caramelo Salado",
    desc: "Helado artesanal de vainilla con sirope de caramelo y sal marina",
    price: 12900,
    img: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=75",
    category: "postres_bebidas",
    ingredients: ["Helado premium de vainilla en rama", "Leche entera fresca", "Sirope de caramelo artesanal", "Sal rosada del Himalaya", "Crema chantilly montada", "Galleta crujiente"],
    prep_time: "5-8 min",
    is_trending: true,
    is_bestseller: false,
    likes_count: 178,
  },
  {
    id: "ac-3",
    restaurant_id: 4,
    restaurant_name: "Arepas & Café",
    name: "Café Filtrado Especial 12oz",
    desc: "Café origen Huila notas chocolate y frutos rojos recién preparado",
    price: 5800,
    img: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=75",
    category: "postres_bebidas",
    ingredients: ["Café 100% arábica origen Pitalito Huila", "Tueste medio artesanal", "Filtrado en método V60", "Agua purificada a 92°C"],
    prep_time: "4-6 min",
    is_trending: false,
    is_bestseller: false,
    likes_count: 95,
  },
  {
    id: "sz-3",
    restaurant_id: 2,
    restaurant_name: "Sushi Zen",
    name: "Gyozas de Cerdo al Vapor",
    desc: "5 empanaditas japonesas artesanales rellenas de cerdo con salsa teriyaki",
    price: 14500,
    img: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=800&q=75",
    category: "gourmet",
    ingredients: ["5 piezas de pasta fina japonesa", "Picadillo de lomo de cerdo marinado", "Cebollín, jengibre fresco y aceite de sésamo", "Cocidas al vapor y selladas a la plancha", "Salsa teriyaki agridulce"],
    prep_time: "10-15 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 160,
  },
  {
    id: "se-1",
    restaurant_id: 5,
    restaurant_name: "Súper Express",
    name: "Pack Desayuno Básico",
    desc: "Leche entera 1L + Huevos x12 + Pan tajado integral",
    price: 17800,
    img: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=75",
    category: "tiendas",
    ingredients: ["Leche pasteurizada entera 1000ml", "12 huevos frescos campesinos grado AA", "Pan de molde tajado con salvado de trigo e integral 500g"],
    prep_time: "5-10 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 85,
  },
  {
    id: "fl-1",
    restaurant_id: 7,
    restaurant_name: "Flores del Valle",
    name: "Ramo Rosas Rojas x12",
    desc: "Rosas frescas de exportación con follaje verde y dedicatoria",
    price: 45000,
    img: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=75",
    category: "tiendas",
    ingredients: ["12 tallos de rosas rojas de corte largo", "Follaje verde tipo ruscus y gipsófila", "Envoltura en papel ecológico kraft satinado", "Tarjeta dedicatoria personalizada incluida"],
    prep_time: "15-20 min",
    is_trending: false,
    is_bestseller: false,
    likes_count: 120,
    rating: 4.9,
  },
  {
    id: "po-1",
    restaurant_id: 12,
    restaurant_name: "Pollos Don Campo",
    name: "Medio Pollo Asado Dorado",
    desc: "Acompañado de papas saladas al vapor, arepa de maíz y plátano asado con queso",
    price: 22000,
    original_price: 25900,
    discount: "15% OFF",
    img: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=75",
    category: "pollo",
    dishCategory: "pollo",
    ingredients: ["Medio pollo marinado en hierbas campesinas", "4 papas saladas", "Arepa campesina", "Plátano maduro asado"],
    prep_time: "18-25 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 275,
    rating: 4.8,
  },
  {
    id: "po-2",
    restaurant_id: 12,
    restaurant_name: "Pollos Don Campo",
    name: "Combo Alitas BBQ Crujientes x10",
    desc: "10 alitas bañadas en salsa BBQ ahumada de la casa con bastones de apio y dip ranch",
    price: 26000,
    original_price: 31000,
    discount: "16% OFF",
    img: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=75",
    category: "pollo",
    dishCategory: "pollo",
    ingredients: ["10 piezas de alitas crujientes", "Salsa BBQ artesanal ahumada", "Bastones de apio y zanahoria", "Salsa Ranch casera"],
    prep_time: "15-20 min",
    is_trending: true,
    is_bestseller: false,
    likes_count: 198,
    rating: 4.7,
  },
  {
    id: "dp-1",
    restaurant_id: 13,
    restaurant_name: "Dulce Pecado Pastelería",
    name: "Cheesecake Horneado de Frutos Rojos",
    desc: "Base crocante de galleta con crema de queso suave y coulis artesanal de moras y fresas",
    price: 13500,
    original_price: 16000,
    discount: "15% OFF",
    img: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=75",
    category: "postres",
    dishCategory: "postres",
    ingredients: ["Queso crema Philadelphia", "Base de galleta graham artesanal", "Frutos rojos silvestres", "Miel natural"],
    prep_time: "8-12 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 315,
    rating: 4.9,
  },
  {
    id: "dp-2",
    restaurant_id: 13,
    restaurant_name: "Dulce Pecado Pastelería",
    name: "Brownie Melcochudo con Helado",
    desc: "Brownie tibio con centro húmedo de chocolate 70% cacao acompañado de helado de vainilla",
    price: 12500,
    img: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=75",
    category: "postres",
    dishCategory: "postres",
    ingredients: ["Chocolate fino de aroma 70%", "Nueces tostadas", "Mantequilla fresca", "Helado de vainilla en rama"],
    prep_time: "10-15 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 240,
    rating: 4.9,
  },
  {
    id: "li-1",
    restaurant_id: 14,
    restaurant_name: "Licor Express 24/7",
    name: "Vino Tinto Malbec Reserva 750ml",
    desc: "Botella de vino tinto argentino cuerpo medio con aromas a ciruela y toque de roble",
    price: 39000,
    original_price: 45000,
    discount: "Promo",
    img: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&w=800&q=75",
    category: "licores",
    dishCategory: "licores",
    ingredients: ["Uva Malbec 100%", "Crianza 8 meses en barrica", "Graduación 13.5%"],
    prep_time: "5-10 min",
    is_trending: false,
    is_bestseller: true,
    likes_count: 142,
    rating: 4.8,
  },
  {
    id: "li-2",
    restaurant_id: 14,
    restaurant_name: "Licor Express 24/7",
    name: "Six Pack Corona Extra 355ml",
    desc: "6 cervezas Corona Extra heladas en botella de vidrio con limones frescos de cortesía",
    price: 28000,
    img: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=800&q=75",
    category: "licores",
    dishCategory: "licores",
    ingredients: ["6 botellas cerveza rubia Corona 355ml", "Limones frescos cortados"],
    prep_time: "5-10 min",
    is_trending: true,
    is_bestseller: false,
    likes_count: 180,
    rating: 4.7,
  },
  {
    id: "des-1",
    restaurant_id: 4,
    restaurant_name: "Arepas & Café",
    name: "Desayuno Campesino Completo",
    desc: "Huevos al gusto, arepa con queso, chocolate caliente espumoso y queso campesino fresco",
    price: 16500,
    original_price: 19500,
    discount: "15% OFF",
    img: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=800&q=75",
    category: "desayunos",
    dishCategory: "desayunos",
    ingredients: ["2 huevos campesinos frescos", "Arepa con mantequilla y sal", "Chocolate artesanal caliente", "Porción de queso campesino"],
    prep_time: "15-20 min",
    is_trending: true,
    is_bestseller: true,
    likes_count: 228,
    rating: 4.9,
  },
];

const DEFAULT_ORIGIN: [number, number] = [-74.0654, 4.6486]; // Parque 93

// Función auxiliar para generar puntos cercanos y rutas realistas según la posición del usuario
const getNearbyLocations = (center: [number, number]) => {
  const [lng, lat] = center;
  
  // Conductor de viaje (a ~700m al noreste)
  const driverCoords: [number, number] = [lng + 0.0075, lat + 0.0078];
  
  // Restaurante de comida (a ~800m al este)
  const restaurantCoords: [number, number] = [lng + 0.0092, lat + 0.0062];
  
  // Domiciliario en moto (a mitad de camino entre el restaurante y el usuario)
  const courierCoords: [number, number] = [lng + 0.0048, lat + 0.0035];

  // Rutas iniciales vacías para esperar la geometría vial real de OSRM sin trazar líneas rectas
  const driverRoute: [number, number][] = [];
  const foodRoute: [number, number][] = [];

  return { driverCoords, restaurantCoords, courierCoords, driverRoute, foodRoute };
};

function CustomerView() {
  const { user, profile, signOut, updateProfile } = useAuth();
  const [mode, setMode] = useState<Mode>("ride");
  const [passengers, setPassengers] = useState<"1" | "2" | "more">("1");
  const [rideVehicle, setRideVehicle] = useState<"moto" | "carro">("moto");
  const [isSelectingPax, setIsSelectingPax] = useState<boolean>(false);
  const paxSelectorRef = useRef<HTMLDivElement>(null);

  // Cerrar el selector de pasajeros al tocar afuera (Click Outside)
  useEffect(() => {
    if (!isSelectingPax) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      if (
        paxSelectorRef.current &&
        !paxSelectorRef.current.contains(event.target as Node)
      ) {
        setIsSelectingPax(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
    };
  }, [isSelectingPax]);
  const [selectedFoodType, setSelectedFoodType] = useState<string>("todas");
  const [merchants, setMerchants] = useState<Merchant[]>(MERCHANTS);
  const [dishes, setDishes] = useState<Dish[]>(INITIAL_DISHES);
  const [likedDishes, setLikedDishes] = useState<{ [id: string]: boolean }>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("traigo_liked_dishes");
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    }
    return {};
  });
  
  // Modo oscuro / modo claro
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("traigo_theme") === "dark";
    }
    return false;
  });

  useEffect(() => {
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("traigo_theme", "dark");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#0f172a");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("traigo_theme", "light");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#ffffff");
    }
  }, [isDarkMode]);

  // Ubicación del usuario: null por defecto (ninguna ubicación premarcada sin autorización del usuario)
  // Si el usuario la acepta, queda guardada permanentemente en localStorage
  const [userCoords, setUserCoords] = useState<[number, number] | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("traigo_accepted_coords");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === "number") {
            return [parsed[0], parsed[1]];
          }
        } catch {}
      }
    }
    return null;
  });

  // Carrito detallado: itemId -> cantidad
  const [cartItems, setCartItems] = useState<{ [itemId: string]: number }>({});

  const [confirmState, setConfirmState] = useState<"idle" | "loading" | "done">("idle");
  const [activeRideOrder, setActiveRideOrder] = useState<Order | null>(null);
  const [locateState, setLocateState] = useState<"idle" | "loading" | "success">("idle");
  const [foodSearch, setFoodSearch] = useState<string>("");

  // Instancias de búsqueda difusa inteligente (Fuzzy search) con Fuse.js
  const dishFuse = useMemo(() => {
    return new Fuse(dishes, {
      keys: [
        { name: "name", weight: 0.5 },
        { name: "restaurant_name", weight: 0.25 },
        { name: "desc", weight: 0.15 },
        { name: "category", weight: 0.1 },
      ],
      threshold: 0.4, // Permite errores de tipeo y coincidencias fonéticas/parciales
      distance: 100,
      minMatchCharLength: 2,
      ignoreLocation: true,
    });
  }, [dishes]);

  const merchantFuse = useMemo(() => {
    return new Fuse(merchants, {
      keys: [
        { name: "name", weight: 0.6 },
        { name: "kind", weight: 0.3 },
        { name: "promo", weight: 0.1 },
      ],
      threshold: 0.4,
      ignoreLocation: true,
    });
  }, [merchants]);

  // Platos filtrados mediante Fuse.js y categoría seleccionada
  const searchedDishes = useMemo(() => {
    const query = foodSearch.trim();
    if (!query) {
      if (selectedFoodType === "todas") return dishes;
      return dishes.filter((d) => d.category === selectedFoodType);
    }
    const results = dishFuse.search(query).map((res) => res.item);
    if (selectedFoodType === "todas") return results;
    return results.filter((d) => d.category === selectedFoodType);
  }, [foodSearch, selectedFoodType, dishes, dishFuse]);

  // Tiendas/Restaurantes coincidentes por Fuse.js
  const searchedMerchants = useMemo(() => {
    const query = foodSearch.trim();
    if (!query) return [];
    return merchantFuse.search(query).map((res) => res.item);
  }, [foodSearch, merchantFuse]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [activeDrawerView, setActiveDrawerView] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [userPoints, setUserPoints] = useState<number>(1450);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  // Estados de edición de perfil (Configuración)
  const [profileName, setProfileName] = useState<string>(profile?.full_name || "");
  const [profilePhone, setProfilePhone] = useState<string>(profile?.phone || "");
  const [profileAvatar, setProfileAvatar] = useState<string>(profile?.avatar_url || "");
  const [savingProfile, setSavingProfile] = useState<boolean>(false);

  // Historial de viajes y pedidos desde Supabase
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  // Sincronizar campos de perfil cuando se carga o actualiza
  useEffect(() => {
    if (profile) {
      setProfileName(profile.full_name || "");
      setProfilePhone(profile.phone || "");
      setProfileAvatar(profile.avatar_url || "");
    }
  }, [profile]);

  // Cargar restaurantes y productos 100% directamente desde la base de datos Supabase
  useEffect(() => {
    let isMounted = true;
    const fetchDbData = async () => {
      try {
        // 1. Cargar Restaurantes desde Supabase
        const { data: dbRestaurants, error: restErr } = await supabase.from("restaurants").select("*");
        if (!restErr && dbRestaurants && dbRestaurants.length > 0 && isMounted) {
          const cleanRestaurants: Merchant[] = dbRestaurants.map((r: any) => ({
            id: r.id,
            cat: r.category === "tiendas" ? "tiendas" : "comida",
            foodCategory: r.category === "gourmet" ? "gourmet" : "comida_rapida",
            name: r.name,
            kind: r.kind || "Restaurante Aliado",
            rating: Number(r.rating) || 4.8,
            time: r.delivery_time || "25-35",
            fee: Number(r.delivery_fee) || 0,
            price: Number(r.min_price) || 15000,
            img: (r.image_url || "").replace(/[\r\n\s]+/g, ""),
            promo: r.promo_text || undefined,
            menu: [],
          }));
          setMerchants(cleanRestaurants);
        }

        // 2. Cargar Platos / Comidas desde Supabase
        const { data: dbProducts, error: prodErr } = await supabase.from("products").select("*");
        if (!prodErr && dbProducts && dbProducts.length > 0 && isMounted) {
          const mapped: Dish[] = dbProducts.map((p: any) => ({
            id: p.id,
            restaurant_id: p.restaurant_id || 1,
            restaurant_name: p.restaurant_name || "Restaurante Aliado",
            name: p.name,
            desc: p.description,
            price: Number(p.price),
            img: (p.image_url || "").replace(/[\r\n\s]+/g, ""),
            category: p.category,
            ingredients: Array.isArray(p.ingredients) ? p.ingredients : (typeof p.ingredients === "string" ? p.ingredients.split(",").map((s: string) => s.trim()) : undefined),
            prep_time: p.prep_time || p.preparation_time || undefined,
            is_trending: p.is_trending,
            is_bestseller: p.is_bestseller,
            likes_count: p.likes_count || 0,
          }));
          setDishes(mapped);
        }
      } catch (err) {
        console.warn("Aviso al consultar Supabase:", err);
      }
    };
    fetchDbData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Cargar viajes y pedidos de Supabase al abrir el drawer
  const fetchOrders = async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("client_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!error && data) {
        const normalized = data.map((o: any) => ({
          ...o,
          origin_name: o.origin_name || o.pickup_address,
          destination_name: o.destination_name || o.dropoff_address,
          delivery_address: o.delivery_address || o.dropoff_address,
          items: o.items || o.description,
        }));
        setUserOrders(normalized as unknown as Order[]);
      }
    } catch (err) {
      console.warn("Aviso fetch orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (drawerOpen && (activeDrawerView === "Mis viajes" || activeDrawerView === "Mis pedidos")) {
      fetchOrders();
    }
  }, [drawerOpen, activeDrawerView]);

  // Pedido pendiente de domicilio: DESHABILITADO por petición del usuario ("domicilio en camino quítalo")
  const [pendingFoodOrder] = useState<PendingOrder | null>(null);

  // Pedido activo de domicilio: limpio por defecto para no mostrar pedidos simulados ni cacheados
  const [activeFoodOrder, setActiveFoodOrder] = useState<ActiveFoodOrder | null>(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("traigo_active_food_order");
      } catch {}
    }
    return null;
  });

  const handleDismissFoodOrder = () => {
    setActiveFoodOrder(null);
    try {
      localStorage.removeItem("traigo_active_food_order");
    } catch {}
    if (mapInstance.current) {
      toggleFoodRouteLine(mapInstance.current, false);
      toggleFoodMarkers(mapInstance.current, false);
      const activeCoords = userCoordsRef.current || userCoords;
      if (activeCoords && mode === "ride") {
        mapInstance.current.flyTo({ center: activeCoords, zoom: 15.5, duration: 800 });
      }
    }
    showToast("Seguimiento de domicilio cerrado");
  };

  // Contador en vivo del tiempo transcurrido del pedido de comida
  const [orderElapsedSeconds, setOrderElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!activeFoodOrder) {
      setOrderElapsedSeconds(0);
      return;
    }
    const start = activeFoodOrder.startTime || Date.now();
    const update = () => {
      setOrderElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [activeFoodOrder]);

  const formatElapsedTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };


  // Subvistas en Domicilios: catálogo de restaurante seleccionado o vista de carrito
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);
  const [isRestaurantDetailOpen, setIsRestaurantDetailOpen] = useState<boolean>(false);
  const [viewingCart, setViewingCart] = useState<boolean>(false);
  const [viewingDish, setViewingDish] = useState<Dish | null>(null);
  const [dishImageIndex, setDishImageIndex] = useState<number>(0);
  const dishCarouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDishImageIndex(0);
    if (dishCarouselRef.current) {
      dishCarouselRef.current.scrollLeft = 0;
    }
  }, [viewingDish?.id]);

  // Modal de mensajes y llamadas con cada conductor (estilo motocarro)
  const [messagesModalOpen, setMessagesModalOpen] = useState<boolean>(false);
  const [customerMessagesBadgeCount] = useState<number>(1);

  // Modal de chat en pantalla completa con el conductor o domiciliario
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatTitle] = useState<string>("Juan Pablo Pérez");
  const [chatSubtitle] = useState<string>("Chevrolet Onix · UER 482");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: "1", sender: "driver", text: "¡Hola! Ya voy en camino con tu servicio.", time: "Hace 2 min" },
    { id: "2", sender: "driver", text: "Estoy doblando cerca, llego en unos minutos.", time: "Hace 1 min" },
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollCustomerChatToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  };

  // Estado del Bottom Sheet y arrastre fluido con framer-motion y Snap Points reales
  const [snap, setSnap] = useState<SheetSnap>("mid");
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sheetY = useMotionValue(0);

  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<Map | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const driverMarkerRef = useRef<Marker | null>(null);
  const foodCourierMarkerRef = useRef<Marker | null>(null);
  const restaurantMarkerRef = useRef<Marker | null>(null);
  const userCoordsRef = useRef<[number, number] | null>(userCoords);

  useEffect(() => {
    userCoordsRef.current = userCoords;
  }, [userCoords]);

  // Si no hay ubicación guardada pero el dispositivo tiene GPS disponible, detectarla automáticamente
  useEffect(() => {
    if (!userCoords && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (!isNaN(latitude) && !isNaN(longitude)) {
            const coords: [number, number] = [longitude, latitude];
            userCoordsRef.current = coords;
            setUserCoords(coords);
            localStorage.setItem("traigo_accepted_coords", JSON.stringify(coords));
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, []);

  // Enfocar directamente la cámara del mapa en el punto del usuario cuando las coordenadas estén listas
  useEffect(() => {
    if (userCoords && mapInstance.current) {
      renderUserMarker(mapInstance.current, confirmState === "loading", userCoords);
      updateMapRoutes(mapInstance.current, userCoords);
      mapInstance.current.flyTo({
        center: userCoords,
        zoom: 15.5,
        duration: 900,
        essential: true,
      });
    }
  }, [userCoords]);

  // Obtener producto por ID (desde dishes o menús)
  const getDishById = (id: string) => {
    const found = dishes.find((d) => d.id === id);
    if (found) return found;
    for (const m of merchants) {
      const item = m.menu.find((x) => x.id === id);
      if (item) {
        return {
          id: item.id,
          restaurant_id: m.id,
          restaurant_name: m.name,
          name: item.name,
          desc: item.desc,
          price: item.price,
          img: item.img,
          category: "comida_rapida" as const,
          likes_count: 50,
        };
      }
    }
    return null;
  };

  const cartCount = Object.values(cartItems).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cartItems).reduce((sum, [itemId, qty]) => {
    const item = getDishById(itemId);
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const addToCart = (dishId: string, _dishName?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCartItems((prev) => ({
      ...prev,
      [dishId]: (prev[dishId] || 0) + 1,
    }));
    // Silencioso por petición del usuario: sin toast ni modal al agregar producto
  };

  const removeFromCart = (dishId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCartItems((prev) => {
      const next = { ...prev };
      if (next[dishId] > 1) {
        next[dishId] -= 1;
      } else {
        delete next[dishId];
      }
      return next;
    });
  };

  const removeEntireItemFromCart = (dishId: string) => {
    setCartItems((prev) => {
      const next = { ...prev };
      delete next[dishId];
      return next;
    });
  };

  const handleToggleLike = async (dishId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isLiked = !!likedDishes[dishId];
    setLikedDishes((prev) => {
      const updated = { ...prev, [dishId]: !isLiked };
      try {
        localStorage.setItem("traigo_liked_dishes", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setDishes((prev) =>
      prev.map((d) => {
        if (d.id === dishId) {
          const newLikes = isLiked ? Math.max(0, d.likes_count - 1) : d.likes_count + 1;
          return { ...d, likes_count: newLikes };
        }
        return d;
      })
    );
    // Silencioso por petición del usuario: sin toast ni modal al marcar favorito
  };

  // Soporte directo por WhatsApp
  const handleOpenWhatsApp = () => {
    const phone = "573001234567";
    const text = encodeURIComponent(
      `¡Hola Soporte Traigo! Mi nombre es ${profile?.full_name || "Cliente"} y necesito asistencia con mi cuenta.`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
  };

  // Guardar cambios en el perfil (Configuración)
  const handleSaveProfile = async () => {
    if (!profileName.trim()) {
      showToast("El nombre no puede estar vacío");
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await updateProfile({
        full_name: profileName.trim(),
        phone: profilePhone.trim(),
        avatar_url: profileAvatar.trim(),
      });
      if (error) {
        showToast("Error al guardar: " + error);
      } else {
        showToast("✅ Perfil actualizado correctamente");
      }
    } catch (err: any) {
      showToast("Error: " + err.message);
    } finally {
      setSavingProfile(false);
    }
  };


  // Subir foto de perfil desde el dispositivo (galeria / camara) y recorte circular estilo WhatsApp
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string>("");
  const [cropZoom, setCropZoom] = useState<number>(1);
  const [cropOffset, setCropOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [cropNatural, setCropNatural] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const cropDragRef = useRef<{ startX: number; startY: number; startOx: number; startOy: number; active: boolean }>({
    startX: 0,
    startY: 0,
    startOx: 0,
    startOy: 0,
    active: false,
  });

  const CROP_BOX_SIZE = 280;
  const cropBaseScale =
    cropNatural.width && cropNatural.height
      ? Math.max(CROP_BOX_SIZE / cropNatural.width, CROP_BOX_SIZE / cropNatural.height)
      : 1;
  const cropDispW = cropNatural.width * cropBaseScale * cropZoom;
  const cropDispH = cropNatural.height * cropBaseScale * cropZoom;
  const cropMaxOffsetX = Math.max(0, (cropDispW - CROP_BOX_SIZE) / 2);
  const cropMaxOffsetY = Math.max(0, (cropDispH - CROP_BOX_SIZE) / 2);
  const cropClampedX = Math.max(-cropMaxOffsetX, Math.min(cropMaxOffsetX, cropOffset.x));
  const cropClampedY = Math.max(-cropMaxOffsetY, Math.min(cropMaxOffsetY, cropOffset.y));

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Selecciona un archivo de imagen valido");
      return;
    }
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const src = readerEvent.target?.result as string;
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        setCropImageSrc(src);
        setCropNatural({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
        setCropZoom(1);
        setCropOffset({ x: 0, y: 0 });
        setCropModalOpen(true);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    cropDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOx: cropClampedX,
      startOy: cropClampedY,
      active: true,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropDragRef.current.active) return;
    const dx = e.clientX - cropDragRef.current.startX;
    const dy = e.clientY - cropDragRef.current.startY;
    const rawX = cropDragRef.current.startOx + dx;
    const rawY = cropDragRef.current.startOy + dy;
    setCropOffset({
      x: Math.max(-cropMaxOffsetX, Math.min(cropMaxOffsetX, rawX)),
      y: Math.max(-cropMaxOffsetY, Math.min(cropMaxOffsetY, rawY)),
    });
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cropDragRef.current.active) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      cropDragRef.current.active = false;
    }
  };

  const applyCroppedAvatar = () => {
    if (!cropImageSrc || !cropNatural.width || !cropNatural.height) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const OUTPUT_SIZE = 360;
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const scaleRatio = cropNatural.width / (cropDispW || 1);
      const sx = (cropDispW / 2 - CROP_BOX_SIZE / 2 - cropClampedX) * scaleRatio;
      const sy = (cropDispH / 2 - CROP_BOX_SIZE / 2 - cropClampedY) * scaleRatio;
      const sw = CROP_BOX_SIZE * scaleRatio;
      const sh = CROP_BOX_SIZE * scaleRatio;

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      setProfileAvatar(dataUrl);
      setCropModalOpen(false);
      showToast("Foto ajustada. Recuerda pulsar 'Guardar Cambios'");
    };
    img.src = cropImageSrc;
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText(null);
    }, 2800);
  };

  // Estados y manejadores de Permisos de la Aplicación (Cliente)
  const [clientSoundPerm, setClientSoundPerm] = useState<boolean>(true);
  const [clientLocationPerm, setClientLocationPerm] = useState<boolean>(true);
  const [clientPushPerm, setClientPushPerm] = useState<boolean>(true);
  const [clientCameraPerm, setClientCameraPerm] = useState<boolean>(true);
  const [clientMicPerm, setClientMicPerm] = useState<boolean>(false);

  const requestClientLocationPerm = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const res = await Geolocation.requestPermissions();
        if (res.location === "granted") {
          setClientLocationPerm(true);
          showToast("✅ Permiso de GPS concedido por el teléfono");
          return;
        }
      } catch (e) {
        console.warn("GPS nativo:", e);
      }
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setClientLocationPerm(true);
          showToast("✅ Permiso de GPS concedido");
        },
        () => {
          setClientLocationPerm(false);
          showToast("⚠️ Activa el GPS en los ajustes de tu teléfono");
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  const requestClientPushPerm = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await AlertService.initHighPriorityChannel();
        const res = await LocalNotifications.requestPermissions();
        if (res.display === "granted") {
          setClientPushPerm(true);
          showToast("✅ Notificaciones activas en el teléfono");
          return;
        }
      } catch (e) {
        console.warn("Notificaciones nativas:", e);
      }
    }
    if ("Notification" in window) {
      try {
        const res = await Notification.requestPermission();
        if (res === "granted") {
          setClientPushPerm(true);
          showToast("✅ Permiso de notificaciones concedido");
        } else {
          setClientPushPerm(false);
          showToast("⚠️ Notificaciones bloqueadas");
        }
      } catch {
        setClientPushPerm(true);
      }
    }
  };

  const requestClientCameraPerm = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        setClientCameraPerm(true);
        showToast("✅ Permiso de cámara concedido por el teléfono");
      } else {
        setClientCameraPerm(true);
        showToast("✅ Permiso de cámara activado");
      }
    } catch (e) {
      if (Capacitor.isNativePlatform()) {
        setClientCameraPerm(true);
        showToast("✅ Permiso de cámara activado en la aplicación");
      } else {
        setClientCameraPerm(false);
        showToast("⚠️ El navegador bloqueó la cámara");
      }
    }
  };

  const requestClientMicPerm = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setClientMicPerm(true);
        showToast("✅ Permiso de micrófono concedido por el teléfono");
      } else {
        setClientMicPerm(true);
        showToast("✅ Permiso de micrófono activado");
      }
    } catch (e) {
      if (Capacitor.isNativePlatform()) {
        setClientMicPerm(true);
        showToast("✅ Permiso de micrófono activado en la aplicación");
      } else {
        setClientMicPerm(false);
        showToast("⚠️ El navegador bloqueó el micrófono");
      }
    }
  };

  // Puntos de snap en píxeles (translateY desde la posición inferior)
  // full: 0 (completamente visible) | mid: intermedio | peek: contraído
  const getSnaps = (currentMode: Mode, status: typeof confirmState, pendingOrder: PendingOrder | null) => {
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const maxH = Math.round(vh * 0.85);

    if (currentMode === "ride") {
      // En modo ride la altura es compacta y adaptativa al contenido (sin espacio vacío abajo)
      return {
        full: 0,
        mid: 0,
        peek: status === "done" ? 110 : 80,
      };
    } else {
      // En modo comida el catálogo se expande hasta el 85vh
      const peekY = pendingOrder ? Math.max(0, maxH - 270) : Math.max(0, maxH - 160);
      const midY = Math.round(maxH * 0.40);
      return {
        full: 0,
        mid: midY,
        peek: Math.max(midY, peekY),
      };
    }
  };

  // Posicionar el Bottom Sheet con animación de resorte usando framer-motion
  const setSheetSnap = (targetSnap: SheetSnap, withAnimation = true, overrideMode?: Mode) => {
    setSnap(targetSnap);
    const currentMode = overrideMode ?? mode;
    const snaps = getSnaps(currentMode, confirmState, pendingFoodOrder);
    const targetY = snaps[targetSnap] ?? snaps.mid;

    if (withAnimation) {
      animate(sheetY, targetY, {
        type: "spring",
        damping: 32,
        stiffness: 300,
        mass: 0.8,
      });
    } else {
      sheetY.set(targetY);
    }

    if (sheetRef.current) {
      sheetRef.current.classList.toggle("is-full", targetSnap === "full");
    }
  };

  // Cálculo de snapPoints al terminar el arrastre usando posición y velocidad (inercia)
  const handleDragEnd = (_: any, info: PanInfo) => {
    const snaps = getSnaps(mode, confirmState, pendingFoodOrder);
    const curY = sheetY.get();
    const vy = info.velocity.y; // Velocidad del gesto en px/s

    const projectedY = curY + vy * 0.16;

    let targetSnap: SheetSnap = "mid";

    if (mode === "ride") {
      targetSnap = curY > 50 || vy > 300 ? "peek" : "mid";
    } else {
      if (vy < -400) {
        targetSnap = curY > snaps.mid + 30 ? "mid" : "full";
      } else if (vy > 400) {
        targetSnap = curY < snaps.mid - 30 ? "mid" : "peek";
      } else {
        const candidates: SheetSnap[] = ["full", "mid", "peek"];
        targetSnap = candidates.reduce((prev, curr) => {
          const prevDiff = Math.abs(snaps[prev] - projectedY);
          const currDiff = Math.abs(snaps[curr] - projectedY);
          return currDiff < prevDiff ? curr : prev;
        }, "mid" as SheetSnap);
      }
    }

    setSheetSnap(targetSnap, true);
  };

  // Sincronizar posición del sheet al cambiar modo, estado de confirmación o resize
  useEffect(() => {
    setSheetSnap(snap, false);
    const onResize = () => setSheetSnap(snap, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode, confirmState, pendingFoodOrder]);

  // Auto-scroll del chat al nuevo mensaje sin bloquear el scroll hacia arriba
  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => {
        scrollCustomerChatToBottom(false);
      }, 40);
    }
  }, [chatOpen]);

  // Actualizar fuentes de rutas en el mapa cuando cambie la posición del usuario
  const updateMapRoutes = async (map: Map, coords: [number, number]) => {
    const nearby = getNearbyLocations(coords);
    console.log(`[Customer Map] Actualizando rutas viales para usuario en: [${coords}]`);

    await Promise.all([
      // Obtener ruta vial real para el viaje (conductor -> usuario)
      getStreetRoute(nearby.driverCoords, coords).then((streetCoords) => {
        const routeSource = map.getSource("route") as any;
        if (routeSource) {
          if (streetCoords && streetCoords.length > 2) {
            routeSource.setData({
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: streetCoords,
              },
            });
          } else {
            // Limpiar si no hay coordenadas de calle reales para no pintar líneas rectas
            routeSource.setData({
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: [],
              },
            });
          }
        }
      }),

      // Obtener ruta vial real para domicilios (restaurante -> usuario)
      getStreetRoute(nearby.restaurantCoords, coords).then((foodStreetCoords) => {
        const foodRouteSource = map.getSource("food-route") as any;
        if (foodRouteSource) {
          if (foodStreetCoords && foodStreetCoords.length > 2) {
            foodRouteSource.setData({
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: foodStreetCoords,
              },
            });
          } else {
            foodRouteSource.setData({
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: [],
              },
            });
          }
        }
      }),
    ]);
  };

  // Inicialización del Mapa (Carto Voyager en modo claro / Carto Dark Matter en modo oscuro)
  useEffect(() => {
    if (!mapContainer.current) return;
    if (mapInstance.current) {
      mapInstance.current.resize();
      return;
    }

    const map = new Map({
      container: mapContainer.current,
      style: isDarkMode
        ? "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
        : "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
      center: userCoords || DEFAULT_ORIGIN,
      zoom: userCoords ? 14.5 : 13.5,
      attributionControl: false,
      pitchWithRotate: false,
    });

    map.on("load", () => {
      // Ocultar capas de lugares y puntos de interés (solo carreteras limpias)
      const layers = map.getStyle().layers || [];
      layers.forEach((l) => {
        if (l.id.startsWith("place_") || l.id.startsWith("poi_")) {
          try {
            map.setLayoutProperty(l.id, "visibility", "none");
          } catch {
            // Capas protegidas
          }
        }
      });

      const effectiveCoords = userCoords || DEFAULT_ORIGIN;
      const nearby = getNearbyLocations(effectiveCoords);

      // 1. Capa de ruta de viajes
      map.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: nearby.driverRoute,
          },
        },
      });

      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": isDarkMode ? "#020617" : "#ffffff", "line-width": 8 },
      });

      map.addLayer({
        id: "route",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": isDarkMode ? "#10b981" : "#0f172a", "line-width": 4.5 },
      });

      // 2. Capa de ruta del domicilio en camino
      map.addSource("food-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: nearby.foodRoute,
          },
        },
      });

      map.addLayer({
        id: "food-route-casing",
        type: "line",
        source: "food-route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": "#ffffff", "line-width": 8 },
      });

      map.addLayer({
        id: "food-route",
        type: "line",
        source: "food-route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": "#10b981", "line-width": 4.5 },
      });

      // Si el usuario ya tiene ubicación, dibujarlo y enfocar el mapa inmediatamente en sus coordenadas
      const currentCoords = userCoordsRef.current || userCoords;
      if (currentCoords) {
        renderUserMarker(map, false, currentCoords);
        map.jumpTo({ center: currentCoords, zoom: 15.5 });
      }

      // Cargar geometrías viales reales sin cruzar manzanas
      updateMapRoutes(map, effectiveCoords);

      // Sincronizar capas según estado inicial
      updateMapForMode(map, mode, confirmState, pendingFoodOrder, currentCoords);
    });

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // Actualizar marcador de usuario (solo se dibuja si el usuario aceptó su ubicación)
  const renderUserMarker = (map: Map, isSearching: boolean, coords: [number, number] | null = userCoords) => {
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (!coords) return; // ¡NO RENDERIZAR MARCADOR SI NO HAY UBICACIÓN ACEPTADA!

    const uEl = document.createElement("div");
    uEl.className = "relative flex items-center justify-center cursor-pointer";

    if (isSearching) {
      uEl.innerHTML = `
        <div class="absolute h-64 w-64 rounded-full border-2 border-brand-500/60 bg-brand-500/10 radar-circle pointer-events-none"></div>
        <div class="absolute h-64 w-64 rounded-full border-2 border-brand-500/40 bg-brand-500/10 radar-circle-delay pointer-events-none"></div>
        <div class="relative h-6 w-6 rounded-full bg-brand-500 border-[3.5px] border-white shadow-float pulse-ring z-10"></div>
      `;
    } else {
      uEl.innerHTML = `
        <div class="h-5 w-5 rounded-full bg-brand-500 border-[3px] border-white shadow-float pulse-ring"></div>
      `;
    }

    userMarkerRef.current = new Marker({ element: uEl }).setLngLat(coords).addTo(map);
  };

  // Crear o quitar el marcador del auto del conductor
  const toggleDriverMarker = (map: Map, show: boolean, coords: [number, number] = userCoords || DEFAULT_ORIGIN) => {
    if (driverMarkerRef.current) {
      driverMarkerRef.current.remove();
      driverMarkerRef.current = null;
    }

    if (show) {
      const nearby = getNearbyLocations(coords);
      const dEl = document.createElement("div");
      dEl.className = "relative flex items-center justify-center select-none cursor-pointer";
      dEl.style.width = "38px";
      dEl.style.height = "38px";
      dEl.innerHTML = `
        <div style="position: relative; width: 38px; height: 38px; border-radius: 50%; background: #0f172a; border: 2px solid #ffffff; box-shadow: 0 4px 14px -1px rgba(15, 23, 42, 0.45), 0 2px 4px -1px rgba(0, 0, 0, 0.1); display: flex; align-items: center; justify-content: center;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.6 5H8.4a2 2 0 0 0-1.9 1.3L5 10l-2-2"/>
            <path d="M7 14h.01"/>
            <path d="M17 14h.01"/>
            <rect width="18" height="8" x="3" y="10" rx="2"/>
            <path d="M5 18v2"/>
            <path d="M19 18v2"/>
          </svg>
          <span style="position: absolute; top: -1px; right: -1px; width: 9px; height: 9px; border-radius: 50%; background: #10b981; border: 1.8px solid #ffffff; box-shadow: 0 0 4px rgba(16, 185, 129, 0.8);"></span>
        </div>
      `;
      driverMarkerRef.current = new Marker({ element: dEl }).setLngLat(nearby.driverCoords).addTo(map);
    }
  };

  // Marcadores de Domicilios: Restaurante y Domiciliario en moto
  const toggleFoodMarkers = (map: Map, show: boolean, coords: [number, number] = userCoords || DEFAULT_ORIGIN) => {
    if (foodCourierMarkerRef.current) {
      foodCourierMarkerRef.current.remove();
      foodCourierMarkerRef.current = null;
    }
    if (restaurantMarkerRef.current) {
      restaurantMarkerRef.current.remove();
      restaurantMarkerRef.current = null;
    }

    if (show) {
      const nearby = getNearbyLocations(coords);

      // Marcador de la Tienda / Restaurante
      const rEl = document.createElement("div");
      rEl.className = "h-9 w-9 rounded-2xl bg-amber-500 border-2 border-white shadow-float grid place-items-center text-white";
      rEl.innerHTML = `
        <svg class="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M18 2h-3a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h3a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3z"/>
          <path d="M6 2H3a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h3a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3z"/>
        </svg>
      `;
      restaurantMarkerRef.current = new Marker({ element: rEl }).setLngLat(nearby.restaurantCoords).addTo(map);

      // Marcador del Domiciliario en moto
      const cEl = document.createElement("div");
      cEl.className = "h-11 w-11 rounded-full bg-brand-500 border-[3px] border-white shadow-float grid place-items-center text-white scale-110";
      cEl.innerHTML = `
        <svg class="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="18.5" cy="17.5" r="3.5"/>
          <circle cx="5.5" cy="17.5" r="3.5"/>
          <circle cx="15" cy="5" r="1"/>
          <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
        </svg>
      `;
      foodCourierMarkerRef.current = new Marker({ element: cEl }).setLngLat(nearby.courierCoords).addTo(map);
    }
  };

  // Trazar o esconder la ruta de viajes
  const toggleRouteLine = (map: Map, show: boolean) => {
    if (map.getLayer("route")) {
      map.setLayoutProperty("route", "visibility", show ? "visible" : "none");
    }
    if (map.getLayer("route-casing")) {
      map.setLayoutProperty("route-casing", "visibility", show ? "visible" : "none");
    }
  };

  // Trazar o esconder la ruta del domicilio
  const toggleFoodRouteLine = (map: Map, show: boolean) => {
    if (map.getLayer("food-route")) {
      map.setLayoutProperty("food-route", "visibility", show ? "visible" : "none");
    }
    if (map.getLayer("food-route-casing")) {
      map.setLayoutProperty("food-route-casing", "visibility", show ? "visible" : "none");
    }
  };

  const updateMapForMode = (
    map: Map,
    currentMode: Mode,
    rideStatus: typeof confirmState,
    pendingOrder: PendingOrder | null,
    coords: [number, number] | null = userCoordsRef.current || userCoords
  ) => {
    const effectiveCoords = coords || DEFAULT_ORIGIN;
    const nearby = getNearbyLocations(effectiveCoords);

    // Solo dibujar marcador de usuario si este ya lo aceptó y existe
    if (coords) {
      renderUserMarker(map, rideStatus === "loading", coords);
    } else if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (currentMode === "ride") {
      if (activeFoodOrder) {
        toggleFoodRouteLine(map, true);
        toggleFoodMarkers(map, true, effectiveCoords);
      } else {
        toggleFoodRouteLine(map, false);
        toggleFoodMarkers(map, false);
      }

      if (rideStatus === "done") {
        toggleRouteLine(map, true);
        toggleDriverMarker(map, true, effectiveCoords);
        map.fitBounds([effectiveCoords, nearby.driverCoords], { padding: { top: 120, bottom: 270, left: 50, right: 50 }, duration: 800 });
      } else if (activeFoodOrder) {
        toggleRouteLine(map, false);
        toggleDriverMarker(map, false);
        map.fitBounds([nearby.restaurantCoords, effectiveCoords], {
          padding: { top: 120, bottom: 290, left: 60, right: 60 },
          duration: 900,
        });
      } else {
        toggleRouteLine(map, false);
        toggleDriverMarker(map, false);
        // Enfocar ÚNICAMENTE si existen coordenadas reales del usuario
        if (coords) {
          map.flyTo({ center: coords, zoom: 15.5, duration: 800, essential: true });
        }
      }
    } else {
      // Modo Domicilios
      toggleRouteLine(map, false);
      toggleDriverMarker(map, false);

      if (pendingOrder || activeFoodOrder) {
        toggleFoodRouteLine(map, true);
        toggleFoodMarkers(map, true, effectiveCoords);
        map.fitBounds([nearby.restaurantCoords, effectiveCoords], {
          padding: { top: 120, bottom: 310, left: 60, right: 60 },
          duration: 900
        });
      } else {
        toggleFoodRouteLine(map, false);
        toggleFoodMarkers(map, false);
        // Enfocar ÚNICAMENTE si existen coordenadas reales del usuario
        if (coords) {
          map.easeTo({ center: coords, zoom: 15.5, duration: 800 });
        }
      }
    }
  };

  // Cambio de modo (Viajes / Domicilios / Carros / Entregas) - Memoizado para rendimiento móvil
  const handleModeChange = useCallback((newMode: Mode) => {
    setMode(newMode);
    setSelectedMerchant(null);
    setIsRestaurantDetailOpen(false);
    setViewingCart(false);
    setSheetSnap("mid", true, newMode);

    const activeCoords = userCoordsRef.current || userCoords;
    if (mapInstance.current) {
      if (activeCoords && newMode === "ride") {
        renderUserMarker(mapInstance.current, confirmState === "loading", activeCoords);
      }
      // Solo ejecutar animaciones de cámara si el modo visible es mapa (ride o food)
      if (newMode === "ride" || newMode === "food") {
        updateMapForMode(mapInstance.current, newMode, confirmState, pendingFoodOrder, activeCoords);
      }
    }
  }, [confirmState, pendingFoodOrder, userCoords, activeFoodOrder]);

  // Callbacks estables para evitar re-renderizados innecesarios de componentes hijos
  const handleBottomNavChange = useCallback((tab: NavTab) => {
    if (tab === "domicilios" || tab === "comida") {
      handleModeChange("food");
    } else if (tab === "carros") {
      handleModeChange("cars");
    } else if (tab === "entregas" || tab === "servicios") {
      handleModeChange("delivery");
    } else {
      setRideVehicle("moto");
      handleModeChange("ride");
    }
  }, [handleModeChange]);

  const handleOpenDrawer = useCallback(() => setDrawerOpen(true), []);
  const handleCloseMessagesModal = useCallback(() => setMessagesModalOpen(false), []);

  // Botón GPS: Obtiene ubicación en tiempo real del teléfono/navegador y enfoca el mapa de inmediato
  const handleRecenter = () => {
    if (locateState === "loading") return;

    if ("geolocation" in navigator) {
      setLocateState("loading");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (isNaN(latitude) || isNaN(longitude)) {
            setLocateState("idle");
            return;
          }

          const coords: [number, number] = [longitude, latitude];

          // Guardar permanentemente en estado y localStorage para futuras sesiones y WebView
          userCoordsRef.current = coords;
          setUserCoords(coords);
          localStorage.setItem("traigo_accepted_coords", JSON.stringify(coords));

          if (mapInstance.current) {
            renderUserMarker(mapInstance.current, confirmState === "loading", coords);
            updateMapRoutes(mapInstance.current, coords);
            updateMapForMode(mapInstance.current, mode, confirmState, pendingFoodOrder, coords);
            mapInstance.current.flyTo({
              center: coords,
              zoom: 16,
              duration: 900,
              essential: true,
            });
          }

          // Animación de éxito (palomita de ok)
          setLocateState("success");
          setTimeout(() => {
            setLocateState("idle");
          }, 2000);
        },
        (err) => {
          console.warn("Aviso GPS:", err);
          setLocateState("idle");
          showToast("⚠️ Activa los permisos de ubicación en tu teléfono para fijar tu posición");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setLocateState("idle");
      showToast("⚠️ Tu navegador o teléfono no soporta geolocalización");
    }
  };

  // PEDIR VIAJE: Registra la solicitud en Supabase y mantiene el estado de búsqueda 'loading'
  // HASTA que un conductor real acepte el viaje (UPDATE en DB con status='confirmado' y driver_id no nulo)
  const handleConfirmClick = async (selectedPax?: "1" | "2" | "more") => {
    if (confirmState !== "idle") return;

    const chosenPax = selectedPax || passengers;
    if (selectedPax) setPassengers(selectedPax);
    setIsSelectingPax(false);

    const activeCoords = userCoordsRef.current || userCoords;
    if (!activeCoords) {
      showToast("📍 Por favor activa tu ubicación GPS antes de pedir viaje");
      handleRecenter();
      return;
    }

    setConfirmState("loading");

    if (mapInstance.current) {
      renderUserMarker(mapInstance.current, true, activeCoords);
      toggleDriverMarker(mapInstance.current, false);
      toggleRouteLine(mapInstance.current, false);
      mapInstance.current.flyTo({ center: activeCoords, zoom: 15.5, duration: 800, essential: true });
    }

    const rideFare = rideVehicle === "carro"
      ? (chosenPax === "1" ? 14000 : chosenPax === "2" ? 16500 : 20000)
      : (chosenPax === "1" ? 10000 : chosenPax === "2" ? 12500 : 15000);

    if (user) {
      try {
        const { data: newOrder, error } = await supabase
          .from("orders")
          .insert({
            order_type: rideVehicle === "carro" ? "carro" : "motocarro",
            client_id: user.id,
            description: `Viaje en ${rideVehicle === "carro" ? "Carro" : "Moto"} (${chosenPax === "more" ? "+2 personas" : `${chosenPax} persona`})`,
            pickup_address: "Punto de recogida",
            dropoff_address: "Destino solicitado",
            contact_phone: profile?.phone || "300 123 4567",
            status: "solicitado", // ESTRICTAMENTE SOLICITADO
            amount: rideFare,
            payment_method: "efectivo",
            pickup_lng: activeCoords ? activeCoords[0] : null,
            pickup_lat: activeCoords ? activeCoords[1] : null,
          })
          .select("id, client_id, status, amount, order_type, pickup_lng, pickup_lat")
          .single();

        if (!error && newOrder) {
          setActiveRideOrder(newOrder as unknown as Order);
          fetchOrders();
        }
      } catch (err) {
        console.warn("Aviso al crear orden de viaje:", err);
      }
    }
  };

  // Escuchar en tiempo real cuando un conductor acepte el viaje solicitado
  useEffect(() => {
    if (!activeRideOrder?.id) return;

    const channel = supabase
      .channel(`passenger-ride-status-${activeRideOrder.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${activeRideOrder.id}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (updated && updated.status === "confirmado" && updated.driver_id) {
            setConfirmState("done");
            showToast("¡Un mototaxi aceptó tu viaje y está en camino!");
            setUserPoints((p) => p + 150);

            if (mapInstance.current) {
              const map = mapInstance.current;
              const currentActiveCoords = userCoordsRef.current || userCoords;
              if (currentActiveCoords) {
                const driverLat = updated.driver_lat || currentActiveCoords[1] + 0.003;
                const driverLng = updated.driver_lng || currentActiveCoords[0] + 0.003;
                renderUserMarker(map, false, currentActiveCoords);
                toggleDriverMarker(map, true, [driverLng, driverLat]);
                updateMapRoutes(map, currentActiveCoords).finally(() => {
                  toggleRouteLine(map, true);
                });
                map.fitBounds([currentActiveCoords, [driverLng, driverLat]], {
                  padding: { top: 130, bottom: 270, left: 60, right: 60 },
                  duration: 1000,
                });
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeRideOrder?.id]);

  // Cancelar viaje para volver al estado inicial
  const handleCancelRide = async () => {
    if (activeRideOrder?.id) {
      await supabase
        .from("orders")
        .update({ status: "cancelado" })
        .eq("id", activeRideOrder.id);
    }
    setActiveRideOrder(null);
    setConfirmState("idle");
    setIsSelectingPax(false);
    showToast("Viaje cancelado");
    const activeCoords = userCoordsRef.current || userCoords;
    if (mapInstance.current && activeCoords) {
      renderUserMarker(mapInstance.current, false, activeCoords);
      toggleDriverMarker(mapInstance.current, false);
      toggleRouteLine(mapInstance.current, false);
      mapInstance.current.flyTo({ center: activeCoords, zoom: 15, duration: 800, essential: true });
    }
  };

  // Confirmar y pagar pedido de comida en el carrito
  const handleConfirmOrder = async () => {
    if (cartCount === 0) return;

    const itemsSummary = Object.entries(cartItems)
      .map(([id, qty]) => {
        const dish = getDishById(id);
        return `${qty}x ${dish?.name || id}`;
      })
      .join(", ");

    const orderItemsList: ActiveFoodOrderItem[] = Object.entries(cartItems).map(([id, qty]) => {
      const dish = getDishById(id);
      return {
        name: dish?.name || "Plato especial",
        qty,
        img: dish?.img || "",
        price: (dish?.price || 0) * qty,
      };
    });

    const firstDish = getDishById(Object.keys(cartItems)[0]);
    const restName = selectedMerchant?.name || firstDish?.restaurant_name || "Restaurante Aliado Traigo";

    const newOrderObj: ActiveFoodOrder = {
      id: `DOM-${Date.now().toString().slice(-4)}`,
      items: orderItemsList,
      restaurantName: restName,
      total: cartTotal,
      status: "En camino",
      createdAt: "Hace un momento",
      startTime: Date.now(),
    };

    setActiveFoodOrder(newOrderObj);
    try {
      localStorage.setItem("traigo_active_food_order", JSON.stringify(newOrderObj));
    } catch {}

    showToast("🛵 ¡Pedido confirmado! Tu domicilio va en camino");

    if (user) {
      try {
        await supabase.from("orders").insert({
          order_type: "domicilio",
          client_id: user.id,
          description: `Pedido de Comida: ${itemsSummary}`,
          pickup_address: restName,
          dropoff_address: "Cra. 11 #93-07",
          contact_phone: profile?.phone || "300 123 4567",
          status: "solicitado",
          amount: cartTotal,
          payment_method: "efectivo",
        });
        fetchOrders();
      } catch (err: any) {
        console.warn("Aviso al guardar orden:", err?.message);
      }
    }

    const earnedPoints = Math.max(100, Math.round(cartTotal / 100));
    setUserPoints((p) => p + earnedPoints);
    setCartItems({});
    setViewingCart(false);
    setSelectedMerchant(null);
    setIsRestaurantDetailOpen(false);
    setViewingDish(null);
    setRideVehicle("moto");
    setMode("ride");
    setSheetSnap("mid", true, "ride");

    // Enfocar y trazar la ruta del domicilio en el mapa principal
    const currentActiveCoords = userCoordsRef.current || userCoords || DEFAULT_ORIGIN;
    if (mapInstance.current) {
      const map = mapInstance.current;
      const nearby = getNearbyLocations(currentActiveCoords);
      renderUserMarker(map, false, currentActiveCoords);
      toggleRouteLine(map, false);
      toggleDriverMarker(map, false);
      toggleFoodRouteLine(map, true);
      toggleFoodMarkers(map, true, currentActiveCoords);

      updateMapRoutes(map, currentActiveCoords).finally(() => {
        toggleFoodRouteLine(map, true);
      });

      map.fitBounds([nearby.restaurantCoords, currentActiveCoords], {
        padding: { top: 130, bottom: 290, left: 60, right: 60 },
        duration: 1000,
      });
    }
  };

  // Enviar mensaje en el chat (formulario o chips rápidos)
  const handleSendMessage = (e?: React.FormEvent, textToSend?: string) => {
    if (e) e.preventDefault();
    const text = (textToSend || chatInput).trim();
    if (!text) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text,
      time: "Ahora",
    };

    setChatMessages((prev) => [...prev, newMsg]);
    setChatInput("");
    setTimeout(() => {
      scrollCustomerChatToBottom(true);
    }, 40);

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "driver",
          text: "¡Perfecto, te veo ahí! Ya estoy doblando en la esquina.",
          time: "Ahora",
        },
      ]);
      setTimeout(() => {
        scrollCustomerChatToBottom(true);
      }, 40);
    }, 1800);
  };

  return (
    <div className={`relative w-full h-[100dvh] flex justify-center overflow-hidden font-sans select-none transition-colors ${
      isDarkMode ? "bg-[#0f172a] text-slate-100" : "bg-slate-100 text-slate-900"
    }`}>
      
      {/* Marco de teléfono #app */}
      <div id="app" className={`relative w-full max-w-[430px] h-full mx-auto overflow-hidden transition-colors ${
        isDarkMode ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900"
      } md:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_rgba(0,0,0,0.5)]`}>
        
        {/* MAPA DE CARRETERAS */}
        <div ref={mapContainer} id="map" className="absolute inset-0 z-0 w-full h-full" />

        {/* ENCABEZADO FLOTANTE: ISLA DINÁMICA DE ANCHO CONTINUO SIN DOBLE SALTO */}
        <header className="absolute top-0 inset-x-0 z-30 px-3 sm:px-4 pt-[max(env(safe-area-inset-top),14px)] pb-2 pointer-events-none bg-transparent">
          <div className="relative w-full max-w-lg mx-auto bg-transparent">
            {/* BOTÓN DE LAS 3 RAYAS (MENÚ DE USUARIO): POSICIONADO ABSOLUTO A LA IZQUIERDA */}
            {mode === "ride" && (
              <AnimatePresence initial={false}>
                {!drawerOpen && !isSelectingPax && confirmState !== "loading" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{
                      duration: 0.2,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute left-0 top-0 z-10 pointer-events-auto"
                  >
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(true)}
                      aria-label="Abrir menú de usuario"
                      className={`tap w-12 h-12 aspect-square rounded-full border shadow-[0_10px_28px_rgba(15,23,42,0.16)] flex items-center justify-center cursor-pointer active:scale-95 transition-colors ${
                        isDarkMode
                          ? "bg-slate-900 border-slate-800 text-white hover:bg-slate-800"
                          : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      <Menu className="h-5 w-5 stroke-[2.2] shrink-0" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* BOTÓN DE MENSAJES Y LLAMADAS: POSICIONADO ABSOLUTO A LA DERECHA */}
            {mode === "ride" && (
              <AnimatePresence initial={false}>
                {!messagesModalOpen && !isSelectingPax && confirmState !== "loading" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{
                      duration: 0.2,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute right-0 top-0 z-10 pointer-events-auto"
                  >
                    <button
                      type="button"
                      onClick={() => setMessagesModalOpen(true)}
                      aria-label="Mensajes y llamadas"
                      title="Mensajes y llamadas con conductores"
                      className={`tap w-12 h-12 aspect-square rounded-full border shadow-[0_10px_28px_rgba(15,23,42,0.16)] flex items-center justify-center cursor-pointer active:scale-95 transition-colors relative ${
                        isDarkMode
                          ? "bg-slate-900 border-slate-800 text-white hover:bg-slate-800"
                          : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      <MessageCircle className="h-5 w-5 stroke-[2.2] shrink-0 text-slate-800 dark:text-slate-100" />
                      {customerMessagesBadgeCount > 0 && (
                        <span
                          className={`absolute -top-1 -right-1 z-20 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black font-mono flex items-center justify-center leading-none text-white bg-emerald-500 shadow-sm pointer-events-none ring-2 ${
                            isDarkMode ? "ring-slate-900" : "ring-white"
                          }`}
                          aria-label={`${customerMessagesBadgeCount} mensajes no leídos`}
                        >
                          {confirmState === "done" && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 -z-10" />
                          )}
                          {customerMessagesBadgeCount}
                        </span>
                      )}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* CONTENEDOR DE LA ISLA DINÁMICA: RÁPIDO, FLUIDO Y EXPANSION SIMULTÁNEA CON MICRO-DELAY HACIA ABAJO */}
            {mode === "ride" && confirmState !== "done" && (
              <div
                ref={paxSelectorRef}
                className="relative z-20 w-full pointer-events-none flex justify-center"
              >
                <motion.div
                  layout="position"
                  initial={false}
                  animate={{
                    width: isSelectingPax || confirmState === "loading" ? "100%" : "calc(100% - 116px)",
                    borderRadius: isSelectingPax ? 28 : 24,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 440,
                    damping: 34,
                    mass: 0.65,
                  }}
                  style={{
                    willChange: "transform, opacity, width",
                    transform: "translateZ(0)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                  className="pointer-events-auto overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6)] border border-slate-800/80 bg-slate-950 text-white"
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {confirmState === "loading" ? (
                      <motion.div
                        key="loading"
                        layout="position"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-3 select-none whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <svg className="h-4 w-4 animate-spin text-white shrink-0" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
                            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          <span className="text-xs font-black truncate text-white whitespace-nowrap">
                            Buscando {rideVehicle === "carro" ? "carro" : "moto"}…
                          </span>
                          <span className="text-xs font-extrabold text-emerald-400 shrink-0 whitespace-nowrap">
                            · {money(rideVehicle === "carro" ? (passengers === "1" ? 14000 : passengers === "2" ? 16500 : 20000) : (passengers === "1" ? 10000 : passengers === "2" ? 12500 : 15000))}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCancelRide}
                          className="tap p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                          title="Cancelar búsqueda"
                        >
                          <X className="h-3.5 w-3.5 text-white" />
                        </button>
                      </motion.div>
                    ) : isSelectingPax ? (
                      <motion.div
                        key="selecting"
                        initial={{
                          opacity: 0,
                          maxHeight: 48,
                        }}
                        animate={{
                          opacity: 1,
                          maxHeight: 280,
                          transition: {
                            maxHeight: {
                              delay: 0.07,
                              type: "spring",
                              stiffness: 380,
                              damping: 30,
                              mass: 0.65,
                            },
                            opacity: {
                              delay: 0.09,
                              duration: 0.16,
                              ease: [0.16, 1, 0.3, 1],
                            },
                          },
                        }}
                        exit={{
                          opacity: 0,
                          maxHeight: 48,
                          transition: {
                            opacity: { duration: 0.08, ease: "easeIn" },
                            maxHeight: { duration: 0.12, ease: [0.4, 0, 1, 1] },
                          },
                        }}
                        style={{
                          willChange: "opacity, max-height",
                        }}
                        className="w-full p-4 space-y-3.5 select-none overflow-hidden"
                      >
                        {/* Cabecera de selección con botón de cerrar */}
                        <div className="flex items-center justify-between px-1 gap-2">
                          <div className="flex items-center gap-1.5 text-slate-200 min-w-0">
                            <Users className="h-4 w-4 text-emerald-400 shrink-0" />
                            <span className="text-xs sm:text-[13px] font-black tracking-wide text-white truncate">
                              ¿Cuántas personas viajan en {rideVehicle === "carro" ? "carro" : "moto"}?
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsSelectingPax(false)}
                            className="tap p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                            title="Cerrar"
                          >
                            <X className="h-4 w-4 text-white" />
                          </button>
                        </div>

                        {/* Opciones de personas: al hacer clic pide el viaje directamente mostrando el precio */}
                        <div className="grid grid-cols-3 gap-2 sm:gap-2.5 w-full">
                          {[
                            { id: "1" as const, label: "1 persona", price: rideVehicle === "carro" ? 14000 : 10000 },
                            { id: "2" as const, label: "2 personas", price: rideVehicle === "carro" ? 16500 : 12500 },
                            { id: "more" as const, label: "+2 personas", price: rideVehicle === "carro" ? 20000 : 15000 },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleConfirmClick(opt.id)}
                              className="tap group flex flex-col items-center justify-center py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all duration-150 cursor-pointer active:scale-95 shadow-sm"
                            >
                              <span className="text-xs sm:text-[13px] font-black text-white">{opt.label}</span>
                              <span className="text-xs font-black text-emerald-400 mt-0.5 sm:mt-1">
                                {money(opt.price)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="collapsed"
                        layout="position"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.12 } }}
                        exit={{ opacity: 0, transition: { duration: 0.06 } }}
                        style={{
                          willChange: "opacity",
                        }}
                        className="w-full h-12 p-1 flex justify-center items-center whitespace-nowrap select-none"
                      >
                        <button
                          id="btn-confirm"
                          type="button"
                          onClick={() => setIsSelectingPax(true)}
                          className="tap w-full h-full px-4 rounded-full flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 hover:bg-slate-900 active:scale-98 text-white whitespace-nowrap"
                        >
                          {rideVehicle === "carro" ? (
                            <CarFront className="h-4.5 w-4.5 text-white shrink-0" />
                          ) : (
                            <Bike className="h-4.5 w-4.5 text-white shrink-0" />
                          )}
                          <span className="text-[14px] font-black tracking-wide whitespace-nowrap">
                            Pedir {rideVehicle === "carro" ? "Carro" : "Moto"}
                          </span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
          </div>
        </header>

        {/* BOTÓN GPS CON GEOLOCALIZACIÓN DEL NAVEGADOR Y ANIMACIÓN DE CARGA / CHECKMARK */}
        {mode === "ride" && (
          <button
            id="btn-gps"
            onClick={handleRecenter}
            disabled={locateState === "loading"}
            className={`tap absolute right-4 z-20 h-12 w-12 rounded-full shadow-float grid place-items-center transition-all duration-300 active:scale-90 cursor-pointer ${
            locateState === "success"
              ? isDarkMode
                ? "bg-slate-800 text-emerald-400 ring-2 ring-emerald-500/50 border border-emerald-500/40"
                : "bg-white text-emerald-600 ring-2 ring-emerald-400/50 shadow-md"
              : isDarkMode
              ? "bg-slate-800 text-brand-400 border border-slate-700 hover:bg-slate-700"
              : "bg-white text-slate-800 hover:bg-slate-50"
          }`}
          style={{
            bottom: confirmState === "done" && mode === "ride" 
              ? "calc(265px + env(safe-area-inset-bottom, 0px))" 
              : activeFoodOrder && mode === "ride"
              ? "calc(210px + env(safe-area-inset-bottom, 0px))"
              : "calc(92px + env(safe-area-inset-bottom, 0px))"
          }}
          aria-label="Mi ubicación real"
          title={
            locateState === "loading"
              ? "Detectando ubicación..."
              : locateState === "success"
              ? "Ubicación enfocada"
              : "Detectar mi ubicación GPS"
          }
        >
          {locateState === "loading" ? (
            <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
          ) : locateState === "success" ? (
            <Check className="h-5.5 w-5.5 text-emerald-500 stroke-[2.5] animate-in zoom-in-75 duration-200" />
          ) : (
            <LocateFixed className="h-5 w-5 text-brand-500" />
          )}
        </button>
        )}

        {/* TARJETA DE SEGUIMIENTO DE DOMICILIO FLOTANTE (ESPACIADA, CON INFORMACIÓN COMPLETA Y SIN BOTÓN X) */}
        {mode === "ride" && activeFoodOrder && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="fixed inset-x-4 max-w-md mx-auto z-30 pointer-events-auto"
            style={{
              bottom: "calc(98px + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <div
              className={`rounded-2xl border p-3.5 transition-colors shadow-[0_16px_40px_rgba(0,0,0,0.25)] ${
                isDarkMode
                  ? "bg-slate-900 border-slate-700/80 text-white shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
                  : "bg-white border-slate-200/90 text-slate-900 shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
              }`}
            >
              {/* Fila superior: Repartidor, Restaurante, Total y Cronómetro */}
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80"
                      alt="Carlos Ramírez"
                      className="h-10 w-10 rounded-xl object-cover border border-white dark:border-slate-700 shadow-2xs"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-1.5 ring-white dark:ring-slate-900" />
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className={`font-black text-sm leading-none ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                        Carlos Ramírez
                      </p>
                      <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> 4.9
                      </span>
                    </div>
                    <p className={`text-xs font-semibold mt-1 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                      {activeFoodOrder.restaurantName} · <strong className="text-emerald-500 dark:text-emerald-400 font-bold">{money(activeFoodOrder.total)}</strong>
                    </p>
                  </div>
                </div>

                {/* Cronómetro en vivo */}
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-mono text-xs font-black border shrink-0 ${
                    isDarkMode
                      ? "bg-emerald-950/60 border-emerald-500/30 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}
                  title="Tiempo transcurrido desde que se pidió"
                >
                  <Clock className="h-3.5 w-3.5 text-emerald-500 animate-spin" style={{ animationDuration: "8s" }} />
                  <span>{formatElapsedTimer(orderElapsedSeconds)}</span>
                </div>
              </div>

              {/* Fila inferior: Resumen de platos y botones de acción sin botón X */}
              <div className="flex items-center justify-between gap-3 pt-2.5">
                <p className={`text-xs font-medium truncate flex-1 min-w-0 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  {activeFoodOrder.items?.map((i) => `${i.qty}x ${i.name}`).join(', ') || 'Pedido en preparación'}
                </p>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => showToast("Llamando a Carlos Ramírez (Domiciliario)…")}
                    className={`tap h-8 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-colors shadow-2xs ${
                      isDarkMode ? "bg-emerald-500 text-slate-950 font-black" : "bg-slate-900 text-white"
                    }`}
                    title="Llamar al domiciliario"
                  >
                    <Phone className="h-3 w-3" />
                    <span>Llamar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMessagesModalOpen(true)}
                    className={`tap h-8 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-colors ${
                      isDarkMode ? "bg-slate-800 text-slate-200 hover:bg-slate-700" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                    }`}
                    title="Mensajes con el domiciliario"
                  >
                    <MessageSquare className="h-3 w-3" />
                    <span>Mensaje</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* BOTTOM SHEET ADAPTABLE CON FRAMER-MOTION Y SNAP POINTS REALES */}
        {(mode === "food" || (mode === "ride" && confirmState === "done")) && (
          <motion.div
            ref={sheetRef}
            id="sheet"
            style={{
              y: sheetY,
            }}
            className={`absolute inset-x-0 bottom-0 z-20 rounded-t-[2.2rem] shadow-[0_-12px_40px_rgba(15,23,42,.18)] flex flex-col h-auto max-h-[85dvh] will-change-transform select-none overflow-hidden transition-colors ${
              isDarkMode ? "bg-slate-900 text-slate-100 border-t border-slate-800" : "bg-white text-slate-900"
            }`}
          >
          {/* DRAG HANDLE: DENTRO del contenedor principal con flexbox centrado y padding superior */}
          <motion.div
            id="sheet-handle"
            onPan={(_, info) => {
              const current = sheetY.get();
              const snaps = getSnaps(mode, confirmState, pendingFoodOrder);
              const maxY = snaps.peek + 40;
              sheetY.set(Math.max(0, Math.min(maxY, current + info.delta.y)));
            }}
            onPanEnd={handleDragEnd}
            onClick={() => {
              if (mode === "ride") {
                setSheetSnap(snap === "peek" ? "mid" : "peek", true);
              } else {
                if (snap === "full") {
                  setSheetSnap("mid", true);
                } else if (snap === "mid") {
                  setSheetSnap("full", true);
                } else {
                  setSheetSnap("mid", true);
                }
              }
            }}
            className="w-full pt-3 pb-2.5 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
            aria-label="Subir o bajar panel"
          >
            <div className={`h-1.5 w-12 rounded-full active:scale-95 transition-all pointer-events-none ${
              isDarkMode ? "bg-slate-700" : "bg-slate-300"
            }`} />
          </motion.div>

          <div
            id="sheet-body"
            className={`flex-1 no-scrollbar overflow-y-auto max-h-[calc(85dvh-2.8rem)] px-4 ${mode === "ride" ? "pb-4 pt-0" : "pb-24"}`}
          >
            
            {/* ============================================================== */}
            {/* VISTA 1: VIAJES                                                */}
            {/* ============================================================== */}
            {mode === "ride" && (
              <div className="fade-in">

                {/* ESTADO B: CONDUCTOR ACEPTÓ EL VIAJE (EL PANEL SUBE Y MUESTRA SUS DATOS) */}
                {confirmState === "done" && (
                  <div className="fade-in space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
                        </span>
                        <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Conductor en camino
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-brand-600 bg-brand-50 dark:bg-emerald-950/60 dark:text-emerald-400 px-2.5 py-1 rounded-full">
                        Llega en 3 min
                      </span>
                    </div>

                    <div className={`flex items-center gap-3 p-3 rounded-2xl border ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-slate-50 border-slate-100 text-slate-900"
                    }`}>
                      <div className="relative shrink-0">
                        <img
                          src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
                          alt="Juan Pablo Pérez"
                          className="h-13 w-13 rounded-2xl object-cover shadow-sm border border-white dark:border-slate-700"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-sm">
                          <CircleCheck className="h-4 w-4 text-brand-500 fill-white dark:fill-slate-900" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`font-extrabold text-sm truncate ${isDarkMode ? "text-white" : "text-slate-900"}`}>Juan Pablo Pérez</p>
                          <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> 4.9
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-medium truncate mt-0.5">Chevrolet Onix · Blanco</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-black tracking-wider shadow-2xs ${
                            isDarkMode ? "bg-slate-900 border-slate-700 text-white" : "bg-white border-slate-200 text-slate-900"
                          }`}>
                            UER 482
                          </span>
                          <span className="text-[11px] text-slate-400 font-semibold">· {passengers === "more" ? "+2 personas" : `${passengers} pers`}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        onClick={() => showToast("Llamando a Juan Pablo…")}
                        className={`tap flex-1 h-11 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-soft active:scale-95 ${
                          isDarkMode ? "bg-emerald-500 text-slate-950 font-black" : "bg-slate-900 text-white"
                        }`}
                      >
                        <Phone className={`h-3.5 w-3.5 ${isDarkMode ? "text-slate-950" : "text-brand-400"}`} />
                        <span>Llamar</span>
                      </button>
                      <button
                        onClick={() => {
                          setMessagesModalOpen(true);
                        }}
                        className={`tap flex-1 h-11 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-colors ${
                          isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-slate-200" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                        }`}
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                        <span>Mensajes</span>
                      </button>
                      <button
                        onClick={handleCancelRide}
                        className={`tap h-11 px-3.5 rounded-xl font-bold text-xs flex items-center justify-center active:scale-95 transition-colors ${
                          isDarkMode ? "bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400" : "bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500"
                        }`}
                        title="Cancelar viaje"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* ============================================================== */}
            {/* ============================================================== */}
            {/* VISTA 2: DOMICILIOS & RESTAURANTES                              */}
            {/* ============================================================== */}
            {mode === "food" && (
              <div className="fade-in">

                {/* SUBVISTA 2.A: VISTA DE CARRITO DENTRO DEL PANEL */}
                {viewingCart ? (
                  <div className="fade-in space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => setViewingCart(false)}
                        className={`tap flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                          isDarkMode ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <ChevronLeft className="h-4 w-4" /> Volver a comidas
                      </button>
                      <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                        Tu Carrito
                      </h3>
                      <button
                        onClick={() => {
                          setCartItems({});
                          showToast("Carrito vaciado");
                          setViewingCart(false);
                        }}
                        className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer transition-colors"
                        title="Vaciar carrito"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {cartCount === 0 ? (
                      <div className="py-12 text-center text-slate-400 font-medium">
                        <ShoppingBag className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p>Tu carrito está vacío</p>
                        <button
                          onClick={() => setViewingCart(false)}
                          className="mt-3 px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        >
                          Explorar comidas
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-3">
                          {Object.entries(cartItems).map(([dishId, qty]) => {
                            const dish = getDishById(dishId);
                            if (!dish) return null;
                            return (
                              <div
                                key={dishId}
                                className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                                  isDarkMode
                                    ? "bg-slate-800/90 border-slate-700 text-white"
                                    : "bg-slate-50 border-slate-100 text-slate-900"
                                }`}
                              >
                                <img
                                  src={dish.img}
                                  alt={dish.name}
                                  className="h-14 w-14 rounded-xl object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                  <p className="text-xs text-slate-400 truncate">{dish.restaurant_name}</p>
                                  <p className="text-xs font-black text-brand-500 mt-1">{money(dish.price * qty)}</p>
                                </div>
                                <div className={`flex items-center gap-2 rounded-xl px-2 py-1 border shadow-2xs ${
                                  isDarkMode ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"
                                }`}>
                                  <button
                                    onClick={(e) => removeFromCart(dishId, e)}
                                    className="tap text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className={`font-black text-xs min-w-4 text-center ${isDarkMode ? "text-white" : "text-slate-900"}`}>{qty}</span>
                                  <button
                                    onClick={(e) => addToCart(dishId, dish.name, e)}
                                    className="tap text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <button
                                  onClick={() => removeEntireItemFromCart(dishId)}
                                  className="tap p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="Eliminar producto"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Resumen de costos */}
                        <div className={`p-4 rounded-2xl space-y-2 text-xs font-semibold border ${
                          isDarkMode
                            ? "bg-slate-800/80 border-slate-700 text-slate-300"
                            : "bg-slate-50 border-slate-100 text-slate-600"
                        }`}>
                          <div className="flex justify-between">
                            <span>Subtotal productos ({cartCount} {cartCount === 1 ? "ítem" : "ítems"})</span>
                            <span className={`font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{money(cartTotal)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tarifa de entrega</span>
                            <span className="font-bold text-brand-500">Gratis</span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-slate-200/40 text-sm font-extrabold">
                            <span className={isDarkMode ? "text-white" : "text-slate-900"}>Total a pagar</span>
                            <span className="text-brand-500 text-base">{money(cartTotal)}</span>
                          </div>
                        </div>

                        {/* Botón Confirmar y Pagar Pedido (Guarda en Supabase) */}
                        <button
                          onClick={handleConfirmOrder}
                          className="tap w-full h-14 rounded-2xl bg-slate-900 hover:bg-black text-white font-extrabold text-base shadow-float flex items-center justify-center gap-2 active:scale-98 transition-colors cursor-pointer"
                        >
                          <CircleCheck className="h-5 w-5" />
                          <span>Confirmar y Pagar ({money(cartTotal)})</span>
                        </button>
                      </>
                    )}
                  </div>
                ) : selectedMerchant ? (
                  /* SUBVISTA 2.B: CATÁLOGO DE PRODUCTOS DEL RESTAURANTE SELECCIONADO */
                  <div className="fade-in space-y-4">
                    <button
                      onClick={() => setSelectedMerchant(null)}
                      className={`tap flex items-center gap-1.5 text-xs font-bold pb-1 cursor-pointer ${
                        isDarkMode ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <ChevronLeft className="h-4 w-4" /> Volver a todas las comidas
                    </button>

                    {/* Banner restaurante */}
                    <div className="relative rounded-3xl overflow-hidden shadow-soft">
                      <ImageWithSkeleton
                        src={selectedMerchant.img}
                        alt={selectedMerchant.name}
                        className="w-full h-36 object-cover"
                        containerClassName="w-full h-36"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent flex items-end p-4">
                        <div className="text-white">
                          <h2 className="text-xl font-extrabold leading-tight">{selectedMerchant.name}</h2>
                          <div className="flex items-center gap-3 text-xs font-semibold mt-1 text-slate-200">
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {selectedMerchant.rating}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {selectedMerchant.time} min
                            </span>
                            <span>•</span>
                            <span>{selectedMerchant.fee ? money(selectedMerchant.fee) : "Envío gratis"}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <h3 className={`font-extrabold text-base pt-1 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      Platos y Especialidades
                    </h3>

                    {/* Catálogo de platos del restaurante */}
                    <div className="space-y-3">
                      {dishes
                        .filter((d) => d.restaurant_id === selectedMerchant.id)
                        .concat(
                          selectedMerchant.menu
                            .filter((mItem) => !dishes.some((d) => d.id === mItem.id))
                            .map((mItem) => ({
                              id: mItem.id,
                              restaurant_id: selectedMerchant.id,
                              restaurant_name: selectedMerchant.name,
                              name: mItem.name,
                              desc: mItem.desc,
                              price: mItem.price,
                              img: mItem.img,
                              category: "comida_rapida" as const,
                              likes_count: 80,
                            }))
                        )
                        .map((dish) => {
                          const qty = cartItems[dish.id] || 0;
                          const isLiked = !!likedDishes[dish.id];
                          return (
                            <div
                              key={dish.id}
                              onClick={() => setViewingDish(dish)}
                              className={`flex items-center gap-3 p-3.5 rounded-2xl border shadow-soft transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                              }`}
                            >
                              <ImageWithSkeleton
                                src={dish.img}
                                alt={dish.name}
                                className="h-16 w-16 object-cover"
                                containerClassName="h-16 w-16 rounded-xl shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                  <button
                                    onClick={(e) => handleToggleLike(dish.id, e)}
                                    className="tap p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    <Heart className={`h-4 w-4 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                                  </button>
                                </div>
                                <p className="text-xs text-slate-400 line-clamp-2 mt-0.5 leading-snug">{dish.desc}</p>
                                <p className="text-xs font-black text-brand-500 mt-1">{money(dish.price)}</p>
                              </div>

                              <button
                                onClick={(e) => addToCart(dish.id, dish.name, e)}
                                className="relative tap h-10 w-10 rounded-full bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white grid place-items-center shrink-0 shadow-soft cursor-pointer hover:scale-105 transition-transform"
                                title="Agregar al pedido"
                              >
                                <Plus className="h-5 w-5" />
                                {qty > 0 && (
                                  <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150">
                                    {qty}
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  /* SUBVISTA 2.C: HUB DE COMIDAS (FILTROS ARRIBA: TIENDAS Y CATEGORÍAS; COMIDAS EN TENDENCIA Y MÁS PEDIDAS) */
                  <div className="space-y-4 pt-1">

                    {/* TARJETA DE PEDIDO ACTIVO (ARRIBA DEL BUSCADOR Y ARRIBA DE TENDENCIAS) */}
                    {activeFoodOrder && (
                      <div className={`p-4 rounded-3xl border shadow-float transition-all ${
                        isDarkMode
                          ? "bg-slate-900 border-slate-700/80 text-white"
                          : "bg-white border-slate-200/90 text-slate-900"
                      }`}>
                        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2.5">
                            <span className="relative flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-extrabold text-xs tracking-wide uppercase">Pedido en Curso</h4>
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                                  {activeFoodOrder.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
                                {activeFoodOrder.restaurantName} · {activeFoodOrder.createdAt}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={handleDismissFoodOrder}
                            className="tap p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            title="Ocultar aviso de pedido"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Lista de productos del pedido activo */}
                        <div className="pt-2.5 space-y-2">
                          {activeFoodOrder.items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.img && (
                                  <img
                                    src={item.img}
                                    alt={item.name}
                                    className="h-9 w-9 rounded-xl object-cover shrink-0 border border-slate-200/60 dark:border-slate-700"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="font-extrabold text-xs truncate">
                                    <span className="text-slate-400 font-bold mr-1">{item.qty}x</span>
                                    {item.name}
                                  </p>
                                </div>
                              </div>
                              <span className="font-black text-brand-500 shrink-0">
                                {money(item.price)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Pie de la tarjeta: Total y tiempo estimado */}
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-semibold flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            Entrega estimada: <strong className={isDarkMode ? "text-slate-200" : "text-slate-700"}>20-30 min</strong>
                          </span>
                          <span className="font-extrabold text-sm text-brand-500">
                            Total: {money(activeFoodOrder.total)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Buscador inteligente */}
                    <label className={`flex items-center gap-3 h-12 rounded-2xl px-4 border transition-colors ${
                      isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-100 border-transparent text-slate-900"
                    }`}>
                      <Search className="h-4 w-4 text-slate-400" />
                      <input
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        placeholder="Buscar comidas, platos, restaurantes o tiendas…"
                        className="w-full bg-transparent outline-none font-semibold placeholder:text-slate-400 select-text text-xs"
                      />
                      {foodSearch && (
                        <button onClick={() => setFoodSearch("")} className="tap text-slate-400 hover:text-slate-600">
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </label>

                    {/* Filtros superiores: Permite seleccionar entre Tiendas, Todas las comidas y demás categorías (sin emojis) */}
                    <div>
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                        {FOOD_FILTER_TYPES.map((cat) => {
                          const on = selectedFoodType === cat.id;
                          return (
                            <button
                              key={cat.id}
                              onClick={() => setSelectedFoodType(cat.id)}
                              className={`tap shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                                on
                                  ? "bg-slate-900 text-white shadow-soft"
                                  : isDarkMode
                                  ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {"icon" in cat && cat.icon && (
                                <cat.icon className={`h-3.5 w-3.5 ${on ? "fill-rose-500 text-rose-500" : "text-rose-400"}`} />
                              )}
                              <span>{cat.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* VISTA SEGÚN FILTRO: */}
                    {selectedFoodType === "todas" && !foodSearch.trim() ? (
                      <div className="space-y-6">
                        {/* SECCIÓN 1: COMIDAS EN TENDENCIAS (SOLO TENDENCIAS, SIN FUEGO, SIN MÁS PEDIDOS) */}
                        <div>
                          <div className="flex items-center justify-between mb-2.5">
                            <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                              Tendencias
                            </h3>
                          </div>

                          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                            {dishes
                              .filter((d) => d.is_trending)
                              .map((dish) => {
                                const qty = cartItems[dish.id] || 0;
                                const isLiked = !!likedDishes[dish.id];
                                return (
                                  <div
                                    key={dish.id}
                                    onClick={() => setViewingDish(dish)}
                                    className={`tap shrink-0 w-44 rounded-3xl border overflow-hidden shadow-soft transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                    }`}
                                  >
                                    <div className="relative h-28 bg-slate-100">
                                      <ImageWithSkeleton
                                        src={dish.img}
                                        alt={dish.name}
                                        className="h-full w-full object-cover"
                                        containerClassName="h-full w-full"
                                      />
                                      <button
                                        onClick={(e) => handleToggleLike(dish.id, e)}
                                        className="tap absolute right-2 top-2 h-7 w-7 rounded-full bg-white/90 grid place-items-center text-slate-700 shadow-sm cursor-pointer z-10"
                                      >
                                        <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                                      </button>
                                    </div>
                                    <div className="p-3">
                                      <p className="font-extrabold text-xs truncate">{dish.name}</p>
                                      <p className="text-[11px] text-slate-400 truncate">{dish.restaurant_name}</p>
                                      <div className="mt-2 flex items-center justify-between">
                                        <span className="font-black text-xs text-brand-500">{money(dish.price)}</span>
                                        <button
                                          onClick={(e) => addToCart(dish.id, dish.name, e)}
                                          className="relative tap h-8 w-8 rounded-full bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white grid place-items-center cursor-pointer shadow-soft hover:scale-105 transition-transform"
                                          title="Agregar al pedido"
                                        >
                                          <Plus className="h-4 w-4" />
                                          {qty > 0 && (
                                            <span className="absolute -top-1.5 -right-1.5 h-4.5 min-w-4.5 px-1 rounded-full bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-black text-[9px] grid place-items-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150">
                                              {qty}
                                            </span>
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>

                        {/* SECCIÓN 2: CARTA DE RESTAURANTES (REEMPLAZA LAS MÁS PEDIDAS) */}
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <h3 className={`font-extrabold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                              Carta de Restaurantes
                            </h3>
                          </div>

                          <div className="space-y-3">
                            {merchants.filter((m) => m.cat === "comida").map((m) => (
                              <article
                                key={m.id}
                                onClick={() => {
                                  setSelectedMerchant(m);
                                  setSheetSnap("full", true);
                                }}
                                className={`tap cursor-pointer rounded-3xl border shadow-soft overflow-hidden hover:shadow-float transition-all ${
                                  isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                }`}
                              >
                                <div className="relative h-28 bg-slate-100">
                                  <ImageWithSkeleton
                                    src={m.img}
                                    alt={m.name}
                                    className="h-full w-full object-cover"
                                    containerClassName="h-full w-full"
                                  />
                                  {m.promo && (
                                    <span className="absolute left-3 top-3 rounded-full bg-white/95 text-slate-900 px-3 py-0.5 text-xs font-extrabold shadow-sm z-10">
                                      {m.promo}
                                    </span>
                                  )}
                                </div>

                                <div className="p-3.5 flex items-center justify-between">
                                  <div>
                                    <p className="font-extrabold text-sm truncate">{m.name}</p>
                                    <p className="text-xs text-slate-400 truncate">{m.kind}</p>
                                    <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                      <span className="flex items-center gap-1">
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {m.rating}
                                      </span>
                                      <span>•</span>
                                      <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" /> {m.time} min
                                      </span>
                                    </div>
                                  </div>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedMerchant(m);
                                      setSheetSnap("full", true);
                                    }}
                                    className="tap px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-soft cursor-pointer"
                                  >
                                    Ver carta
                                  </button>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : selectedFoodType === "tiendas" && !foodSearch.trim() ? (
                      /* VISTA EXCLUSIVA DE TIENDAS Y SUPERMERCADOS */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm flex items-center gap-1.5 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            <Store className={`h-4 w-4 ${isDarkMode ? "text-emerald-400" : "text-slate-700"}`} />
                            <span>Tiendas y Supermercados Aliados</span>
                          </h3>
                          <button
                            onClick={() => setSelectedFoodType("todas")}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Ver comidas
                          </button>
                        </div>

                        <div className="space-y-3">
                          {merchants.filter((m) => m.cat === "tiendas").map((m) => (
                            <article
                              key={m.id}
                              onClick={() => {
                                setSelectedMerchant(m);
                                setSheetSnap("full", true);
                              }}
                              className={`tap cursor-pointer rounded-3xl border shadow-soft overflow-hidden hover:shadow-float transition-all ${
                                isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                              }`}
                            >
                              <div className="relative h-28 bg-slate-100">
                                <ImageWithSkeleton
                                  src={m.img}
                                  alt={m.name}
                                  className="h-full w-full object-cover"
                                  containerClassName="h-full w-full"
                                />
                                {m.promo && (
                                  <span className="absolute left-3 top-3 rounded-full bg-white/95 text-slate-900 px-3 py-0.5 text-xs font-extrabold shadow-sm z-10">
                                    {m.promo}
                                  </span>
                                )}
                              </div>

                              <div className="p-3.5 flex items-center justify-between">
                                <div>
                                  <p className="font-extrabold text-sm truncate">{m.name}</p>
                                  <p className="text-xs text-slate-400 truncate">{m.kind}</p>
                                  <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {m.rating}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> {m.time} min
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedMerchant(m);
                                    setSheetSnap("full", true);
                                  }}
                                  className="tap px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-soft cursor-pointer"
                                >
                                  Ver tienda
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ) : selectedFoodType === "guardadas" && !foodSearch.trim() ? (
                      /* VISTA DE COMIDAS GUARDADAS / ME ENCANTA */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm flex items-center gap-1.5 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                            <span>Comidas Guardadas</span>
                          </h3>
                          <button
                            onClick={() => setSelectedFoodType("todas")}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Ver todas
                          </button>
                        </div>

                        {dishes.filter((d) => !!likedDishes[d.id]).length > 0 ? (
                          <div className="space-y-3">
                            {dishes
                              .filter((d) => !!likedDishes[d.id])
                              .map((dish) => {
                                const qty = cartItems[dish.id] || 0;
                                return (
                                  <div
                                    key={dish.id}
                                    onClick={() => setViewingDish(dish)}
                                    className={`p-3.5 rounded-3xl border shadow-soft flex items-center justify-between gap-3 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                    }`}
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <ImageWithSkeleton
                                        src={dish.img}
                                        alt={dish.name}
                                        className="h-14 w-14 object-cover"
                                        containerClassName="h-14 w-14 rounded-2xl shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                        <p className="text-xs text-slate-400 truncate">{dish.restaurant_name}</p>
                                        <p className="text-xs font-black text-brand-500 mt-0.5">{money(dish.price)}</p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        onClick={(e) => handleToggleLike(dish.id, e)}
                                        className="tap p-1.5 text-rose-500 hover:scale-110 cursor-pointer"
                                        title="Quitar de guardadas"
                                      >
                                        <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                                      </button>

                                      {qty === 0 ? (
                                        <button
                                          onClick={(e) => addToCart(dish.id, dish.name, e)}
                                          className="tap h-9 w-9 rounded-full bg-slate-900 hover:bg-black text-white grid place-items-center shadow-soft cursor-pointer hover:scale-105"
                                          title="Agregar al pedido"
                                        >
                                          <Plus className="h-4 w-4 text-white" />
                                        </button>
                                      ) : (
                                        <div className="flex items-center gap-2 bg-slate-900 text-white rounded-full px-2.5 py-1 shadow-sm">
                                          <button
                                            onClick={(e) => removeFromCart(dish.id, e)}
                                            className="tap text-white/80 hover:text-white p-0.5 cursor-pointer"
                                          >
                                            <Minus className="h-3.5 w-3.5 text-white" />
                                          </button>
                                          <span className="font-black text-xs min-w-3 text-center text-white">{qty}</span>
                                          <button
                                            onClick={(e) => addToCart(dish.id, dish.name, e)}
                                            className="tap text-white/80 hover:text-white p-0.5 cursor-pointer"
                                          >
                                            <Plus className="h-3.5 w-3.5 text-white" />
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        ) : (
                          <div className="text-center py-12 px-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                            <Heart className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-600 mb-2 stroke-1" />
                            <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                              Aún no tienes comidas guardadas
                            </p>
                            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                              Toca el corazón en cualquier plato o restaurante para guardarlo aquí y pedirlo más rápido.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (selectedFoodType === "comida_rapida" || selectedFoodType === "gourmet") && !foodSearch.trim() ? (
                      /* VISTA DE RESTAURANTES DE LA CATEGORÍA SELECCIONADA (COMIDAS RÁPIDAS O GOURMET) */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            {selectedFoodType === "comida_rapida"
                              ? "Restaurantes de Comidas Rápidas"
                              : "Restaurantes de Comidas Gourmet"}
                          </h3>
                          <button
                            onClick={() => setSelectedFoodType("todas")}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Ver todas
                          </button>
                        </div>

                        {/* Listado de restaurantes correspondientes a la categoría seleccionada */}
                        <div className="space-y-3">
                          {merchants.filter(
                            (m) =>
                              m.cat === "comida" &&
                              (m.foodCategory === selectedFoodType ||
                                (selectedFoodType === "comida_rapida" && m.kind.toLowerCase().includes("hamburguesa")) ||
                                (selectedFoodType === "gourmet" && m.kind.toLowerCase().includes("gourmet")))
                          ).map((m) => (
                            <article
                              key={m.id}
                              onClick={() => {
                                setSelectedMerchant(m);
                                setSheetSnap("full", true);
                              }}
                              className={`tap cursor-pointer rounded-3xl border shadow-soft overflow-hidden hover:shadow-float transition-all ${
                                isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                              }`}
                            >
                              <div className="relative h-28 bg-slate-100">
                                <ImageWithSkeleton
                                  src={m.img}
                                  alt={m.name}
                                  className="h-full w-full object-cover"
                                  containerClassName="h-full w-full"
                                />
                                {m.promo && (
                                  <span className="absolute left-3 top-3 rounded-full bg-white/95 text-slate-900 px-3 py-0.5 text-xs font-extrabold shadow-sm z-10">
                                    {m.promo}
                                  </span>
                                )}
                              </div>

                              <div className="p-3.5 flex items-center justify-between">
                                <div>
                                  <p className="font-extrabold text-sm truncate">{m.name}</p>
                                  <p className="text-xs text-slate-400 truncate">{m.kind}</p>
                                  <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {m.rating}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> {m.time} min
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedMerchant(m);
                                    setSheetSnap("full", true);
                                  }}
                                  className="tap px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-soft cursor-pointer"
                                >
                                  Ver carta
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ) : (
                      /* VISTA CON BÚSQUEDA ACTIVA O CATEGORÍA CON BUSCADOR */
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-extrabold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                            Resultados para "{foodSearch}"
                          </h3>
                          <button
                            onClick={() => {
                              setSelectedFoodType("todas");
                              setFoodSearch("");
                            }}
                            className={`text-xs font-bold hover:underline cursor-pointer ${isDarkMode ? "text-emerald-400" : "text-slate-600"}`}
                          >
                            Limpiar búsqueda
                          </button>
                        </div>

                        {/* Restaurantes coincidentes con Fuse.js */}
                        {searchedMerchants.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Restaurantes encontrados</p>
                            <div className="space-y-3">
                              {searchedMerchants.map((m) => (
                                <article
                                  key={m.id}
                                  onClick={() => {
                                    setSelectedMerchant(m);
                                    setSheetSnap("full", true);
                                  }}
                                  className={`tap cursor-pointer rounded-2xl border p-3 flex items-center justify-between shadow-soft ${
                                    isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <ImageWithSkeleton
                                      src={m.img}
                                      alt={m.name}
                                      className="h-12 w-12 object-cover"
                                      containerClassName="h-12 w-12 rounded-xl shrink-0"
                                    />
                                    <div>
                                      <p className="font-extrabold text-xs">{m.name}</p>
                                      <p className="text-[11px] text-slate-400">{m.kind}</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedMerchant(m);
                                      setSheetSnap("full", true);
                                    }}
                                    className="tap px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer"
                                  >
                                    Ver
                                  </button>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Platos coincidentes con Fuse.js */}
                        {searchedDishes.length > 0 && (
                          <div className="space-y-2">
                            {searchedMerchants.length > 0 && (
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platos y comidas</p>
                            )}
                            <div className="space-y-3">
                              {searchedDishes.map((dish) => {
                                const qty = cartItems[dish.id] || 0;
                                const isLiked = !!likedDishes[dish.id];
                                return (
                                  <div
                                    key={dish.id}
                                    onClick={() => setViewingDish(dish)}
                                    className={`flex items-center gap-3 p-3.5 rounded-2xl border shadow-soft transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 ${
                                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-100 text-slate-900"
                                    }`}
                                  >
                                    <ImageWithSkeleton
                                      src={dish.img}
                                      alt={dish.name}
                                      className="h-16 w-16 object-cover"
                                      containerClassName="h-16 w-16 rounded-xl shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between">
                                        <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                        <button
                                          onClick={(e) => handleToggleLike(dish.id, e)}
                                          className="tap p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                        >
                                          <Heart className={`h-4 w-4 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                                        </button>
                                      </div>
                                      <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{dish.restaurant_name} · {dish.desc}</p>
                                      <p className="text-xs font-black text-brand-500 mt-1">{money(dish.price)}</p>
                                    </div>

                                    <button
                                      onClick={(e) => addToCart(dish.id, dish.name, e)}
                                      className="relative tap h-9 w-9 rounded-full bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white grid place-items-center cursor-pointer shadow-soft hover:scale-105 transition-transform"
                                      title="Agregar al pedido"
                                    >
                                      <Plus className="h-4 w-4" />
                                      {qty > 0 && (
                                        <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-black text-[10px] grid place-items-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150">
                                          {qty}
                                        </span>
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Estado vacío cuando no hay coincidencias con Fuse.js */}
                        {searchedMerchants.length === 0 && searchedDishes.length === 0 && (
                          <div className="text-center py-10 px-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                            <div className="w-12 h-12 rounded-2xl bg-slate-200/60 dark:bg-slate-700/60 flex items-center justify-center mx-auto mb-3 text-slate-400">
                              <Search className="w-6 h-6" />
                            </div>
                            <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                              No encontramos resultados para "{foodSearch}"
                            </p>
                            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                              Intenta con otro término o plato. Nuestro buscador inteligente tolera errores ortográficos y coincidencias fonéticas.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

          </div>
        </motion.div>
        )}

        {/* CHAT EN PANTALLA COMPLETA CON EL CONDUCTOR O DOMICILIARIO */}
        {chatOpen && (
          <div className={`absolute inset-0 z-50 flex flex-col fade-in ${
            isDarkMode ? "bg-slate-950 text-slate-100" : "bg-white text-slate-900"
          }`}>
            {/* Header del Chat */}
            <div className={`px-4 pt-[max(env(safe-area-inset-top),16px)] pb-3 border-b flex items-center justify-between shadow-xs ${
              isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"
            }`}>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setChatOpen(false)}
                  className={`tap h-10 w-10 rounded-full grid place-items-center ${
                    isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                  aria-label="Cerrar chat"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-brand-500 text-white font-extrabold grid place-items-center text-sm shadow-xs">
                    {chatTitle.charAt(0)}
                  </div>
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-brand-500 border-2 border-white dark:border-slate-900"></span>
                </div>
                <div>
                  <h4 className={`font-extrabold text-sm leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>{chatTitle}</h4>
                  <p className="text-[11px] text-emerald-500 font-bold">{chatSubtitle}</p>
                </div>
              </div>

              <button
                onClick={() => showToast(`Llamando a ${chatTitle}…`)}
                className={`tap h-10 w-10 rounded-full grid place-items-center ${
                  isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-emerald-400" : "bg-slate-100 hover:bg-slate-200 text-brand-600"
                }`}
              >
                <Phone className="h-4 w-4" />
              </button>
            </div>

            {/* Mensajes del Chat con scroll nativo bidireccional y min-h-0 */}
            <div
              ref={chatContainerRef}
              className={`flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y p-4 space-y-3 select-text ${
                isDarkMode ? "bg-slate-950" : "bg-[#f8fafc]"
              }`}
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="text-center my-2">
                <span className={`text-[11px] font-bold px-3 py-1 rounded-full shadow-2xs ${
                  isDarkMode ? "bg-slate-900 text-slate-400" : "bg-white text-slate-400"
                }`}>
                  Hoy · Servicio activo
                </span>
              </div>

              {chatMessages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-[13px] font-medium leading-relaxed select-text ${
                        isUser
                          ? isDarkMode
                            ? "bg-emerald-600 text-white rounded-br-xs shadow-soft"
                            : "bg-slate-900 text-white rounded-br-xs shadow-soft"
                          : isDarkMode
                          ? "bg-slate-800 text-slate-100 rounded-bl-xs shadow-soft border border-slate-700"
                          : "bg-white text-slate-900 rounded-bl-xs shadow-soft border border-slate-100"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1 font-semibold">{msg.time}</span>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Chips de Respuestas Rápidas para el Pasajero (diseño compacto, sin cortarse) */}
            <div className={`shrink-0 w-full py-2.5 px-3 border-t overflow-x-auto no-scrollbar touch-pan-x overscroll-x-contain ${
              isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"
            }`}>
              <div className="flex items-center gap-1.5 whitespace-nowrap min-w-max pr-6">
                {[
                  "¡Ya salgo!",
                  "Estoy afuera",
                  "¿Cuánto tardas?",
                  "Voy bajando",
                  "Listo, gracias",
                ].map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(undefined, chip)}
                    className={`tap inline-flex items-center shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer shadow-2xs ${
                      isDarkMode
                        ? "bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 border-slate-700"
                        : "bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 border-slate-200/80"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Input para responder */}
            <form
              onSubmit={(e) => handleSendMessage(e)}
              className={`shrink-0 p-3 border-t flex items-center gap-2 pb-[max(env(safe-area-inset-bottom),12px)] ${
                isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"
              }`}
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Escribe un mensaje…"
                className={`flex-1 h-12 rounded-2xl px-4 text-sm font-semibold outline-none select-text ${
                  isDarkMode
                    ? "bg-slate-800 text-white placeholder:text-slate-400 border border-slate-700"
                    : "bg-slate-100 text-slate-900 placeholder:text-slate-400"
                }`}
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="tap h-12 w-12 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white grid place-items-center shrink-0 shadow-soft transition-all cursor-pointer"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          </div>
        )}

        {/* TOAST */}
        {toastText && (
          <div id="toast" className="absolute left-1/2 top-24 -translate-x-1/2 z-50 transition-all duration-300">
            <div className="flex items-center gap-2 bg-slate-900 text-white text-sm font-semibold rounded-full px-4 py-2.5 shadow-float whitespace-nowrap">
              <CircleCheck className="h-4 w-4 text-brand-500" />
              <span id="toast-text">{toastText}</span>
            </div>
          </div>
        )}

        {/* DRAWER LATERAL DE NAVEGACIÓN Y VISTAS DIFERENTES CON EXPANSIÓN DESDE EL BOTÓN DE LAS 3 RAYAS */}
        <AnimatePresence>
          {drawerOpen && (
            <>
              <motion.div
                key="drawer-backdrop"
                id="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => {
                  setDrawerOpen(false);
                  setActiveDrawerView(null);
                }}
                className="backdrop fixed inset-0 z-50 bg-slate-900/50 pointer-events-auto"
              />

              <motion.aside
                key="drawer-panel"
                id="drawer"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{
                  type: "spring",
                  stiffness: 320,
                  damping: 32,
                  mass: 0.7,
                }}
                className={`drawer fixed inset-0 w-full h-full z-[60] flex flex-col p-6 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar gpu-layer shadow-2xl ${
                  isDarkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-100 text-slate-900"
                }`}
              >
          {activeDrawerView ? (
            /* VISTA DETALLADA DENTRO DEL DRAWER */
            <div className="flex-1 flex flex-col fade-in">
              <div className={`flex items-center justify-between pb-3 border-b ${
                isDarkMode ? "border-slate-800" : "border-slate-100"
              }`}>
                <button
                  onClick={() => setActiveDrawerView(null)}
                  className={`tap flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                    isDarkMode ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" /> Volver
                </button>
                <h4 className={`font-extrabold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>{activeDrawerView}</h4>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className={`tap p-1.5 rounded-full transition-colors ${
                    isDarkMode ? "hover:bg-slate-800 text-slate-400 hover:text-white" : "hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3 no-scrollbar text-xs">
                {/* 1. MIS VIAJES */}
                {activeDrawerView === "Mis viajes" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Historial de Motocarros
                      </span>
                      <button
                        onClick={fetchOrders}
                        className="tap flex items-center gap-1 text-[11px] font-bold text-brand-500 hover:underline"
                      >
                        <RefreshCw className={`h-3 w-3 ${ordersLoading ? "animate-spin" : ""}`} /> Actualizar
                      </button>
                    </div>

                    {ordersLoading ? (
                      <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                        <span>Cargando viajes desde la base de datos...</span>
                      </div>
                    ) : userOrders.filter((o) => o.order_type === "motocarro").length > 0 ? (
                      userOrders
                        .filter((o) => o.order_type === "motocarro")
                        .map((order) => (
                          <div
                            key={order.id}
                            className={`p-3.5 rounded-2xl border space-y-1.5 ${
                              isDarkMode ? "bg-slate-800/90 border-slate-700/80 text-white" : "bg-slate-50 border-slate-100 text-slate-900"
                            }`}
                          >
                            <div className="flex justify-between font-bold">
                              <span className="truncate max-w-[70%]">{order.description || `${order.pickup_address} → ${order.dropoff_address}`}</span>
                              <span className="text-brand-500 font-extrabold">{money(Number(order.amount))}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>
                                {new Date(order.created_at).toLocaleDateString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                order.status === "finalizado"
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                  : order.status === "cancelado"
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                  : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              }`}>
                                {order.status}
                              </span>
                            </div>
                          </div>
                        ))
                    ) : (
                      <>
                        <div className={`p-3.5 rounded-2xl border space-y-1 ${
                          isDarkMode ? "bg-slate-800/90 border-slate-700/80" : "bg-slate-50 border-slate-100"
                        }`}>
                          <div className="flex justify-between font-bold">
                            <span className={isDarkMode ? "text-white" : "text-slate-900"}>Parque 93 → C.C. Andino</span>
                            <span className="text-brand-500 font-extrabold">$14.500</span>
                          </div>
                          <p className={isDarkMode ? "text-slate-400" : "text-slate-500"}>Ayer, 4:20 PM · Concluido con éxito</p>
                        </div>
                        <div className={`p-3.5 rounded-2xl border space-y-1 ${
                          isDarkMode ? "bg-slate-800/90 border-slate-700/80" : "bg-slate-50 border-slate-100"
                        }`}>
                          <div className="flex justify-between font-bold">
                            <span className={isDarkMode ? "text-white" : "text-slate-900"}>Aeropuerto El Dorado → Chapinero</span>
                            <span className="text-brand-500 font-extrabold">$32.000</span>
                          </div>
                          <p className={isDarkMode ? "text-slate-400" : "text-slate-500"}>08 Octubre · Concluido con éxito</p>
                        </div>
                        <p className="text-[11px] text-center text-slate-400 pt-2">
                          💡 Cada vez que pidas un viaje en la app se guardará en tu base de datos Supabase.
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* 2. MIS PEDIDOS */}
                {activeDrawerView === "Mis pedidos" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Historial de Domicilios y Comidas
                      </span>
                      <button
                        onClick={fetchOrders}
                        className="tap flex items-center gap-1 text-[11px] font-bold text-brand-500 hover:underline"
                      >
                        <RefreshCw className={`h-3 w-3 ${ordersLoading ? "animate-spin" : ""}`} /> Actualizar
                      </button>
                    </div>

                    {ordersLoading ? (
                      <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                        <span>Cargando pedidos desde la base de datos...</span>
                      </div>
                    ) : userOrders.filter((o) => o.order_type === "domicilio").length > 0 ? (
                      userOrders
                        .filter((o) => o.order_type === "domicilio")
                        .map((order) => (
                          <div
                            key={order.id}
                            className={`p-3.5 rounded-2xl border space-y-1.5 ${
                              isDarkMode ? "bg-slate-800/90 border-slate-700/80 text-white" : "bg-slate-50 border-slate-100 text-slate-900"
                            }`}
                          >
                            <div className="flex justify-between font-bold">
                              <span className="truncate max-w-[70%]">{order.description}</span>
                              <span className="text-brand-500 font-extrabold">{money(Number(order.amount))}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>
                                {new Date(order.created_at).toLocaleDateString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                order.status === "finalizado"
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                  : "bg-brand-500/20 text-brand-400 border border-brand-500/30"
                              }`}>
                                {order.status}
                              </span>
                            </div>
                          </div>
                        ))
                    ) : (
                      <>
                        <div className={`p-3.5 rounded-2xl border space-y-1 ${
                          isDarkMode ? "bg-slate-800/90 border-slate-700/80" : "bg-slate-50 border-slate-100"
                        }`}>
                          <div className="flex justify-between font-bold">
                            <span className={isDarkMode ? "text-white" : "text-slate-900"}>Burger Lab (Classic Double Smash)</span>
                            <span className="text-brand-500 font-extrabold">$23.900</span>
                          </div>
                          <p className={isDarkMode ? "text-slate-400" : "text-slate-500"}>1 plato · Entregado</p>
                        </div>
                        <div className={`p-3.5 rounded-2xl border space-y-1 ${
                          isDarkMode ? "bg-slate-800/90 border-slate-700/80" : "bg-slate-50 border-slate-100"
                        }`}>
                          <div className="flex justify-between font-bold">
                            <span className={isDarkMode ? "text-white" : "text-slate-900"}>Pizzería Napoli (Pepperoni)</span>
                            <span className="text-brand-500 font-extrabold">$29.000</span>
                          </div>
                          <p className={isDarkMode ? "text-slate-400" : "text-slate-500"}>05 Octubre · Entregado</p>
                        </div>
                        <p className="text-[11px] text-center text-slate-400 pt-2">
                          💡 Al confirmar un pedido en el carrito se registrará automáticamente en tu tabla orders.
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* 3. PROMOCIONES Y TIQUETES */}
                {activeDrawerView === "Promociones y Tiquetes" && (
                  <div className="space-y-3">
                    <p className={`text-xs ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                      Tiquetes y cupones promocionales listos para canjear en tus viajes y pedidos:
                    </p>

                    {[
                      {
                        code: "VIAJE50",
                        title: "Tiquete 50% DCTO en Viajes",
                        desc: "Válido para servicio de transporte en motocarro en tu próximo viaje.",
                        badge: "Viajes",
                        color: "amber",
                      },
                      {
                        code: "ENVIOGRATIS",
                        title: "Tiquete Domicilio 100% Gratis",
                        desc: "Aplica en pedidos de comida superiores a $20.000 en restaurantes aliados.",
                        badge: "Comidas",
                        color: "emerald",
                      },
                      {
                        code: "TRAIGO10K",
                        title: "Vale $10.000 COP de Regalo",
                        desc: "Bono de descuento para tu primera orden de restaurante o supermercado.",
                        badge: "Bienvenida",
                        color: "blue",
                      },
                    ].map((ticket) => (
                      <div
                        key={ticket.code}
                        className={`relative p-4 rounded-3xl border-2 border-dashed transition-all overflow-hidden ${
                          isDarkMode
                            ? "bg-slate-800/90 border-slate-700 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-900"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            ticket.color === "amber" ? "bg-amber-500/20 text-amber-400" : ticket.color === "emerald" ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400"
                          }`}>
                            {ticket.badge}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">Válido 2026</span>
                        </div>
                        <h5 className="font-black text-sm">{ticket.title}</h5>
                        <p className={`text-[11px] mt-0.5 leading-snug ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                          {ticket.desc}
                        </p>

                        <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-slate-200/40">
                          <span className="font-mono font-black text-xs tracking-wider bg-black/10 dark:bg-white/10 px-2.5 py-1 rounded-lg">
                            {ticket.code}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(ticket.code);
                              setCopiedCoupon(ticket.code);
                              showToast(`🎟️ Tiquete ${ticket.code} copiado al portapapeles`);
                              setTimeout(() => setCopiedCoupon(null), 2500);
                            }}
                            className="tap flex items-center gap-1.5 text-xs font-bold text-brand-500 hover:text-brand-600 cursor-pointer bg-brand-500/10 px-3 py-1.5 rounded-xl transition-all"
                          >
                            {copiedCoupon === ticket.code ? (
                              <>
                                <Check className="h-3.5 w-3.5" /> Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" /> Copiar código
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. AYUDA Y SOPORTE (WHATSAPP DIRECTO) */}
                {activeDrawerView === "Ayuda y Soporte" && (
                  <div className="space-y-4">
                    <div className={`p-4 rounded-3xl border space-y-3 ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}>
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-2xl bg-emerald-500/20 text-emerald-400 grid place-items-center">
                          <MessageCircle className="h-5 w-5" />
                        </div>
                        <div>
                          <h5 className="font-extrabold text-sm">Soporte Traigo en WhatsApp</h5>
                          <p className="text-[11px] text-emerald-500 font-bold">Respuesta inmediata 24/7</p>
                        </div>
                      </div>

                      <p className={`text-xs leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                        ¿Tienes dudas con un viaje, un pedido de restaurante o un pago? Nuestro equipo de atención al cliente está en línea en WhatsApp para ayudarte al instante.
                      </p>

                      <button
                        onClick={handleOpenWhatsApp}
                        className="tap w-full h-12 rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Abrir chat de WhatsApp (+57 300 123 4567)</span>
                      </button>
                    </div>

                    <div className={`p-4 rounded-3xl border space-y-2 text-xs ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}>
                      <h6 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Preguntas frecuentes</h6>
                      <details className="cursor-pointer py-1 border-b border-slate-200/40">
                        <summary className="font-bold">¿Cómo funcionan los pedidos de comida?</summary>
                        <p className="mt-1 text-[11px] text-slate-400">Explora restaurantes o comidas en tendencia, agrega productos al carrito y haz tu pedido con pago contra entrega.</p>
                      </details>
                      <details className="cursor-pointer py-1">
                        <summary className="font-bold">¿Cómo pedir un viaje en motocarro?</summary>
                        <p className="mt-1 text-[11px] text-slate-400">Pasa al modo 'Viajes', selecciona número de pasajeros y pulsa 'Pedir viaje'. Un conductor cercano aceptará tu servicio.</p>
                      </details>
                    </div>
                  </div>
                )}

                {/* 5. VISTA DE PUNTOS ABO PASS (DETALLE DE PUNTOS GANADOS EN VIAJES Y PEDIDOS) */}
                {activeDrawerView === "Puntos Abo Pass" && (
                  <div className="space-y-4">
                    {/* Tarjeta Resumen de Puntos */}
                    <div className={`p-4 rounded-3xl border relative overflow-hidden ${
                      isDarkMode
                        ? "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-slate-700 text-white shadow-soft"
                        : "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border-slate-800 text-white shadow-soft"
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                          <Award className="h-4 w-4" /> Abo Pass Rewards
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                          Nivel Oro
                        </span>
                      </div>

                      <div className="mt-3">
                        <p className="text-3xl font-black tracking-tight text-white flex items-baseline gap-1.5">
                          {userPoints.toLocaleString()} <span className="text-sm font-bold text-amber-400">pts</span>
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Acumulas puntos con cada mototaxi y cada comida solicitada en Traigo.
                        </p>
                      </div>

                      {/* Reglas de acumulación */}
                      <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px]">
                        <div className="bg-white/5 rounded-xl p-2">
                          <p className="text-slate-400 font-medium">Por cada viaje</p>
                          <p className="font-extrabold text-emerald-400">+150 pts fijos</p>
                        </div>
                        <div className="bg-white/5 rounded-xl p-2">
                          <p className="text-slate-400 font-medium">Por comida</p>
                          <p className="font-extrabold text-amber-400">1 pt / $100 COP</p>
                        </div>
                      </div>
                    </div>

                    {/* Historial de Puntos por Pedidos y Viajes */}
                    <div>
                      <div className="flex items-center justify-between pb-2">
                        <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Actividad que ha sumado puntos
                        </span>
                        <button
                          onClick={fetchOrders}
                          className="tap flex items-center gap-1 text-[11px] font-bold text-brand-500 hover:underline"
                        >
                          <RefreshCw className={`h-3 w-3 ${ordersLoading ? "animate-spin" : ""}`} /> Actualizar
                        </button>
                      </div>

                      {ordersLoading ? (
                        <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                          <span>Cargando puntos de viajes y pedidos...</span>
                        </div>
                      ) : userOrders.length > 0 ? (
                        <div className="space-y-2.5">
                          {userOrders.map((order) => {
                            const isMototaxi = order.order_type === "motocarro";
                            const earned = isMototaxi ? 150 : Math.max(100, Math.round(Number(order.amount || 0) / 100));
                            return (
                              <div
                                key={order.id}
                                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 shadow-soft transition-all ${
                                  isDarkMode
                                    ? "bg-slate-800/90 border-slate-700/80 text-white"
                                    : "bg-slate-50 border-slate-200/80 text-slate-900"
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 ${
                                    isMototaxi
                                      ? "bg-slate-900 text-white dark:bg-slate-700"
                                      : "bg-amber-500/20 text-amber-500"
                                  }`}>
                                    {isMototaxi ? <CarFront className="h-5 w-5" /> : <UtensilsCrossed className="h-5 w-5" />}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-extrabold text-xs truncate">
                                      {order.description || (isMototaxi ? "Viaje en Mototaxi" : "Pedido de Comida")}
                                    </p>
                                    <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                                      <span>
                                        {new Date(order.created_at).toLocaleDateString("es-CO", {
                                          day: "2-digit",
                                          month: "short",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                      <span>·</span>
                                      <span>{money(Number(order.amount))}</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <span className="inline-flex items-center gap-0.5 text-xs font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-lg">
                                    +{earned} pts
                                  </span>
                                  <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">
                                    {order.status}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* Datos de demostración si la base de datos está vacía */
                        <div className="space-y-2.5">
                          {[
                            {
                              id: "pts-demo-1",
                              type: "motocarro",
                              title: "Viaje en Mototaxi (Parque 93 → C.C. Andino)",
                              date: "Ayer, 4:20 PM",
                              amount: 14500,
                              pts: 150,
                            },
                            {
                              id: "pts-demo-2",
                              type: "domicilio",
                              title: "Burger Lab (Classic Double Smash)",
                              date: "08 Octubre",
                              amount: 23900,
                              pts: 239,
                            },
                            {
                              id: "pts-demo-3",
                              type: "motocarro",
                              title: "Viaje en Mototaxi (Aeropuerto El Dorado → Chapinero)",
                              date: "05 Octubre",
                              amount: 32000,
                              pts: 150,
                            },
                            {
                              id: "pts-demo-4",
                              type: "domicilio",
                              title: "Pizzería Napoli (Pepperoni & Bebida)",
                              date: "01 Octubre",
                              amount: 29000,
                              pts: 290,
                            },
                          ].map((item) => (
                            <div
                              key={item.id}
                              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 shadow-soft ${
                                isDarkMode
                                  ? "bg-slate-800/90 border-slate-700/80 text-white"
                                  : "bg-slate-50 border-slate-200/80 text-slate-900"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 ${
                                  item.type === "motocarro"
                                    ? "bg-slate-900 text-white dark:bg-slate-700"
                                    : "bg-amber-500/20 text-amber-500"
                                }`}>
                                  {item.type === "motocarro" ? <CarFront className="h-5 w-5" /> : <UtensilsCrossed className="h-5 w-5" />}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-extrabold text-xs truncate">{item.title}</p>
                                  <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                                    <span>{item.date}</span>
                                    <span>·</span>
                                    <span>{money(item.amount)}</span>
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="inline-flex items-center gap-0.5 text-xs font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-lg">
                                  +{item.pts} pts
                                </span>
                                <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">
                                  Completado
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 6. CONFIGURACIÓN (PERFIL + MODO OSCURO / CLARO) */}
                {activeDrawerView === "Configuración" && (
                  <div className="space-y-4">
                    {/* Selector de Modo Claro / Modo Oscuro (Switch único y limpio) */}
                    <div className={`p-4 rounded-3xl border flex items-center justify-between ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-white border-slate-200 shadow-soft text-slate-900"
                    }`}>
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-2xl grid place-items-center ${isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"}`}>
                          {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                        </div>
                        <div>
                          <h5 className="font-extrabold text-sm">Modo Oscuro</h5>
                          <p className="text-[11px] text-slate-400">
                            {isDarkMode ? "Activado (tema oscuro)" : "Desactivado (tema claro)"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !isDarkMode;
                          setIsDarkMode(next);
                          localStorage.setItem("traigo_theme", next ? "dark" : "light");
                          window.location.reload();
                        }}
                        className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none ${
                          isDarkMode ? "bg-slate-900 border-slate-600" : "bg-slate-200 border-transparent"
                        }`}
                        role="switch"
                        aria-checked={isDarkMode}
                        title="Alternar modo claro / oscuro"
                      >
                        <span
                          className={`pointer-events-none flex h-7 w-7 transform items-center justify-center rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                            isDarkMode ? "translate-x-6 text-slate-900" : "translate-x-0 text-slate-500"
                          }`}
                        >
                          {isDarkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    </div>

                    {/* Formulario Editar Perfil */}
                    <div className={`p-4 rounded-3xl border space-y-3.5 ${
                      isDarkMode ? "bg-slate-800/90 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}>
                      <h5 className="font-extrabold text-xs uppercase tracking-wider">Editar Perfil</h5>

                      {/* Vista previa y carga de foto desde archivo/cámara */}
                      <div className="flex items-center gap-4 pb-3 border-b border-slate-200/40">
                        <input
                          type="file"
                          ref={avatarFileInputRef}
                          accept="image/*"
                          onChange={handleAvatarFileUpload}
                          className="hidden"
                        />
                        <div className="relative shrink-0">
                          {profileAvatar ? (
                            <img
                              src={profileAvatar}
                              alt="Avatar"
                              className="h-16 w-16 rounded-full object-cover shadow-soft ring-1 ring-black/5 dark:ring-white/10"
                            />
                          ) : (
                            <div className="h-16 w-16 rounded-full bg-slate-900 grid place-items-center text-white shadow-soft">
                              <User className="h-8 w-8 text-white" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => avatarFileInputRef.current?.click()}
                            className="tap absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-slate-900 hover:bg-black text-white border-2 border-white dark:border-slate-800 grid place-items-center shadow-soft cursor-pointer"
                            title="Cambiar foto"
                          >
                            <Camera className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <p className="text-xs font-extrabold">Foto de perfil</p>
                            <p className="text-[11px] text-slate-400">Carga una foto desde tu galería o cámara</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => avatarFileInputRef.current?.click()}
                              className="tap px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-soft cursor-pointer flex items-center gap-1.5"
                            >
                              <Upload className="h-3.5 w-3.5" />
                              <span>Cargar foto</span>
                            </button>
                            {profileAvatar && (
                              <button
                                type="button"
                                onClick={() => setProfileAvatar("")}
                                className="tap px-2.5 py-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 text-xs font-bold cursor-pointer"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Input Nombre */}
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                          Nombre Completo
                        </label>
                        <input
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          placeholder="Tu nombre completo"
                          className={`w-full h-11 px-3.5 rounded-xl text-xs font-semibold outline-none border transition-colors ${
                            isDarkMode
                              ? "bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-slate-400"
                              : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-400"
                          }`}
                        />
                      </div>

                      {/* Input Teléfono */}
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                          Número de Teléfono
                        </label>
                        <input
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="Ej: 300 123 4567"
                          className={`w-full h-11 px-3.5 rounded-xl text-xs font-semibold outline-none border transition-colors ${
                            isDarkMode
                              ? "bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-slate-400"
                              : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-400"
                          }`}
                        />
                      </div>

                      {/* Botón Guardar Cambios en Negro */}
                      <button
                        disabled={savingProfile}
                        onClick={handleSaveProfile}
                        className="tap w-full h-12 rounded-2xl bg-slate-900 hover:bg-black disabled:opacity-50 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all mt-2"
                      >
                        {savingProfile ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Guardando en la base de datos...</span>
                          </>
                        ) : (
                          <>
                            <CircleCheck className="h-4 w-4" />
                            <span>Guardar Cambios</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="p-3 text-center text-[11px] text-slate-400">
                      <p className="font-bold">Traigo App v1.2.0</p>
                      <p>© 2026 Traigo Tech. Todos los derechos reservados.</p>
                    </div>
                  </div>
                )}

                {/* VISTA DETALLADA: PERMISOS DE LA APLICACIÓN */}
                {activeDrawerView === "Permisos" && (
                  <div className="space-y-4">
                    <div className={`p-4 rounded-3xl border space-y-1 shadow-2xs ${
                      isDarkMode ? "bg-slate-800/80 border-slate-700" : "bg-slate-50 border-slate-200/90"
                    }`}>
                      <div className={`flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        <h5 className="font-extrabold text-xs uppercase tracking-wider">
                          Permisos de la Aplicación
                        </h5>
                      </div>
                      <p className={`text-[11px] font-medium leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Gestiona y verifica todos los accesos del teléfono necesarios para solicitar mototaxis, pedir domicilios y recibir notificaciones en tiempo real.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {/* Permiso de Sonido y Alertas */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Volume2 className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Sonido y Alertas</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Tonos de alerta al confirmar un viaje, asignación de conductor y llegada.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setClientSoundPerm(!clientSoundPerm)}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientSoundPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientSoundPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientSoundPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Ubicación (GPS) */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Navigation className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Ubicación (GPS)</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Detectar tu punto de recogida automático y trazar la ruta del motocarro.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientLocationPerm ? setClientLocationPerm(false) : requestClientLocationPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientLocationPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientLocationPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientLocationPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Notificaciones */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Bell className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Notificaciones</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Avisos con pantalla bloqueada cuando el conductor esté en camino o llegue al sitio.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientPushPerm ? setClientPushPerm(false) : requestClientPushPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientPushPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientPushPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientPushPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Cámara y Fotos */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Camera className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Cámara y Fotos</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Para actualizar tu foto de perfil de usuario o reportar incidencias.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientCameraPerm ? setClientCameraPerm(false) : requestClientCameraPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientCameraPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientCameraPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientCameraPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Permiso de Micrófono (Audio) */}
                      <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 shadow-2xs border ${
                        isDarkMode ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-200"
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                            isDarkMode ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-800"
                          }`}>
                            <Mic className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>Micrófono (Audio)</p>
                            <p className="text-[11px] text-slate-400 leading-snug">
                              Para enviar notas de voz al conductor o llamar directamente desde la app.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clientMicPerm ? setClientMicPerm(false) : requestClientMicPerm()}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            clientMicPerm ? (isDarkMode ? "bg-emerald-500" : "bg-slate-900") : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          role="switch"
                          aria-checked={clientMicPerm}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                              clientMicPerm ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* VISTA PRINCIPAL DEL DRAWER */
            <>
              {/* Cabecera usuario subida a la parte superior (sin línea divisoria HR superior) */}
              <div className="flex items-start justify-between gap-3 pt-1 mb-4">
                <div className="flex items-center gap-3.5">
                  {profileAvatar ? (
                    <img
                      src={profileAvatar}
                      alt={profileName || "Usuario"}
                      className="h-14 w-14 rounded-full object-cover shadow-soft shrink-0 ring-1 ring-black/5 dark:ring-white/10"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-slate-900 grid place-items-center text-white shrink-0 shadow-soft">
                      <User className="h-7 w-7 text-white" />
                    </div>
                  )}
                  <div>
                    <p className={`font-extrabold text-base leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      {profileName || profile?.full_name || "Cliente Traigo"}
                    </p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {profilePhone || profile?.phone || "300 000 0000"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className={`tap p-2 rounded-full transition-colors cursor-pointer shrink-0 ${
                    isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                  }`}
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Puntos Abo Pass - Clickable para ir a la vista de puntos */}
              <button
                onClick={() => {
                  fetchOrders();
                  setActiveDrawerView("Puntos Abo Pass");
                }}
                className={`tap w-full text-left mt-5 p-4 rounded-2xl border transition-all cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-800/80 border-slate-700 hover:bg-slate-800 active:scale-[0.99]"
                    : "bg-brand-50/80 border-brand-100 hover:bg-brand-100/70 active:scale-[0.99]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-600 dark:text-brand-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" /> Puntos Abo Pass
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>{userPoints} pts</span>
                    <span className="text-xs text-slate-400">›</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Toca aquí para ver los viajes y pedidos que sumaron puntos</p>
              </button>

              {/* Menú de navegación que abre vistas independientes (PAGOS Y BILLETERA ELIMINADO) */}
              <nav className="mt-5 space-y-1 flex-1 overflow-y-auto no-scrollbar">
                {[
                  { icon: MessageSquare, label: "Mensajes y Llamadas" },
                  { icon: Award, label: "Puntos Abo Pass" },
                  { icon: History, label: "Mis viajes" },
                  { icon: Receipt, label: "Mis pedidos" },
                  { icon: TicketPercent, label: "Promociones y Tiquetes" },
                  { icon: ShieldCheck, label: "Permisos" },
                  { icon: LifeBuoy, label: "Ayuda y Soporte" },
                  { icon: Settings, label: "Configuración" },
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (item.label === "Mensajes y Llamadas") {
                        setDrawerOpen(false);
                        setMessagesModalOpen(true);
                        return;
                      }
                      if (item.label === "Puntos Abo Pass" || item.label === "Mis viajes" || item.label === "Mis pedidos") {
                        fetchOrders();
                      }
                      if (item.label === "Ayuda y Soporte") {
                        // También permite abrir directamente WhatsApp
                        setActiveDrawerView("Ayuda y Soporte");
                      } else {
                        setActiveDrawerView(item.label);
                      }
                    }}
                    className={`tap w-full flex items-center gap-4 rounded-2xl px-3.5 py-3.5 font-semibold text-left cursor-pointer transition-colors ${
                      isDarkMode
                        ? "text-slate-200 hover:bg-slate-800 active:bg-slate-700"
                        : "text-slate-700 hover:bg-slate-100 active:bg-slate-200"
                    }`}
                  >
                    <item.icon className="h-5 w-5 text-brand-500" />
                    <span className="flex-1 text-sm">{item.label}</span>
                    <span className="text-xs text-slate-400">›</span>
                  </button>
                ))}
              </nav>

              {/* Botón cerrar sesión con Loader */}
              <button
                disabled={isLoggingOut}
                onClick={async () => {
                  setIsLoggingOut(true);
                  try {
                    await signOut();
                  } finally {
                    setIsLoggingOut(false);
                    setDrawerOpen(false);
                  }
                }}
                className={`tap mt-4 h-14 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 disabled:opacity-60 ${
                  isDarkMode
                    ? "bg-slate-800 hover:bg-rose-950/50 text-rose-400 border border-slate-700"
                    : "bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700"
                }`}
              >
                {isLoggingOut ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-rose-500" />
                    <span>Cerrando sesión...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-5 w-5 text-rose-500" />
                    <span>Cerrar sesión</span>
                  </>
                )}
              </button>
            </>
          )}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* MODAL DE RECORTE CIRCULAR ESTILO WHATSAPP PARA FOTO DE PERFIL */}
        {cropModalOpen && (
          <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div
              className={`w-full max-w-sm rounded-3xl p-5 shadow-2xl border ${
                isDarkMode ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-100 text-slate-900"
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-slate-800">
                <div>
                  <h3 className="font-extrabold text-sm">Ajustar foto de perfil</h3>
                  <p className="text-[11px] text-slate-400">Mueve y ajusta la foto dentro del círculo</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCropModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Viewport de recorte interactivo */}
              <div className="flex justify-center my-4">
                <div
                  onPointerDown={handleCropPointerDown}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={handleCropPointerUp}
                  onPointerCancel={handleCropPointerUp}
                  className="relative w-[280px] h-[280px] bg-slate-950 rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none shadow-inner flex items-center justify-center"
                >
                  {cropImageSrc && (
                    <img
                      src={cropImageSrc}
                      alt="Ajustar"
                      draggable={false}
                      style={{
                        width: `${cropDispW}px`,
                        height: `${cropDispH}px`,
                        maxWidth: "none",
                        transform: `translate(${cropClampedX}px, ${cropClampedY}px)`,
                        pointerEvents: "none",
                      }}
                      className="select-none transition-none"
                    />
                  )}

                  {/* Máscara circular con recorte transparente estilo WhatsApp */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-[280px] h-[280px] rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.68)]" />
                  </div>
                </div>
              </div>

              {/* Control de Zoom */}
              <div className="space-y-1.5 px-2 mb-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                  <span>Zoom</span>
                  <span>{cropZoom.toFixed(1)}x</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCropZoom((z) => Math.max(1, +(z - 0.2).toFixed(2)))}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={cropZoom}
                    onChange={(e) => setCropZoom(parseFloat(e.target.value))}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setCropZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCropModalOpen(false)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    isDarkMode
                      ? "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                      : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={applyCroppedAvatar}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-black text-white shadow-soft cursor-pointer transition-colors"
                >
                  Listo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DETALLE DE PRODUCTO (ANIMACIÓN NATIVA DE TELÉFONO FLUIDA DESDE ABAJO CON DRAG-TO-DISMISS) */}
        <AnimatePresence>
          {viewingDish && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-none"
              onClick={() => setViewingDish(null)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{
                  duration: 0.42,
                  ease: [0.16, 1, 0.3, 1], // Curva suave y fluida estilo iOS/Android nativo
                }}
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.05, bottom: 0.6 }}
                onDragEnd={(_e, info) => {
                  if (info.offset.y > 100 || info.velocity.y > 400) {
                    setViewingDish(null);
                  }
                }}
                className={`w-full max-w-lg max-h-[90dvh] rounded-t-[32px] sm:rounded-[32px] shadow-2xl flex flex-col border-0 overflow-hidden touch-auto will-change-transform ${
                  isDarkMode ? "bg-slate-900 text-slate-100" : "bg-white text-slate-900"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Zona de agarre táctil para deslizar hacia abajo en teléfono */}
                <div className={`w-full flex justify-center pt-2.5 pb-2 sm:hidden cursor-grab active:cursor-grabbing transition-colors ${
                  isDarkMode ? "bg-slate-900" : "bg-white"
                }`}>
                  <div className={`w-12 h-1.5 rounded-full transition-colors ${
                    isDarkMode ? "bg-white/30" : "bg-slate-300"
                  }`} />
                </div>

                {/* Contenedor de la Imagen Grande con Scroll Snap Nativo de Alta Fluidez */}
                {(() => {
                  const dishImages = (viewingDish.images && viewingDish.images.length > 0)
                    ? viewingDish.images
                    : [viewingDish.img];
                  const hasMultipleImages = dishImages.length > 1;

                  const scrollToImage = (idx: number) => {
                    if (dishCarouselRef.current) {
                      const containerWidth = dishCarouselRef.current.clientWidth;
                      dishCarouselRef.current.scrollTo({
                        left: idx * containerWidth,
                        behavior: "smooth",
                      });
                      setDishImageIndex(idx);
                    }
                  };

                  return (
                    <div className={`relative w-full h-72 sm:h-80 md:h-84 overflow-hidden shrink-0 select-none ${
                      isDarkMode ? "bg-slate-900" : "bg-white"
                    }`}>
                      {/* Contenedor de Scroll Snap Nativo (60fps en móvil, sin trabarse a la mitad) */}
                      <div
                        ref={dishCarouselRef}
                        onScroll={(e) => {
                          if (!hasMultipleImages) return;
                          const el = e.currentTarget;
                          if (el.clientWidth > 0) {
                            const newIdx = Math.round(el.scrollLeft / el.clientWidth);
                            if (newIdx !== dishImageIndex && newIdx >= 0 && newIdx < dishImages.length) {
                              setDishImageIndex(newIdx);
                            }
                          }
                        }}
                        className={`flex w-full h-full ${
                          hasMultipleImages
                            ? "overflow-x-auto snap-x snap-mandatory scroll-smooth touch-pan-x no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                            : "overflow-hidden"
                        }`}
                      >
                        {dishImages.map((imgSrc, idx) => (
                          <div
                            key={idx}
                            className="w-full h-full shrink-0 snap-center snap-always relative"
                          >
                            <img
                              src={imgSrc}
                              alt={`${viewingDish.name} - foto ${idx + 1}`}
                              className="w-full h-full object-cover select-none pointer-events-none"
                              style={{
                                maskImage: "linear-gradient(to bottom, transparent 0%, black 28px, black calc(100% - 44px), transparent 100%)",
                                WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 28px, black calc(100% - 44px), transparent 100%)",
                              }}
                              draggable={false}
                            />
                          </div>
                        ))}
                      </div>

                      {/* Puntos Indicadores del Carrusel (Sincronizados en tiempo real) */}
                      {hasMultipleImages && (
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/10 shadow-lg">
                          {dishImages.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                scrollToImage(i);
                              }}
                              aria-label={`Ver foto ${i + 1}`}
                              className={`h-1.5 rounded-full transition-all duration-300 shadow-sm cursor-pointer ${
                                i === dishImageIndex
                                  ? "w-4 bg-emerald-400"
                                  : "w-1.5 bg-white/60 hover:bg-white"
                              }`}
                            />
                          ))}
                        </div>
                      )}

                      {/* Flechas de navegación rápida */}
                      {hasMultipleImages && dishImageIndex > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToImage(Math.max(0, dishImageIndex - 1));
                          }}
                          className="tap absolute left-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-slate-950/50 hover:bg-slate-950/75 backdrop-blur-md text-white grid place-items-center shadow-md active:scale-90 transition-all cursor-pointer border border-white/10"
                          aria-label="Foto anterior"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      )}

                      {hasMultipleImages && dishImageIndex < dishImages.length - 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToImage(Math.min(dishImages.length - 1, dishImageIndex + 1));
                          }}
                          className="tap absolute right-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-slate-950/50 hover:bg-slate-950/75 backdrop-blur-md text-white grid place-items-center shadow-md active:scale-90 transition-all cursor-pointer border border-white/10"
                          aria-label="Siguiente foto"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}

                      {/* Botón Cerrar */}
                      <button
                        type="button"
                        onClick={() => setViewingDish(null)}
                        className={`tap absolute top-3 right-4 h-9 w-9 rounded-full backdrop-blur-md grid place-items-center shadow-md transition-transform active:scale-95 cursor-pointer z-10 ${
                          isDarkMode
                            ? "bg-slate-900/80 hover:bg-slate-900 text-white border border-white/10"
                            : "bg-white/85 hover:bg-white text-slate-800 border border-slate-200/60 shadow-sm"
                        }`}
                      >
                        <X className="h-5 w-5" />
                      </button>

                      {/* Botón Favorito */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleLike(viewingDish.id, e)}
                        className={`tap absolute top-3 left-4 h-9 w-9 rounded-full backdrop-blur-md grid place-items-center shadow-md transition-transform active:scale-95 cursor-pointer z-10 ${
                          isDarkMode
                            ? "bg-slate-900/80 hover:bg-slate-900 text-white border border-white/10"
                            : "bg-white/85 hover:bg-white text-slate-800 border border-slate-200/60 shadow-sm"
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${likedDishes[viewingDish.id] ? "fill-rose-500 text-rose-500" : isDarkMode ? "text-white" : "text-slate-700"}`} />
                      </button>

                      {/* Info sobrepuesta en la parte inferior */}
                      <div className="absolute bottom-2.5 left-4 right-4 z-10 pointer-events-none">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[11px] uppercase tracking-wider shadow-sm mb-1.5">
                          {viewingDish.restaurant_name}
                        </span>
                        <h3 className={`text-xl sm:text-2xl font-black leading-tight drop-shadow-sm ${
                          isDarkMode ? "text-white" : "text-slate-900"
                        }`}>
                          {viewingDish.name}
                        </h3>
                      </div>
                    </div>
                  );
                })()}

                {/* Contenido / Detalles con scroll independiente */}
                <div className="p-4 sm:p-5 space-y-4 flex-1 overflow-y-auto overscroll-contain">
                  {/* Precio y tiempo organizado y compacto */}
                  <div className={`flex items-center justify-between pb-3 border-b ${
                    isDarkMode ? "border-slate-800" : "border-slate-200/80"
                  }`}>
                    <div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}>
                        Precio
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-emerald-500 tracking-tight">
                        {money(viewingDish.price)}
                      </span>
                    </div>
                    {viewingDish.prep_time && (
                      <div className="text-right">
                        <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                          isDarkMode ? "text-slate-400" : "text-slate-500"
                        }`}>
                          Tiempo estimado
                        </span>
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full mt-0.5 ${
                          isDarkMode ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"
                        }`}>
                          ⏱️ {viewingDish.prep_time}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Descripción con tipografía compacta */}
                  <div>
                    <h4 className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDarkMode ? "text-slate-300" : "text-slate-700"
                    }`}>
                      Descripción
                    </h4>
                    <p className={`text-xs sm:text-[13px] leading-relaxed font-normal ${
                      isDarkMode ? "text-slate-300" : "text-slate-600"
                    }`}>
                      {viewingDish.desc}
                    </p>
                  </div>

                  {/* Ingredientes del producto en texto corrido y compacto */}
                  <div>
                    <h4 className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDarkMode ? "text-slate-300" : "text-slate-700"
                    }`}>
                      Ingredientes
                    </h4>
                    {viewingDish.ingredients && viewingDish.ingredients.length > 0 ? (
                      <p className={`text-xs sm:text-[12px] leading-relaxed font-medium ${
                        isDarkMode ? "text-slate-300" : "text-slate-600"
                      }`}>
                        {viewingDish.ingredients.join(" · ")}
                      </p>
                    ) : (
                      <p className={`text-xs sm:text-[12px] leading-relaxed font-normal ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}>
                        Elaborado con ingredientes frescos y preparación artesanal seleccionada por <span className="font-semibold">{viewingDish.restaurant_name}</span>.
                      </p>
                    )}
                  </div>
                </div>

                {/* Botón Agregar al Pedido fijo al fondo con safe-area para teléfono */}
                <div className={`p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t shrink-0 ${
                  isDarkMode ? "border-slate-800 bg-slate-950/90" : "border-slate-200 bg-white"
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(viewingDish.id, viewingDish.name);
                      showToast(`Agregado al pedido: ${viewingDish.name}`);
                      setViewingDish(null);
                    }}
                    className="tap w-full h-12 rounded-2xl bg-slate-900 hover:bg-black active:scale-[0.98] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-soft cursor-pointer transition-all"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>Agregar al pedido</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL / PANTALLA COMPLETA DEL CARRITO DE COMPRAS (ACCESIBLE GLOBALMENTE) */}
        <AnimatePresence>
          {viewingCart && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
              onClick={() => setViewingCart(false)}
            >
              <motion.div
                initial={{ y: "100%", opacity: 0.5 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "100%", opacity: 0 }}
                transition={{ type: "spring", damping: 28, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-lg max-h-[92dvh] rounded-t-[32px] sm:rounded-[32px] border-0 shadow-2xl flex flex-col overflow-hidden relative ${
                  isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                }`}
              >
                {/* Cabecera del modal de carrito */}
                <div className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 ${
                  isDarkMode ? "border-slate-800" : "border-slate-100"
                }`}>
                  <button
                    type="button"
                    onClick={() => setViewingCart(false)}
                    className={`tap flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-xl transition-colors cursor-pointer ${
                      isDarkMode ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Volver</span>
                  </button>
                  <div className="text-center">
                    <h3 className="font-black text-base leading-tight">Tu Carrito</h3>
                    <p className={`text-[11px] font-semibold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                      {cartCount} {cartCount === 1 ? "producto" : "productos"}
                    </p>
                  </div>
                  {cartCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCartItems({});
                        showToast("Carrito vaciado");
                        setViewingCart(false);
                      }}
                      className="tap text-slate-400 hover:text-rose-500 p-2 rounded-xl transition-colors cursor-pointer"
                      title="Vaciar carrito"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <div className="w-8" />
                  )}
                </div>

                {/* Contenido con scroll */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 overscroll-contain">
                  {cartCount === 0 ? (
                    <div className="py-16 text-center text-slate-400 font-medium">
                      <ShoppingBag className="h-16 w-16 mx-auto mb-3 opacity-30 stroke-[1.5]" />
                      <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Tu carrito está vacío</p>
                      <p className="text-xs text-slate-400 mt-1">Explora deliciosos platos y agrégalos a tu orden</p>
                      <button
                        type="button"
                        onClick={() => setViewingCart(false)}
                        className="mt-5 px-6 py-2.5 bg-slate-900 hover:bg-black text-white rounded-2xl text-xs font-black transition-transform active:scale-95 cursor-pointer shadow-soft"
                      >
                        Explorar comidas
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {Object.entries(cartItems).map(([dishId, qty]) => {
                          const dish = getDishById(dishId);
                          if (!dish) return null;
                          return (
                            <div
                              key={dishId}
                              className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                                isDarkMode
                                  ? "bg-slate-800/90 border-slate-700 text-white"
                                  : "bg-slate-50 border-slate-100 text-slate-900"
                              }`}
                            >
                              <img
                                src={dish.img}
                                alt={dish.name}
                                className="h-14 w-14 rounded-xl object-cover shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-extrabold text-sm truncate">{dish.name}</p>
                                <p className="text-xs text-slate-400 truncate">{dish.restaurant_name}</p>
                                <p className="text-xs font-black text-emerald-500 mt-1">{money(dish.price * qty)}</p>
                              </div>
                              <div className={`flex items-center gap-2 rounded-xl px-2 py-1 border shadow-2xs ${
                                isDarkMode ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"
                              }`}>
                                <button
                                  type="button"
                                  onClick={(e) => removeFromCart(dishId, e)}
                                  className="tap text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className={`font-black text-xs min-w-4 text-center ${isDarkMode ? "text-white" : "text-slate-900"}`}>{qty}</span>
                                <button
                                  type="button"
                                  onClick={(e) => addToCart(dishId, dish.name, e)}
                                  className="tap text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeEntireItemFromCart(dishId)}
                                className="tap p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                title="Eliminar producto"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Resumen de costos */}
                      <div className={`p-4 rounded-2xl space-y-2 text-xs font-semibold border ${
                        isDarkMode
                          ? "bg-slate-800/80 border-slate-700 text-slate-300"
                          : "bg-slate-50 border-slate-100 text-slate-600"
                      }`}>
                        <div className="flex justify-between">
                          <span>Subtotal productos ({cartCount} {cartCount === 1 ? "ítem" : "ítems"})</span>
                          <span className={`font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{money(cartTotal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Tarifa de entrega</span>
                          <span className="font-bold text-emerald-500">Gratis</span>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-slate-200/40 text-sm font-extrabold">
                          <span className={isDarkMode ? "text-white" : "text-slate-900"}>Total a pagar</span>
                          <span className="text-emerald-500 text-base">{money(cartTotal)}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Footer fijo con botón de confirmación */}
                {cartCount > 0 && (
                  <div className={`p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t shrink-0 ${
                    isDarkMode ? "border-slate-800 bg-slate-950/90" : "border-slate-100 bg-white"
                  }`}>
                    <button
                      type="button"
                      onClick={() => {
                        handleConfirmOrder();
                        setViewingCart(false);
                      }}
                      className="tap w-full h-13 rounded-2xl bg-slate-900 hover:bg-black text-white font-extrabold text-sm shadow-float flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer"
                    >
                      <CircleCheck className="h-5 w-5 text-emerald-400" />
                      <span>Confirmar y Pagar ({money(cartTotal)})</span>
                    </button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* VISTA INDEPENDIENTE DE DOMICILIOS CON BANNERS DESLIZABLES */}
        {mode === "food" && (
          <DomiciliosView
            isDarkMode={isDarkMode}
            dishes={dishes}
            merchants={merchants}
            foodSearch={foodSearch}
            onSearchChange={setFoodSearch}
            selectedCategory={selectedFoodType}
            onSelectCategory={(catId) => setSelectedFoodType(catId as any)}
            onSelectDish={(dish) => setViewingDish(dish)}
            onSelectMerchant={(merchant) => {
              setSelectedMerchant(merchant);
              setViewingCart(false);
              setSheetSnap("full", true);
            }}
            onAddToCart={(dishId, dishName, e) => addToCart(dishId, dishName, e)}
            cartItems={cartItems}
            likedDishes={likedDishes}
            onToggleLike={(dishId, e) => handleToggleLike(dishId, e)}
            onOpenMenu={() => setDrawerOpen(true)}
            activeFoodOrder={activeFoodOrder}
            onViewOrderTracking={() => {
              setViewingCart(false);
              setIsRestaurantDetailOpen(false);
              setSelectedMerchant(null);
              setViewingDish(null);
              setMode("ride");
              if (mapInstance.current) {
                const activeCoords = userCoordsRef.current || userCoords || DEFAULT_ORIGIN;
                const nearby = getNearbyLocations(activeCoords);
                toggleFoodRouteLine(mapInstance.current, true);
                toggleFoodMarkers(mapInstance.current, true, activeCoords);
                mapInstance.current.fitBounds([nearby.restaurantCoords, activeCoords], {
                  padding: { top: 120, bottom: 280, left: 60, right: 60 },
                  duration: 900,
                });
              }
            }}
            userOrders={userOrders}
            cartCount={cartCount}
            cartTotal={cartTotal}
            onOpenCart={() => {
              setViewingCart(true);
            }}
            onMerchantActiveChange={setIsRestaurantDetailOpen}
          />
        )}

        {/* VISTA INDEPENDIENTE DE CARROS (AGENDA DE VIAJES Y RUTAS LARGAS) */}
        {mode === "cars" && (
          <CarrosView
            isDarkMode={isDarkMode}
            onOpenMenu={() => setDrawerOpen(true)}
            showToast={showToast}
          />
        )}

        {/* VISTA INDEPENDIENTE DE ENTREGAS (ENVÍOS DE PAQUETES Y MENSAJERÍA) */}
        {mode === "delivery" && (
          <EntregasView
            isDarkMode={isDarkMode}
            onOpenMenu={() => setDrawerOpen(true)}
            showToast={showToast}
          />
        )}

        {/* BARRA DE NAVEGACIÓN INFERIOR FLOTANTE TIPO PÍLDORA BLANCA (4 ÍCONOS) */}
        {/* Se oculta al ver el detalle de un plato, al ingresar al menú/detalle de un restaurante o al abrir el carrito */}
        {!viewingDish && !isRestaurantDetailOpen && !viewingCart && (
          <BottomNavBar
            activeTab={
              mode === "food"
                ? "domicilios"
                : mode === "cars"
                ? "carros"
                : mode === "delivery"
                ? "entregas"
                : "motos"
            }
            onTabChange={handleBottomNavChange}
            onOpenMenu={handleOpenDrawer}
            hasActiveRide={confirmState === "done"}
            hasActiveDelivery={!!activeFoodOrder}
          />
        )}

        {/* MODAL / PANTALLA DE MENSAJES Y LLAMADAS CON CADA CONDUCTOR */}
        <CustomerMessagesModal
          isOpen={messagesModalOpen}
          onClose={handleCloseMessagesModal}
          isDarkMode={isDarkMode}
          activeRideDriver={
            confirmState === "done"
              ? {
                  name: "Juan Pablo Pérez",
                  avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
                  vehicle: "Chevrolet Onix · UER 482",
                  phone: "300 123 4567",
                }
              : activeFoodOrder
              ? {
                  name: "Carlos Ramírez",
                  avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
                  vehicle: `Moto AKT 125 · Domiciliario (${activeFoodOrder.restaurantName})`,
                  phone: "310 987 6543",
                }
              : null
          }
          showToast={showToast}
        />

      </div>
    </div>
  );
}

function CompleteProfileModal() {
  const { user, profile, updateProfile, refreshProfile, signOut } = useAuth();
  
  // Paso actual (1: Datos básicos + rol, 2: Datos de conductor/repartidor)
  const [step, setStep] = useState<1 | 2>(1);

  const [fullName, setFullName] = useState(
    profile?.full_name && profile.full_name !== "Usuario"
      ? profile.full_name
      : user?.user_metadata?.full_name || user?.user_metadata?.name || ""
  );
  const [phone, setPhone] = useState(profile?.phone || "");
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    profile?.role || "cliente"
  );
  
  // Conductor: tipo y placa
  const [vehicleType, setVehicleType] = useState<"motocarro" | "moto" | "bicicleta" | "carro">("motocarro");
  const [vehiclePlate, setVehiclePlate] = useState<string>(profile?.vehicle_plate || "");
  
  // Repartidor: gremio
  const [hasGuild, setHasGuild] = useState<boolean>(!!profile?.guild_code);
  const [guildCode, setGuildCode] = useState<string>(profile?.guild_code || "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneWarning, setPhoneWarning] = useState<string | null>(null);

  // Formateo y validación de placa colombiana (6 caracteres: 3 - 3)
  const handlePlateChange = (val: string) => {
    // Extraer solo letras y números
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (clean.length > 3) {
      setVehiclePlate(`${clean.slice(0, 3)}-${clean.slice(3)}`);
    } else {
      setVehiclePlate(clean);
    }
    setError(null);
  };

  // Validación en tiempo real si el teléfono ya existe en la base de datos
  const handlePhoneChange = async (val: string) => {
    const clean = val.replace(/\D/g, "").slice(0, 10);
    setPhone(clean);
    setError(null);

    if (clean.length === 10) {
      try {
        const { data, error: qErr } = await supabase
          .from("profiles")
          .select("id, phone")
          .eq("phone", clean)
          .neq("id", user?.id || "")
          .maybeSingle();

        if (!qErr && data) {
          setPhoneWarning("⚠️ Este número ya existe registrado en la base de datos.");
        } else {
          setPhoneWarning(null);
        }
      } catch {
        setPhoneWarning(null);
      }
    } else if (clean.length > 0 && clean.length < 10) {
      setPhoneWarning("El número debe tener 10 dígitos (ej: 3123456789).");
    } else {
      setPhoneWarning(null);
    }
  };

  // Manejo de avance al Paso 2 o Guardado directo (si es cliente)
  const handleContinueStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, "");

    if (!cleanName || cleanName.length < 3) {
      setError("Por favor ingresa tu nombre completo.");
      return;
    }

    if (cleanPhone.length < 10) {
      setError("Por favor ingresa un número de teléfono de 10 dígitos.");
      return;
    }

    if (phoneWarning) {
      setError("Por favor corrige el número de teléfono.");
      return;
    }

    // Verificar en Supabase si el número ya existe en otro usuario
    try {
      const { data: existingUser } = await supabase
        .from("profiles")
        .select("id")
        .eq("phone", cleanPhone)
        .neq("id", user?.id || "")
        .maybeSingle();

      if (existingUser) {
        setError("El número ya existe en el sistema. Por favor ingresa uno diferente.");
        return;
      }
    } catch (err) {
      console.warn("Aviso al verificar teléfono:", err);
    }

    // Si es conductor o repartidor, pasar a la vista de datos específicos
    if (selectedRole === "conductor_motocarro" || selectedRole === "repartidor") {
      setStep(2);
      return;
    }

    // Si es cliente, guardar directamente
    await saveAllData();
  };

  // Guardar datos definitivos
  const saveAllData = async () => {
    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, "");

    // Validar datos de conductor si aplica
    if (selectedRole === "conductor_motocarro") {
      const cleanPlate = vehiclePlate.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (cleanPlate.length !== 6) {
        setError("La placa debe tener 6 caracteres (ej: UER-482 o ABC-12D).");
        return;
      }
    }

    // Validar datos de repartidor si aplica
    if (selectedRole === "repartidor" && hasGuild) {
      if (!guildCode.trim()) {
        setError("Ingresa el código del gremio o desmarca la opción si no perteneces a uno.");
        return;
      }
    }

    setLoading(true);
    try {
      const { error: updateErr } = await updateProfile({
        full_name: cleanName,
        phone: cleanPhone,
        role: selectedRole,
        vehicle_plate: selectedRole === "conductor_motocarro" ? vehiclePlate.trim().toUpperCase() : undefined,
        vehicle_type: selectedRole === "conductor_motocarro" ? vehicleType : (selectedRole === "repartidor" ? (vehicleType === "carro" ? "moto" : vehicleType) : undefined),
        guild_code: (selectedRole === "repartidor" && hasGuild) ? guildCode.trim().toUpperCase() : undefined,
      });

      if (updateErr) {
        setError(updateErr);
        return;
      }

      await refreshProfile();
    } catch (err: any) {
      setError(err?.message || "Ocurrió un error al guardar tus datos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex justify-center items-center bg-slate-900/60 backdrop-blur-sm overflow-y-auto font-sans">
      {/* Contenedor en modo claro que ocupa todo el espacio en teléfono */}
      <div className="w-full max-w-[430px] min-h-[100dvh] md:min-h-[820px] md:my-6 md:rounded-[40px] bg-white text-slate-800 flex flex-col justify-between p-6 sm:p-7 shadow-2xl relative overflow-x-hidden">
        
        {/* Cabecera con Botón Volver (si está en paso 2) y Logo */}
        <div className="relative pt-2 pb-3">
          {step === 2 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(1);
              }}
              className="absolute left-0 top-2 p-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center justify-center cursor-pointer"
              title="Volver"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <div className="text-center">
            <div className="flex justify-center items-center mb-3">
              <img 
                src={logoImg} 
                alt="Traigo" 
                className="h-12 w-auto max-w-[220px] object-contain transition-transform hover:scale-105"
              />
            </div>

            {step === 1 ? (
              <p className="text-xs text-slate-500 font-medium mt-1 max-w-[300px] mx-auto">
                ¡Te damos la bienvenida a Traigo!
              </p>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  <span>Paso 2 de 2</span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  {selectedRole === "conductor_motocarro" ? "Datos del Conductor" : "Datos del Repartidor"}
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-1 max-w-[300px] mx-auto">
                  {selectedRole === "conductor_motocarro"
                    ? "Completa la información de tu vehículo para empezar a recibir viajes."
                    : "Configura tu transporte y gremio para coordinar tus domicilios."}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Mensaje de error */}
        {error && (
          <div className="my-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* ============================================================== */}
        {/* VISTA 1: NOMBRE, CELULAR Y ROL */}
        {/* ============================================================== */}
        {step === 1 && (
          <form onSubmit={handleContinueStep1} className="flex-1 flex flex-col justify-between space-y-4 my-2">
            <div className="space-y-4">
              
              {/* Nombre Completo */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1">
                  Nombre Completo
                </label>
                <div className="relative flex items-center bg-slate-50 border border-slate-200 focus-within:border-slate-900 focus-within:bg-white rounded-2xl px-3.5 py-3 transition-colors">
                  <User className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ej: Carlos Mendoza"
                    className="w-full bg-transparent font-bold text-sm text-slate-900 outline-none placeholder:text-slate-300"
                  />
                </div>
              </div>

              {/* Número de Celular con validación en tiempo real */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1">
                  Número de Celular / WhatsApp
                </label>
                <div className={`relative flex items-center bg-slate-50 border rounded-2xl px-3.5 py-3 transition-colors ${
                  phoneWarning ? "border-amber-400 bg-amber-50/40" : "border-slate-200 focus-within:border-slate-900 focus-within:bg-white"
                }`}>
                  <div className="flex items-center gap-1 text-xs font-black text-slate-600 pr-2.5 border-r border-slate-200">
                    <span>🇨🇴</span>
                    <span>+57</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="300 123 4567"
                    className="w-full pl-3 bg-transparent font-bold text-sm text-slate-900 outline-none placeholder:text-slate-300"
                  />
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                {phoneWarning && (
                  <p className="text-[11px] font-bold text-amber-600 flex items-center gap-1 mt-1 pl-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phoneWarning}</span>
                  </p>
                )}
              </div>

              {/* Selector de Rol */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1.5">
                  ¿Cuál será tu rol en Traigo?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "cliente", label: "Cliente", desc: "Viajes & Pedidos", icon: User },
                    { id: "conductor_motocarro", label: "Conductor", desc: "Motocarro / Moto", icon: CarFront },
                    { id: "repartidor", label: "Repartidor", desc: "Domicilios", icon: Bike }
                  ].map((item) => {
                    const active = selectedRole === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedRole(item.id as UserRole)}
                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                          active
                            ? "bg-slate-900 border-slate-900 text-white shadow-soft"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${active ? "text-brand-400" : "text-slate-400"}`} />
                        <span className="text-[11px] font-extrabold leading-tight">{item.label}</span>
                        <span className={`text-[9px] font-semibold ${active ? "text-slate-300" : "text-slate-400"}`}>
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Botón Continuar / Guardar */}
            <div className="pt-3 space-y-2">
              <button
                type="submit"
                disabled={loading || !!phoneWarning}
                className="tap w-full h-14 rounded-2xl bg-slate-900 hover:bg-black active:scale-[0.98] disabled:opacity-40 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-float transition-all cursor-pointer"
              >
                {selectedRole === "cliente" ? (
                  <>
                    <CircleCheck className="w-4 h-4 text-brand-400" />
                    <span>Continuar y activar cuenta</span>
                  </>
                ) : (
                  <>
                    <span>Continuar a datos de {selectedRole === "conductor_motocarro" ? "conductor" : "repartidor"}</span>
                    <ArrowRight className="w-4 h-4 text-brand-400" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => signOut()}
                className="w-full py-2 text-center text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                Cerrar sesión / Cancelar
              </button>
            </div>
          </form>
        )}

        {/* ============================================================== */}
        {/* VISTA 2: DATOS DEL CONDUCTOR O REPARTIDOR (Mismo estilo que Nombre Completo) */}
        {/* ============================================================== */}
        {step === 2 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveAllData();
            }}
            className="flex-1 flex flex-col justify-between space-y-4 my-2 animate-in fade-in duration-200"
          >
            <div className="space-y-4">
              
              {/* === VISTA 2 PARA CONDUCTOR === */}
              {selectedRole === "conductor_motocarro" && (
                <>
                  {/* Tipo de Vehículo */}
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1">
                      Tipo de Vehículo
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { id: "motocarro", label: "Motocarro", icon: CarFront },
                        { id: "moto", label: "Moto", icon: Bike }
                      ].map((v) => {
                        const active = vehicleType === v.id;
                        const Icon = v.icon;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setVehicleType(v.id as any)}
                            className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                              active
                                ? "bg-slate-900 border-slate-900 text-white shadow-soft"
                                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <Icon className={`w-5 h-5 ${active ? "text-brand-400" : "text-slate-400"}`} />
                            <span className="text-xs font-black">{v.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Placa del Vehículo (Mismo estilo e input que Nombre Completo) */}
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1">
                      Placa del Vehículo (6 caracteres)
                    </label>
                    <div className="relative flex items-center bg-slate-50 border border-slate-200 focus-within:border-slate-900 focus-within:bg-white rounded-2xl px-3.5 py-3 transition-colors">
                      <CarFront className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                      <input
                        type="text"
                        required
                        value={vehiclePlate}
                        onChange={(e) => handlePlateChange(e.target.value)}
                        placeholder="Ej: UER-482"
                        maxLength={7}
                        className="w-full bg-transparent font-mono font-black text-sm text-slate-900 uppercase tracking-widest outline-none placeholder:text-slate-300"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium mt-1 pl-1">
                      Formato colombiano: 3 letras o números, guión y 3 dígitos (ej: UER-482 o ABC-12D).
                    </p>
                  </div>
                </>
              )}

              {/* === VISTA 2 PARA REPARTIDOR === */}
              {selectedRole === "repartidor" && (
                <>
                  {/* Tipo de Transporte */}
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1">
                      Medio de Transporte
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { id: "moto", label: "Motocicleta", icon: Bike },
                        { id: "bicicleta", label: "Bicicleta", icon: Bike }
                      ].map((v) => {
                        const active = vehicleType === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setVehicleType(v.id as any)}
                            className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                              active
                                ? "bg-slate-900 border-slate-900 text-white shadow-soft"
                                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <Bike className={`w-5 h-5 ${active ? "text-brand-400" : "text-slate-400"}`} />
                            <span className="text-xs font-black">{v.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pregunta de pertenencia a un Gremio */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasGuild}
                        onChange={(e) => setHasGuild(e.target.checked)}
                        className="h-5 w-5 rounded-lg text-slate-900 focus:ring-slate-900 accent-slate-900 cursor-pointer"
                      />
                      <div className="flex-1">
                        <p className="text-xs font-black text-slate-900">¿Haces parte de un gremio o sindicato?</p>
                        <p className="text-[10px] text-slate-500 font-medium">Vincula tu cuenta a tu grupo de domiciliarios</p>
                      </div>
                    </label>

                    {hasGuild && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-2">
                        {/* Código del Gremio (mismo estilo e input que Nombre Completo) */}
                        <div>
                          <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1">
                            Código del Gremio
                          </label>
                          <div className="relative flex items-center bg-white border border-slate-200 focus-within:border-slate-900 rounded-2xl px-3.5 py-3 transition-colors">
                            <Shield className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                            <input
                              type="text"
                              required={hasGuild}
                              value={guildCode}
                              onChange={(e) => setGuildCode(e.target.value.toUpperCase())}
                              placeholder="Ej: GREMIO-BOGOTA"
                              className="w-full bg-transparent font-mono font-black text-xs text-slate-900 uppercase tracking-wider outline-none placeholder:text-slate-300"
                            />
                          </div>
                        </div>

                        {/* Chips sugeridos */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="text-[10px] text-slate-400 font-semibold w-full">Gremios registrados:</span>
                          {["GREMIO-BOGOTA", "MOTO-PRO", "TRAIGO-OFFICIAL"].map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setGuildCode(g)}
                              className="text-[10px] font-mono font-bold bg-white border border-slate-200 hover:border-slate-900 text-slate-700 px-2 py-1 rounded-lg cursor-pointer"
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

            </div>

            {/* Botón Finalizar */}
            <div className="pt-3 space-y-2">
              <button
                type="submit"
                disabled={loading}
                className="tap w-full h-14 rounded-2xl bg-slate-900 hover:bg-black active:scale-[0.98] disabled:opacity-40 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-float transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                    <span>Guardando perfil y vehículo...</span>
                  </>
                ) : (
                  <>
                    <CircleCheck className="w-4 h-4 text-brand-400" />
                    <span>Guardar y comenzar</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full py-2 text-center text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                ← Volver al paso anterior
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}


export default function App() {
  const { user, profile, role, isLoading } = useAuth();

  // Gestión global de permisos nativos (Ubicación y Notificaciones con canal de alta prioridad)
  useAppPermissions();

  useEffect(() => {
    if (!isLoading) {
      if (Capacitor.isNativePlatform()) {
        SplashScreen.hide().catch(() => {});
      }
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="relative min-h-screen bg-white flex flex-col items-center justify-center text-slate-900 select-none px-6">
        <div className="flex flex-col items-center max-w-[280px] w-full text-center">
          <img
            src={logoImg}
            alt="Traigo"
            className="h-12 w-auto max-w-[200px] object-contain mb-6 animate-pulse"
          />
          <div className="w-8 h-8 border-3 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-400 font-semibold tracking-wide">
            Cargando Traigo...
          </p>
        </div>

        {/* Footer: Creado por Leapcol © Copyright */}
        <div className="absolute bottom-6 inset-x-0 text-center text-[11px] text-slate-400 font-medium px-4">
          <span>Creado por <strong className="text-slate-700 font-bold">Leapcol</strong> © 2026. Todos los derechos reservados.</span>
        </div>
      </div>
    );
  }

  // Si no está autenticado, muestra la pantalla de Login / Registro
  if (!user) {
    return <AuthScreen />;
  }

  // Si el usuario inició sesión (ej. con Google OAuth) y no tiene teléfono registrado o nombre incompleto
  const isProfileIncomplete =
    !profile?.phone ||
    profile.phone.trim() === "" ||
    !profile?.full_name ||
    profile.full_name.trim() === "" ||
    profile.full_name === "Usuario";

  if (isProfileIncomplete) {
    return <CompleteProfileModal />;
  }

  // Redirección y blindaje por roles detectados en la base de datos
  if (role === "repartidor") {
    return <RepartidorDashboard />;
  }

  if (role === "conductor_motocarro") {
    return <MotocarroDashboard />;
  }

  // Si es cliente (o rol por defecto), muestra la vista del cliente completa
  return <CustomerView />;
}

