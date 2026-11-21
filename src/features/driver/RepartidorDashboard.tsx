import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import type { Order } from "../../types/database.types";
import logoImg from "../../assets/traigo-logo-transparent.png";
import {
  Bike,
  Package,
  MapPin,
  Phone,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Power,
  Navigation,
} from "lucide-react";

export const RepartidorDashboard: React.FC = () => {
  const { user, profile, signOut } = useAuth();
  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available ?? true);
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      if (user) {
        const { data: myOrder } = await supabase
          .from("orders")
          .select("*")
          .eq("driver_id", user.id)
          .in("status", ["confirmado", "en_camino", "en_sitio"])
          .maybeSingle();

        if (myOrder) {
          const norm = {
            ...myOrder,
            origin_name: (myOrder as any).origin_name || (myOrder as any).pickup_address,
            destination_name: (myOrder as any).destination_name || (myOrder as any).dropoff_address,
            delivery_address: (myOrder as any).delivery_address || (myOrder as any).dropoff_address,
            items: (myOrder as any).items || (myOrder as any).description,
          };
          setActiveOrder(norm as unknown as Order);
        } else {
          setActiveOrder(null);
        }
      }

      const { data: requested } = await supabase
        .from("orders")
        .select("*")
        .eq("order_type", "domicilio")
        .eq("status", "solicitado")
        .order("created_at", { ascending: false })
        .limit(15);

      if (requested) {
        const normReq = requested.map((o: any) => ({
          ...o,
          origin_name: o.origin_name || o.pickup_address,
          destination_name: o.destination_name || o.dropoff_address,
          delivery_address: o.delivery_address || o.dropoff_address,
          items: o.items || o.description,
        }));
        setAvailableOrders(normReq as unknown as Order[]);
      } else {
        setAvailableOrders([]);
      }
    } catch (err: any) {
      console.error("Error al cargar pedidos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    if (!user) return;

    const channel = supabase
      .channel(`repartidor-orders-${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: "order_type=eq.domicilio",
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleTakeOrder = async (orderId: string) => {
    if (!user) return;
    setActionLoading(true);
    setMessage(null);
    try {
      if (typeof navigator !== "undefined" && "geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            supabase
              .from("profiles")
              .update({
                current_lat: pos.coords.latitude,
                current_lng: pos.coords.longitude,
              })
              .eq("id", user.id)
              .then(() => {});
          },
          () => {},
          { enableHighAccuracy: true, timeout: 5000 }
        );
      }

      const { error } = await supabase
        .from("orders")
        .update({
          driver_id: user.id,
          status: "confirmado",
        })
        .eq("id", orderId)
        .eq("status", "solicitado");

      if (error) {
        setMessage("No se pudo tomar el pedido. Puede que otro repartidor ya lo haya tomado.");
      } else {
        setMessage("¡Pedido tomado con éxito!");
        await fetchOrders();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: "en_camino" | "finalizado") => {
    if (!activeOrder) return;
    setActionLoading(true);
    try {
      const updateData: Partial<Order> = { status: newStatus };
      if (newStatus === "finalizado") {
        updateData.is_paid = true;
      }

      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", activeOrder.id);

      if (!error) {
        await fetchOrders();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const toggleAvailability = async () => {
    if (!user) return;
    const nextVal = !isAvailable;
    setIsAvailable(nextVal);
    await supabase.from("profiles").update({ is_available: nextVal }).eq("id", user.id);
  };

  return (
    <div className="relative w-full min-h-[100dvh] bg-slate-100 dark:bg-slate-950 flex justify-center items-center overflow-x-hidden font-sans select-none text-slate-900 p-0 sm:p-4 md:p-6">
      <div
        id="app-repartidor"
        className="relative w-full max-w-4xl min-h-[100dvh] sm:min-h-[85vh] bg-white sm:rounded-3xl overflow-y-auto no-scrollbar flex flex-col justify-between sm:shadow-xl sm:border border-slate-200/80 transition-all"
      >
        {/* Header Superior Blanco con acentos Verde y Negro */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-100 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoImg} alt="Traigo" className="h-7 w-auto object-contain dark:brightness-0 dark:invert" />
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-black text-slate-900">
                  {profile?.full_name || "Repartidor"}
                </h2>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                  Repartidor
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold">{profile?.phone || "Sin teléfono"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleAvailability}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isAvailable
                  ? "bg-brand-50 text-brand-700 border border-brand-200"
                  : "bg-slate-100 text-slate-500 border border-slate-200"
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{isAvailable ? "En línea" : "Pausa"}</span>
            </button>

            <button
              onClick={() => signOut()}
              title="Cerrar sesión"
              className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 border border-slate-200 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Contenido Principal */}
        <main className="p-4 flex-1 space-y-4">
          {message && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="font-medium">{message}</span>
            </div>
          )}

          {/* Pedido Activo */}
          {activeOrder && (
            <section className="bg-brand-50/60 border-2 border-brand-500 rounded-3xl p-4 shadow-soft">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-brand-500 text-white flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  Entrega en Curso
                </span>
                <span className="text-sm font-black text-slate-900">
                  ${activeOrder.amount.toLocaleString("es-CO")}
                </span>
              </div>

              <h3 className="font-extrabold text-sm text-slate-900 mb-2">
                {activeOrder.description || "Pedido de Comida / Mandado"}
              </h3>

              <div className="space-y-2 text-xs text-slate-600 mb-4 bg-white p-3 rounded-2xl border border-slate-200">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Recoger en:</span>
                    <span className="font-medium text-slate-800">{activeOrder.pickup_address}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 pt-2 border-t border-slate-100">
                  <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Entregar en:</span>
                    <span className="font-medium text-slate-800">{activeOrder.dropoff_address}</span>
                  </div>
                </div>
                {activeOrder.contact_phone && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-slate-600">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>Contacto: <strong>{activeOrder.contact_phone}</strong></span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {activeOrder.status === "confirmado" && (
                  <button
                    disabled={actionLoading}
                    onClick={() => handleUpdateStatus("en_camino")}
                    className="col-span-2 py-3 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-2xl shadow-soft transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Voy en camino con el pedido</span>
                  </button>
                )}

                {activeOrder.status === "en_camino" && (
                  <button
                    disabled={actionLoading}
                    onClick={() => handleUpdateStatus("finalizado")}
                    className="col-span-2 py-3 bg-slate-900 hover:bg-black text-white font-extrabold text-xs rounded-2xl shadow-soft transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-brand-500" />
                    <span>Entregado y cobrado</span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Pedidos Disponibles */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-600" />
                <span>Pedidos disponibles ({availableOrders.length})</span>
              </h3>
              <button
                onClick={fetchOrders}
                disabled={loading}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-all"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>

            {availableOrders.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 text-center">
                <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">
                  No hay pedidos pendientes en este momento
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Aparecerán aquí automáticamente cuando un cliente solicite un domicilio.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {availableOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-slate-200 hover:border-brand-500 rounded-3xl p-4 shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          {order.payment_method === "efectivo" ? "Efectivo" : "Transferencia"}
                        </span>
                        <h4 className="font-extrabold text-sm text-slate-900 mt-1.5">
                          {order.description || "Domicilio / Mandado"}
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-black text-brand-600 block">
                          ${order.amount.toLocaleString("es-CO")}
                        </span>
                        <span className="text-[10px] text-slate-400">Total a cobrar</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-500 my-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />
                        <span className="truncate">Recoger: <strong>{order.pickup_address}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        <span className="truncate">Destino: <strong>{order.dropoff_address}</strong></span>
                      </div>
                    </div>

                    <button
                      disabled={actionLoading || !!activeOrder}
                      onClick={() => handleTakeOrder(order.id)}
                      className="tap w-full py-2.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-xl shadow-soft transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Bike className="w-4 h-4" />
                      <span>{activeOrder ? "Ya tienes una entrega en curso" : "Tomar este pedido"}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
