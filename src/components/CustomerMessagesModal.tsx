import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Search,
  Phone,
  PhoneCall,
  PhoneOff,
  PhoneOutgoing,
  MessageCircle,
  ArrowLeft,
  Send,
  Trash2,
  Clock,
  CheckCheck,
  Star,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Smartphone,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

export interface CustomerCallLog {
  id: string;
  driverName: string;
  driverAvatar?: string;
  driverVehicle: string;
  phone: string;
  type: 'outgoing' | 'incoming';
  dateFormatted: string;
  duration?: string;
  callMethod?: 'app' | 'phone' | 'whatsapp';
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

const isUUID = (str: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export const CustomerMessagesModal: React.FC<CustomerMessagesModalProps> = React.memo(({
  isOpen,
  onClose,
  isDarkMode = true,
  activeRideDriver,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<'chats' | 'calls'>('chats');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<DriverConversation | null>(null);
  const [chatInput, setChatInput] = useState('');
  const chatMessagesEndRef = useRef<HTMLDivElement | null>(null);

  // Registro de conductores eliminados explícitamente por el usuario para no resucitarlos automáticamente
  const deletedDriversRef = useRef<Set<string>>(new Set());

  // Selector de opciones de llamada
  const [callTarget, setCallTarget] = useState<{
    driverName: string;
    phone: string;
    vehicle: string;
    avatar?: string;
  } | null>(null);
  const [showCallOptions, setShowCallOptions] = useState(false);

  // Estado para la llamada en la aplicación
  const [activeInAppCall, setActiveInAppCall] = useState<{
    driverName: string;
    phone: string;
    vehicle: string;
    avatar?: string;
  } | null>(null);
  const [callPhase, setCallPhase] = useState<'connecting' | 'ringing' | 'connected' | 'ended'>('connecting');
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const ringAudioRef = useRef<{ ctx: AudioContext | null; intervalId: any } | null>(null);

  // Lista de conversaciones y llamadas reales desde la base de datos Supabase
  const [conversations, setConversations] = useState<DriverConversation[]>([]);
  const [callLogs, setCallLogs] = useState<CustomerCallLog[]>([]);

  // Limpiar almacenamiento local viejo de pruebas para que la BD sea la única fuente real
  useEffect(() => {
    try {
      localStorage.removeItem('traigo_customer_conversations');
      localStorage.removeItem('traigo_customer_call_logs');
    } catch {
      // Ignorar
    }
  }, []);

  // Cargar datos reales de Supabase al abrir el modal (SIN duplicar chats)
  const fetchSupabaseData = useCallback(async () => {
    try {
      // 1. Obtener chats con sus mensajes
      const { data: dbChats, error: chatErr } = await supabase
        .from('chats')
        .select('*, chat_messages(*)')
        .order('updated_at', { ascending: false });

      let formattedConvs: DriverConversation[] = [];
      if (!chatErr && dbChats) {
        // Deduplicar estrictamente por nombre de conductor
        const seenNames = new Set<string>();
        formattedConvs = dbChats
          .filter((c) => {
            if (seenNames.has(c.driver_name)) return false;
            seenNames.add(c.driver_name);
            return true;
          })
          .map((c) => ({
            id: c.id,
            driverName: c.driver_name,
            driverAvatar: c.driver_avatar || undefined,
            driverVehicle: c.driver_vehicle || '',
            driverRating: Number(c.driver_rating) || 5.0,
            phone: c.driver_phone || '',
            isActiveRide: activeRideDriver?.name === c.driver_name ? true : c.is_active_ride || false,
            lastMessage: c.last_message || '',
            lastMessageTime: c.last_message_time || 'Ahora',
            messages: (c.chat_messages || [])
              .sort(
                (a: any, b: any) =>
                  new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
              )
              .map((m: any) => ({
                id: m.id,
                sender: m.sender as 'customer' | 'driver',
                text: m.text,
                time: m.time,
              })),
          }));
      }

      // Si hay un conductor activo, no ha sido eliminado por el usuario, y no existe en la lista:
      if (
        activeRideDriver &&
        !deletedDriversRef.current.has(activeRideDriver.name) &&
        !formattedConvs.some((c) => c.driverName === activeRideDriver.name)
      ) {
        try {
          const { data: newChat, error: upsertErr } = await supabase
            .from('chats')
            .upsert(
              {
                driver_name: activeRideDriver.name,
                driver_avatar: activeRideDriver.avatar,
                driver_vehicle: activeRideDriver.vehicle,
                driver_phone: activeRideDriver.phone,
                driver_rating: 4.9,
                is_active_ride: true,
                last_message: '¡Hola! Ya voy en camino con tu entrega.',
                last_message_time: 'Ahora',
              },
              { onConflict: 'driver_name' }
            )
            .select()
            .single();

          if (!upsertErr && newChat) {
            await supabase.from('chat_messages').insert({
              chat_id: newChat.id,
              sender: 'driver',
              text: '¡Hola! Ya voy en camino con tu entrega.',
              time: 'Ahora',
            });

            formattedConvs.unshift({
              id: newChat.id,
              driverName: newChat.driver_name,
              driverAvatar: newChat.driver_avatar,
              driverVehicle: newChat.driver_vehicle,
              driverRating: Number(newChat.driver_rating) || 4.9,
              phone: newChat.driver_phone,
              isActiveRide: true,
              lastMessage: newChat.last_message,
              lastMessageTime: newChat.last_message_time,
              messages: [
                {
                  id: `welcome-${Date.now()}`,
                  sender: 'driver',
                  text: '¡Hola! Ya voy en camino con tu entrega.',
                  time: 'Ahora',
                },
              ],
            });
          }
        } catch (e) {
          console.warn('Error syncing active driver chat:', e);
        }
      }

      setConversations(formattedConvs);

      // 2. Obtener llamadas reales
      const { data: dbCalls, error: callErr } = await supabase
        .from('call_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (!callErr && dbCalls) {
        setCallLogs(
          dbCalls.map((cl) => ({
            id: cl.id,
            driverName: cl.driver_name,
            driverAvatar: cl.driver_avatar || undefined,
            driverVehicle: cl.driver_vehicle || '',
            phone: cl.driver_phone || '',
            type: (cl.type as 'outgoing' | 'incoming') || 'outgoing',
            dateFormatted: cl.date_formatted || 'Hoy',
            duration: cl.duration || '',
            callMethod: (cl.call_method as 'app' | 'phone' | 'whatsapp') || 'app',
          }))
        );
      }
    } catch (e) {
      console.warn('Error fetching Supabase data:', e);
    }
  }, [activeRideDriver]);

  useEffect(() => {
    if (isOpen) {
      fetchSupabaseData();
    }
  }, [isOpen, fetchSupabaseData]);

  // Cerrar modal y limpiar chat seleccionado
  const handleCloseModal = () => {
    setSelectedConversation(null);
    onClose();
  };

  // Scroll automático en el chat
  useEffect(() => {
    if (selectedConversation && chatMessagesEndRef.current) {
      chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConversation?.messages]);

  // Abrir modal de opciones de llamada
  const handleOpenCallOptions = (
    driverName: string,
    phone: string,
    vehicle: string,
    avatar?: string
  ) => {
    setCallTarget({ driverName, phone, vehicle, avatar });
    setShowCallOptions(true);
  };

  // Sonido de timbrado simulado con Web Audio API
  const startRingTone = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      const playBeep = () => {
        if (!ctx || ctx.state === 'closed') return;
        try {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(440, ctx.currentTime);
          osc2.frequency.setValueAtTime(480, ctx.currentTime);

          gain.gain.setValueAtTime(0.06, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start();
          osc2.start();
          osc1.stop(ctx.currentTime + 1.2);
          osc2.stop(ctx.currentTime + 1.2);
        } catch {
          // Ignorar errores de audio
        }
      };

      playBeep();
      const intervalId = setInterval(playBeep, 3000);
      ringAudioRef.current = { ctx, intervalId };
    } catch {
      // Audio no soportado o silenciado
    }
  }, []);

  const stopRingTone = useCallback(() => {
    if (ringAudioRef.current) {
      if (ringAudioRef.current.intervalId) {
        clearInterval(ringAudioRef.current.intervalId);
      }
      if (ringAudioRef.current.ctx && ringAudioRef.current.ctx.state !== 'closed') {
        ringAudioRef.current.ctx.close().catch(() => {});
      }
      ringAudioRef.current = null;
    }
  }, []);

  // 1. LLAMADA CON LA APLICACIÓN (IN-APP)
  const handleStartInAppCall = () => {
    if (!callTarget) return;
    const target = { ...callTarget };
    setShowCallOptions(false);
    setActiveInAppCall(target);
    setCallPhase('connecting');
    setCallDurationSec(0);
    setIsMuted(false);
    setIsSpeaker(false);

    // Conectando -> Timbrando (1.4s)
    setTimeout(() => {
      setCallPhase('ringing');
      startRingTone();

      // Timbrando -> Conectado (3.5s)
      setTimeout(() => {
        stopRingTone();
        setCallPhase('connected');
      }, 3500);
    }, 1400);
  };

  // Temporizador de duración de llamada In-App
  useEffect(() => {
    let timer: any = null;
    if (activeInAppCall && callPhase === 'connected') {
      timer = setInterval(() => {
        setCallDurationSec((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [activeInAppCall, callPhase]);

  // Formato mm:ss
  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Colgar llamada In-App y guardar en Supabase
  const handleEndInAppCall = async () => {
    stopRingTone();
    if (!activeInAppCall) return;

    const durationText =
      callDurationSec > 0
        ? `Llamada App (${formatTimer(callDurationSec)})`
        : 'Llamada no contestada';

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const dateFormatted = `Hoy, ${timeFormatted}`;

    let savedId = `call-${Date.now()}`;
    try {
      const { data: dbCall } = await supabase
        .from('call_logs')
        .insert({
          driver_name: activeInAppCall.driverName,
          driver_avatar: activeInAppCall.avatar,
          driver_vehicle: activeInAppCall.vehicle,
          driver_phone: activeInAppCall.phone,
          type: 'outgoing',
          call_method: 'app',
          duration: durationText,
          date_formatted: dateFormatted,
        })
        .select()
        .single();

      if (dbCall?.id) {
        savedId = dbCall.id;
      }
    } catch (err) {
      console.warn('Error saving in-app call to Supabase:', err);
    }

    const newLog: CustomerCallLog = {
      id: savedId,
      driverName: activeInAppCall.driverName,
      driverAvatar: activeInAppCall.avatar,
      driverVehicle: activeInAppCall.vehicle,
      phone: activeInAppCall.phone,
      type: 'outgoing',
      dateFormatted,
      duration: durationText,
      callMethod: 'app',
    };

    setCallLogs((prev) => [newLog, ...prev]);
    setCallPhase('ended');

    showToast(
      callDurationSec > 0
        ? `Llamada finalizada (${formatTimer(callDurationSec)})`
        : 'Llamada finalizada'
    );

    setTimeout(() => {
      setActiveInAppCall(null);
      setCallDurationSec(0);
      setCallPhase('connecting');
    }, 1200);
  };

  // 2. LLAMADA POR TELÉFONO NORMAL (LÍNEA MÓVIL) y guardar en Supabase
  const handleCallNormalPhone = async () => {
    if (!callTarget) return;
    const { driverName, phone, vehicle, avatar } = callTarget;
    setShowCallOptions(false);

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const dateFormatted = `Hoy, ${timeFormatted}`;

    let savedId = `call-${Date.now()}`;
    try {
      const { data: dbCall } = await supabase
        .from('call_logs')
        .insert({
          driver_name: driverName,
          driver_avatar: avatar,
          driver_vehicle: vehicle,
          driver_phone: phone,
          type: 'outgoing',
          call_method: 'phone',
          duration: 'Llamada normal',
          date_formatted: dateFormatted,
        })
        .select()
        .single();

      if (dbCall?.id) {
        savedId = dbCall.id;
      }
    } catch (err) {
      console.warn('Error saving phone call to Supabase:', err);
    }

    const newLog: CustomerCallLog = {
      id: savedId,
      driverName,
      driverAvatar: avatar,
      driverVehicle: vehicle,
      phone,
      type: 'outgoing',
      dateFormatted,
      duration: 'Llamada normal',
      callMethod: 'phone',
    };

    setCallLogs((prev) => [newLog, ...prev]);
    showToast(`Abriendo llamada con ${driverName}…`);

    const cleaned = phone.replace(/\D/g, '');
    try {
      window.location.href = `tel:${cleaned}`;
    } catch {
      window.open(`tel:${cleaned}`);
    }
  };

  // 3. LLAMADA O CONTACTO POR WHATSAPP (Directo al número para timbrarle) y guardar en Supabase
  const handleCallWhatsApp = async () => {
    if (!callTarget) return;
    const { driverName, phone, vehicle, avatar } = callTarget;
    setShowCallOptions(false);

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const dateFormatted = `Hoy, ${timeFormatted}`;

    let savedId = `call-${Date.now()}`;
    try {
      const { data: dbCall } = await supabase
        .from('call_logs')
        .insert({
          driver_name: driverName,
          driver_avatar: avatar,
          driver_vehicle: vehicle,
          driver_phone: phone,
          type: 'outgoing',
          call_method: 'whatsapp',
          duration: 'Llamada WhatsApp',
          date_formatted: dateFormatted,
        })
        .select()
        .single();

      if (dbCall?.id) {
        savedId = dbCall.id;
      }
    } catch (err) {
      console.warn('Error saving WhatsApp call to Supabase:', err);
    }

    const newLog: CustomerCallLog = {
      id: savedId,
      driverName,
      driverAvatar: avatar,
      driverVehicle: vehicle,
      phone,
      type: 'outgoing',
      dateFormatted,
      duration: 'Llamada WhatsApp',
      callMethod: 'whatsapp',
    };

    setCallLogs((prev) => [newLog, ...prev]);
    showToast(`Abriendo WhatsApp con ${driverName}…`);

    const digits = phone.replace(/\D/g, '');
    let waNum = digits;
    if (digits.length === 10 && digits.startsWith('3')) {
      waNum = `57${digits}`;
    } else if (!digits.startsWith('57') && digits.length >= 10) {
      waNum = `57${digits}`;
    }

    const waUrl = `https://wa.me/${waNum}`;
    try {
      window.location.href = waUrl;
    } catch {
      window.open(waUrl, '_blank');
    }
  };

  // Enviar mensaje en el chat y guardar en Supabase
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text || !selectedConversation) return;

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    let msgId = `m-${Date.now()}`;
    try {
      if (isUUID(selectedConversation.id)) {
        const { data: dbMsg } = await supabase
          .from('chat_messages')
          .insert({
            chat_id: selectedConversation.id,
            sender: 'customer',
            text,
            time: timeFormatted,
          })
          .select()
          .single();

        if (dbMsg?.id) {
          msgId = dbMsg.id;
        }

        await supabase
          .from('chats')
          .update({
            last_message: text,
            last_message_time: 'Ahora',
            updated_at: new Date().toISOString(),
          })
          .eq('id', selectedConversation.id);
      }
    } catch (err) {
      console.warn('Error saving message to Supabase:', err);
    }

    const newMsg = {
      id: msgId,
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
      setTimeout(async () => {
        const replyText = '¡Entendido! Ya voy en camino a tu ubicación.';
        let replyMsgId = `m-reply-${Date.now()}`;

        try {
          if (isUUID(updatedConv.id)) {
            const { data: dbReply } = await supabase
              .from('chat_messages')
              .insert({
                chat_id: updatedConv.id,
                sender: 'driver',
                text: replyText,
                time: 'Ahora',
              })
              .select()
              .single();

            if (dbReply?.id) {
              replyMsgId = dbReply.id;
            }

            await supabase
              .from('chats')
              .update({
                last_message: replyText,
                last_message_time: 'Ahora',
                updated_at: new Date().toISOString(),
              })
              .eq('id', updatedConv.id);
          }
        } catch (e) {
          console.warn('Error saving driver reply to Supabase:', e);
        }

        const reply = {
          id: replyMsgId,
          sender: 'driver' as const,
          text: replyText,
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

  // Eliminar registro individual de llamada con alerta de confirmación
  const handleDeleteCallLog = async (logId: string) => {
    if (window.confirm('¿Deseas eliminar este registro de llamada?')) {
      try {
        if (isUUID(logId)) {
          await supabase.from('call_logs').delete().eq('id', logId);
        }
      } catch (err) {
        console.warn('Error deleting call log from Supabase:', err);
      }
      setCallLogs((prev) => prev.filter((c) => c.id !== logId));
      showToast('Registro de llamada eliminado');
    }
  };

  // Vaciar todas las llamadas con alerta de confirmación
  const handleClearAllCalls = async () => {
    if (window.confirm('¿Deseas vaciar todo tu historial de llamadas con conductores?')) {
      try {
        await supabase.from('call_logs').delete().not('id', 'is', null);
      } catch (err) {
        console.warn('Error clearing call logs from Supabase:', err);
      }
      setCallLogs([]);
      showToast('Historial de llamadas vaciado');
    }
  };

  // Eliminar chat con alerta de confirmación y registro en blacklist para no recrearlo
  const handleDeleteChat = async (conv: DriverConversation, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('¿Deseas eliminar este chat?')) {
      deletedDriversRef.current.add(conv.driverName);
      try {
        if (isUUID(conv.id)) {
          await supabase.from('chats').delete().eq('id', conv.id);
        }
      } catch (err) {
        console.warn('Error deleting chat from Supabase:', err);
      }
      setConversations((prev) => prev.filter((c) => c.id !== conv.id));
      if (selectedConversation?.id === conv.id) {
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
            onClick={handleCloseModal}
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
                {/* Header del Chat: Con espaciado seguro y sin solapamiento de estrellas */}
                <header className="shrink-0 min-h-16 px-3.5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-2xs gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedConversation(null)}
                      className="tap p-1.5 -ml-1 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                      aria-label="Volver a la lista de mensajes"
                    >
                      <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                    </button>

                    <div className="relative shrink-0">
                      {selectedConversation.driverAvatar ? (
                        <img
                          src={selectedConversation.driverAvatar}
                          alt={selectedConversation.driverName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 text-emerald-400 grid place-items-center font-bold text-xs shrink-0">
                          {selectedConversation.driverName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      {selectedConversation.isActiveRide && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 overflow-hidden">
                      <h4 className="font-extrabold text-sm leading-tight truncate text-slate-900 dark:text-white">
                        {selectedConversation.driverName}
                      </h4>
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold truncate flex items-center gap-1 mt-0.5">
                        <span className="truncate">{selectedConversation.driverVehicle}</span>
                        <span className="shrink-0 text-slate-400">·</span>
                        <span className="flex items-center gap-0.5 shrink-0 text-amber-500 font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                          {selectedConversation.driverRating}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Botón de Llamar al Conductor: Ícono y texto estrictamente en blanco */}
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenCallOptions(
                        selectedConversation.driverName,
                        selectedConversation.phone,
                        selectedConversation.driverVehicle,
                        selectedConversation.driverAvatar
                      )
                    }
                    className="tap flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-bold text-xs shadow-xs cursor-pointer transition-all shrink-0 ml-1.5"
                    title="Opciones de llamada"
                  >
                    <Phone className="w-3.5 h-3.5 text-white fill-white" />
                    <span className="text-white font-bold">Llamar</span>
                  </button>
                </header>

                {/* Área de mensajes con scroll nativo */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950/60">
                  {/* Banner de seguridad */}
                  <div className="text-center py-1">
                    <span className="inline-block px-3 py-1 rounded-full bg-slate-200/80 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-400 font-semibold">
                      🔒 Chat en vivo y seguro con tu conductor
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
                        onClick={handleCloseModal}
                        className="tap p-2 -ml-2 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="Cerrar mensajes"
                      >
                        <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                      </button>
                      <h3 className="font-black text-base">Mensajes y Llamadas</h3>
                    </div>

                    <button
                      type="button"
                      onClick={handleCloseModal}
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
                      placeholder="Buscar por conductor, vehículo o mensaje..."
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
                                <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 text-emerald-400 flex items-center justify-center font-bold text-sm shadow-2xs">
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

                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenCallOptions(
                                  conv.driverName,
                                  conv.phone,
                                  conv.driverVehicle,
                                  conv.driverAvatar
                                )
                              }
                              className="p-2 rounded-full text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                              title="Llamar"
                              aria-label="Llamar al conductor"
                            >
                              <Phone className="w-4 h-4 fill-current" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteChat(conv, e)}
                              className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              title="Eliminar chat"
                              aria-label="Eliminar chat"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-16 text-center px-4">
                        <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto grid place-items-center text-slate-400 mb-3">
                          <MessageCircle className="w-7 h-7" />
                        </div>
                        <h4 className="font-extrabold text-sm mb-1">No hay chats activos</h4>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto">
                          Los mensajes directos con tus conductores asignados se guardarán y mostrarán aquí.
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
                                  <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-700 text-emerald-400 grid place-items-center font-bold text-xs">
                                    {log.driverName.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-white dark:bg-slate-900 shadow-2xs">
                                  <PhoneOutgoing className="w-3 h-3 text-emerald-500" />
                                </div>
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-extrabold text-sm truncate">{log.driverName}</h4>
                                  {log.callMethod === 'app' && (
                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                      App
                                    </span>
                                  )}
                                  {log.callMethod === 'whatsapp' && (
                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                      WhatsApp
                                    </span>
                                  )}
                                  {log.callMethod === 'phone' && (
                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                      Línea
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {log.driverVehicle}
                                </p>
                                <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                                  <Clock className="w-3 h-3" />
                                  <span>{log.dateFormatted}</span>
                                  {log.duration && (
                                    <>
                                      <span>·</span>
                                      <span className="font-medium text-slate-600 dark:text-slate-300">
                                        {log.duration}
                                      </span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0 ml-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenCallOptions(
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
                          Las llamadas que realices a tus conductores desde los chats o viajes se guardarán
                          en este registro.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </motion.aside>

          {/* ======================================================== */}
          {/* HOJA DE OPCIONES DE LLAMADA (ESTILO NATIVO Y ELEGANTE)   */}
          {/* ======================================================== */}
          <AnimatePresence>
            {showCallOptions && callTarget && (
              <>
                <motion.div
                  key="call-options-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowCallOptions(false)}
                  className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs"
                />

                <motion.div
                  key="call-options-sheet"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                  className={`fixed bottom-0 inset-x-0 z-[75] rounded-t-3xl border-t shadow-2xl p-5 pb-[max(env(safe-area-inset-bottom),20px)] max-w-lg mx-auto ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-800 text-white'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  {/* Indicador de arrastre */}
                  <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-4" />

                  {/* Info del Conductor */}
                  <div className="flex items-center gap-3.5 mb-4 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="relative shrink-0">
                      {callTarget.avatar ? (
                        <img
                          src={callTarget.avatar}
                          alt={callTarget.driverName}
                          className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-slate-900 dark:bg-slate-800 text-white grid place-items-center font-black text-sm shadow-xs">
                          {callTarget.driverName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-extrabold text-base leading-tight truncate text-slate-900 dark:text-white">
                        {callTarget.driverName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {callTarget.vehicle} · {callTarget.phone}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCallOptions(false)}
                      className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3 px-0.5">
                    ¿Cómo deseas llamar?
                  </p>

                  <div className="space-y-2">
                    {/* Opción 1: LLAMAR CON LA APLICACIÓN */}
                    <button
                      type="button"
                      onClick={handleStartInAppCall}
                      className="tap w-full p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0 text-left">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Radio className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                            Llamar con la aplicación
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            Voz por internet en tiempo real dentro de Traigo
                          </p>
                        </div>
                      </div>
                      <PhoneCall className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </button>

                    {/* Opción 2: LLAMAR POR TELÉFONO NORMAL */}
                    <button
                      type="button"
                      onClick={handleCallNormalPhone}
                      className="tap w-full p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0 text-left">
                        <div className="w-10 h-10 rounded-xl bg-slate-200/70 dark:bg-slate-700/70 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                            Llamar por teléfono normal
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            Línea celular convencional ({callTarget.phone})
                          </p>
                        </div>
                      </div>
                      <PhoneOutgoing className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    </button>

                    {/* Opción 3: LLAMAR POR WHATSAPP (Directo al número sin texto) */}
                    <button
                      type="button"
                      onClick={handleCallWhatsApp}
                      className="tap w-full p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0 text-left">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <MessageCircle className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                            Llamar por WhatsApp
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            Abre WhatsApp directamente para timbrarle al conductor
                          </p>
                        </div>
                      </div>
                      <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCallOptions(false)}
                    className="tap w-full mt-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* ======================================================== */}
          {/* PANTALLA COMPLETA DE LLAMADA DE VOZ IN-APP (AUDIO)     */}
          {/* ======================================================== */}
          <AnimatePresence>
            {activeInAppCall && (
              <motion.div
                key="in-app-call-screen"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="fixed inset-0 z-[100] flex flex-col justify-between bg-gradient-to-b from-slate-950 via-slate-900 to-black text-white p-6 pb-[max(env(safe-area-inset-bottom),32px)] pt-[max(env(safe-area-inset-top),28px)] select-none"
              >
                {/* Header Superior: Cifrado y Conexión */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[11px] font-bold text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Llamada de voz cifrada Traigo</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    <span className="text-[11px] font-bold text-slate-300">VoIP HD</span>
                  </div>
                </div>

                {/* Contenido Central: Avatar Concéntrico y Estado */}
                <div className="flex flex-col items-center justify-center my-auto text-center">
                  <div className="relative mb-6">
                    {/* Ondas pulsantes de timbrado */}
                    {(callPhase === 'ringing' || callPhase === 'connecting') && (
                      <>
                        <span className="absolute -inset-4 rounded-full bg-emerald-500/20 animate-ping duration-1000" />
                        <span className="absolute -inset-8 rounded-full bg-emerald-500/10 animate-pulse duration-700" />
                      </>
                    )}

                    {callPhase === 'connected' && (
                      <span className="absolute -inset-3 rounded-full bg-emerald-500/30 animate-pulse" />
                    )}

                    {activeInAppCall.avatar ? (
                      <img
                        src={activeInAppCall.avatar}
                        alt={activeInAppCall.driverName}
                        className="w-32 h-32 rounded-full object-cover border-4 border-emerald-500 shadow-2xl relative z-10"
                      />
                    ) : (
                      <div className="w-32 h-32 rounded-full bg-slate-800 text-white grid place-items-center font-black text-4xl border-4 border-emerald-500 shadow-2xl relative z-10">
                        {activeInAppCall.driverName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <h2 className="font-black text-2xl tracking-tight text-white mb-1">
                    {activeInAppCall.driverName}
                  </h2>
                  <p className="text-sm font-semibold text-slate-300 mb-3">
                    {activeInAppCall.vehicle}
                  </p>

                  {/* Estado de la llamada */}
                  <div className="mt-2">
                    {callPhase === 'connecting' && (
                      <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold animate-pulse">
                        <Radio className="w-4 h-4 animate-spin" />
                        <span>Conectando llamada…</span>
                      </div>
                    )}

                    {callPhase === 'ringing' && (
                      <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                        <PhoneCall className="w-4 h-4 animate-bounce" />
                        <span>Timbrando al conductor…</span>
                      </div>
                    )}

                    {callPhase === 'connected' && (
                      <div className="flex flex-col items-center">
                        <span className="font-mono text-3xl font-black tracking-widest text-emerald-400 drop-shadow-md">
                          {formatTimer(callDurationSec)}
                        </span>
                        {/* Barras de audio animadas */}
                        <div className="flex items-center gap-1 mt-3 h-5">
                          {[40, 75, 50, 90, 60, 80, 45].map((height, i) => (
                            <span
                              key={i}
                              style={{ height: `${height}%` }}
                              className="w-1 bg-emerald-400 rounded-full animate-pulse"
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {callPhase === 'ended' && (
                      <div className="flex items-center gap-2 text-rose-400 text-sm font-bold">
                        <PhoneOff className="w-4 h-4" />
                        <span>Llamada finalizada</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Controles de la Llamada: Mute, Altavoz, Colgar */}
                <div className="w-full max-w-xs mx-auto">
                  <div className="flex items-center justify-around mb-8">
                    {/* Botón Silenciar Micrófono */}
                    <button
                      type="button"
                      disabled={callPhase !== 'connected'}
                      onClick={() => setIsMuted((prev) => !prev)}
                      className={`tap flex flex-col items-center gap-2 p-3.5 rounded-full transition-all cursor-pointer ${
                        isMuted
                          ? 'bg-rose-500/20 text-rose-400 ring-2 ring-rose-500'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      } ${callPhase !== 'connected' ? 'opacity-40 pointer-events-none' : ''}`}
                    >
                      {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                      <span className="text-[10px] font-bold">
                        {isMuted ? 'Silenciado' : 'Silenciar'}
                      </span>
                    </button>

                    {/* Botón Altavoz */}
                    <button
                      type="button"
                      disabled={callPhase !== 'connected'}
                      onClick={() => setIsSpeaker((prev) => !prev)}
                      className={`tap flex flex-col items-center gap-2 p-3.5 rounded-full transition-all cursor-pointer ${
                        isSpeaker
                          ? 'bg-emerald-500 text-slate-950 font-black ring-2 ring-emerald-400'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      } ${callPhase !== 'connected' ? 'opacity-40 pointer-events-none' : ''}`}
                    >
                      {isSpeaker ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
                      <span className="text-[10px] font-bold">
                        {isSpeaker ? 'Altavoz ON' : 'Altavoz'}
                      </span>
                    </button>
                  </div>

                  {/* Botón Rojo Principal: Colgar */}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleEndInAppCall}
                      className="tap w-20 h-20 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-90 text-white flex items-center justify-center shadow-2xl shadow-rose-600/50 cursor-pointer transition-all"
                      title="Finalizar llamada"
                      aria-label="Finalizar llamada"
                    >
                      <PhoneOff className="w-9 h-9 fill-current" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
});

CustomerMessagesModal.displayName = 'CustomerMessagesModal';
