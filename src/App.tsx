"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useMotionValue, animate, type PanInfo } from "framer-motion";
import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);

import { useAuth } from "./context/AuthContext";
import { AuthScreen } from "./features/auth/AuthScreen";
import { RepartidorDashboard, MotocarroDashboard } from "./features/driver";

import {
  CarFront,
  UtensilsCrossed,
  Utensils,
  Store,
  LocateFixed,
  Plus,
  Minus,
  MapPin,
  ChevronDown,
  ChevronLeft,
  History,
  Receipt,
  Wallet,
  TicketPercent,
  LifeBuoy,
  LogOut,
  Search,
  SlidersHorizontal,
  Heart,
  Star,
  Clock,
  Bike,
  ShoppingCart,
  CircleCheck,
  Sparkles,
  Menu,
  Users,
  Phone,
  MessageSquare,
  Send,
  X,
  Trash2,
  Navigation,
  Settings,
  Loader2,
} from "lucide-react";

type Mode = "ride" | "food";
type FoodCategory = "comida" | "tiendas" | "envios";
type SheetSnap = "full" | "mid" | "peek";

export interface MenuItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  img: string;
}

export interface Merchant {
  id: number;
  cat: FoodCategory;
  name: string;
  kind: string;
  rating: number;
  time: string;
  fee: number;
  price: number;
  img: string;
  promo?: string;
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

const MERCHANTS: Merchant[] = [
  {
    id: 1,
    cat: "comida",
    name: "Burger Lab",
    kind: "Hamburguesas gourmet & papas",
    rating: 4.8,
    time: "20-30",
    fee: 0,
    price: 18900,
    img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=70",
    promo: "Envío gratis",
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
    name: "Sushi Zen",
    kind: "Japonesa & Poke Bowls",
    rating: 4.7,
    time: "30-40",
    fee: 3500,
    price: 32000,
    img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=70",
    menu: [
      { id: "sz-1", name: "Combo Zen 20 Piezas", desc: "Salmón roll, Philadelphia roll, Nigiris de atún fresco y palmitos crocantes", price: 38000, img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=70" },
      { id: "sz-2", name: "Poke Bowl Salmón Fresco", desc: "Arroz shari, salmón, aguacate hass, edamames, algas nori y salsa ponzu", price: 32000, img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=70" },
      { id: "sz-3", name: "Gyozas de Cerdo al Vapor", desc: "5 empanaditas japonesas artesanales rellenas de cerdo con salsa teriyaki", price: 14500, img: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 3,
    cat: "comida",
    name: "Pizzería Napoli",
    kind: "Pizza artesanal a la leña",
    rating: 4.6,
    time: "25-35",
    fee: 2500,
    price: 24500,
    img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=70",
    promo: "2x1 hoy",
    menu: [
      { id: "pn-1", name: "Pizza Margarita Napolitana", desc: "Masa madre 48h, salsa pomodoro San Marzano, mozzarella fresca y albahaca", price: 24500, img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=70" },
      { id: "pn-2", name: "Pizza Pepperoni Picante", desc: "Pepperoni importado, queso mozzarella hilado y toque de orégano campesino", price: 29000, img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=400&q=70" },
      { id: "pn-3", name: "Pan de Ajo con Mozzarella", desc: "Bocados de masa madre tostada con mantequilla de ajo y queso gratinado", price: 11000, img: "https://images.unsplash.com/photo-1573821663912-569905455b1a?auto=format&fit=crop&w=400&q=70" },
    ]
  },
  {
    id: 4,
    cat: "comida",
    name: "Arepas & Café",
    kind: "Típica Colombiana",
    rating: 4.9,
    time: "15-25",
    fee: 1500,
    price: 12000,
    img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=70",
    menu: [
      { id: "ac-1", name: "Arepa de Chócolo con Queso", desc: "Arepa dulce de maíz tierno con abundante queso campesino derretido", price: 11500, img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=70" },
      { id: "ac-2", name: "Arepa Rellena con Pollo y Aguacate", desc: "Arepa blanca asada rellena de pechuga desmechada con guiso criollo", price: 14500, img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=400&q=70" },
      { id: "ac-3", name: "Café Filtrado Especial 12oz", desc: "Café origen Huila notas chocolate y frutos rojos recién preparado", price: 5800, img: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=70" },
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
    menu: [
      { id: "en-2", name: "Recogida Programada", desc: "Recogida puntual con seguimiento en tiempo real y código PIN", price: 6500, img: "https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&w=400&q=70" },
    ]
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

  // Ruta del conductor hacia el usuario
  const driverRoute: [number, number][] = [
    driverCoords,
    [lng + 0.0055, lat + 0.0065],
    [lng + 0.0035, lat + 0.0042],
    [lng + 0.0018, lat + 0.0022],
    center,
  ];

  // Ruta del domiciliario (desde el restaurante pasando por donde está el mensajero hasta la casa)
  const foodRoute: [number, number][] = [
    restaurantCoords,
    [lng + 0.0070, lat + 0.0050],
    courierCoords,
    [lng + 0.0025, lat + 0.0020],
    center,
  ];

  return { driverCoords, restaurantCoords, courierCoords, driverRoute, foodRoute };
};

function CustomerView() {
  const { profile, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>("ride");
  const [passengers, setPassengers] = useState<"1" | "2" | "more">("1");
  const [selectedCat, setSelectedCat] = useState<FoodCategory>("comida");
  
  // Ubicación del usuario (dinámica desde el GPS del navegador o fallback Parque 93)
  const [userCoords, setUserCoords] = useState<[number, number]>(DEFAULT_ORIGIN);

  // Carrito detallado: itemId -> cantidad
  const [cartItems, setCartItems] = useState<{ [itemId: string]: number }>({});

  const [confirmState, setConfirmState] = useState<"idle" | "loading" | "done">("idle");
  const [foodSearch, setFoodSearch] = useState<string>("");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [activeDrawerView, setActiveDrawerView] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [userPoints, setUserPoints] = useState<number>(1450);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  // Pedido pendiente de domicilio
  const [pendingFoodOrder, setPendingFoodOrder] = useState<PendingOrder | null>({
    id: "DOM-9481",
    merchantName: "Burger Lab",
    merchantImg: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=70",
    itemsCount: 2,
    total: 33400,
    courierName: "Carlos Méndez",
    courierPlate: "MTO 89E",
    courierPhone: "312 884 9201",
    status: "on_the_way",
    statusText: "En camino a entregarte tu pedido",
    eta: "8 min"
  });

  // Subvistas en Domicilios: catálogo de restaurante seleccionado o vista de carrito
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);
  const [viewingCart, setViewingCart] = useState<boolean>(false);

  // Modal de chat en pantalla completa con el conductor o domiciliario
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatTitle, setChatTitle] = useState<string>("Juan Pablo Pérez");
  const [chatSubtitle, setChatSubtitle] = useState<string>("Chevrolet Onix · UER 482");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: "1", sender: "driver", text: "¡Hola! Ya voy en camino con tu servicio.", time: "Hace 2 min" },
    { id: "2", sender: "driver", text: "Estoy doblando cerca, llego en unos minutos.", time: "Hace 1 min" },
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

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

  // Cálculo del total y cantidad de ítems del carrito
  const allMenuItems: (MenuItem & { merchantId: number; merchantName: string })[] = [];
  MERCHANTS.forEach((m) => {
    m.menu.forEach((item) => {
      allMenuItems.push({ ...item, merchantId: m.id, merchantName: m.name });
    });
  });

  const cartCount = Object.values(cartItems).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cartItems).reduce((sum, [itemId, qty]) => {
    const item = allMenuItems.find((i) => i.id === itemId);
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText(null);
    }, 2800);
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
        peek: status === "done" ? 180 : 130,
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

  // Auto-scroll del chat al nuevo mensaje
  useEffect(() => {
    if (chatOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, chatOpen]);

  // Actualizar fuentes de rutas en el mapa cuando cambie la posición del usuario
  const updateMapRoutes = (map: Map, coords: [number, number]) => {
    const nearby = getNearbyLocations(coords);

    const routeSource = map.getSource("route") as any;
    if (routeSource) {
      routeSource.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: nearby.driverRoute,
        },
      });
    }

    const foodRouteSource = map.getSource("food-route") as any;
    if (foodRouteSource) {
      foodRouteSource.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: nearby.foodRoute,
        },
      });
    }
  };

  // Obtener geolocalización real del navegador al cargar
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          setUserCoords(coords);
          if (mapInstance.current) {
            mapInstance.current.setCenter(coords);
            renderUserMarker(mapInstance.current, confirmState === "loading", coords);
            updateMapRoutes(mapInstance.current, coords);
            updateMapForMode(mapInstance.current, mode, confirmState, pendingFoodOrder, coords);
          }
        },
        () => {
          // Fallback a coordenadas por defecto
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  }, []);

  // Inicialización del Mapa Carto Voyager
  useEffect(() => {
    if (!mapContainer.current) return;
    if (mapInstance.current) {
      mapInstance.current.resize();
      return;
    }

    const map = new Map({
      container: mapContainer.current,
      style: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
      center: userCoords,
      zoom: 14.5,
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

      const nearby = getNearbyLocations(userCoords);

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
        paint: { "line-color": "#ffffff", "line-width": 8 },
      });

      map.addLayer({
        id: "route",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: { "line-color": "#0f172a", "line-width": 4.5 },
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

      // Marcador de ubicación actual del usuario
      renderUserMarker(map, false, userCoords);

      // Sincronizar capas según estado inicial
      updateMapForMode(map, mode, confirmState, pendingFoodOrder, userCoords);
    });

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // Actualizar marcador de usuario (con círculo radar grande o normal)
  const renderUserMarker = (map: Map, isSearching: boolean, coords: [number, number] = userCoords) => {
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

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
  const toggleDriverMarker = (map: Map, show: boolean, coords: [number, number] = userCoords) => {
    if (driverMarkerRef.current) {
      driverMarkerRef.current.remove();
      driverMarkerRef.current = null;
    }

    if (show) {
      const nearby = getNearbyLocations(coords);
      const dEl = document.createElement("div");
      dEl.className = "h-10 w-10 rounded-full bg-slate-900 border-2 border-white shadow-float grid place-items-center text-white scale-110 transition-transform";
      dEl.innerHTML = `
        <svg class="h-5 w-5 text-brand-500" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>
        </svg>
      `;
      driverMarkerRef.current = new Marker({ element: dEl }).setLngLat(nearby.driverCoords).addTo(map);
    }
  };

  // Marcadores de Domicilios: Restaurante y Domiciliario en moto
  const toggleFoodMarkers = (map: Map, show: boolean, coords: [number, number] = userCoords) => {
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
    coords: [number, number] = userCoords
  ) => {
    const nearby = getNearbyLocations(coords);

    // Mantener siempre el marcador de ubicación del usuario visible en el mapa
    renderUserMarker(map, rideStatus === "loading", coords);

    if (currentMode === "ride") {
      toggleFoodRouteLine(map, false);
      toggleFoodMarkers(map, false);

      if (rideStatus === "done") {
        toggleRouteLine(map, true);
        toggleDriverMarker(map, true, coords);
        map.fitBounds([coords, nearby.driverCoords], { padding: { top: 120, bottom: 270, left: 50, right: 50 }, duration: 800 });
      } else {
        toggleRouteLine(map, false);
        toggleDriverMarker(map, false);
        map.flyTo({ center: coords, zoom: 14.5, duration: 800 });
      }
    } else {
      // Modo Domicilios
      toggleRouteLine(map, false);
      toggleDriverMarker(map, false);

      if (pendingOrder) {
        toggleFoodRouteLine(map, true);
        toggleFoodMarkers(map, true, coords);
        map.fitBounds([nearby.restaurantCoords, coords], {
          padding: { top: 120, bottom: 310, left: 60, right: 60 },
          duration: 900
        });
      } else {
        toggleFoodRouteLine(map, false);
        toggleFoodMarkers(map, false);
        map.easeTo({ center: coords, zoom: 14.3, duration: 800 });
      }
    }
  };

  // Cambio de modo (Viajes / Domicilios)
  const handleModeChange = (newMode: Mode) => {
    setMode(newMode);
    setSelectedMerchant(null);
    setViewingCart(false);
    setSheetSnap("mid", true, newMode);

    if (mapInstance.current) {
      renderUserMarker(mapInstance.current, confirmState === "loading", userCoords);
      updateMapForMode(mapInstance.current, newMode, confirmState, pendingFoodOrder, userCoords);
    }
  };

  // Botón GPS: Obtiene ubicación en tiempo real del navegador y centra el mapa
  const handleRecenter = () => {
    if ("geolocation" in navigator) {
      showToast("📡 Obteniendo tu ubicación por GPS…");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          setUserCoords(coords);
          if (mapInstance.current) {
            renderUserMarker(mapInstance.current, confirmState === "loading", coords);
            updateMapRoutes(mapInstance.current, coords);
            updateMapForMode(mapInstance.current, mode, confirmState, pendingFoodOrder, coords);
            mapInstance.current.flyTo({ center: coords, zoom: 15.5, duration: 900 });
          }
          showToast("📍 Ubicación GPS actualizada desde tu teléfono");
        },
        () => {
          if (mapInstance.current) {
            renderUserMarker(mapInstance.current, confirmState === "loading", userCoords);
            mapInstance.current.flyTo({ center: userCoords, zoom: 15.2, duration: 900 });
          }
          showToast("📍 Ubicación centrada en Parque 93");
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      if (mapInstance.current) {
        mapInstance.current.flyTo({ center: userCoords, zoom: 15.2, duration: 900 });
      }
      showToast("📍 Ubicación actual centrada");
    }
  };

  // PEDIR VIAJE: Flujo de búsqueda con círculo grande y conductor asignado
  const handleConfirmClick = () => {
    if (confirmState !== "idle") return;

    setConfirmState("loading");
    showToast("📡 Buscando conductor cercano…");

    if (mapInstance.current) {
      renderUserMarker(mapInstance.current, true, userCoords);
      toggleDriverMarker(mapInstance.current, false);
      toggleRouteLine(mapInstance.current, false);
      mapInstance.current.flyTo({ center: userCoords, zoom: 15.5, duration: 800 });
    }

    setTimeout(() => {
      setConfirmState("done");
      showToast("🚗 ¡Conductor aceptó tu viaje! Juan P. está en camino");
      setUserPoints((p) => p + 150);

      if (mapInstance.current) {
        const map = mapInstance.current;
        const nearby = getNearbyLocations(userCoords);
        renderUserMarker(map, false, userCoords);
        toggleDriverMarker(map, true, userCoords);
        toggleRouteLine(map, true);
        map.fitBounds([userCoords, nearby.driverCoords], {
          padding: { top: 130, bottom: 270, left: 60, right: 60 },
          duration: 1000,
        });
      }
    }, 2600);
  };

  // Cancelar viaje para volver al estado inicial
  const handleCancelRide = () => {
    setConfirmState("idle");
    showToast("Viaje cancelado");
    if (mapInstance.current) {
      renderUserMarker(mapInstance.current, false, userCoords);
      toggleDriverMarker(mapInstance.current, false);
      toggleRouteLine(mapInstance.current, false);
      mapInstance.current.flyTo({ center: userCoords, zoom: 14.5, duration: 800 });
    }
  };

  // Manejo del carrito de domicilios
  const addToCart = (itemId: string, itemName: string) => {
    setCartItems((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + 1,
    }));
    showToast(`+1 ${itemName} al pedido`);
  };

  const removeFromCart = (itemId: string) => {
    setCartItems((prev) => {
      const next = { ...prev };
      if (next[itemId] > 1) {
        next[itemId] -= 1;
      } else {
        delete next[itemId];
      }
      return next;
    });
  };

  // Enviar mensaje en el chat
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: chatInput.trim(),
      time: "Ahora",
    };

    setChatMessages((prev) => [...prev, newMsg]);
    setChatInput("");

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
    }, 1800);
  };

  // Filtrado de comercios
  const filteredMerchants = MERCHANTS.filter((m) => {
    const matchCat = m.cat === selectedCat;
    const matchSearch =
      foodSearch === "" ||
      m.name.toLowerCase().includes(foodSearch.toLowerCase()) ||
      m.kind.toLowerCase().includes(foodSearch.toLowerCase()) ||
      m.menu.some((item) => item.name.toLowerCase().includes(foodSearch.toLowerCase()));
    return matchCat && matchSearch;
  });

  return (
    <div className="relative w-full h-[100dvh] bg-[#0f172a] flex justify-center overflow-hidden font-sans select-none text-slate-900">
      
      {/* Marco de teléfono #app */}
      <div id="app" className="relative w-full max-w-[430px] h-full mx-auto overflow-hidden bg-[#e5e7eb] md:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_rgba(0,0,0,0.5)]">
        
        {/* MAPA DE CARRETERAS */}
        <div ref={mapContainer} id="map" className="absolute inset-0 z-0 w-full h-full" />

        {/* ENCABEZADO FLOTANTE */}
        <header className="absolute top-0 inset-x-0 z-30 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-2 pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            {/* Botón Menú Usuario (Tres rayas a la izquierda) */}
            <button
              id="btn-menu"
              onClick={() => setDrawerOpen(true)}
              className="tap shrink-0 h-12 w-12 rounded-full bg-white shadow-float grid place-items-center text-slate-800"
              aria-label="Menú de navegación"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Segmented control con puntos verdes parpadeantes si hay servicio activo */}
            <div id="seg" className="relative flex-1 h-12 rounded-full bg-white/95 backdrop-blur shadow-float p-1 grid grid-cols-2" role="tablist">
              <div
                id="seg-thumb"
                className={`seg-thumb absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-slate-900 transition-transform duration-300 ease-out ${
                  mode === "ride" ? "translate-x-0 left-1" : "translate-x-full left-1"
                }`}
              />
              
              {/* Tab Viajes */}
              <button
                role="tab"
                data-mode="ride"
                onClick={() => handleModeChange("ride")}
                className={`seg-btn relative z-10 flex items-center justify-center gap-1.5 text-[13px] font-bold rounded-full transition-colors ${
                  mode === "ride" ? "text-white" : "text-slate-500"
                }`}
              >
                <CarFront className="h-4 w-4" /> 
                <span>Viajes</span>
                {/* Puntico verde parpadeando arriba a la derecha si hay viaje activo */}
                {confirmState === "done" && (
                  <span className="absolute top-2 right-2 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-500 ring-2 ring-white"></span>
                  </span>
                )}
              </button>

              {/* Tab Domicilios */}
              <button
                role="tab"
                data-mode="food"
                onClick={() => handleModeChange("food")}
                className={`seg-btn relative z-10 flex items-center justify-center gap-1.5 text-[13px] font-bold rounded-full transition-colors ${
                  mode === "food" ? "text-white" : "text-slate-500"
                }`}
              >
                <UtensilsCrossed className="h-4 w-4" /> 
                <span>Domicilios</span>
                {/* Puntico verde parpadeando arriba a la derecha si hay domicilio activo */}
                {pendingFoodOrder !== null && (
                  <span className="absolute top-2 right-2 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-500 ring-2 ring-white"></span>
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* BOTÓN GPS CON GEOLOCALIZACIÓN DEL NAVEGADOR */}
        <button
          id="btn-gps"
          onClick={handleRecenter}
          className="tap absolute right-4 z-20 h-12 w-12 rounded-full bg-white shadow-float grid place-items-center text-slate-800 transition-all duration-300 active:scale-90"
          style={{
            bottom: confirmState === "done" && mode === "ride" ? "265px" : mode === "food" && pendingFoodOrder ? "300px" : mode === "ride" ? "170px" : "54%"
          }}
          aria-label="Mi ubicación real"
          title="Detectar mi ubicación GPS"
        >
          <LocateFixed className="h-5 w-5 text-brand-600" />
        </button>

        {/* BOTTOM SHEET ADAPTABLE CON FRAMER-MOTION Y SNAP POINTS REALES */}
        <motion.div
          ref={sheetRef}
          id="sheet"
          style={{
            y: sheetY,
          }}
          className="absolute inset-x-0 bottom-0 z-20 bg-white rounded-t-[2.2rem] shadow-[0_-12px_40px_rgba(15,23,42,.18)] flex flex-col h-auto max-h-[85dvh] will-change-transform select-none overflow-hidden"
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
            <div className="h-1.5 w-12 rounded-full bg-slate-300 group-hover:bg-slate-400 active:scale-95 transition-all pointer-events-none" />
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
                
                {/* ESTADO A: ANTES DE ENCONTRAR CONDUCTOR (SOLO PERSONAS Y PEDIR VIAJE) */}
                {confirmState !== "done" && (
                  <div className="space-y-2.5">
                    {/* Pestañas de personas */}
                    <div className="flex gap-2">
                      {[
                        { id: "1", label: "1 persona" },
                        { id: "2", label: "2 personas" },
                        { id: "more", label: "Más de 2" },
                      ].map((tab) => {
                        const on = passengers === tab.id;
                        return (
                          <button
                            key={tab.id}
                            disabled={confirmState === "loading"}
                            onClick={() => {
                              setPassengers(tab.id as any);
                              showToast(`Pasajeros: ${tab.label}`);
                            }}
                            className={`tap flex-1 flex items-center justify-center gap-1.5 h-11 rounded-2xl text-xs font-bold transition-all ${
                              on
                                ? "bg-slate-900 text-white shadow-soft"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* BOTÓN PEDIR VIAJE */}
                    <button
                      id="btn-confirm"
                      onClick={handleConfirmClick}
                      disabled={confirmState === "loading"}
                      className={`tap w-full h-14 rounded-2xl text-white text-[16px] font-extrabold shadow-float flex items-center justify-center gap-2 transition-colors duration-300 active:scale-[0.98] ${
                        confirmState === "loading" ? "bg-slate-800" : "bg-slate-900 hover:bg-slate-800"
                      }`}
                    >
                      {confirmState === "loading" ? (
                        <>
                          <svg className="h-5 w-5 animate-spin text-brand-400" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
                            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          <span>Buscando conductor cercano…</span>
                        </>
                      ) : (
                        <span>Pedir viaje</span>
                      )}
                    </button>
                  </div>
                )}

                {/* ESTADO B: CONDUCTOR ACEPTÓ EL VIAJE (EL PANEL SUBE Y MUESTRA SUS DATOS) */}
                {confirmState === "done" && (
                  <div className="fade-in space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
                        </span>
                        <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          Conductor en camino
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
                        Llega en 3 min
                      </span>
                    </div>

                    <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <div className="relative shrink-0">
                        <img
                          src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
                          alt="Juan Pablo Pérez"
                          className="h-13 w-13 rounded-2xl object-cover shadow-sm border border-white"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                          <CircleCheck className="h-4 w-4 text-brand-500 fill-white" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-extrabold text-sm text-slate-900 truncate">Juan Pablo Pérez</p>
                          <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> 4.9
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium truncate mt-0.5">Chevrolet Onix · Blanco</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-black text-slate-900 tracking-wider shadow-2xs">
                            UER 482
                          </span>
                          <span className="text-[11px] text-slate-400 font-semibold">· {passengers === "more" ? "+2 personas" : `${passengers} pers`}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        onClick={() => showToast("Llamando a Juan Pablo…")}
                        className="tap flex-1 h-11 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-soft active:scale-95"
                      >
                        <Phone className="h-3.5 w-3.5 text-brand-400" />
                        <span>Llamar</span>
                      </button>
                      <button
                        onClick={() => {
                          setChatTitle("Juan Pablo Pérez");
                          setChatSubtitle("En camino · Chevrolet Onix (UER 482)");
                          setChatOpen(true);
                        }}
                        className="tap flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-colors"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-slate-600" />
                        <span>Mensaje</span>
                      </button>
                      <button
                        onClick={handleCancelRide}
                        className="tap h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500 font-bold text-xs flex items-center justify-center active:scale-95 transition-colors"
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
            {/* VISTA 2: DOMICILIOS                                            */}
            {/* ============================================================== */}
            {mode === "food" && (
              <div className="fade-in">

                {/* TARJETA DE PEDIDO PENDIENTE EN CURSO */}
                {pendingFoodOrder && !selectedMerchant && !viewingCart && (
                  <div className="mb-4 p-4 rounded-3xl bg-slate-900 text-white shadow-float space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
                        </span>
                        <span className="text-[11px] font-black uppercase tracking-wider text-brand-400">
                          Domicilio en camino
                        </span>
                      </div>
                      <span className="text-xs font-extrabold bg-slate-800 text-white px-2.5 py-1 rounded-full border border-slate-700">
                        Llega en {pendingFoodOrder.eta}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <img
                        src={pendingFoodOrder.merchantImg}
                        alt={pendingFoodOrder.merchantName}
                        className="h-12 w-12 rounded-2xl object-cover border border-slate-700 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-sm truncate">{pendingFoodOrder.merchantName}</p>
                        <p className="text-xs text-slate-300 font-medium truncate mt-0.5">
                          {pendingFoodOrder.itemsCount} productos · {money(pendingFoodOrder.total)}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400 font-semibold">
                          <span className="text-brand-400 flex items-center gap-1 font-bold">
                            <Bike className="h-3.5 w-3.5" /> {pendingFoodOrder.courierName}
                          </span>
                          <span>· Placa {pendingFoodOrder.courierPlate}</span>
                        </div>
                      </div>
                    </div>

                    {/* Botones de acción del pedido */}
                    <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
                      <button
                        onClick={() => {
                          if (mapInstance.current) {
                            const nearby = getNearbyLocations(userCoords);
                            mapInstance.current.flyTo({ center: nearby.courierCoords, zoom: 16, duration: 800 });
                          }
                          showToast("📍 Enfocando domiciliario en el mapa");
                        }}
                        className="tap flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-colors"
                      >
                        <Navigation className="h-3.5 w-3.5 text-brand-400" />
                        <span>Ver en mapa</span>
                      </button>
                      <button
                        onClick={() => {
                          setChatTitle(pendingFoodOrder.courierName);
                          setChatSubtitle(`Domiciliario · Moto (${pendingFoodOrder.courierPlate})`);
                          setChatOpen(true);
                        }}
                        className="tap flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-colors"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-brand-400" />
                        <span>Mensaje</span>
                      </button>
                      <button
                        onClick={() => showToast(`Llamando a ${pendingFoodOrder.courierName}…`)}
                        className="tap h-10 w-10 rounded-xl bg-brand-500 hover:bg-brand-600 text-white grid place-items-center active:scale-95 transition-colors"
                        title="Llamar al domiciliario"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* SUBVISTA 2.A: VISTA DE CARRITO DENTRO DEL PANEL */}
                {viewingCart ? (
                  <div className="fade-in space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <button
                        onClick={() => setViewingCart(false)}
                        className="tap flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
                      >
                        <ChevronLeft className="h-4 w-4" /> Volver al menú
                      </button>
                      <h3 className="font-extrabold text-base text-slate-900">Tu Pedido</h3>
                      <button
                        onClick={() => {
                          setCartItems({});
                          showToast("Carrito vaciado");
                          setViewingCart(false);
                        }}
                        className="text-slate-400 hover:text-red-500 p-1"
                        title="Vaciar carrito"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {cartCount === 0 ? (
                      <div className="py-12 text-center text-slate-400 font-medium">
                        Tu carrito está vacío
                      </div>
                    ) : (
                      <>
                        <div className="space-y-3">
                          {Object.entries(cartItems).map(([itemId, qty]) => {
                            const item = allMenuItems.find((i) => i.id === itemId);
                            if (!item) return null;
                            return (
                              <div
                                key={itemId}
                                className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100"
                              >
                                <img
                                  src={item.img}
                                  alt={item.name}
                                  className="h-14 w-14 rounded-xl object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-extrabold text-sm text-slate-900 truncate">{item.name}</p>
                                  <p className="text-xs text-slate-500">{item.merchantName}</p>
                                  <p className="text-xs font-bold text-slate-900 mt-1">{money(item.price * qty)}</p>
                                </div>
                                <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-2 py-1 shadow-2xs">
                                  <button
                                    onClick={() => removeFromCart(itemId)}
                                    className="tap text-slate-600 hover:text-slate-900 p-0.5"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="font-black text-xs min-w-4 text-center">{qty}</span>
                                  <button
                                    onClick={() => addToCart(itemId, item.name)}
                                    className="tap text-slate-600 hover:text-slate-900 p-0.5"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Resumen de costos */}
                        <div className="p-4 rounded-2xl bg-slate-50 space-y-2 text-xs font-semibold text-slate-600">
                          <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-bold text-slate-900">{money(cartTotal)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tarifa de entrega</span>
                            <span className="font-bold text-brand-600">Gratis</span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                            <span>Total a pagar</span>
                            <span>{money(cartTotal)}</span>
                          </div>
                        </div>

                        {/* Botón Confirmar Pedido */}
                        <button
                          onClick={() => {
                            const newOrder: PendingOrder = {
                              id: `DOM-${Math.floor(1000 + Math.random() * 9000)}`,
                              merchantName: selectedMerchant ? selectedMerchant.name : "Burger Lab",
                              merchantImg: selectedMerchant ? selectedMerchant.img : "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=70",
                              itemsCount: cartCount,
                              total: cartTotal,
                              courierName: "Carlos Méndez",
                              courierPlate: "MTO 89E",
                              courierPhone: "312 884 9201",
                              status: "on_the_way",
                              statusText: "En camino a entregarte tu pedido",
                              eta: "10 min"
                            };
                            setPendingFoodOrder(newOrder);
                            showToast("🛵 ¡Pedido confirmado! Tu domiciliario va en camino a entregarlo");
                            setCartItems({});
                            setViewingCart(false);
                            setSelectedMerchant(null);
                            setSheetSnap("mid", true);

                            if (mapInstance.current) {
                              updateMapForMode(mapInstance.current, "food", confirmState, newOrder, userCoords);
                            }
                          }}
                          className="tap w-full h-14 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-base shadow-float flex items-center justify-center gap-2 active:scale-98 transition-colors"
                        >
                          <CircleCheck className="h-5 w-5" />
                          <span>Hacer pedido ({money(cartTotal)})</span>
                        </button>
                      </>
                    )}
                  </div>
                ) : selectedMerchant ? (
                  /* SUBVISTA 2.B: CATÁLOGO DE PRODUCTOS DEL RESTAURANTE SELECCIONADO */
                  <div className="fade-in space-y-4">
                    <button
                      onClick={() => setSelectedMerchant(null)}
                      className="tap flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 pb-1"
                    >
                      <ChevronLeft className="h-4 w-4" /> Volver a restaurantes
                    </button>

                    {/* Banner restaurante */}
                    <div className="relative rounded-3xl overflow-hidden shadow-soft">
                      <img
                        src={selectedMerchant.img}
                        alt={selectedMerchant.name}
                        className="w-full h-36 object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent flex items-end p-4">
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

                    <h3 className="font-extrabold text-slate-900 text-base pt-1">Menú y Pedidos</h3>

                    {/* Catálogo de platos */}
                    <div className="space-y-3">
                      {selectedMerchant.menu.map((dish) => {
                        const qty = cartItems[dish.id] || 0;
                        return (
                          <div
                            key={dish.id}
                            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white shadow-soft border border-slate-100"
                          >
                            <img
                              src={dish.img}
                              alt={dish.name}
                              className="h-16 w-16 rounded-xl object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-extrabold text-sm text-slate-900 truncate">{dish.name}</p>
                              <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-snug">{dish.desc}</p>
                              <p className="text-xs font-black text-slate-900 mt-1">{money(dish.price)}</p>
                            </div>

                            {qty === 0 ? (
                              <button
                                onClick={() => addToCart(dish.id, dish.name)}
                                className="tap h-10 w-10 rounded-full bg-slate-900 hover:bg-slate-800 text-white grid place-items-center shrink-0 shadow-soft"
                                title="Agregar al pedido"
                              >
                                <Plus className="h-5 w-5" />
                              </button>
                            ) : (
                              <div className="flex items-center gap-2 bg-slate-100 rounded-full px-2 py-1">
                                <button
                                  onClick={() => removeFromCart(dish.id)}
                                  className="tap text-slate-700 p-0.5"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="font-black text-xs min-w-3 text-center">{qty}</span>
                                <button
                                  onClick={() => addToCart(dish.id, dish.name)}
                                  className="tap text-slate-700 p-0.5"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* SUBVISTA 2.C: LISTA PRINCIPAL DE RESTAURANTES / COMERCIOS */
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
                      <MapPin className="h-4 w-4 text-brand-600" />
                      <span>Entregar en</span>
                      <span className="text-slate-900">Cra. 11 #93-07</span>
                      <ChevronDown className="h-4 w-4" />
                    </div>

                    <h2 className="mt-1 text-[22px] font-extrabold text-slate-900 tracking-tight">¿Qué se te antoja hoy?</h2>

                    {/* Buscador */}
                    <label className="mt-4 flex items-center gap-3 h-14 rounded-3xl bg-slate-100 px-4">
                      <Search className="h-5 w-5 text-slate-400" />
                      <input
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        placeholder="Busca restaurantes, platos, tiendas…"
                        className="w-full bg-transparent outline-none font-semibold placeholder:text-slate-400 select-text"
                      />
                      <SlidersHorizontal className="h-5 w-5 text-slate-500" />
                    </label>

                    {/* Categorías */}
                    <div className="mt-4 grid grid-cols-3 gap-2" role="tablist">
                      {[
                        { id: "comida", label: "Comida", icon: Utensils },
                        { id: "tiendas", label: "Tiendas", icon: Store },
                        { id: "envios", label: "Envíos", icon: Bike },
                      ].map((c) => {
                        const on = selectedCat === c.id;
                        return (
                          <button
                            key={c.id}
                            role="tab"
                            aria-selected={on}
                            onClick={() => setSelectedCat(c.id as FoodCategory)}
                            className={`tap h-[76px] rounded-3xl flex flex-col items-center justify-center gap-1.5 font-bold text-[13px] transition-all duration-300 ${
                              on ? "bg-brand-500 text-white shadow-soft" : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            <c.icon className="h-6 w-6" />
                            <span>{c.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Comercios Cerca de Ti */}
                    <div className="mt-5 flex items-center justify-between">
                      <h3 className="font-extrabold text-slate-900">Cerca de ti</h3>
                      <span className="text-xs font-bold text-slate-400">{filteredMerchants.length} resultados</span>
                    </div>

                    <div className="mt-3 space-y-4">
                      {filteredMerchants.map((m) => (
                        <article
                          key={m.id}
                          onClick={() => {
                            setSelectedMerchant(m);
                            setSheetSnap("full", true);
                          }}
                          className="tap cursor-pointer rounded-3xl bg-white shadow-soft overflow-hidden hover:shadow-float transition-all duration-200"
                        >
                          <div className="relative h-36 bg-slate-100">
                            <img src={m.img} alt={m.name} loading="lazy" className="h-full w-full object-cover" />
                            {m.promo && (
                              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-extrabold text-brand-700 shadow-sm">
                                {m.promo}
                              </span>
                            )}
                            <span className="absolute right-3 top-3 h-11 w-11 rounded-full bg-white/95 grid place-items-center text-slate-700 shadow-sm">
                              <Heart className="h-5 w-5" />
                            </span>
                          </div>

                          <div className="p-4 flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-extrabold text-slate-900 truncate">{m.name}</p>
                              <p className="text-[13px] text-slate-500 truncate">{m.kind}</p>
                              <div className="mt-1.5 flex items-center gap-3 text-xs font-bold text-slate-600">
                                <span className="flex items-center gap-1">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  {m.rating}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" />
                                  {m.time} min
                                </span>
                                <span className="flex items-center gap-1">
                                  <Bike className="h-3.5 w-3.5" />
                                  {m.fee ? money(m.fee) : "Gratis"}
                                </span>
                              </div>
                              <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                                {m.cat === "envios" ? "Desde " : "Plato desde "}
                                {money(m.price)}
                              </p>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMerchant(m);
                                setSheetSnap("full", true);
                              }}
                              className="tap h-12 w-12 rounded-full bg-slate-900 text-white grid place-items-center shrink-0 shadow-soft"
                              aria-label={`Ver menú de ${m.name}`}
                            >
                              <Plus className="h-6 w-6" />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </motion.div>

        {/* PILL / BARRA DEL CARRITO (CARGA EL CARRITO DENTRO DEL PANEL) */}
        {cartCount > 0 && mode === "food" && !viewingCart && (
          <button
            id="cart-pill"
            onClick={() => {
              setViewingCart(true);
              setSheetSnap("full", true);
            }}
            className="cart-pill tap absolute left-4 right-4 bottom-[max(env(safe-area-inset-bottom),16px)] z-40 h-16 rounded-3xl bg-slate-900 text-white shadow-float flex items-center justify-between px-5 transition-all duration-300"
          >
            <span className="flex items-center gap-3">
              <span className="relative">
                <ShoppingCart className="h-6 w-6" />
                <span id="cart-count" className="absolute -top-2 -right-2 h-5 min-w-5 px-1 rounded-full bg-brand-500 text-[11px] font-extrabold grid place-items-center">
                  {cartCount}
                </span>
              </span>
              <span className="font-bold text-[15px]">Ver carrito</span>
            </span>
            <span id="cart-total" className="font-extrabold text-[15px]">{money(cartTotal)}</span>
          </button>
        )}

        {/* CHAT EN PANTALLA COMPLETA CON EL CONDUCTOR O DOMICILIARIO */}
        {chatOpen && (
          <div className="absolute inset-0 z-50 bg-white flex flex-col fade-in">
            {/* Header del Chat */}
            <div className="px-4 pt-[max(env(safe-area-inset-top),16px)] pb-3 bg-white border-b border-slate-100 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setChatOpen(false)}
                  className="tap h-10 w-10 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center text-slate-800"
                  aria-label="Cerrar chat"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-slate-900 text-white font-extrabold grid place-items-center text-sm shadow-xs">
                    {chatTitle.charAt(0)}
                  </div>
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-brand-500 border-2 border-white"></span>
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 leading-tight">{chatTitle}</h4>
                  <p className="text-[11px] text-brand-600 font-bold">{chatSubtitle}</p>
                </div>
              </div>

              <button
                onClick={() => showToast(`Llamando a ${chatTitle}…`)}
                className="tap h-10 w-10 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center text-slate-800"
              >
                <Phone className="h-4 w-4 text-brand-600" />
              </button>
            </div>

            {/* Mensajes del Chat */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f8fafc]">
              <div className="text-center my-2">
                <span className="text-[11px] font-bold text-slate-400 bg-white px-3 py-1 rounded-full shadow-2xs">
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
                      className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-[13px] font-medium leading-relaxed ${
                        isUser
                          ? "bg-slate-900 text-white rounded-br-xs shadow-soft"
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

            {/* Input para responder */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 bg-white border-t border-slate-100 flex items-center gap-2 pb-[max(env(safe-area-inset-bottom),12px)]"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Escribe un mensaje…"
                className="flex-1 h-12 bg-slate-100 rounded-2xl px-4 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="tap h-12 w-12 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white grid place-items-center shrink-0 shadow-soft transition-all"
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

        {/* DRAWER LATERAL DE NAVEGACIÓN Y VISTAS DIFERENTES */}
        <div
          id="backdrop"
          onClick={() => {
            setDrawerOpen(false);
            setActiveDrawerView(null);
          }}
          className={`backdrop absolute inset-0 z-50 bg-slate-900/50 transition-opacity duration-300 ${
            drawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        />

        <aside
          id="drawer"
          className={`drawer absolute inset-0 w-full h-full z-[60] bg-white transition-transform duration-300 ease-out flex flex-col p-6 pt-[max(env(safe-area-inset-top),20px)] overflow-y-auto no-scrollbar ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {activeDrawerView ? (
            /* VISTA DETALLADA DENTRO DEL DRAWER */
            <div className="flex-1 flex flex-col fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <button
                  onClick={() => setActiveDrawerView(null)}
                  className="tap flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Volver
                </button>
                <h4 className="font-extrabold text-sm text-slate-900">{activeDrawerView}</h4>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className="tap p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3 no-scrollbar text-xs">
                {activeDrawerView === "Mis viajes" && (
                  <div className="space-y-3">
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>Parque 93 → C.C. Andino</span>
                        <span className="text-brand-600">$14.500</span>
                      </div>
                      <p className="text-slate-400">Ayer, 4:20 PM · Concluido con éxito</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>Aeropuerto El Dorado → Chapinero</span>
                        <span className="text-brand-600">$32.000</span>
                      </div>
                      <p className="text-slate-400">08 Octubre · Concluido con éxito</p>
                    </div>
                  </div>
                )}

                {activeDrawerView === "Mis pedidos" && (
                  <div className="space-y-3">
                    <div className="p-3.5 bg-brand-50 rounded-2xl border border-brand-100 space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>Burger Lab (En camino)</span>
                        <span className="text-brand-600">$33.400</span>
                      </div>
                      <p className="text-slate-500">2 productos · Entrega en Cra. 11 #93-07</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>Pizzería Napoli</span>
                        <span className="text-brand-600">$24.500</span>
                      </div>
                      <p className="text-slate-400">05 Octubre · Entregado</p>
                    </div>
                  </div>
                )}

                {activeDrawerView === "Pagos y billetera" && (
                  <div className="space-y-3">
                    <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-2">
                      <p className="text-[11px] text-slate-400 font-semibold uppercase">Saldo Disponible</p>
                      <p className="text-2xl font-black text-white">$45.000</p>
                      <button onClick={() => showToast("Recarga disponible próximamente")} className="tap w-full h-9 bg-brand-500 rounded-xl font-bold text-xs cursor-pointer">
                        Recargar Billetera
                      </button>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between font-bold">
                      <span>Efectivo</span>
                      <span className="text-brand-600 text-xs">Predeterminado</span>
                    </div>
                  </div>
                )}

                {activeDrawerView === "Promociones" && (
                  <div className="space-y-3">
                    <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-100 space-y-1">
                      <p className="font-extrabold text-amber-900">50% DCTO en tu próximo viaje</p>
                      <p className="text-slate-600">Aplica con código: VIAJAFACIL</p>
                    </div>
                    <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-1">
                      <p className="font-extrabold text-emerald-900">Envío gratis en Burger Lab</p>
                      <p className="text-slate-600">Válido durante todo el día de hoy</p>
                    </div>
                  </div>
                )}

                {activeDrawerView === "Ayuda" && (
                  <div className="space-y-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                      <p className="font-extrabold text-slate-900">Línea de soporte 24/7</p>
                      <p className="text-slate-500">¿Problemas con un viaje o pedido? Te respondemos al instante.</p>
                      <button onClick={() => showToast("Conectando con un agente…")} className="tap mt-2 w-full h-9 bg-slate-900 text-white rounded-xl font-bold text-xs cursor-pointer">
                        Chatear con soporte
                      </button>
                    </div>
                  </div>
                )}

                {activeDrawerView === "Configuración" && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                      <h5 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">Cuenta y Perfil</h5>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500">Nombre</span>
                          <span className="font-bold text-slate-800">{profile?.full_name || "Cliente Traigo"}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs pt-1.5 border-t border-slate-200/60">
                          <span className="text-slate-500">Teléfono</span>
                          <span className="font-bold text-slate-800">{profile?.phone || "300 000 0000"}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs pt-1.5 border-t border-slate-200/60">
                          <span className="text-slate-500">Tipo de cuenta</span>
                          <span className="font-bold text-emerald-600 capitalize">{profile?.role || "Cliente"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                      <h5 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">Preferencias de la App</h5>
                      <div className="space-y-3 text-xs">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-slate-700 font-semibold">Notificaciones sonoras</span>
                          <input type="checkbox" defaultChecked className="accent-brand-500 w-4 h-4 rounded cursor-pointer" />
                        </label>
                        <label className="flex items-center justify-between cursor-pointer pt-1.5 border-t border-slate-200/60">
                          <span className="text-slate-700 font-semibold">Vibración al llegar conductor</span>
                          <input type="checkbox" defaultChecked className="accent-brand-500 w-4 h-4 rounded cursor-pointer" />
                        </label>
                        <label className="flex items-center justify-between cursor-pointer pt-1.5 border-t border-slate-200/60">
                          <span className="text-slate-700 font-semibold">Tráfico en vivo en el mapa</span>
                          <input type="checkbox" defaultChecked className="accent-brand-500 w-4 h-4 rounded cursor-pointer" />
                        </label>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs text-slate-500 space-y-1 text-center">
                      <p className="font-bold text-slate-700">Traigo App v1.0.0</p>
                      <p className="text-[11px] text-slate-400">Desarrollado por Leapcol · © 2026</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* VISTA PRINCIPAL DEL DRAWER */
            <>
              {/* Encabezado con logo y botón cerrar */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <img
                    src="/traigo-logo-transparent.png"
                    alt="Traigo"
                    className="h-8 w-auto object-contain"
                  />
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 leading-tight">Traigo</h3>
                    <p className="text-[11px] text-slate-400 font-semibold">Menú principal</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveDrawerView(null);
                  }}
                  className="tap p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Cabecera usuario */}
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-brand-500 to-emerald-300 grid place-items-center text-white text-2xl font-extrabold">
                  {(profile?.full_name || "C").charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-extrabold text-lg text-slate-900 leading-tight">
                    {profile?.full_name || "Cliente Traigo"}
                  </p>
                  <p className="text-sm text-slate-500 flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {profile?.phone || "Cliente verificado"}
                  </p>
                </div>
              </div>

              {/* Puntos Abo Pass */}
              <div className="mt-5 p-4 rounded-2xl bg-brand-50 border border-brand-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-700 flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="h-4 w-4 text-brand-600" /> Puntos Abo Pass
                  </span>
                  <span className="text-xs font-extrabold text-slate-900">{userPoints} pts</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Acumula puntos en cada viaje o pedido</p>
              </div>

              {/* Menú de navegación que abre vistas independientes */}
              <nav className="mt-5 space-y-1 flex-1 overflow-y-auto no-scrollbar">
                {[
                  { icon: History, label: "Mis viajes" },
                  { icon: Receipt, label: "Mis pedidos" },
                  { icon: Wallet, label: "Pagos y billetera" },
                  { icon: TicketPercent, label: "Promociones" },
                  { icon: LifeBuoy, label: "Ayuda" },
                  { icon: Settings, label: "Configuración" },
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveDrawerView(item.label)}
                    className="tap w-full flex items-center gap-4 rounded-2xl px-3 py-3.5 font-semibold text-slate-700 active:bg-slate-100 text-left cursor-pointer"
                  >
                    <item.icon className="h-5 w-5 text-slate-400" />
                    <span className="flex-1">{item.label}</span>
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
                className="tap mt-4 h-14 rounded-2xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60 text-slate-700 font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
              >
                {isLoggingOut ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-rose-600" />
                    <span>Cerrando sesión...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-5 w-5" />
                    <span>Cerrar sesión</span>
                  </>
                )}
              </button>
            </>
          )}
        </aside>

      </div>
    </div>
  );
}

export default function App() {
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400 font-medium">Cargando Traigo...</p>
      </div>
    );
  }

  // Si no está autenticado, muestra la pantalla de Login / Registro
  if (!user) {
    return <AuthScreen />;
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

