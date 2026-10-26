import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldCheck, ArrowDown, FileText, CheckCircle2 } from "lucide-react";

interface TermsAndConditionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
}

export const TermsAndConditionsModal: React.FC<TermsAndConditionsModalProps> = ({
  isOpen,
  onClose,
  onAccept,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (contentRef.current) {
      contentRef.current.scrollTo({
        top: contentRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  };

  const handleAcceptAll = () => {
    onAccept();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-hidden">
          {/* Fondo oscuro con desenfoque */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden text-slate-900"
          >
            {/* Cabecera del Modal */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 leading-tight">
                    Términos, Condiciones y Privacidad
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Plataforma Tecnológica Traigo • Versión Jurídica Vigente
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Cerrar términos y condiciones"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Contenido Legal Completo con Scroll */}
            <div
              ref={contentRef}
              className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700 leading-relaxed font-normal selection:bg-brand-500/20"
            >
              {/* Alerta de lectura legal */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900">
                <p className="text-[11px] font-extrabold uppercase tracking-wider mb-1 text-amber-700 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" /> Aviso Legal y Contractual Importante
                </p>
                <p className="text-[11px] leading-relaxed">
                  El presente documento constituye un contrato de adhesión vinculante celebrado de conformidad con la Ley 527 de 1999 (Ley de Comercio Electrónico de Colombia) y normativas internacionales aplicables. Al registrarte o utilizar <strong>Traigo</strong>, declaras haber leído, entendido y aceptado todas las cláusulas aquí estipuladas.
                </p>
              </div>

              {/* 1. Naturaleza e Independencia */}
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">1</span>
                  Naturaleza del Software e Independencia de la Plataforma
                </h3>
                <p>
                  <strong>Traigo</strong> es exclusiva y taxativamente una <strong>plataforma tecnológica e intermediaria de software</strong> desarrollada para facilitar la interconexión telemática entre usuarios solicitantes (“Clientes”) y prestadores independientes de servicios de transporte en motocarro, vehículos particulares, domiciliarios y comercios aliados (“Prestadores Independientes”).
                </p>
                <p className="font-semibold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                  ⚠️ <strong>DECLARACIÓN EXPRESA DE NO VINCULACIÓN:</strong> Traigo NO es una empresa de transporte público, ni empresa prestadora de servicios postales o de mensajería expresa, ni restaurante, ni empleador de los conductores o domiciliarios. No existe relación de subordinación, agencia comercial, sociedad de hecho ni vínculo laboral entre Traigo y los prestadores independientes.
                </p>
              </section>

              {/* 2. Exclusión de Responsabilidad */}
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">2</span>
                  Deslinde y Exclusión Integral de Responsabilidad
                </h3>
                <p>
                  En la máxima medida autorizada por la legislación vigente, <strong>Traigo, sus desarrolladores, operadores y propietarios quedan enteramente exonerados de cualquier responsabilidad civil, contractual, extracontractual o penal</strong> por:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                  <li>
                    <strong>Siniestros viales y seguridad:</strong> Accidentes de tránsito, choques, colisiones, lesiones físicas, daños materiales a terceros o eventual fallecimiento acontecidos antes, durante o después del trayecto acordado entre el Cliente y el Conductor Independiente. Cada conductor es el único custodio material y legal de su vehículo y tiene la obligación personal de portar documentación legal vigente (SOAT, Licencia de Conducción y Revisión Técnico-Mecánica).
                  </li>
                  <li>
                    <strong>Pérdida, avería o decomiso de bienes y alimentos:</strong> La custodia, inocuidad, higiene, empaque y conservación de pedidos, comida, encomiendas o paquetes corresponde de forma directa y exclusiva al comercio y al domiciliario. Traigo no responderá por deterioros, demoras imputables al tráfico, condiciones meteorológicas ni decomisos de autoridades.
                  </li>
                  <li>
                    <strong>Disputas y conductas entre usuarios:</strong> Cualquier controversia referente a pagos en efectivo, transferencias, diferencias en el cobro, desacuerdos de tarifa o tratos interpersonales es de responsabilidad única entre las partes involucradas.
                  </li>
                </ul>
              </section>

              {/* 3. Política de Tratamiento de Datos Personales */}
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">3</span>
                  Tratamiento de Datos Personales (Ley 1581 de 2012 y Habeas Data)
                </h3>
                <p>
                  En cumplimiento del Régimen General de Protección de Datos Personales de Colombia, el usuario autoriza de manera previa, expresa e informada a Traigo para recopilar, almacenar y tratar sus datos:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 my-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="font-bold text-slate-800 text-[11px]">📋 Datos Identificativos y Cédula</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Nombre completo, número de cédula de ciudadanía o documento de identidad, teléfono celular y correo electrónico para verificación de identidad y seguridad ciudadana.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="font-bold text-slate-800 text-[11px]">📍 Geolocalización en Tiempo Real</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Ubicación GPS precisa durante la solicitud, recogida y transcurso del servicio para permitir el trazado de rutas viales y seguimiento en el mapa.
                    </p>
                  </div>
                </div>
                <p>
                  <strong>Finalidad:</strong> Los datos se emplean estrictamente para coordinar el servicio, calcular distancias y rutas, validar cuentas contra fraudes, emitir notificaciones y atender requerimientos legales fundamentados de autoridades judiciales. <strong>Traigo no vende ni comercializa bases de datos personales a terceros.</strong>
                </p>
              </section>

              {/* 4. Elementos y Actividades Prohibidas */}
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">4</span>
                  Elementos y Usos Expresamente Prohibidos
                </h3>
                <p>
                  Queda estrictamente prohibido utilizar los servicios intermediados por Traigo para el traslado, despacho o encargo de:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Sustancias estupefacientes, psicotrópicas, narcóticos o insumos químicos controlados.</li>
                  <li>Armas de fuego, material bélico, explosivos, pólvora o materiales inflamables.</li>
                  <li>Dinero en efectivo de procedencia no declarada, títulos valores o mercancías de contrabando.</li>
                  <li>Cualquier objeto o actividad tipificada como delito por el Código Penal Colombiano.</li>
                </ul>
                <p className="text-[11px] text-rose-600 font-semibold">
                  Traigo cancelará inmediatamente la cuenta y pondrá en conocimiento de la Policía Nacional y la Fiscalía General de la Nación a cualquier usuario involucrado en actividades ilícitas.
                </p>
              </section>

              {/* 5. Tarifas y Pagos */}
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">5</span>
                  Tarifas y Pagos Directos
                </h3>
                <p>
                  Las tarifas mostradas en la aplicación son sugeridas conforme a factores de distancia estimada y condiciones operativas. El pago se efectúa directamente entre el Cliente y el Prestador Independiente (en efectivo o transferencia autorizada). Traigo no actúa como entidad bancaria ni retiene dineros de los usuarios.
                </p>
              </section>

              {/* 6. Aceptación Electrónica */}
              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">6</span>
                  Aceptación Electrónica y Perfeccionamiento
                </h3>
                <p>
                  El clic en la casilla de aceptación y la creación de la cuenta equivalen legalmente a la firma electrónica del usuario según lo contemplado en la Ley 527 de 1999, acreditando que el titular es mayor de edad y posee capacidad legal para contratar.
                </p>
              </section>

              <div className="pt-2 pb-4 text-center">
                <p className="text-[11px] font-bold text-slate-400">
                  Última actualización jurídica: Octubre de 2026 • Sincelejo, Colombia
                </p>
              </div>
            </div>

            {/* Barra de Acciones Inferior */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={scrollToBottom}
                className="py-2.5 px-3 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Bajar al final del documento"
              >
                <ArrowDown className="h-3.5 w-3.5 text-slate-500" />
                <span>Bajar al final</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="py-2.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Aceptar todos los términos</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default TermsAndConditionsModal;
