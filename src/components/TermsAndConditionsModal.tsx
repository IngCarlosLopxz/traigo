import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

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
  const handleAccept = () => {
    onAccept();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
          {/* Backdrop con desenfoque suave */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Contenedor Minimalista en Modo Oscuro */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative w-full max-w-xl max-h-[85vh] bg-slate-900 rounded-3xl shadow-2xl border border-slate-800 flex flex-col overflow-hidden text-slate-100"
          >
            {/* Cabecera minimalista: solo título y botón X */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900">
              <h2 className="text-base font-extrabold text-white tracking-tight">
                Términos y Condiciones
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Cerrar términos y condiciones"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Contenido en texto puro, limpio y estructurado */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300 leading-relaxed font-normal">
              {/* Sección 1 */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-1.5">
                  1. Naturaleza del Software e Independencia de la Plataforma
                </h3>
                <p>
                  <strong className="text-white">Traigo</strong> es una plataforma tecnológica e intermediaria de software independiente, cuyo único propósito es facilitar la comunicación telemática entre usuarios solicitantes (“Clientes”) y prestadores independientes de servicios de transporte en motocarro, domiciliarios y comercios afiliados (“Prestadores Independientes”).
                </p>
                <p className="mt-2 text-slate-200 font-medium">
                  Traigo NO es una empresa de transporte público, ni de logística de carga, ni de mensajería, ni restaurante, ni empleador de los conductores o domiciliarios. Los prestadores de servicios son contratistas independientes que actúan de manera libre, autónoma y por su propia cuenta y riesgo. No existe subordinación laboral ni relación societaria entre Traigo y los prestadores de servicios.
                </p>
              </div>

              {/* Sección 2 */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-1.5">
                  2. Deslinde y Exclusión de Responsabilidad
                </h3>
                <p>
                  Traigo, sus operadores y administradores quedan totalmente exonerados de cualquier responsabilidad civil, contractual, extracontractual o penal por:
                </p>
                <ul className="list-disc pl-5 mt-1.5 space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Siniestros viales:</strong> Accidentes de tránsito, colisiones, daños materiales, lesiones corporales o fallecimiento ocurridos antes, durante o después del servicio acordado entre el Cliente y el Conductor Independiente. Cada conductor es el único custodio y responsable legal de su vehículo y de portar SOAT y licencia vigentes.
                  </li>
                  <li>
                    <strong className="text-white">Pérdida o daño de mercancías y alimentos:</strong> La custodia, inocuidad, higiene y entrega de comida o paquetes corresponde de forma directa y exclusiva al comercio y al domiciliario. Traigo no responde por demoras de tráfico, clima ni descomposición de productos.
                  </li>
                  <li>
                    <strong className="text-white">Disputas entre usuarios:</strong> Cualquier diferencia de cobros, tratos personales o acuerdos verbales por fuera de la tarifa sugerida en la app es responsabilidad única y exclusiva de las partes.
                  </li>
                </ul>
              </div>

              {/* Sección 3 */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-1.5">
                  3. Política de Tratamiento de Datos Personales (Habeas Data)
                </h3>
                <p>
                  De conformidad con la Ley 1581 de 2012 de Colombia, el usuario autoriza expresamente a Traigo para recopilar y tratar sus datos:
                </p>
                <ul className="list-disc pl-5 mt-1.5 space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Cédula de ciudadanía o documento de identidad:</strong> Utilizado para validación estricta de identidad, seguridad de la comunidad y prevención de fraudes.
                  </li>
                  <li>
                    <strong className="text-white">Nombre, teléfono y correo electrónico:</strong> Empleados para coordinar solicitudes, enviar notificaciones del servicio y soporte técnico.
                  </li>
                  <li>
                    <strong className="text-white">Geolocalización en tiempo real:</strong> Empleada únicamente durante la solicitud y transcurso activo del viaje o pedido para trazar rutas en el mapa.
                  </li>
                </ul>
                <p className="mt-2 text-slate-200 font-medium">
                  Traigo no comercializa ni cede bases de datos personales a terceros con fines publicitarios no autorizados.
                </p>
              </div>

              {/* Sección 4 */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-1.5">
                  4. Elementos y Usos Prohibidos
                </h3>
                <p>
                  Está estrictamente prohibido utilizar la plataforma para el transporte de sustancias estupefacientes o psicotrópicas, armas de fuego, explosivos, dinero ilícito, contrabando o cualquier elemento prohibido por el Código Penal Colombiano. Cualquier conducta sospechosa provocará la suspensión inmediata de la cuenta y el reporte a las autoridades judiciales.
                </p>
              </div>

              {/* Sección 5 */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-1.5">
                  5. Tarifas y Pagos
                </h3>
                <p>
                  Las tarifas sugeridas en la aplicación se calculan de manera referencial. El pago se efectúa directamente entre el Cliente y el Prestador Independiente en efectivo o transferencia acordada. Traigo no retiene fondos de los usuarios ni actúa como entidad bancaria.
                </p>
              </div>

              {/* Sección 6 */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-1.5">
                  6. Aceptación Electrónica
                </h3>
                <p>
                  El registro y la aceptación de estos términos tienen plena validez contractual y probatoria conforme a la Ley 527 de 1999 de Comercio Electrónico.
                </p>
              </div>

              {/* Botón único de Aceptar al final del texto */}
              <div className="pt-4 pb-1">
                <button
                  type="button"
                  onClick={handleAccept}
                  className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  Aceptar Términos y Condiciones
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
