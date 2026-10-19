import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Search,
  Phone,
  MessageCircle,
  ArrowLeft,
  Send,
  Trash2,
  PhoneOutgoing,
  Clock,
  CheckCheck,
  Star,
} from 'lucide-react';

export interface CustomerCallLog {
  id: string;
  driverName: string;
  driverAvatar?: string;
  driverVehicle: string;
  phone: string;
  type: 'outgoing' | 'incoming';
  dateFormatted: string;
  duration?: string;
}

export interface DriverConversation {
  id: string;
  driverName: string;
  driverAvatar?: string;
  driverVehicle: string;
  driverRating: number;
  phone: string;
  isActiveRide?: boolean;
  statusText?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount?: number;
  messages: {
    id: string;
    sender: 'customer' | 'driver';
    text: string;
    time: string;
  }[];
}

interface CustomerMessagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
  activeRideDriver?: {
    name: string;
    avatar?: string;
    vehicle: string;
    phone: string;
  } | null;
  showToast: (msg: string) => void;
}

const DEFAULT_CONVERSATIONS: DriverConversation[] = [
  {
    id: 'driver-1',
    driverName: 'Juan Pablo Pérez',
    driverAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    driverVehicle: 'Chevrolet Onix · UER 482',
    driverRating: 4.9,
    phone: '300 123 4567',
    isActiveRide: true,
    statusText: 'En camino · Carrera activa',
    lastMessage: 'Voy llegando a la esquina, ya te veo.',
    lastMessageTime: 'Ahora',
    unreadCount: 1,
    messages: [
      {
        id: 'm1',
        sender: 'driver',
        text: '¡Hola! Ya voy en camino a recogerte.',
        time: '10:12 AM',
      },
      {
        id: 'm2',
        sender: 'customer',
        text: 'Perfecto, te estoy esperando afuera.',
        time: '10:13 AM',
      },
      {
        id: 'm3',
        sender: 'driver',
        text: 'Voy llegando a la esquina, ya te veo.',
        time: 'Ahora',
      },
    ],
  },
  {
    id: 'driver-2',
    driverName: 'Carlos Mendoza',
    driverAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    driverVehicle: 'Mototaxi Torito · KLA 89C',
    driverRating: 4.8,
    phone: '310 987 6543',
    isActiveRide: false,
    statusText: 'Viaje concluido',
    lastMessage: 'Ya llegué al punto de destino. ¡Que tengas buen día!',
    lastMessageTime: 'Ayer',
    messages: [
      {
        id: 'm21',
        sender: 'customer',
        text: 'Buenas, ¿demoras mucho?',
        time: '4:15 PM',
      },
      {
        id: 'm22',
        sender: 'driver',
        text: 'Estoy a dos cuadras esquivando el tráfico.',
        time: '4:17 PM',
      },
      {
        id: 'm23',
        sender: 'driver',
        text: 'Ya llegué al punto de destino. ¡Que tengas buen día!',
        time: '4:35 PM',
      },
    ],
  },
  {
    id: 'driver-3',
    driverName: 'Andrés Pineda',
    driverAvatar:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
    driverVehicle: 'Bajaj Boxer 100 · WER 12B',
    driverRating: 5.0,
    phone: '315 555 1234',
    isActiveRide: false,
    statusText: 'Viaje concluido',
    lastMessage: 'Muchas gracias por la propina y por viajar con nosotros.',
    lastMessageTime: '14 Oct',
    messages: [
      {
        id: 'm31',
        sender: 'driver',
        text: 'Llegando con casco listo.',
        time: '2:05 PM',
      },
      {
        id: 'm32',
        sender: 'driver',
        text: 'Muchas gracias por la propina y por viajar con nosotros.',
        time: '2:25 PM',
      },
    ],
  },
];

const DEFAULT_CALL_LOGS: CustomerCallLog[] = [
  {
    id: 'c1',
    driverName: 'Juan Pablo Pérez',
    driverAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    driverVehicle: 'Chevrolet Onix · UER 482',
    phone: '300 123 4567',
    type: 'outgoing',
    dateFormatted: 'Hoy, 10:14 AM',
    duration: '1 min 42 s',
  },
  {
    id: 'c2',
    driverName: 'Carlos Mendoza',
    driverAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    driverVehicle: 'Mototaxi Torito · KLA 89C',
    phone: '310 987 6543',
    type: 'incoming',
    dateFormatted: 'Ayer, 4:18 PM',
    duration: '45 s',
  },
  {
    id: 'c3',
    driverName: 'Andrés Pineda',
    driverAvatar:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
    driverVehicle: 'Bajaj Boxer 100 · WER 12B',
    phone: '315 555 1234',
    type: 'outgoing',
    dateFormatted: '14 Oct, 2:06 PM',
    duration: '2 min 10 s',
  },
];

export const CustomerMessagesModal: React.FC<CustomerMessagesModalProps> = React.memo(({
  isOpen,
  onClose,
  isDarkMode = false,
  activeRideDriver,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<'chats' | 'calls'>('chats');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<DriverConversation | null>(null);
  const [chatInput, setChatInput] = useState('');
  const chatMessagesEndRef = useRef<HTMLDivElement | null>(null);

  // Lista de conversaciones
  const [conversations, setConversations] = useState<DriverConversation[]>(() => {
    try {
      const saved = localStorage.getItem('traigo_customer_conversations');
      return saved ? JSON.parse(saved) : DEFAULT_CONVERSATIONS;
    } catch {
      return DEFAULT_CONVERSATIONS;
    }
  });

  // Lista de llamadas
  const [callLogs, setCallLogs] = useState<CustomerCallLog[]>(() => {
    try {
      const saved = localStorage.getItem('traigo_customer_call_logs');
      return saved ? JSON.parse(saved) : DEFAULT_CALL_LOGS;
    } catch {
      return DEFAULT_CALL_LOGS;
    }
  });

  // Guardar en localStorage
  useEffect(() => {
    try {
      localStorage.setItem('traigo_customer_conversations', JSON.stringify(conversations));
    } catch (e) {
      console.warn('Error saving customer conversations:', e);
    }
  }, [conversations]);

  useEffect(() => {
    try {
      localStorage.setItem('traigo_customer_call_logs', JSON.stringify(callLogs));
    } catch (e) {
      console.warn('Error saving customer call logs:', e);
    }
  }, [callLogs]);

  // Si hay un conductor activo en curso, asegurarse de que esté en la lista
  useEffect(() => {
    if (activeRideDriver) {
      setConversations((prev) => {
        const exists = prev.some((c) => c.driverName === activeRideDriver.name);
        if (exists) {
          return prev.map((c) =>
            c.driverName === activeRideDriver.name
              ? { ...c, isActiveRide: true, phone: activeRideDriver.phone || c.phone }
              : c
          );
        }
        const newConv: DriverConversation = {
          id: `driver-${Date.now()}`,
          driverName: activeRideDriver.name,
          driverAvatar: activeRideDriver.avatar,
          driverVehicle: activeRideDriver.vehicle,
          driverRating: 4.9,
          phone: activeRideDriver.phone || '300 123 4567',
          isActiveRide: true,
          statusText: 'En camino · Carrera activa',
          lastMessage: '¡Hola! Ya voy en camino a recogerte.',
          lastMessageTime: 'Ahora',
          messages: [
            {
              id: `m-${Date.now()}`,
              sender: 'driver',
              text: '¡Hola! Ya voy en camino a recogerte.',
              time: 'Ahora',
            },
          ],
        };
        return [newConv, ...prev];
      });
    }
  }, [activeRideDriver]);

  // Scroll automático en el chat
  useEffect(() => {
    if (selectedConversation && chatMessagesEndRef.current) {
      chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConversation?.messages]);

  // Registrar llamada saliente
  const handleMakeCall = (driverName: string, phone: string, vehicle: string, avatar?: string) => {
    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const newLog: CustomerCallLog = {
      id: `call-${Date.now()}`,
      driverName,
      driverAvatar: avatar,
      driverVehicle: vehicle,
      phone,
      type: 'outgoing',
      dateFormatted: `Hoy, ${timeFormatted}`,
      duration: 'Llamada saliente',
    };

    setCallLogs((prev) => [newLog, ...prev]);
    showToast(`📞 Llamando a ${driverName} (${phone})…`);
    try {
      window.open(`tel:${phone.replace(/\s+/g, '')}`);
    } catch {
      // Ignorar en navegadores de escritorio
    }
  };

  // Enviar mensaje
  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text || !selectedConversation) return;

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const newMsg = {
      id: `m-${Date.now()}`,
      sender: 'customer' as const,
      text,
      time: timeFormatted,
    };

    const updatedConv = {
      ...selectedConversation,
      lastMessage: text,
      lastMessageTime: 'Ahora',
      messages: [...selectedConversation.messages, newMsg],
    };

    setSelectedConversation(updatedConv);
    setConversations((prev) =>
      prev.map((c) => (c.id === updatedConv.id ? updatedConv : c))
    );
    setChatInput('');

    // Respuesta simulada del conductor tras 2 segundos si es la carrera activa
    if (selectedConversation.isActiveRide) {
      setTimeout(() => {
        const reply = {
          id: `m-reply-${Date.now()}`,
          sender: 'driver' as const,
          text: '¡Entendido! Ya estoy muy cerca del punto.',
          time: 'Ahora',
        };
        setSelectedConversation((current) =>
          current && current.id === updatedConv.id
            ? {
                ...current,
                lastMessage: reply.text,
                lastMessageTime: 'Ahora',
                messages: [...current.messages, reply],
              }
            : current
        );
        setConversations((prev) =>
          prev.map((c) =>
            c.id === updatedConv.id
              ? {
                  ...c,
                  lastMessage: reply.text,
                  lastMessageTime: 'Ahora',
                  messages: [...c.messages, reply],
                }
              : c
          )
        );
      }, 2000);
    }
  };

  // Eliminar registro individual de llamada
  const handleDeleteCallLog = (logId: string) => {
    setCallLogs((prev) => prev.filter((c) => c.id !== logId));
    showToast('Registro de llamada eliminado');
  };

  // Vaciar todas las llamadas
  const handleClearAllCalls = () => {
    if (window.confirm('¿Deseas vaciar todo tu historial de llamadas con conductores?')) {
      setCallLogs([]);
      showToast('Historial de llamadas vaciado');
    }
  };

  // Eliminar chat
  const handleDeleteChat = (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('¿Deseas eliminar este chat?')) {
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (selectedConversation?.id === convId) {
        setSelectedConversation(null);
      }
      showToast('Chat eliminado');
    }
  };

  // Filtrado de búsquedas
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.driverName.toLowerCase().includes(q) ||
      c.driverVehicle.toLowerCase().includes(q) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  });

  const filteredCallLogs = callLogs.filter((l) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return l.driverName.toLowerCase().includes(q) || l.driverVehicle.toLowerCase().includes(q);
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="customer-messages-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-slate-900/50 pointer-events-auto"
          />

          <motion.aside
            key="customer-messages-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{
              type: 'spring',
              stiffness: 320,
              damping: 32,
              mass: 0.7,
            }}
            className={`fixed inset-0 w-full h-full z-[60] flex flex-col pt-[max(env(safe-area-inset-top),0px)] select-none overflow-hidden gpu-layer shadow-2xl ${
              isDarkMode ? 'dark bg-slate-900 text-slate-100' : 'bg-white text-slate-900'
            }`}
          >
      {/* ======================================================== */}
      {/* VISTA A: DETALLE DEL CHAT CON UN CONDUCTOR ESPECÍFICO */}
      {/* ======================================================== */}
      {selectedConversation ? (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header del Chat */}
          <header className="shrink-0 h-16 px-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedConversation(null)}
                className="tap p-2 -ml-2 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Volver a la lista de mensajes"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
              </button>

              <div className="relative shrink-0">
                {selectedConversation.driverAvatar ? (
                  <img
                    src={selectedConversation.driverAvatar}
                    alt={selectedConversation.driverName}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-slate-900 text-white grid place-items-center font-bold text-xs">
                    {selectedConversation.driverName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                {selectedConversation.isActiveRide && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </div>

              <div className="min-w-0">
                <h4 className="font-extrabold text-sm leading-tight truncate">
                  {selectedConversation.driverName}
                </h4>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold truncate flex items-center gap-1">
                  <span>{selectedConversation.driverVehicle}</span>
                  <span>·</span>
                  <span className="flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {selectedConversation.driverRating}
                  </span>
                </p>
              </div>
            </div>

            {/* Botón de Llamar al Conductor */}
            <button
              type="button"
              onClick={() =>
                handleMakeCall(
                  selectedConversation.driverName,
                  selectedConversation.phone,
                  selectedConversation.driverVehicle,
                  selectedConversation.driverAvatar
                )
              }
              className="tap flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 font-black text-xs shadow-soft cursor-pointer transition-all"
              title="Llamar al conductor"
            >
              <Phone className="w-3.5 h-3.5 fill-current" />
              <span>Llamar</span>
            </button>
          </header>

          {/* Área de mensajes con scroll nativo */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950/60">
            {/* Banner de seguridad */}
            <div className="text-center py-1">
              <span className="inline-block px-3 py-1 rounded-full bg-slate-200/80 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-400 font-semibold">
                🔒 Chat seguro con tu conductor asignado
              </span>
            </div>

            {selectedConversation.messages.map((msg) => {
              const isMe = msg.sender === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-xs font-medium shadow-2xs leading-relaxed ${
                      isMe
                        ? 'bg-slate-950 text-white dark:bg-emerald-600 dark:text-white rounded-br-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200/70 dark:border-slate-700 rounded-bl-xs'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <div
                      className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                        isMe ? 'text-slate-300 dark:text-emerald-100' : 'text-slate-400'
                      }`}
                    >
                      <span>{msg.time}</span>
                      {isMe && <CheckCheck className="w-3 h-3 stroke-[2.5]" />}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={chatMessagesEndRef} />
          </div>

          {/* Chips de respuesta rápida */}
          <div className="px-3 py-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {['¡Ya salgo!', '¿Por dónde vienes?', 'Estoy en la esquina', 'Ok, te espero'].map(
              (chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(chip)}
                  className="tap px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {chip}
                </button>
              )
            )}
          </div>

          {/* Input para redactar mensaje */}
          <footer className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Escribe un mensaje al conductor..."
              className="flex-1 h-11 px-4 rounded-full bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-slate-300 dark:focus:border-slate-600 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-colors"
            />
            <button
              type="button"
              disabled={!chatInput.trim()}
              onClick={() => handleSendMessage()}
              className="tap h-11 w-11 rounded-full bg-slate-950 dark:bg-emerald-500 text-white dark:text-slate-950 grid place-items-center disabled:opacity-40 cursor-pointer active:scale-95 transition-all shadow-soft"
              aria-label="Enviar mensaje"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </footer>
        </div>
      ) : (
        /* ======================================================== */
        /* VISTA B: LISTA CON SUB-PESTAÑAS (CHATS Y LLAMADAS)      */
        /* ======================================================== */
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header principal */}
          <header className="shrink-0 px-4 pt-4 pb-2 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="tap p-2 -ml-2 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Cerrar mensajes"
                >
                  <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                </button>
                <h3 className="font-black text-base">Mensajes y Llamadas</h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="tap p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Buscador */}
            <div className="relative mb-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por conductor, vehículo o lugar..."
                className="w-full h-10 rounded-full bg-slate-100 dark:bg-slate-800 pl-9 pr-9 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none border border-transparent focus:border-slate-300 dark:focus:border-slate-700 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Selector de sub-pestañas: CHATS y LLAMADAS */}
            <div className="flex items-center gap-2 pt-1 pb-1">
              <button
                type="button"
                onClick={() => setSubTab('chats')}
                className={`tap rounded-full px-4 py-1.5 text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  subTab === 'chats'
                    ? 'bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-soft'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chats</span>
                {conversations.length > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      subTab === 'chats'
                        ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {conversations.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSubTab('calls')}
                className={`tap rounded-full px-4 py-1.5 text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  subTab === 'calls'
                    ? 'bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-soft'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Llamadas</span>
                {callLogs.length > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      subTab === 'calls'
                        ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {callLogs.length}
                  </span>
                )}
              </button>
            </div>
          </header>

          {/* Contenido según la sub-pestaña */}
          {subTab === 'chats' ? (
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredConversations.length > 0 ? (
                filteredConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedConversation(conv)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        {conv.driverAvatar ? (
                          <img
                            src={conv.driverAvatar}
                            alt={conv.driverName}
                            className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-2xs">
                            {conv.driverName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        {conv.isActiveRide && (
                          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between mb-0.5">
                          <h4 className="font-extrabold text-sm truncate">{conv.driverName}</h4>
                          <span
                            className={`text-[11px] font-bold shrink-0 ml-2 ${
                              conv.isActiveRide
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {conv.lastMessageTime}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mb-1">
                          {conv.driverVehicle}
                        </p>

                        <div className="flex items-center justify-between">
                          <p className="text-xs text-slate-700 dark:text-slate-300 truncate">
                            {conv.lastMessage}
                          </p>
                          {conv.isActiveRide && (
                            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-[10px] rounded-full shrink-0 ml-2">
                              En camino
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteChat(conv.id, e)}
                      className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 ml-2 cursor-pointer"
                      title="Eliminar chat"
                      aria-label="Eliminar chat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="py-16 text-center px-4">
                  <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto grid place-items-center text-slate-400 mb-3">
                    <MessageCircle className="w-7 h-7" />
                  </div>
                  <h4 className="font-extrabold text-sm mb-1">No se encontraron chats</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Los mensajes directos con tus conductores asignados se mostrarán aquí.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Sub-pestaña: REGISTRO DE LLAMADAS */
            <div className="flex-1 overflow-y-auto">
              <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Historial ({callLogs.length})
                </span>
                {callLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllCalls}
                    className="tap text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    Vaciar historial
                  </button>
                )}
              </div>

              {filteredCallLogs.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredCallLogs.map((log) => (
                    <div
                      key={log.id}
                      className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          {log.driverAvatar ? (
                            <img
                              src={log.driverAvatar}
                              alt={log.driverName}
                              className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-slate-900 text-white grid place-items-center font-bold text-xs">
                              {log.driverName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-white dark:bg-slate-900 shadow-2xs">
                            <PhoneOutgoing className="w-3 h-3 text-emerald-500" />
                          </div>
                        </div>

                        <div className="min-w-0">
                          <h4 className="font-extrabold text-sm truncate">{log.driverName}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {log.driverVehicle}
                          </p>
                          <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>{log.dateFormatted}</span>
                            {log.duration && (
                              <>
                                <span>·</span>
                                <span>{log.duration}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleMakeCall(
                              log.driverName,
                              log.phone,
                              log.driverVehicle,
                              log.driverAvatar
                            )
                          }
                          className="tap p-2.5 rounded-full text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                          title="Llamar de nuevo"
                          aria-label="Llamar de nuevo"
                        >
                          <Phone className="w-4 h-4 fill-current" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCallLog(log.id)}
                          className="tap p-2.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Eliminar registro"
                          aria-label="Eliminar registro"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center px-4">
                  <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto grid place-items-center text-slate-400 mb-3">
                    <Phone className="w-7 h-7" />
                  </div>
                  <h4 className="font-extrabold text-sm mb-1">No hay llamadas registradas</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Las llamadas que realices a tus conductores desde los chats o viajes aparecerán
                    en este registro.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
});
CustomerMessagesModal.displayName = 'CustomerMessagesModal';
