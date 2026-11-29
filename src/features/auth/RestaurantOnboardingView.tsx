import React, { useState, useEffect } from "react";
import {
  UtensilsCrossed,
  Check,
  AlertCircle,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  Store,
  DollarSign,
  Clock,
  ExternalLink,
} from "lucide-react";
import { adminService } from "../../lib/adminService";
import { baseUrl } from "../../lib/appConfig";
import logoImg from "../../assets/traigo-logo-transparent.png";

const RESTAURANT_PHOTO_PRESETS = [
  { label: "Hamburguesas & Grill", url: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=75" },
  { label: "Pizzería Artesanal", url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=75" },
  { label: "Sushi & Asiático", url: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=75" },
  { label: "Parrilla & Carnes", url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=75" },
  { label: "Tacos & Mexicano", url: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=75" },
  { label: "Postres & Café", url: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=75" },
  { label: "Saludable & Bowls", url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=75" },
  { label: "Tiendas & Mercado", url: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=75" },
];

const DISH_PHOTO_PRESETS = [
  { label: "Hamburguesa Doble", url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=70" },
  { label: "Pizza Especial", url: "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=600&q=70" },
  { label: "Roll de Sushi", url: "https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=600&q=70" },
  { label: "Tacos al Pastor", url: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=600&q=70" },
  { label: "Postre Gourmet", url: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=70" },
  { label: "Bebida Refrescante", url: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=70" },
];

export const RestaurantOnboardingView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [isRegistrationEnabled, setIsRegistrationEnabled] = useState(true);

  // Formulario del Restaurante
  const [name, setName] = useState("");
  const [kind, setKind] = useState("Comidas Rápidas & Grill");
  const [category, setCategory] = useState<"comida_rapida" | "gourmet" | "tradicional" | "postres_bebidas" | "saludable" | "tiendas">("comida_rapida");
  const [deliveryTime, setDeliveryTime] = useState("25-35");
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [minPrice, setMinPrice] = useState<number>(15000);
  const [imageUrl, setImageUrl] = useState("https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=75");
  const [promoText, setPromoText] = useState("");

  // Platos iniciales de la carta
  const [initialDishes, setInitialDishes] = useState<
    Array<{ id: string; name: string; description: string; price: number; image_url: string }>
  >([
    {
      id: "dish-1",
      name: "Combo Especial de la Casa",
      description: "Plato insignia con acompañamientos y bebida",
      price: 22000,
      image_url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=70",
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    adminService.getSettings().then((settings) => {
      setIsRegistrationEnabled(settings.restaurant_registration_enabled !== false);
      setLoading(false);
    });
  }, []);

  const handleFileUpload = (file: File, callback: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        callback(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddDish = () => {
    setInitialDishes((prev) => [
      ...prev,
      {
        id: `dish-${Date.now()}`,
        name: "",
        description: "",
        price: 18000,
        image_url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=70",
      },
    ]);
  };

  const handleRemoveDish = (id: string) => {
    setInitialDishes((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdateDish = (id: string, updates: Partial<{ name: string; description: string; price: number; image_url: string }>) => {
    setInitialDishes((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Ingresa el nombre del restaurante o comercio.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const validDishes = initialDishes.filter((d) => d.name.trim().length > 0);

    const { error } = await adminService.registerNewRestaurant({
      name: name.trim(),
      kind: kind.trim(),
      category,
      delivery_time: deliveryTime,
      delivery_fee: Number(deliveryFee) || 0,
      min_price: Number(minPrice) || 15000,
      image_url: imageUrl,
      promo_text: promoText.trim() || undefined,
      products: validDishes.map((d) => ({
        name: d.name,
        description: d.description,
        price: Number(d.price) || 15000,
        image_url: d.image_url,
      })),
    });

    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error);
    } else {
      setRegisteredSuccess(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-100">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <img src={logoImg} alt="Traigo" className="h-10 w-auto" />
          <p className="text-xs font-bold text-slate-400">Verificando enlace de registro...</p>
        </div>
      </div>
    );
  }

  // Si el administrador desactivó el link
  if (!isRegistrationEnabled) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-100 font-sans">
        <div className="max-w-md w-full bg-slate-900 rounded-3xl border border-slate-800 p-8 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/30">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black text-white tracking-tight">Registro Temporalmente Inactivo</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            El enlace para vincular nuevos restaurantes ha sido pausado por la administración central de Traigo. Si eres propietario de un restaurante, por favor contacta a soporte.
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                window.location.href = baseUrl();
              }}
              className="w-full py-3 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-colors"
            >
              Ir a la App Principal
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Éxito en el registro
  if (registeredSuccess) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-100 font-sans">
        <div className="max-w-md w-full bg-slate-900 rounded-3xl border border-emerald-500/30 p-8 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">¡Restaurante Registrado con Éxito!</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong className="text-white">{name}</strong> ha sido agregado a la plataforma de Traigo con su carta inicial. Ya está activo y visible para los clientes.
          </p>
          <div className="pt-4">
            <button
              onClick={() => {
                window.location.href = baseUrl();
              }}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Entrar a Traigo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Cabecera */}
        <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <img src={logoImg} alt="Traigo" className="h-9 w-auto object-contain" />
            <div>
              <span className="text-xs font-black uppercase text-emerald-400 tracking-wider">Afiliación Oficial</span>
              <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">Registra tu Restaurante en Traigo</h1>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold border border-emerald-500/30">
            Enlace Activo
          </span>
        </div>

        {errorMsg && (
          <div className="bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold rounded-2xl p-4 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Tarjeta 1: Información del Negocio */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Store className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-black text-white uppercase tracking-wide">1. Datos del Comercio</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Nombre del Restaurante *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Burger House Sincelejo"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Especialidad / Eslogan</label>
                <input
                  type="text"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                  placeholder="Ej: Hamburguesas artesanales & malteadas"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="comida_rapida">Comida Rápida</option>
                  <option value="gourmet">Gourmet & Alta Cocina</option>
                  <option value="tradicional">Comida Típica / Tradicional</option>
                  <option value="postres_bebidas">Postres, Café & Bebidas</option>
                  <option value="saludable">Saludable & Fitness</option>
                  <option value="tiendas">Tiendas & Supermercado</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Tiempo de Entrega</label>
                <input
                  type="text"
                  value={deliveryTime}
                  onChange={(e) => setDeliveryTime(e.target.value)}
                  placeholder="Ej: 20-30 min"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Costo de Envío ($ COP)</label>
                <input
                  type="number"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(Number(e.target.value))}
                  placeholder="0 para Gratis"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                />
              </div>
            </div>

            {/* Selector de Foto / Portada */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-200 mb-1.5">Foto de Portada / Fachada</label>
              
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-full sm:w-44 h-28 rounded-2xl overflow-hidden border border-slate-800 bg-slate-800 shrink-0 relative">
                  <img src={imageUrl} alt="Vista previa" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">
                    Vista previa
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 w-full">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Pega la URL de una foto en internet..."
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-100"
                    />
                    <label className="tap px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-800 text-slate-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer border border-slate-800 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Subir Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file, setImageUrl);
                        }}
                      />
                    </label>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block mb-1">O elige una foto sugerida:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {RESTAURANT_PHOTO_PRESETS.map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setImageUrl(p.url)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500/15 hover:text-emerald-300 text-[10px] font-bold text-slate-300 transition-colors"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tarjeta 2: Carta inicial del Restaurante */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-black text-white uppercase tracking-wide">2. Carta y Platos Iniciales</h2>
              </div>
              <button
                type="button"
                onClick={handleAddDish}
                className="tap px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Agregar Otro Plato</span>
              </button>
            </div>

            <div className="space-y-4">
              {initialDishes.map((dish, index) => (
                <div key={dish.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 relative space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-200">Plato #{index + 1}</span>
                    {initialDishes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveDish(dish.id)}
                        className="text-rose-500 hover:text-rose-300 p-1"
                        title="Eliminar plato"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Nombre del Plato *</label>
                      <input
                        type="text"
                        value={dish.name}
                        onChange={(e) => handleUpdateDish(dish.id, { name: e.target.value })}
                        placeholder="Ej: Hamburguesa Angus Doble Carne"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Precio ($ COP) *</label>
                      <input
                        type="number"
                        value={dish.price}
                        onChange={(e) => handleUpdateDish(dish.id, { price: Number(e.target.value) })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-bold text-emerald-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Descripción / Ingredientes</label>
                    <input
                      type="text"
                      value={dish.description}
                      onChange={(e) => handleUpdateDish(dish.id, { description: e.target.value })}
                      placeholder="Ej: 200g carne de res, queso cheddar fundido, tocineta y papas a la francesa"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  {/* Foto del plato */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Foto del Plato</label>
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700">
                        <img src={dish.image_url} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={dish.image_url}
                            onChange={(e) => handleUpdateDish(dish.id, { image_url: e.target.value })}
                            placeholder="URL de foto..."
                            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 font-mono"
                          />
                          <label className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-300 text-slate-200 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0">
                            <Upload className="w-3 h-3" />
                            <span>Subir</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(file, (url) => handleUpdateDish(dish.id, { image_url: url }));
                              }}
                            />
                          </label>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {DISH_PHOTO_PRESETS.map((dp, dIdx) => (
                            <button
                              key={dIdx}
                              type="button"
                              onClick={() => handleUpdateDish(dish.id, { image_url: dp.url })}
                              className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px] font-medium text-slate-300 hover:border-emerald-500"
                            >
                              {dp.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Botón Final de Enviar */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-3xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>{isSubmitting ? "Registrando Comercio..." : "Completar Registro y Publicar en Traigo"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
