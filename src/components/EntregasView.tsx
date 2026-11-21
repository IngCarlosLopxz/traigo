import React, { useState, useEffect, useRef } from 'react';
import {
  Package,
  Clock,
  ShieldCheck,
  Check,
  ArrowRight,
  Phone,
  Bike,
  Sparkles,
  FileText,
  AlertCircle,
} from 'lucide-react';

export interface PackageDelivery {
  id: string;
  instructions: string;
  contactPhone?: string;
  estimatedPrice: number;
  status: 'asignando' | 'en_camino' | 'entregado';
  createdAt: string;
}

interface EntregasViewProps {
  isDarkMode: boolean;
  onOpenMenu?: () => void;
  showToast: (msg: string) => void;
}

export const EntregasView: React.FC<EntregasViewProps> = React.memo(({
  isDarkMode,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'nuevo' | 'mis_envios'>('nuevo');

  // Formulario simplificado: caja de texto tipo instrucción + teléfono de contacto
  const [instructions, setInstructions] = useState('');
  const [instructionsError, setInstructionsError] = useState(false);
  const [contactPhone, setContactPhone] = useState('');
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);

  // Tarifa fija estándar para mensajería en moto
  const FIXED_PRICE = 8900;
  const money = (n: number) => '$' + n.toLocaleString('es-CO');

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
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setIsInitialLoading(false), 180);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('traigo_package_deliveries', JSON.stringify(deliveries));
    } catch (e) {
      console.warn('No se pudo guardar envíos:', e);
    }
  }, [deliveries]);

  const handleRequestDelivery = () => {
    if (!instructions.trim()) {
      setInstructionsError(true);
      instructionsRef.current?.focus();
      showToast('⚠️ Escribe qué deseas enviar y los puntos de recogida y entrega.');
      return;
    }
    setInstructionsError(false);

    const newDelivery: PackageDelivery = {
      id: Date.now().toString(),
      instructions: instructions.trim(),
      contactPhone: contactPhone.trim(),
      estimatedPrice: FIXED_PRICE,
      status: 'asignando',
      createdAt: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    };

    setDeliveries((prev) => [newDelivery, ...prev]);
    setRequestSuccess(true);
    showToast('🚀 ¡Mensajero solicitado! Un conductor en moto atenderá tu entrega pronto.');

    setTimeout(() => {
      setRequestSuccess(false);
      setActiveTab('mis_envios');
      setInstructions('');
      setContactPhone('');
    }, 1200);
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
        <h1 className={`text-lg sm:text-xl font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Entregas & Envíos Traigo
        </h1>
        <p className="text-xs text-slate-400 font-medium">
          Envía paquetes, llaves, compras o documentos al instante puerta a puerta
        </p>
      </div>

      {isInitialLoading ? (
        <div className="space-y-3.5 animate-pulse" aria-busy="true" aria-label="Cargando envíos">
          <div className={`h-10 w-full rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200/80'}`} />
          <div className={`p-4 rounded-3xl border space-y-3 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'}`}>
            <div className="grid grid-cols-3 gap-2">
              <div className={`h-16 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
              <div className={`h-16 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
              <div className={`h-16 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
            </div>
            <div className={`h-11 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
            <div className={`h-11 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
            <div className={`h-12 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200/80'}`} />
          </div>
        </div>
      ) : (
        <>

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
          Pedir Envío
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
          {/* CAJA DE TEXTO PRINCIPAL PARA LA ENTREGA */}
          <div
            className={`p-3.5 rounded-2xl border shadow-xs transition-all ${
              instructionsError
                ? 'border-rose-500 ring-2 ring-rose-500/15 ' + (isDarkMode ? 'bg-slate-900' : 'bg-white')
                : isDarkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5 text-slate-900 dark:text-white">
                <FileText className="w-3.5 h-3.5 text-emerald-500" />
                <span>Instrucciones de la Entrega</span>
              </label>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">
                En moto
              </span>
            </div>

            <p className="text-[11px] text-slate-400 mb-2.5">
              Indica qué deseas enviar, dirección de recogida y entrega:
            </p>

            <textarea
              ref={instructionsRef}
              rows={4}
              value={instructions}
              onChange={(e) => {
                setInstructions(e.target.value);
                if (instructionsError && e.target.value.trim()) {
                  setInstructionsError(false);
                }
              }}
              placeholder="Ej: Recoger un sobre en Cra 15 # 90-20 y llevar a Calle 116 # 18-40..."
              className={`w-full p-3 rounded-xl border text-xs font-semibold outline-none resize-none transition-all ${
                instructionsError
                  ? isDarkMode
                    ? 'bg-slate-800/80 border-rose-500/70 text-white placeholder:text-slate-500'
                    : 'bg-rose-50/40 border-rose-400 text-slate-900 placeholder:text-slate-400'
                  : isDarkMode
                  ? 'bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white'
              }`}
            />

            {instructionsError && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-rose-500">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Escribe las instrucciones antes de pedir tu entrega.</span>
              </div>
            )}
          </div>

          {/* TELÉFONO DE CONTACTO (OPCIONAL) */}
          <div
            className={`p-4 rounded-3xl border shadow-xs transition-all ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-500" />
              <span>Teléfono / WhatsApp de contacto (opcional)</span>
            </label>
            <input
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={10}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              onKeyDown={(e) => {
                if (
                  ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(e.key) ||
                  (e.ctrlKey || e.metaKey)
                ) {
                  return;
                }
                if (!/^[0-9]$/.test(e.key)) {
                  e.preventDefault();
                }
              }}
              placeholder="Ej: 310 123 4567"
              className={`w-full h-11 px-3.5 rounded-2xl border text-xs font-semibold outline-none ${
                isDarkMode ? 'bg-slate-800/80 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
          </div>

          {/* RESUMEN DE TARIFA FIJA */}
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
                {money(FIXED_PRICE)}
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
                <span>Pedir Entrega · {money(FIXED_PRICE)}</span>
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
                Escribe lo que necesitas enviar y un mensajero en moto se encargará de inmediato.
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
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-black uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>Asignando Mensajero</span>
                  </span>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                    {money(del.estimatedPrice)}
                  </span>
                </div>

                <div className="text-xs mb-3">
                  <p className="font-bold text-slate-800 dark:text-slate-200 line-clamp-3">
                    {del.instructions}
                  </p>
                  {del.contactPhone && (
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Contacto: {del.contactPhone}
                    </span>
                  )}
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
        </>
      )}
    </div>
  );
});
EntregasView.displayName = 'EntregasView';
