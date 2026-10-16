import React, { useState, useEffect } from 'react';
import {
  Package,
  MapPin,
  Clock,
  ShieldCheck,
  Check,
  ArrowRight,
  FileText,
  Boxes,
  Phone,
  User,
  Bike,
  Sparkles,
} from 'lucide-react';

export interface PackageDelivery {
  id: string;
  origin: string;
  destination: string;
  destContact: string;
  destPhone: string;
  packageType: 'sobre' | 'pequeno' | 'mediano';
  instructions?: string;
  estimatedPrice: number;
  status: 'asignando' | 'en_camino' | 'entregado';
  createdAt: string;
}

interface EntregasViewProps {
  isDarkMode: boolean;
  onOpenMenu?: () => void;
  showToast: (msg: string) => void;
}

export const EntregasView: React.FC<EntregasViewProps> = ({
  isDarkMode,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'nuevo' | 'mis_envios'>('nuevo');

  // Formulario de envío
  const [origin, setOrigin] = useState('Tu ubicación actual');
  const [destination, setDestination] = useState('');
  const [destContact, setDestContact] = useState('');
  const [destPhone, setDestPhone] = useState('');

  const [packageType, setPackageType] = useState<'sobre' | 'pequeno' | 'mediano'>('pequeno');
  const [instructions, setInstructions] = useState('');

  // Historial de envíos guardados en localStorage
  const [deliveries, setDeliveries] = useState<PackageDelivery[]>(() => {
    try {
      const saved = localStorage.getItem('traigo_package_deliveries');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [requestSuccess, setRequestSuccess] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('traigo_package_deliveries', JSON.stringify(deliveries));
    } catch (e) {
      console.warn('No se pudo guardar envíos:', e);
    }
  }, [deliveries]);

  const money = (n: number) => '$' + n.toLocaleString('es-CO');

  const getPrice = () => {
    switch (packageType) {
      case 'sobre':
        return 6500;
      case 'mediano':
        return 12500;
      case 'pequeno':
      default:
        return 8900;
    }
  };

  const handleRequestDelivery = () => {
    if (!destination.trim()) {
      showToast('⚠️ Por favor ingresa la dirección de entrega');
      return;
    }
    if (!destContact.trim()) {
      showToast('⚠️ Ingresa el nombre de quien recibe el paquete');
      return;
    }

    const newDelivery: PackageDelivery = {
      id: Date.now().toString(),
      origin: origin.trim() || 'Ubicación actual',
      destination: destination.trim(),
      destContact: destContact.trim(),
      destPhone: destPhone.trim(),
      packageType,
      instructions: instructions.trim(),
      estimatedPrice: getPrice(),
      status: 'asignando',
      createdAt: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    };

    setDeliveries((prev) => [newDelivery, ...prev]);
    setRequestSuccess(true);
    showToast('🚀 ¡Mensajero solicitado! Un conductor en moto recogerá tu paquete pronto.');

    setTimeout(() => {
      setRequestSuccess(false);
      setActiveTab('mis_envios');
      setDestination('');
      setDestContact('');
      setDestPhone('');
      setInstructions('');
    }, 1400);
  };

  const handleCancelDelivery = (id: string) => {
    setDeliveries((prev) => prev.filter((d) => d.id !== id));
    showToast('Envío cancelado correctamente');
  };

  return (
    <div
      className={`absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-36 pt-[max(env(safe-area-inset-top),16px)] px-4 transition-colors ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* 1. ENCABEZADO */}
      <div className="pt-1 pb-3 mb-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-black uppercase tracking-wider mb-1">
          <Package className="w-3 h-3" />
          <span>Mensajería en Moto</span>
        </span>
        <h1 className={`text-lg sm:text-xl font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Entregas & Envíos Traigo
        </h1>
        <p className="text-xs text-slate-400 font-medium">
          Envía paquetes, llaves, compras o documentos al instante puerta a puerta
        </p>
      </div>

      {/* Pestañas: Enviar / Mis Envíos */}
      <div className="flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl mb-4.5 border border-slate-300/50 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('nuevo')}
          className={`tap flex-1 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            activeTab === 'nuevo'
              ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Enviar Paquete
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mis_envios')}
          className={`tap flex-1 py-2 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'mis_envios'
              ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <span>Mis Envíos</span>
          {deliveries.length > 0 && (
            <span className="px-1.5 py-0.2 bg-emerald-500 text-slate-950 text-[10px] font-black rounded-full">
              {deliveries.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'nuevo' ? (
        <div className="space-y-4">
          {/* 2. RUTA DE RECOGIDA Y ENTREGA */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3 className={`text-xs font-black uppercase tracking-wider mb-3 flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <MapPin className="w-3.5 h-3.5 text-emerald-500" />
              <span>Direcciones del Envío</span>
            </h3>

            <div className="space-y-3 relative">
              {/* Línea conectora */}
              <div className="absolute left-[15px] top-[26px] bottom-[26px] w-0.5 border-l-2 border-dashed border-slate-300 dark:border-slate-700 pointer-events-none" />

              {/* Punto de Recogida */}
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-500 grid place-items-center shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    ¿Dónde recogemos?
                  </label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Dirección de recogida"
                    className={`w-full text-xs font-bold bg-transparent outline-none py-1 border-b ${
                      isDarkMode ? 'border-slate-800 focus:border-emerald-500 text-white' : 'border-slate-200 focus:border-emerald-500 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* Punto de Entrega */}
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 grid place-items-center shrink-0">
                  <MapPin className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    ¿A dónde lo llevamos?
                  </label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Ej: Cra. 15 # 85-30, Apto 402"
                    className={`w-full text-xs font-bold bg-transparent outline-none py-1 border-b ${
                      isDarkMode ? 'border-slate-800 focus:border-emerald-500 text-white' : 'border-slate-200 focus:border-emerald-500 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. DATOS DE CONTACTO (QUIEN RECIBE) */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3 className={`text-xs font-black uppercase tracking-wider mb-3 flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <User className="w-3.5 h-3.5 text-emerald-500" />
              <span>¿Quién recibe el paquete?</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                className={`flex items-center gap-2 h-10 px-3 rounded-2xl border ${
                  isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <User className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={destContact}
                  onChange={(e) => setDestContact(e.target.value)}
                  placeholder="Nombre de quien recibe *"
                  className="w-full bg-transparent outline-none text-xs font-semibold placeholder:text-slate-400 select-text"
                />
              </div>

              <div
                className={`flex items-center gap-2 h-10 px-3 rounded-2xl border ${
                  isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="tel"
                  value={destPhone}
                  onChange={(e) => setDestPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp (opcional)"
                  className="w-full bg-transparent outline-none text-xs font-semibold placeholder:text-slate-400 select-text"
                />
              </div>
            </div>
          </div>

          {/* 4. TIPO DE PAQUETE / TAMAÑO */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3 className={`text-xs font-black uppercase tracking-wider mb-3 flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <Boxes className="w-3.5 h-3.5 text-emerald-500" />
              <span>Tamaño del Paquete</span>
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {/* Sobre */}
              <button
                type="button"
                onClick={() => setPackageType('sobre')}
                className={`tap p-3 rounded-2xl border flex flex-col items-center text-center transition-all cursor-pointer ${
                  packageType === 'sobre'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-xs'
                    : isDarkMode
                    ? 'border-slate-800 bg-slate-800/50 text-slate-400 hover:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-5 h-5 mb-1.5" />
                <span className="text-[11px] font-black block">Sobre</span>
                <span className="text-[9px] text-slate-400 block mt-0.5">Hasta 1 kg</span>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  $6.500
                </span>
              </button>

              {/* Pequeño */}
              <button
                type="button"
                onClick={() => setPackageType('pequeno')}
                className={`tap p-3 rounded-2xl border flex flex-col items-center text-center transition-all cursor-pointer relative ${
                  packageType === 'pequeno'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-xs'
                    : isDarkMode
                    ? 'border-slate-800 bg-slate-800/50 text-slate-400 hover:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="absolute -top-2 px-1.5 py-0.2 bg-emerald-500 text-slate-950 text-[8px] font-black uppercase rounded-full">
                  Popular
                </span>
                <Package className="w-5 h-5 mb-1.5" />
                <span className="text-[11px] font-black block">Pequeño</span>
                <span className="text-[9px] text-slate-400 block mt-0.5">Hasta 5 kg</span>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  $8.900
                </span>
              </button>

              {/* Mediano */}
              <button
                type="button"
                onClick={() => setPackageType('mediano')}
                className={`tap p-3 rounded-2xl border flex flex-col items-center text-center transition-all cursor-pointer ${
                  packageType === 'mediano'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-xs'
                    : isDarkMode
                    ? 'border-slate-800 bg-slate-800/50 text-slate-400 hover:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                <Boxes className="w-5 h-5 mb-1.5" />
                <span className="text-[11px] font-black block">Mediano</span>
                <span className="text-[9px] text-slate-400 block mt-0.5">Hasta 12 kg</span>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  $12.500
                </span>
              </button>
            </div>
          </div>

          {/* 5. INSTRUCCIONES / NOTAS */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Instrucciones para el mensajero (opcional)
            </label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Ej: Dejar en portería a nombre de Carlos, timbre 302"
              className={`w-full h-10 px-3 rounded-2xl border text-xs font-semibold outline-none ${
                isDarkMode ? 'bg-slate-800/80 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
          </div>

          {/* 6. RESUMEN DE TARIFA Y GARANTÍA */}
          <div
            className={`p-4 rounded-3xl border flex items-center justify-between gap-3 ${
              isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-emerald-50/70 border-emerald-200/70'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Tiempo aprox: 25 - 40 min</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mensajero verificado en moto</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Tarifa fija</span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                {money(getPrice())}
              </span>
            </div>
          </div>

          {/* BOTÓN SOLICITAR */}
          <button
            type="button"
            onClick={handleRequestDelivery}
            disabled={requestSuccess}
            className={`tap w-full h-13 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
              requestSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950 dark:bg-emerald-500 hover:bg-black dark:hover:bg-emerald-400 text-white dark:text-slate-950 active:scale-98'
            }`}
          >
            {requestSuccess ? (
              <>
                <Check className="w-5 h-5 stroke-[2.5]" />
                <span>¡Mensajero Solicitado!</span>
              </>
            ) : (
              <>
                <Bike className="w-5 h-5 stroke-[2.2]" />
                <span>Pedir Entrega · {money(getPrice())}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      ) : (
        /* VISTA: MIS ENVÍOS */
        <div className="space-y-3">
          {deliveries.length === 0 ? (
            <div
              className={`p-8 rounded-3xl border text-center my-6 ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 grid place-items-center mx-auto mb-3">
                <Package className="w-7 h-7" />
              </div>
              <h3 className="font-black text-sm mb-1">No tienes entregas activas</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto mb-4">
                Envía tus paquetes, llaves o documentos de forma rápida con nuestros conductores en moto.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('nuevo')}
                className="tap px-5 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Crear mi primer envío</span>
              </button>
            </div>
          ) : (
            deliveries.map((del) => (
              <div
                key={del.id}
                className={`p-4 rounded-3xl border shadow-xs transition-all relative ${
                  isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-black uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>Asignando Mensajero</span>
                  </span>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                    {money(del.estimatedPrice)}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-slate-500 text-[11px] truncate">De: {del.origin}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-2.5 h-2.5 text-slate-900 dark:text-white shrink-0" />
                    <span className="font-bold truncate">Para: {del.destination}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 pl-4.5">
                    Recibe: <strong className="text-slate-700 dark:text-slate-200">{del.destContact}</strong>
                    {del.destPhone && ` · Tel: ${del.destPhone}`}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span className="text-slate-400">Solicitado: {del.createdAt}</span>
                  <button
                    type="button"
                    onClick={() => handleCancelDelivery(del.id)}
                    className="tap text-rose-500 hover:text-rose-600 font-bold cursor-pointer"
                  >
                    Cancelar Envío
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
