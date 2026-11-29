import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { CURRENT_TERMS_VERSION } from "../lib/authValidation";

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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          {/* Backdrop con desenfoque suave */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          {/* Contenedor Minimalista en Modo Oscuro con texto plano blanco uniforme */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative w-full max-w-2xl max-h-[88vh] bg-slate-900 rounded-3xl shadow-2xl border border-slate-800 flex flex-col overflow-hidden text-white"
          >
            {/* Cabecera fija uniforme en blanco */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-3 shrink-0 bg-slate-900">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight leading-snug">
                  Términos y Condiciones de Uso y Política de Tratamiento de Datos Personales
                </h2>
                <p className="text-[11px] text-white/80 mt-0.5 font-normal">
                  Traigo (Ecosistema Leapcol) • La Jagua de Ibirico, Cesar, Colombia
                </p>
                <p className="text-[11px] text-white/80 mt-0.5 font-normal">
                  Última actualización: noviembre de 2026 — Versión {CURRENT_TERMS_VERSION}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Cerrar términos y condiciones"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Contenido jurídico en texto plano blanco uniforme */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-white leading-relaxed font-normal">
              {/* Marco normativo */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Marco Normativo Colombiano Aplicable
                </h3>
                <p>
                  El presente contrato de adhesión electrónico regula el acceso y uso de la aplicación móvil y plataforma tecnológica <strong>TRAIGO</strong> (desarrollada y operada bajo el ecosistema <strong>Leapcol</strong>, con domicilio en <strong>La Jagua de Ibirico, Cesar, República de Colombia</strong>) y se rige íntegramente por la legislación colombiana vigente, en especial la <strong>Constitución Política (Art. 15)</strong>, el <strong>Código Civil</strong>, el <strong>Código de Comercio</strong>, la <strong>Ley 527 de 1999</strong> (Comercio Electrónico), la <strong>Ley 1480 de 2011</strong> (Estatuto del Consumidor), la <strong>Ley 1581 de 2012</strong>, el <strong>Decreto 1377 de 2013</strong>, el <strong>Decreto 1074 de 2015</strong> (Protección de Datos Personales), la <strong>Ley 1266 de 2008</strong> (Hábeas Data), la <strong>Ley 769 de 2002</strong> (Código Nacional de Tránsito), la <strong>Ley 599 de 2000</strong> (Código Penal) y la <strong>Ley 1273 de 2009</strong> (Delitos Informáticos).
                </p>
              </section>

              {/* Cláusula 1 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  1. Naturaleza Jurídica, Objeto e Independencia Operativa
                </h3>
                <p>
                  <strong>Traigo</strong> es exclusivamente una plataforma tecnológica de intermediación digital cuyo objeto es conectar, mediante herramientas telemáticas y de geolocalización, a: (i) <strong>Usuarios Clientes</strong> que solicitan servicios de domicilios, compra en comercios/restaurantes, mandados o movilidad local; (ii) <strong>Prestadores Independientes</strong>, conformados por conductores de motocarro, mototaxis y repartidores/domiciliarios autónomos; y (iii) <strong>Comercios y Restaurantes Aliados</strong> que exhiben y comercializan sus productos.
                </p>
                <p>
                  Traigo NO es una empresa de transporte público ni privado (Ley 336 de 1996 / Decreto 1079 de 2015), NO es empresa de mensajería expresa o carga, NO es propietario de vehículos, NO prepara ni comercializa alimentos ni mercancías, y NO actúa como empleador de los conductores de motocarro, mototaxis ni domiciliarios.
                </p>
                <p>
                  Los mototaxis, conductores de motocarro y domiciliarios actúan como <strong>prestadores independientes y autónomos</strong>, con plena libertad para decidir cuándo conectarse, qué solicitudes aceptar o rechazar, qué rutas tomar y si operan simultáneamente con otras aplicaciones o actividades económicas. En consecuencia, no concurren los elementos del contrato de trabajo previstos en el artículo 23 del Código Sustantivo del Trabajo (ausencia de subordinación, horario obligatorio y exclusividad). Cada prestador es único y exclusivo responsable por su afiliación y aportes al Sistema de Seguridad Social Integral (salud, pensión y riesgos laborales como independiente), obligaciones fiscales ante la DIAN, mantenimiento del vehículo, licencia de conducción vigente, SOAT, revisión técnico-mecánica y cumplimiento de las normas nacionales y municipales de tránsito.
                </p>
              </section>

              {/* Cláusula 2 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  2. Requisitos de Registro, Capacidad Legal y Veracidad de Datos
                </h3>
                <p>
                  Para registrarse en Traigo el usuario declara tener capacidad legal conforme a los artículos 1502 y siguientes del Código Civil Colombiano. Los perfiles de <strong>Conductor de Motocarro / Mototaxi</strong>, <strong>Domiciliario / Repartidor</strong> y <strong>Comercio Aliado</strong> están estrictamente reservados para mayores de dieciocho (18) años con documentación colombiana vigente.
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    El usuario se obliga a suministrar datos exactos, veraces y actualizados: nombre completo, número celular colombiano activo (+57), número de Cédula de Ciudadanía o documento de identidad oficial válido y correo electrónico personal.
                  </li>
                  <li>
                    Los conductores y repartidores autorizan a Traigo a solicitar y verificar documentación habilitante (licencia de conducción, SOAT vigente, placa, modelo, color, fotografía del vehículo y pertenencia a gremios o flotas registradas).
                  </li>
                  <li>
                    La cuenta es <strong>personal, única e intransferible</strong> (sujeta a control de sesión única activa). Queda prohibido compartir, alquilar, prestar o ceder cuentas a terceros. La suplantación de identidad o falsedad documental conllevará la cancelación inmediata de la cuenta y la denuncia ante las autoridades competentes.
                  </li>
                </ul>
              </section>

              {/* Cláusula 3 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  3. Modelo Económico, Tarifas, Comisiones y Cobros Futuros por Uso de la Plataforma
                </h3>
                <p>
                  <strong>Aviso Importante sobre Tarifas y Cobros Futuros a Mototaxis, Conductores, Domiciliarios y Comercios:</strong> Durante las fases iniciales de lanzamiento, posicionamiento o expansión territorial, Traigo podrá ofrecer el acceso y uso tecnológico de la plataforma de manera gratuita, bonificada o promocional. El usuario reconoce y acepta expresamente que dicha gratuidad es <strong>temporal, discrecional y no constituye un derecho adquirido</strong>.
                </p>
                <p>
                  <strong>Traigo se reserva el derecho expreso de implementar, activar, modificar o escalar en el futuro cobros por el uso de la plataforma tecnológica</strong>, de acuerdo con el crecimiento del ecosistema, la cantidad de usuarios activos, el volumen de solicitudes, la demanda de la zona o los costos de operación, mantenimiento de servidores, mapas, soporte y mercadeo. Dichos esquemas económicos podrán aplicarse especialmente a <strong>Mototaxis / Conductores de Motocarro, Domiciliarios / Repartidores y Comercios Aliados</strong> (así como eventuales tarifas de servicio tecnológico para Clientes), bajo una o varias de las siguientes modalidades:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Comisiones por servicio o pedido completado:</strong> Porcentaje o valor fijo por cada viaje en motocarro/mototaxi, domicilio, mandado o venta concretada a través de la app.
                  </li>
                  <li>
                    <strong>Planes de suscripción o membresías:</strong> Cuotas periódicas (diarias, semanales, quincenales o mensuales) para mantener el perfil activo y recibir solicitudes en la plataforma.
                  </li>
                  <li>
                    <strong>Bolsas de saldo, créditos o paquetes de servicios:</strong> Recargas prepagadas o tarifas escalonadas según volumen de usuarios, demanda y nivel de uso del prestador o comercio.
                  </li>
                  <li>
                    <strong>Servicios adicionales y visibilidad destacada:</strong> Pauta publicitaria, banners promocionales, posicionamiento preferente para comercios o herramientas avanzadas de gestión.
                  </li>
                </ul>
                <p>
                  <strong>Preaviso y transparencia (Ley 1480 de 2011):</strong> Toda activación de cobros, comisiones, planes de suscripción o modificación tarifaria será comunicada previamente con una antelación mínima de <strong>quince (15) días calendario</strong> mediante notificación dentro de la aplicación, correo electrónico o WhatsApp. Si el usuario continúa utilizando la plataforma tras la fecha de entrada en vigencia, se entenderá que acepta las nuevas condiciones económicas; en caso contrario, podrá suspender el uso y solicitar el cierre de su cuenta sin penalidad alguna (salvo saldos previamente causados).
                </p>
                <p>
                  <strong>Pagos directos entre partes:</strong> Mientras no se habiliten pasarelas de pago integradas, los valores referenciales de viajes, domicilios y pedidos se pagan directamente entre el Cliente y el Prestador Independiente o Comercio (efectivo o transferencias directas acordadas entre ellos). Traigo no capta dinero del público ni opera como entidad financiera vigilada por la Superintendencia Financiera de Colombia.
                </p>
              </section>

              {/* Cláusula 4 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  4. Comercios Aliados, Programa “Puntos Go”, Chat y Calificaciones
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Comercios y restaurantes:</strong> Son responsables exclusivos de la veracidad de precios, disponibilidad, preparación, inocuidad, rotulado, alérgenos, cumplimiento de normas sanitarias (INVIMA y Secretaría de Salud) y facturación de los productos ofrecidos.
                  </li>
                  <li>
                    <strong>Puntos Go, rachas y promociones:</strong> Constituyen beneficios promocionales no convertibles en dinero en efectivo ni transferibles entre cuentas. Traigo podrá modificar reglas de acumulación, vigencia, topes de redención o anular puntos obtenidos de forma fraudulenta o contraria a estos Términos.
                  </li>
                  <li>
                    <strong>Chat interno, llamadas y reseñas:</strong> Deben utilizarse exclusivamente para coordinar servicios activos y calificar experiencias reales de manera respetuosa. Se prohíbe el acoso, lenguaje obsceno, spam, difamación o captura de datos para fines ajenos al servicio. Las reseñas publicadas podrán ser bloqueadas tras su publicación o moderadas para preservar la integridad de la comunidad.
                  </li>
                </ul>
              </section>

              {/* Cláusula 5 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  5. Política Integral de Tratamiento de Datos Personales y Hábeas Data (Ley 1581 de 2012)
                </h3>
                <p>
                  <strong>Autorización Previa, Expresa e Informada del Titular:</strong> De conformidad con la <strong>Ley Estatutaria 1581 de 2012</strong>, el <strong>Decreto 1377 de 2013</strong>, el <strong>Decreto Único 1074 de 2015</strong>, la <strong>Ley 1266 de 2008</strong> y las circulares de la Superintendencia de Industria y Comercio (SIC), al crear su cuenta y aceptar este documento el Titular autoriza de forma libre, previa, expresa, voluntaria e informada a <strong>Traigo / Leapcol</strong> (en calidad de Responsable del Tratamiento, con domicilio en La Jagua de Ibirico, Cesar, Colombia) para recolectar, almacenar, usar, circular, actualizar, transmitir, transferir nacional o internacionalmente (a proveedores tecnológicos de nube, mapas, servidores y notificaciones) y suprimir sus datos personales.
                </p>

                <p className="font-bold pt-1">5.1. Categorías de datos tratados:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Identificación y contacto:</strong> Nombre completo, número de Cédula de Ciudadanía o documento de identidad, número telefónico celular (+57 / WhatsApp), correo electrónico y foto de perfil.
                  </li>
                  <li>
                    <strong>Geolocalización en primer y segundo plano (GPS):</strong> Ubicación en tiempo real, direcciones de origen y destino, trayectos y distancias. Para mototaxis, conductores de motocarro y domiciliarios, la geolocalización podrá operar en segundo plano mientras estén disponibles o ejecutando un servicio activo, lo cual es indispensable para asignar solicitudes cercanas, ofrecer trazabilidad al Cliente y garantizar la seguridad del trayecto.
                  </li>
                  <li>
                    <strong>Información operativa, vehicular y comercial:</strong> Placa, modelo, color, foto del vehículo, SOAT, licencia de conducción, pertenencia a gremio/flota, información tributaria/comercial de establecimientos aliados y medios de pago o facturación cuando apliquen.
                  </li>
                  <li>
                    <strong>Datos transaccionales, de comunicación y técnicos:</strong> Historial de viajes, domicilios, reseñas, calificaciones, mensajes del chat interno de la app, registros de llamadas iniciadas desde la plataforma, Puntos Go, dirección IP, identificadores de dispositivo, sesión única y registros de auditoría de seguridad.
                  </li>
                </ul>

                <p className="font-bold pt-1">5.2. Finalidades integrales para las cuales se utilizarán los datos:</p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>
                    <strong>Registro, autenticación y verificación de identidad:</strong> Validar la identidad real del usuario mediante su cédula, celular y correo electrónico; prevenir suplantaciones, cuentas duplicadas y fraudes; administrar el acceso seguro y el control de sesión única.
                  </li>
                  <li>
                    <strong>Ejecución e intermediación de servicios:</strong> Conectar solicitudes entre Clientes, Conductores de Motocarro/Mototaxi, Domiciliarios y Comercios; calcular distancias, tiempos estimados, rutas y tarifas sugeridas; compartir únicamente los datos estrictamente necesarios entre las partes involucradas en un servicio activo (nombre, teléfono/chat, ubicación de recogida/entrega y datos del vehículo).
                  </li>
                  <li>
                    <strong>Seguridad de la comunidad y prevención de ilícitos:</strong> Monitorear trayectos activos, gestionar incidentes o emergencias, verificar antecedentes o listas restrictivas cuando resulte legalmente pertinente para prevenir riesgos de seguridad o LA/FT, e impedir el reingreso de usuarios bloqueados por conductas graves.
                  </li>
                  <li>
                    <strong>Gestión económica, cobros y facturación futura:</strong> Administrar liquidaciones, comisiones, planes de suscripción, recargas de saldo, cobros por uso de plataforma a mototaxis, domiciliarios y comercios, facturación electrónica ante la DIAN, conciliaciones contables, gestión de cartera y cumplimiento tributario.
                  </li>
                  <li>
                    <strong>Soporte técnico, comunicaciones y atención de PQR:</strong> Enviar notificaciones push, alertas operativas, confirmaciones por WhatsApp/correo, atender peticiones, quejas, reclamos, sugerencias y resolver disputas entre usuarios.
                  </li>
                  <li>
                    <strong>Analítica, métricas e inteligencia de negocio:</strong> Medir demanda por sectores, tiempos de entrega, desempeño del servicio, estadísticas de crecimiento de usuarios, mejora de algoritmos de asignación, desarrollo de nuevas funciones y elaboración de informes agregados o anonimizados.
                  </li>
                  <li>
                    <strong>Fidelización, mercadeo y alianzas comerciales:</strong> Operar el programa Puntos Go, rachas, cupones, encuestas de satisfacción y enviar comunicaciones informativas o promocionales sobre servicios de Traigo y comercios aliados.{" "}
                    <strong>
                      Esta finalidad publicitaria es facultativa; el Titular podrá oponerse o solicitar su exclusión en cualquier momento sin que ello afecte su acceso a la plataforma
                    </strong>
                    , escribiendo a{" "}
                    <a
                      href="mailto:soporte@leapcol.com"
                      className="text-white underline underline-offset-2"
                    >
                      soporte@leapcol.com
                    </a>{" "}
                    o mediante los canales oficiales de soporte.
                  </li>
                  <li>
                    <strong>Cumplimiento legal y cooperación con autoridades:</strong> Atender órdenes, requerimientos o investigaciones de autoridades judiciales, Fiscalía General de la Nación, Policía Nacional, Superintendencia de Industria y Comercio (SIC), DIAN y demás entidades públicas competentes conforme a la ley colombiana.
                  </li>
                </ol>

                <p className="font-bold pt-1">
                  5.3. Datos sensibles, derechos del Titular (ARCO), contacto del Responsable y vigencia:
                </p>
                <p>
                  En los términos de los artículos 6 y 7 de la Ley 1581 de 2012, el suministro de datos sensibles (como fotografías o validaciones biométricas que llegaren a implementarse) tiene carácter facultativo, salvo cuando resulte indispensable para acreditar identidad y seguridad de conductores o repartidores. Traigo protege de manera prevalente los derechos de niños, niñas y adolescentes.
                </p>
                <p>
                  Como Titular de datos personales, usted tiene derecho a: <strong>conocer, actualizar y rectificar</strong> sus datos; <strong>solicitar prueba de la autorización</strong> otorgada; <strong>ser informado</strong> sobre el uso dado a sus datos; <strong>presentar quejas ante la Superintendencia de Industria y Comercio (SIC)</strong>; <strong>revocar la autorización y/o solicitar la supresión</strong> del dato cuando no exista un deber legal o contractual de conservarlo; y <strong>acceder gratuitamente</strong> a sus datos personales.
                </p>
                <p className="font-bold pt-1">
                  Datos del Responsable y Canales de Atención PQR / Derechos ARCO:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Responsable del Tratamiento:</strong> Traigo (Ecosistema Leapcol).
                  </li>
                  <li>
                    <strong>Domicilio:</strong> La Jagua de Ibirico, Cesar, República de Colombia.
                  </li>
                  <li>
                    <strong>Correo electrónico oficial de soporte y PQR:</strong>{" "}
                    <a
                      href="mailto:soporte@leapcol.com"
                      className="text-white underline underline-offset-2"
                    >
                      soporte@leapcol.com
                    </a>
                  </li>
                  <li>
                    <strong>Línea oficial de soporte (WhatsApp):</strong>{" "}
                    <a
                      href="https://wa.me/573181598293"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white underline underline-offset-2"
                    >
                      +57 318 159 8293
                    </a>
                  </li>
                </ul>
                <p>
                  El Titular podrá radicar consultas, reclamos o solicitudes para ejercer sus derechos ARCO tanto dentro de la aplicación Traigo como <strong>directamente por correo electrónico o WhatsApp, sin depender del acceso a la aplicación</strong> (incluso si ya cerró o eliminó su cuenta y desea solicitar prueba de autorización o supresión de datos).
                </p>
                <p>
                  Las solicitudes serán atendidas en los plazos establecidos en los artículos 14 y 15 de la Ley 1581 de 2012: <strong>diez (10) días hábiles</strong> para consultas (prorrogables hasta por 5 días hábiles adicionales) y <strong>quince (15) días hábiles</strong> para reclamos de corrección, actualización o supresión (prorrogables hasta por 8 días hábiles adicionales).
                </p>
                <p>
                  <strong>Vigencia de la Política y de las bases de datos:</strong> Esta Política de Tratamiento de Datos Personales entra en vigencia a partir de su publicación (<strong>noviembre de 2026 — Versión {CURRENT_TERMS_VERSION}</strong>). Las bases de datos en las que se registran los datos personales permanecerán vigentes mientras se mantenga la relación comercial u operativa con el Titular y durante el término legal de conservación necesario para cumplir obligaciones legales, contables, tributarias, administrativas y probatorias. Traigo no vende bases de datos personales a terceros ajenos a las finalidades aquí autorizadas.
                </p>
              </section>

              {/* Cláusula 6 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  6. Estatuto del Consumidor (Ley 1480 de 2011): Retracto y Reversión
                </h3>
                <p>
                  <strong>Derecho de Retracto (Art. 47):</strong> En las operaciones que legalmente admitan retracto, el consumidor podrá ejercerlo en los términos de la Ley 1480 de 2011. No obstante, se advierte expresamente que conforme a los numerales 1 y 4 del artículo 47, <strong>no procede el retracto</strong> respecto de bienes perecederos (alimentos preparados, comidas, bebidas o productos de consumo inmediato) ni respecto de servicios cuya ejecución ya haya iniciado con acuerdo del consumidor (viajes o domicilios ya despachados o en curso).
                </p>
                <p>
                  <strong>Reversión del Pago (Art. 51 / Decreto 587 de 2016):</strong> Cuando se habiliten y utilicen medios de pago electrónicos dentro de la plataforma, procederá la reversión dentro de los cinco (5) días hábiles siguientes en los eventos taxativos de fraude, operación no solicitada, producto no recibido o producto que no corresponda al solicitado o resulte defectuoso.
                </p>
              </section>

              {/* Cláusula 7 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  7. Deslinde y Limitación de Responsabilidad
                </h3>
                <p>
                  Dentro de los límites permitidos por la legislación colombiana, Traigo, sus desarrolladores, operadores y administradores no asumen responsabilidad civil, contractual, extracontractual, laboral ni penal por:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Siniestros viales e infracciones de tránsito:</strong> Accidentes, colisiones, lesiones personales, daños a bienes, comparendos o fallecimientos ocurridos antes, durante o después del servicio. La custodia del vehículo y la cobertura de SOAT y pólizas corresponden exclusivamente al Conductor Independiente.
                  </li>
                  <li>
                    <strong>Calidad, higiene y custodia de bienes o alimentos:</strong> Corresponden de manera directa al Comercio Aliado y al Domiciliario Independiente. Traigo no responde por demoras causadas por tráfico, clima, congestión o fuerza mayor (Art. 64 Código Civil).
                  </li>
                  <li>
                    <strong>Acuerdos extracontractuales y conectividad:</strong> Diferencias de precio, arreglos verbales efectuados por fuera de la aplicación o interrupciones temporales causadas por fallas de red móvil, internet, GPS o terceros proveedores de infraestructura.
                  </li>
                </ul>
              </section>

              {/* Cláusula 8 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  8. Conductas Prohibidas, Seguridad y Suspensión de Cuentas
                </h3>
                <p>
                  Está terminantemente prohibido utilizar Traigo para solicitar, transportar o comercializar estupefacientes, sustancias psicoactivas ilícitas, armas de fuego, municiones, explosivos, dinero de procedencia ilícita, mercancía hurtada, contrabando, fauna o flora protegida, o cualquier artículo prohibido por el <strong>Código Penal Colombiano (Ley 599 de 2000)</strong>.
                </p>
                <p>
                  Igualmente se prohíbe realizar ingeniería inversa, scraping, uso de bots, manipulación o falsificación de ubicación GPS (<em>fake GPS</em>), creación de múltiples cuentas para defraudar promociones o Puntos Go, o cualquier conducta tipificada en la <strong>Ley 1273 de 2009</strong> (Delitos Informáticos). Traigo podrá suspender temporalmente o cancelar de manera definitiva cualquier cuenta ante incumplimientos graves, reportes reiterados de seguridad, fraude o incumplimiento de tarifas/comisiones vigentes, pudiendo conservar y entregar la evidencia digital a las autoridades judiciales competentes.
                </p>
              </section>

              {/* Cláusula 9 */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  9. Propiedad Intelectual
                </h3>
                <p>
                  El software, código fuente, arquitectura, interfaces, bases de datos, logotipos, signos distintivos y marcas <strong>Traigo</strong> y <strong>Leapcol</strong> son propiedad exclusiva de sus respectivos titulares y se encuentran protegidos por la <strong>Decisión 486 de la Comunidad Andina</strong>, la <strong>Ley 23 de 1982</strong> y la <strong>Ley 1915 de 2018</strong>. El acceso a la aplicación otorga únicamente una licencia de uso personal, limitada, revocable, no exclusiva e intransferible.
                </p>
              </section>

              {/* Cláusula 10 */}
              <section className="space-y-1.5 pb-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  10. Modificaciones, Jurisdicción y Validez de la Aceptación Electrónica
                </h3>
                <p>
                  Traigo podrá actualizar estos Términos y la Política de Tratamiento de Datos para reflejar cambios legales, operativos o comerciales, notificándolo oportunamente dentro de la aplicación. Cualquier controversia se procurará resolver inicialmente por arreglo directo mediante los canales de soporte y, en su defecto, se someterá a las leyes y jueces competentes de la <strong>República de Colombia</strong> (sin perjuicio de las competencias administrativas de la SIC).
                </p>
                <p>
                  Al marcar la casilla de aceptación y pulsar “Aceptar Términos y Condiciones”, usted declara haber leído, comprendido y aceptado íntegramente este documento y otorga autorización expresa para el tratamiento de sus datos personales, constituyendo manifestación de voluntad electrónica plenamente válida y vinculante conforme a los artículos 5, 6, 7, 10 y 14 de la <strong>Ley 527 de 1999</strong>.
                </p>
                <p className="pt-3 border-t border-slate-800 text-[11px] text-white/80">
                  Última actualización: noviembre de 2026 — Versión {CURRENT_TERMS_VERSION} • Traigo (Ecosistema Leapcol) • La Jagua de Ibirico, Cesar, Colombia •{" "}
                  <a
                    href="mailto:soporte@leapcol.com"
                    className="text-white underline underline-offset-2"
                  >
                    soporte@leapcol.com
                  </a>
                </p>
              </section>
            </div>

            {/* Footer fijo con botón de aceptación */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-900 shrink-0">
              <button
                type="button"
                onClick={handleAccept}
                className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                Aceptar Términos, Condiciones y Política de Datos
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default TermsAndConditionsModal;
