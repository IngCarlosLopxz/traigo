import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Clock,
  Phone,
  MessageCircle,
  AlertTriangle,
  Bike,
  Receipt,
  Trash2,
  ChefHat,
  PackageCheck,
  Store,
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

  // Discriminar entre ActiveFoodOrder y Order de base de datos
  const isFoodOrder = !!(order && "items" in order && Array.isArray((order as any).items));
  const foodOrder = isFoodOrder ? (order as ActiveFoodOrder) : null;
  const dbOrder = !isFoodOrder ? (order as Order) : null;

  const orderId = order?.id || "DOM-0001";
  const restaurantName =
    foodOrder?.restaurantName ||
    dbOrder?.pickup_address ||
    "Restaurante Aliado";

  const totalAmount = foodOrder?.total ?? dbOrder?.amount ?? 0;
  const statusRaw = ((order && order.status) || "").toLowerCase();

  const isCancelled = statusRaw.includes("cancel");
  const isDelivered = statusRaw.includes("final") || statusRaw.includes("entreg");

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
    `Moto AKT 125 · Domiciliario`;

  // Estados dinámicos de seguimiento según tiempo transcurrido
  const isDriverAssigned = elapsedSeconds >= 20;
  const isPackagePickedUp = elapsedSeconds >= 85;
  const isDriverNear = elapsedSeconds >= 160;

  const currentStep = isDelivered
    ? 4
    : isCancelled
    ? 0
    : isDriverNear
    ? 4
    : isPackagePickedUp
    ? 3
    : isDriverAssigned
    ? 2
    : 1;

  const estimatedTimeText = isDriverNear
    ? "2 - 5 min"
    : isPackagePickedUp
    ? "10 - 15 min"
    : "20 - 30 min";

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
      {isOpen && order && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
          {/* Backdrop animado sin blur para evitar destellos en GPU móvil */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-black/60"
            onClick={onClose}
          />

          {/* Modal / Bottom Sheet con soporte para arrastrar hacia abajo para cerrar */}
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 80 || info.velocity.y > 350) {
                onClose();
              }
            }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            style={{ transformOrigin: "bottom center" }}
            className={`relative z-10 w-full max-w-lg max-h-[88dvh] rounded-t-[30px] sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border ${
              isDarkMode
                ? "bg-slate-900 border-slate-800 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Tirador táctil superior para deslizar hacia abajo */}
            <div className="w-full pt-2.5 pb-1 flex justify-center cursor-grab active:cursor-grabbing touch-none shrink-0">
              <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header compacto */}
            <div
              className={`px-4 py-3 sm:px-5 border-b flex items-center justify-between shrink-0 ${
                isDarkMode ? "border-slate-800" : "border-slate-100"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 grid place-items-center shrink-0">
                  <Bike className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-black text-sm truncate">
                      Seguimiento del pedido
                    </h3>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                      #{orderId}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium truncate">
                    {restaurantName}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className={`tap h-8 w-8 rounded-full grid place-items-center transition-colors cursor-pointer shrink-0 ${
                  isDarkMode
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                }`}
                title="Cerrar detalles"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido scrolleable compacto */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 no-scrollbar">
              {/* ======================================================== */}
              {/* 1. LÍNEA DE TIEMPO / STEPPER PASANDO POR DENTRO DE BOLITAS */}
              {/* ======================================================== */}
              <div
                className={`p-3.5 rounded-2xl border ${
                  isCancelled
                    ? isDarkMode
                      ? "bg-rose-950/20 border-rose-900/40 text-rose-300"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                    : isDarkMode
                    ? "bg-slate-800/70 border-slate-700/80"
                    : "bg-slate-50 border-slate-200/90"
                }`}
              >
                {/* Cabecera de estado y tiempo estimado */}
                <div className="flex items-center justify-between mb-3 text-xs">
                  <span className="font-extrabold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Tiempo estimado:</span>
                    <strong className="text-emerald-500">{estimatedTimeText}</strong>
                  </span>
                  <span
                    className={`font-black text-[11px] px-2 py-0.5 rounded-full ${
                      isCancelled
                        ? "bg-rose-500/20 text-rose-400"
                        : isDelivered
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-emerald-500/20 text-emerald-400"
                    }`}
                  >
                    {isCancelled ? "Cancelado" : isDelivered ? "Entregado" : "En camino"}
                  </span>
                </div>

                {/* Línea continua que pasa exactamente por el centro de las bolitas */}
                <div className="relative pt-1 pb-1">
                  {/* Línea horizontal de fondo */}
                  <div className="absolute top-[21px] left-[12%] right-[12%] h-[3px] -translate-y-1/2 bg-slate-200 dark:bg-slate-700 rounded-full z-0 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{
                        width:
                          currentStep <= 1
                            ? "0%"
                            : currentStep === 2
                            ? "33%"
                            : currentStep === 3
                            ? "66%"
                            : "100%",
                      }}
                    />
                  </div>

                  {/* 4 Bolitas con iconos blancos */}
                  <div className="relative z-10 grid grid-cols-4 text-center">
                    {/* Paso 1: En cocina */}
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className={`h-9 w-9 rounded-full grid place-items-center transition-all shadow-sm ${
                          currentStep >= 1
                            ? "bg-emerald-500 ring-4 ring-white dark:ring-slate-900 text-white"
                            : "bg-slate-600 dark:bg-slate-700 ring-4 ring-white dark:ring-slate-900 text-white"
                        }`}
                      >
                        <ChefHat className="w-4 h-4 text-white" stroke="#ffffff" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 leading-tight">
                        En cocina
                      </span>
                    </div>

                    {/* Paso 2: Al local */}
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className={`h-9 w-9 rounded-full grid place-items-center transition-all shadow-sm ${
                          currentStep >= 2
                            ? "bg-emerald-500 ring-4 ring-white dark:ring-slate-900 text-white"
                            : "bg-slate-600 dark:bg-slate-700 ring-4 ring-white dark:ring-slate-900 text-white"
                        }`}
                      >
                        <Store className="w-4 h-4 text-white" stroke="#ffffff" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 leading-tight">
                        Al local
                      </span>
                    </div>

                    {/* Paso 3: Recogido */}
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className={`h-9 w-9 rounded-full grid place-items-center transition-all shadow-sm ${
                          currentStep >= 3
                            ? "bg-emerald-500 ring-4 ring-white dark:ring-slate-900 text-white"
                            : "bg-slate-600 dark:bg-slate-700 ring-4 ring-white dark:ring-slate-900 text-white"
                        }`}
                      >
                        <Bike className="w-4 h-4 text-white" stroke="#ffffff" />
                      </div>
                      <span
                        className={`text-[10px] font-bold leading-tight ${
                          currentStep >= 3 ? "text-emerald-500 font-black" : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        Recogido
                      </span>
                    </div>

                    {/* Paso 4: Cerca */}
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className={`h-9 w-9 rounded-full grid place-items-center transition-all shadow-sm ${
                          currentStep >= 4
                            ? "bg-emerald-500 ring-4 ring-white dark:ring-slate-900 text-white"
                            : "bg-slate-600 dark:bg-slate-700 ring-4 ring-white dark:ring-slate-900 text-white"
                        }`}
                      >
                        <PackageCheck className="w-4 h-4 text-white" stroke="#ffffff" />
                      </div>
                      <span
                        className={`text-[10px] font-bold leading-tight ${
                          currentStep >= 4 ? "text-emerald-500 font-black" : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        Cerca
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Domiciliario asignado y botones de llamada y chat */}
              <div
                className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                  isDarkMode
                    ? "bg-slate-800/80 border-slate-700/80"
                    : "bg-slate-50 border-slate-200/90"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80"
                    alt={driverName}
                    className="h-10 w-10 rounded-xl object-cover shrink-0 border border-emerald-500/30 shadow-2xs"
                  />
                  <div className="min-w-0">
                    <p className="font-extrabold text-xs truncate">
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
                    className={`tap h-8 w-8 rounded-xl grid place-items-center transition-colors cursor-pointer ${
                      isDarkMode
                        ? "bg-slate-700 hover:bg-slate-600 text-white"
                        : "bg-white hover:bg-slate-100 text-slate-800 border border-slate-200"
                    }`}
                    title="Llamar domiciliario"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenChat) onOpenChat();
                    }}
                    className="tap h-8 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    title="Chatear con domiciliario"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </button>
                </div>
              </div>

              {/* ======================================================== */}
              {/* 2. QUÉ FUE LO QUE PEDÍ (LISTA RESUMIDA DE PRODUCTOS)     */}
              {/* ======================================================== */}
              <div
                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  isDarkMode
                    ? "bg-slate-800/50 border-slate-700/80"
                    : "bg-white border-slate-200/80"
                }`}
              >
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-emerald-500" />
                    Lo que pedí
                  </span>
                  <span className="text-xs font-extrabold text-emerald-500">
                    Total: {money(totalAmount)}
                  </span>
                </div>

                {foodOrder?.items && foodOrder.items.length > 0 ? (
                  <div className="space-y-2">
                    {foodOrder.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {item.img ? (
                            <img
                              src={item.img}
                              alt={item.name}
                              className="h-9 w-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 grid place-items-center text-slate-400 shrink-0">
                              <ChefHat className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                              <span className="text-emerald-500 font-black mr-1">
                                {item.qty}x
                              </span>
                              {item.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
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
              </div>
            </div>

            {/* ======================================================== */}
            {/* 3. BOTÓN SÓLIDO ROJO DE CANCELACIÓN (HASTA 2 MINUTOS)    */}
            {/* ======================================================== */}
            <div
              className={`p-3.5 sm:p-4 border-t shrink-0 ${
                isDarkMode ? "border-slate-800 bg-slate-950" : "border-slate-100 bg-white"
              }`}
            >
              {confirmCancelOpen ? (
                <div className="space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center gap-1.5 text-rose-500 font-bold text-xs justify-center">
                    <AlertTriangle className="w-4 h-4" />
                    <span>¿Confirmas que deseas cancelar el pedido?</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmCancelOpen(false)}
                      disabled={cancelling}
                      className="tap flex-1 h-11 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white transition-colors cursor-pointer"
                    >
                      No, mantener
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmCancel}
                      disabled={cancelling}
                      className="tap flex-1 h-11 rounded-xl font-extrabold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {cancelling ? (
                        <span>Cancelando…</span>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4 text-white" />
                          <span>Sí, cancelar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : canCancel ? (
                /* Menos de 2 minutos: BOTÓN SÓLIDO ROJO */
                <button
                  type="button"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="tap w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer border-0 outline-none"
                >
                  <Trash2 className="w-4 h-4 text-white" stroke="#ffffff" />
                  <span className="text-white font-extrabold">
                    Cancelar pedido (Quedan {Math.floor(remainingCancelSec / 60)}:{(remainingCancelSec % 60).toString().padStart(2, "0")})
                  </span>
                </button>
              ) : !isCancelled && !isDelivered ? (
                /* Pasaron 2 minutos: AVISO CON BLOQUEO */
                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-medium leading-tight">
                      Superado el límite de 2 min. Tu pedido ya está en preparación.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="tap w-full h-11 rounded-xl bg-black hover:bg-slate-900 text-white font-black text-xs transition-colors cursor-pointer shadow-sm"
                  >
                    Seguir monitoreando
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="tap w-full h-11 rounded-xl bg-black hover:bg-slate-900 text-white font-black text-xs transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
