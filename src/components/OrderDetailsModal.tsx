import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Clock,
  MapPin,
  Store,
  Phone,
  MessageCircle,
  AlertTriangle,
  CheckCircle2,
  Bike,
  Receipt,
  Trash2,
  ChefHat,
  PackageCheck,
  Navigation,
  Check,
  ShieldAlert,
} from "lucide-react";
import type { ActiveFoodOrder } from "../features/client/types";
import type { Order } from "../types/database.types";

export interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ActiveFoodOrder | Order | null;
  onCancelOrder: (orderId?: string) => Promise<void> | void;
  isDarkMode?: boolean;
  onOpenChat?: () => void;
  onCallPhone?: (phone: string) => void;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  isOpen,
  onClose,
  order,
  onCancelOrder,
  isDarkMode = false,
  onOpenChat,
  onCallPhone,
}) => {
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Formateador de moneda
  const money = (val: number | string | undefined) =>
    "$" + (Number(val) || 0).toLocaleString("es-CO");

  // Contador de segundos en vivo
  useEffect(() => {
    if (!isOpen || !order) return;

    const rawCreated =
      "createdAt" in order
        ? (order as any).createdAt
        : "created_at" in order
        ? (order as any).created_at
        : null;

    const start =
      ("startTime" in order && (order as any).startTime) ||
      (rawCreated && !isNaN(new Date(rawCreated).getTime())
        ? new Date(rawCreated).getTime()
        : Date.now());

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((now - start) / 1000));
      setElapsedSeconds(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  // Discriminar entre ActiveFoodOrder y Order de base de datos
  const isFoodOrder = "items" in order && Array.isArray((order as any).items);
  const foodOrder = isFoodOrder ? (order as ActiveFoodOrder) : null;
  const dbOrder = !isFoodOrder ? (order as Order) : null;

  const orderId = order.id || "DOM-0001";
  const restaurantName =
    foodOrder?.restaurantName ||
    dbOrder?.pickup_address ||
    "Restaurante Aliado Traigo";

  const totalAmount = foodOrder?.total ?? dbOrder?.amount ?? 0;
  const deliveryAddress =
    foodOrder?.deliveryAddress || dbOrder?.dropoff_address || "Tu dirección de entrega";
  const statusRaw = (order.status || "").toLowerCase();

  const isCancelled = statusRaw.includes("cancel");
  const isDelivered =
    statusRaw.includes("final") || statusRaw.includes("entreg");

  // Regla de los 2 minutos (120 segundos) para cancelación
  const CANCEL_TIMEOUT_SECONDS = 120;
  const canCancel = !isCancelled && !isDelivered && elapsedSeconds < CANCEL_TIMEOUT_SECONDS;
  const remainingCancelSec = Math.max(0, CANCEL_TIMEOUT_SECONDS - elapsedSeconds);

  // Domiciliario por defecto o asignado
  const driverName =
    foodOrder?.driverName || dbOrder?.driver?.full_name || "Carlos Ramírez";
  const driverPhone =
    foodOrder?.driverPhone ||
    dbOrder?.driver?.phone ||
    dbOrder?.contact_phone ||
    "310 987 6543";
  const driverVehicle =
    foodOrder?.driverVehicle ||
    dbOrder?.driver?.vehicle_model ||
    `Moto AKT 125 · Domiciliario (${restaurantName})`;

  // Estados dinámicos de seguimiento en vivo según el tiempo transcurrido
  // Paso 1: 0 - 40s (Preparando en cocina)
  // Paso 2: 40s - 85s (Repartidor yendo al restaurante)
  // Paso 3: 85s - 160s (Conductor recogió el paquete)
  // Paso 4: 160s+ (Conductor ya está cerca)
  const isDriverAssigned = elapsedSeconds >= 20;
  const isPackagePickedUp = elapsedSeconds >= 85;
  const isDriverNear = elapsedSeconds >= 160;

  const currentStep = isDelivered
    ? 5
    : isCancelled
    ? 0
    : isDriverNear
    ? 4
    : isPackagePickedUp
    ? 3
    : isDriverAssigned
    ? 2
    : 1;

  const currentStatusTitle = isCancelled
    ? "Pedido cancelado"
    : isDelivered
    ? "Pedido entregado con éxito"
    : isDriverNear
    ? "¡El repartidor ya está muy cerca de tu destino!"
    : isPackagePickedUp
    ? "¡El repartidor recogió tu paquete y va en camino!"
    : isDriverAssigned
    ? "Repartidor asignado · Llegando al restaurante"
    : "Restaurante preparando tu comida";

  const handleConfirmCancel = async () => {
    try {
      setCancelling(true);
      await onCancelOrder(orderId);
      setConfirmCancelOpen(false);
      onClose();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
        {/* Backdrop click to close */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`relative z-10 w-full max-w-lg max-h-[92dvh] rounded-t-[32px] sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border ${
            isDarkMode
              ? "bg-slate-900 border-slate-800 text-white"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          {/* Header */}
          <div
            className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 ${
              isDarkMode ? "border-slate-800" : "border-slate-100"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 grid place-items-center shrink-0">
                <Bike className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-base leading-tight">
                    Seguimiento en Vivo
                  </h3>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500">
                    #{orderId}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  {restaurantName}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className={`tap h-9 w-9 rounded-full grid place-items-center transition-colors cursor-pointer ${
                isDarkMode
                  ? "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900"
              }`}
              title="Cerrar detalles"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cuerpo scrolleable */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 no-scrollbar">
            {/* ======================================================== */}
            {/* 1. BARRA DE ESTADO / SEGUIMIENTO EN VIVO                 */}
            {/* ======================================================== */}
            <div
              className={`p-4 rounded-2xl border ${
                isCancelled
                  ? isDarkMode
                    ? "bg-rose-950/20 border-rose-900/40 text-rose-300"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                  : isDarkMode
                  ? "bg-slate-800/60 border-slate-700/80"
                  : "bg-slate-50 border-slate-200/80"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Estado en vivo
                </span>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                    isCancelled
                      ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      : isDelivered
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {isCancelled
                    ? "Cancelado"
                    : isDelivered
                    ? "Entregado"
                    : isDriverNear
                    ? "¡Cerca de ti!"
                    : isPackagePickedUp
                    ? "En camino"
                    : "Preparando"}
                </span>
              </div>

              {/* Título descriptivo del estado actual */}
              <h4 className="text-sm font-black mb-3 text-slate-900 dark:text-white flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{currentStatusTitle}</span>
              </h4>

              {/* BARRA DE PROGRESO STEPPER VISUAL */}
              <div className="grid grid-cols-4 gap-1.5 pt-1 text-center relative mb-3">
                {/* Paso 1: En cocina */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`h-8 w-8 rounded-full grid place-items-center transition-all ${
                      currentStep >= 1
                        ? "bg-emerald-500 text-slate-950 font-bold"
                        : "bg-slate-700 text-slate-400"
                    }`}
                  >
                    <ChefHat className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 leading-tight">
                    En Cocina
                  </span>
                </div>

                {/* Paso 2: Repartidor asignado */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`h-8 w-8 rounded-full grid place-items-center transition-all ${
                      currentStep >= 2
                        ? "bg-emerald-500 text-slate-950 font-bold"
                        : "bg-slate-700 text-slate-400"
                    }`}
                  >
                    <Store className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 leading-tight">
                    Al local
                  </span>
                </div>

                {/* Paso 3: Paquete recogido */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`h-8 w-8 rounded-full grid place-items-center transition-all ${
                      currentStep >= 3
                        ? "bg-emerald-500 text-slate-950 font-bold ring-4 ring-emerald-500/20 animate-pulse"
                        : "bg-slate-700 text-slate-400"
                    }`}
                  >
                    <Bike className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-bold leading-tight ${currentStep >= 3 ? "text-emerald-500" : "text-slate-400"}`}>
                    Recogido
                  </span>
                </div>

                {/* Paso 4: Cerca / Entregado */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`h-8 w-8 rounded-full grid place-items-center transition-all ${
                      currentStep >= 4
                        ? "bg-emerald-500 text-slate-950 font-bold ring-4 ring-emerald-500/20"
                        : "bg-slate-700 text-slate-400"
                    }`}
                  >
                    <PackageCheck className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-bold leading-tight ${currentStep >= 4 ? "text-emerald-500" : "text-slate-400"}`}>
                    Cerca
                  </span>
                </div>
              </div>

              {/* INDICADORES ESPECÍFICOS: ¿Recogió el paquete? y ¿Está cerca? */}
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/60 space-y-2 text-xs">
                {/* 1. ¿El conductor recogió el paquete? */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    ¿El conductor recogió el paquete?
                  </span>
                  {isPackagePickedUp ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black text-[11px] flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3]" /> Sí, va en camino
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold text-[11px]">
                      En espera en restaurante
                    </span>
                  )}
                </div>

                {/* 2. ¿El conductor ya está cerca? */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    ¿El conductor ya está cerca?
                  </span>
                  {isDriverNear ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black text-[11px] flex items-center gap-1 animate-pulse">
                      <Check className="w-3 h-3 stroke-[3]" /> Sí, a pocas cuadras
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium text-[11px]">
                      En trayecto vial
                    </span>
                  )}
                </div>

                {!isCancelled && !isDelivered && (
                  <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-emerald-500" /> Tiempo estimado:
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {isDriverNear ? "2 - 5 min" : isPackagePickedUp ? "10 - 15 min" : "20 - 30 min"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Domiciliario asignado y opciones de contacto */}
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                isDarkMode
                  ? "bg-slate-800/80 border-slate-700/80"
                  : "bg-slate-50 border-slate-200/90"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80"
                  alt={driverName}
                  className="h-11 w-11 rounded-xl object-cover shrink-0 border border-emerald-500/30 shadow-sm"
                />
                <div className="min-w-0">
                  <p className="font-extrabold text-xs sm:text-sm truncate">
                    {driverName}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {driverVehicle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (onCallPhone) {
                      onCallPhone(driverPhone);
                    } else {
                      window.open(`tel:${driverPhone}`, "_self");
                    }
                  }}
                  className={`tap h-9 w-9 rounded-xl grid place-items-center transition-colors cursor-pointer ${
                    isDarkMode
                      ? "bg-slate-700 hover:bg-slate-600 text-white"
                      : "bg-white hover:bg-slate-100 text-slate-800 border border-slate-200"
                  }`}
                  title="Llamar domiciliario"
                >
                  <Phone className="w-4 h-4 text-emerald-500" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenChat) onOpenChat();
                  }}
                  className="tap h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  title="Chatear con domiciliario"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Chat</span>
                </button>
              </div>
            </div>

            {/* ======================================================== */}
            {/* 2. QUÉ FUE LO QUE PEDÍ (LISTA DETALLADA DE PRODUCTOS)     */}
            {/* ======================================================== */}
            <div
              className={`p-4 rounded-2xl border space-y-3 ${
                isDarkMode
                  ? "bg-slate-800/50 border-slate-700/80"
                  : "bg-white border-slate-200/80"
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700/30">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-emerald-500" />
                  ¿Qué fue lo que pedí?
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {foodOrder?.items?.length || 1} producto(s)
                </span>
              </div>

              {foodOrder?.items && foodOrder.items.length > 0 ? (
                <div className="space-y-2.5">
                  {foodOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.img ? (
                          <img
                            src={item.img}
                            alt={item.name}
                            className="h-11 w-11 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          />
                        ) : (
                          <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 grid place-items-center text-slate-400 shrink-0">
                            <ChefHat className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                            <span className="text-emerald-500 font-black mr-1">
                              {item.qty}x
                            </span>
                            {item.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {money(item.price)} c/u
                          </p>
                        </div>
                      </div>
                      <span className="font-black text-slate-900 dark:text-slate-200 shrink-0">
                        {money(item.price * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {dbOrder?.description || "Pedido de comida rápida / restaurante aliado"}
                </p>
              )}

              {/* Dirección de entrega */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/30 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Dirección de entrega:{" "}
                  </span>
                  <span>{deliveryAddress}</span>
                </div>
              </div>
            </div>

            {/* Resumen de cobro */}
            <div
              className={`p-4 rounded-2xl border space-y-2 text-xs ${
                isDarkMode
                  ? "bg-slate-800/40 border-slate-700/60"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal de productos</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {money(totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Tarifa de servicio y domicilio</span>
                <span className="font-semibold text-emerald-500">Gratis</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700/40 text-sm font-black">
                <span>Total a pagar</span>
                <span className="text-emerald-500">{money(totalAmount)}</span>
              </div>
              <p className="text-[10px] text-slate-400 pt-1 font-medium">
                Método de pago: Efectivo contra entrega
              </p>
            </div>
          </div>

          {/* ======================================================== */}
          {/* 3. FOOTER CON REGLA DE CANCELACIÓN (HASTA 2 MINUTOS)      */}
          {/* ======================================================== */}
          <div
            className={`p-4 sm:p-5 border-t shrink-0 ${
              isDarkMode ? "border-slate-800 bg-slate-950/80" : "border-slate-100 bg-white"
            }`}
          >
            {confirmCancelOpen ? (
              <div className="space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center gap-2 text-rose-500 font-bold text-xs justify-center">
                  <AlertTriangle className="w-4 h-4" />
                  <span>¿Confirmas que deseas cancelar este pedido?</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancelOpen(false)}
                    disabled={cancelling}
                    className="tap flex-1 h-12 rounded-2xl font-bold text-xs bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white transition-colors cursor-pointer"
                  >
                    No, mantener pedido
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCancel}
                    disabled={cancelling}
                    className="tap flex-1 h-12 rounded-2xl font-extrabold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {cancelling ? (
                      <span>Cancelando…</span>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        <span>Sí, cancelar pedido</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : canCancel ? (
              /* Menos de 2 minutos: SE PUEDE CANCELAR */
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="tap w-full h-12 rounded-2xl border border-rose-500/50 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    Cancelar pedido (Tienes 2 min · Quedan {Math.floor(remainingCancelSec / 60)}:{(remainingCancelSec % 60).toString().padStart(2, "0")})
                  </span>
                </button>
                <p className="text-[10px] text-center text-slate-400 font-medium">
                  Puedes cancelar gratis dentro de los primeros 2 minutos desde la solicitud.
                </p>
              </div>
            ) : !isCancelled && !isDelivered ? (
              /* Pasaron más de 2 minutos: YA NO SE PUEDE CANCELAR */
              <div className="space-y-2">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold">Tiempo de cancelación superado (2 min):</span>{" "}
                    El restaurante ya está preparando tu comida y el repartidor fue despachado. No es posible cancelar después de los primeros 2 minutos.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="tap w-full h-11 rounded-2xl bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold text-xs transition-colors cursor-pointer"
                >
                  Seguir monitoreando pedido
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="tap w-full h-12 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
