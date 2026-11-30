import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Package,
  Clock,
  Check,
  ArrowRight,
  Phone,
  Bike,
  Mic,
  Square,
  Trash2,
  Camera,
  MapPin,
  Navigation,
  Play,
  Pause,
  X,
  AlertCircle,
  Loader2,
  Banknote,
  Smartphone,
  RefreshCw,
  ShoppingBag,
  KeyRound,
  Pill,
  Home,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Order, PaymentMethod } from '../types/database.types';
import {
  formatAudioDuration,
  uploadOrderAudio,
  uploadOrderImage,
} from '../lib/orderMediaService';
import { OrderAttachmentsPreview } from './OrderAttachmentsPreview';

interface EntregasViewProps {
  isDarkMode: boolean;
  userId?: string | null;
  userPhone?: string;
  userCoords?: [number, number] | null; // [lng, lat]
  userAddress?: string;
  onRequireAuth?: () => void;
  onRefreshParentOrders?: () => void;
  onOpenMenu?: () => void;
  showToast: (msg: string) => void;
}

type LocationMode = 'come_to_me' | 'go_and_bring';

interface LocalImageItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface ErrandOrderWithDriver extends Order {
  driver_name?: string | null;
  driver_phone?: string | null;
  driver_plate?: string | null;
}

const FIXED_ERRAND_PRICE = 8900;
const MAX_IMAGES = 3;
const MAX_AUDIO_SECONDS = 120;

const QUICK_PROMPTS: Array<{
  id: string;
  label: string;
  mode: LocationMode;
  starter: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'come',
    label: 'Ven a mi ubicación',
    mode: 'come_to_me',
    starter: 'Ven a mi ubicación para ',
    icon: Home,
  },
  {
    id: 'buy',
    label: 'Compra y tráeme',
    mode: 'go_and_bring',
    starter: 'Necesito que compres ',
    icon: ShoppingBag,
  },
  {
    id: 'keys',
    label: 'Llaves / paquete',
    mode: 'come_to_me',
    starter: 'Recoge unas llaves/paquete aquí y llévalas a ',
    icon: KeyRound,
  },
  {
    id: 'pharmacy',
    label: 'Droguería',
    mode: 'go_and_bring',
    starter: 'Ve a la droguería y tráeme ',
    icon: Pill,
  },
];

const money = (n: number) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CO');

function pickSupportedAudioMime(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return 'audio/webm';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export const EntregasView: React.FC<EntregasViewProps> = React.memo(({
  userId,
  userPhone = '',
  userCoords = null,
  userAddress = '',
  onRequireAuth,
  onRefreshParentOrders,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'nuevo' | 'mis_envios'>('nuevo');

  // Compositor súper simple: texto + audio + fotos
  const [instructions, setInstructions] = useState('');
  const [composerError, setComposerError] = useState(false);
  const [locationMode, setLocationMode] = useState<LocationMode>('come_to_me');
  const [addressNote, setAddressNote] = useState('');
  const [contactPhone, setContactPhone] = useState(
    (userPhone || '').replace(/\D/g, '').slice(-10)
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');

  // Coordenadas GPS (heredadas de CustomerView o refrescables con 1 toque)
  const [localCoords, setLocalCoords] = useState<[number, number] | null>(userCoords);
  const [locatingGps, setLocatingGps] = useState(false);

  // Grabación de nota de voz
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<{
    blob: Blob;
    url: string;
    durationSec: number;
    mimeType: string;
  } | null>(null);
  const [isPlayingDraftAudio, setIsPlayingDraftAudio] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartedAtRef = useRef<number>(0);
  const draftAudioElRef = useRef<HTMLAudioElement | null>(null);

  // Imágenes adjuntas (hasta 3)
  const [localImages, setLocalImages] = useState<LocalImageItem[]>([]);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioFileFallbackRef = useRef<HTMLInputElement | null>(null);
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);

  // Estado de envío y lista real desde Supabase
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<string>('');
  const [orders, setOrders] = useState<ErrandOrderWithDriver[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (userCoords && !localCoords) {
      setLocalCoords(userCoords);
    }
  }, [userCoords, localCoords]);

  useEffect(() => {
    if (userPhone && !contactPhone) {
      setContactPhone(userPhone.replace(/\D/g, '').slice(-10));
    }
  }, [userPhone, contactPhone]);

  // Limpiar recursos de grabación y ObjectURLs al desmontar
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recordedAudio?.url) {
        URL.revokeObjectURL(recordedAudio.url);
      }
    };
  }, [recordedAudio?.url]);

  // Consultar envíos reales del cliente en Supabase
  const fetchErrands = useCallback(async () => {
    if (!userId) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('client_id', userId)
        .eq('is_errand', true)
        .order('created_at', { ascending: false })
        .limit(25);

      if (error) {
        console.warn('Error cargando envíos:', error.message);
        return;
      }

      const rows = (data || []) as Order[];
      const driverIds = Array.from(
        new Set(rows.map((r) => r.driver_id).filter((id): id is string => Boolean(id)))
      );

      let driversMap: Record<
        string,
        { full_name?: string; phone?: string; vehicle_plate?: string | null }
      > = {};

      if (driverIds.length > 0) {
        const { data: driversData } = await supabase
          .from('profiles')
          .select('id, full_name, phone, vehicle_plate')
          .in('id', driverIds);

        if (driversData) {
          driversMap = Object.fromEntries(
            driversData.map((d: any) => [String(d.id), d])
          );
        }
      }

      const enriched: ErrandOrderWithDriver[] = rows.map((row) => {
        const drv = row.driver_id ? driversMap[String(row.driver_id)] : undefined;
        return {
          ...row,
          driver_name: drv?.full_name || null,
          driver_phone: drv?.phone || null,
          driver_plate: drv?.vehicle_plate || null,
        };
      });

      setOrders(enriched);
    } finally {
      setLoadingOrders(false);
    }
  }, [userId]);

  useEffect(() => {
    void fetchErrands();
  }, [fetchErrands]);

  // Suscripción en tiempo real para que el cliente vea cuando el domiciliario acepta / avanza
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`client-errands-${userId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `client_id=eq.${userId}`,
        },
        (payload) => {
          const row = (payload.new || payload.old) as Partial<Order> | undefined;
          if (!row || row.is_errand) {
            void fetchErrands();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchErrands]);

  // Actualizar ubicación GPS con 1 toque
  const handleRefreshGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('GPS no disponible en este navegador');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocalCoords([pos.coords.longitude, pos.coords.latitude]);
        setLocatingGps(false);
        showToast('📍 Ubicación GPS actualizada');
      },
      () => {
        setLocatingGps(false);
        showToast('No pudimos leer tu GPS; puedes indicar tu dirección abajo');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
  };

  // --- GRABACIÓN DE AUDIO ---
  const stopRecordingTracks = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const handleStartRecording = async () => {
    setComposerError(false);

    // Si estamos en un contexto sin MediaDevices (ej. HTTP LAN sin HTTPS), abrir grabador/selector de audio nativo
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      audioFileFallbackRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stopRecordingTracks();
        setIsRecording(false);

        const elapsed = Math.max(
          1,
          Math.round((Date.now() - recordStartedAtRef.current) / 1000)
        );
        const chunks = audioChunksRef.current;
        if (chunks.length === 0) return;

        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: finalMime });
        if (blob.size < 400) {
          showToast('El audio fue muy corto, intenta grabarlo de nuevo');
          return;
        }

        if (recordedAudio?.url) {
          URL.revokeObjectURL(recordedAudio.url);
        }

        setRecordedAudio({
          blob,
          url: URL.createObjectURL(blob),
          durationSec: elapsed,
          mimeType: finalMime,
        });
      };

      if (recordedAudio?.url) {
        URL.revokeObjectURL(recordedAudio.url);
        setRecordedAudio(null);
      }

      recordStartedAtRef.current = Date.now();
      setRecordingSec(0);
      setIsRecording(true);
      recorder.start();

      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordStartedAtRef.current) / 1000);
        setRecordingSec(secs);
        if (secs >= MAX_AUDIO_SECONDS && mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 250);
    } catch {
      stopRecordingTracks();
      setIsRecording(false);
      showToast('Activa el permiso del micrófono o adjunta un archivo de audio');
      audioFileFallbackRef.current?.click();
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelRecording = () => {
    audioChunksRef.current = [];
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.onstop = () => {
        stopRecordingTracks();
        setIsRecording(false);
      };
      mediaRecorderRef.current.stop();
    } else {
      stopRecordingTracks();
      setIsRecording(false);
    }
    setRecordingSec(0);
  };

  const handleAudioFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('El audio supera el límite de 5 MB');
      return;
    }
    if (recordedAudio?.url) URL.revokeObjectURL(recordedAudio.url);
    const url = URL.createObjectURL(file);
    setRecordedAudio({
      blob: file,
      url,
      durationSec: 0,
      mimeType: file.type || 'audio/mp4',
    });
    setComposerError(false);
    showToast('🎙️ Audio listo para enviar');
  };

  const handleRemoveDraftAudio = () => {
    if (draftAudioElRef.current) draftAudioElRef.current.pause();
    if (recordedAudio?.url) URL.revokeObjectURL(recordedAudio.url);
    setRecordedAudio(null);
    setIsPlayingDraftAudio(false);
  };

  // --- IMÁGENES ADJUNTAS ---
  const handleSelectImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_IMAGES - localImages.length;
    if (remaining <= 0) {
      showToast(`Máximo ${MAX_IMAGES} fotos por envío`);
      return;
    }

    const accepted = files.slice(0, remaining).map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setLocalImages((prev) => [...prev, ...accepted]);
    setComposerError(false);
  };

  const handleRemoveImage = (id: string) => {
    setLocalImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  // --- ENVIAR SOLICITUD REAL AL DOMICILIARIO ---
  const handleRequestDelivery = async () => {
    if (!userId) {
      showToast('Inicia sesión para pedir un domiciliario');
      onRequireAuth?.();
      return;
    }

    if (isRecording) {
      showToast('Detén la grabación de audio primero');
      return;
    }

    const cleanText = instructions.trim();
    const hasMedia = Boolean(recordedAudio) || localImages.length > 0;

    if (!cleanText && !hasMedia) {
      setComposerError(true);
      instructionsRef.current?.focus();
      showToast('Escribe qué necesitas, graba un audio o agrega una foto');
      return;
    }

    setComposerError(false);
    setIsSubmitting(true);

    try {
      let uploadedAudioUrl: string | null = null;
      let uploadedAudioDuration: number | null = null;
      let uploadedImageUrls: string[] = [];

      if (recordedAudio || localImages.length > 0) {
        setSubmitStage('Subiendo audio y fotos...');
        const [audioRes, ...imagesRes] = await Promise.all([
          recordedAudio
            ? uploadOrderAudio(userId, recordedAudio.blob, recordedAudio.mimeType)
            : Promise.resolve(null),
          ...localImages.map((img) => uploadOrderImage(userId, img.file)),
        ]);
        uploadedAudioUrl = audioRes;
        uploadedAudioDuration = recordedAudio ? Math.max(1, recordedAudio.durationSec || 1) : null;
        uploadedImageUrls = imagesRes;
      }

      setSubmitStage('Enviando al domiciliario...');

      const coords = localCoords || userCoords;
      const cleanNote = addressNote.trim();
      const baseUserLoc = cleanNote || userAddress.trim() || 'Ubicación GPS del cliente';

      const pickupAddress =
        locationMode === 'come_to_me'
          ? `📍 Mi ubicación: ${baseUserLoc}`
          : cleanNote
          ? `🛵 Mandado: ${cleanNote}`
          : '🛵 Según instrucciones / audio del cliente';

      const dropoffAddress =
        locationMode === 'come_to_me'
          ? '📍 Según indicaciones del cliente'
          : `🏠 Entregar en mi ubicación (${userAddress.trim() || 'GPS'})`;

      const finalDescription =
        cleanText ||
        (uploadedAudioUrl && uploadedImageUrls.length > 0
          ? '🎙️ Mandado explicado en nota de voz + foto adjunta'
          : uploadedAudioUrl
          ? '🎙️ Mandado explicado en nota de voz (escucha el audio)'
          : '📷 Mandado con foto adjunta (revisa la imagen)');

      const { error } = await supabase.from('orders').insert({
        order_type: 'domicilio',
        is_errand: true,
        client_id: userId,
        description: finalDescription,
        pickup_address: pickupAddress,
        dropoff_address: dropoffAddress,
        pickup_lat: coords ? coords[1] : null,
        pickup_lng: coords ? coords[0] : null,
        dropoff_lat: coords ? coords[1] : null,
        dropoff_lng: coords ? coords[0] : null,
        contact_phone: contactPhone.trim() || userPhone.trim() || 'Sin teléfono',
        status: 'solicitado',
        payment_method: paymentMethod,
        amount: FIXED_ERRAND_PRICE,
        is_paid: false,
        audio_url: uploadedAudioUrl,
        audio_duration_sec: uploadedAudioDuration,
        image_urls: uploadedImageUrls,
      });

      if (error) {
        throw new Error(error.message || 'No se pudo enviar tu solicitud');
      }

      // Limpiar borrador
      setInstructions('');
      setAddressNote('');
      handleRemoveDraftAudio();
      localImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setLocalImages([]);

      showToast('🚀 ¡Envío enviado! Los domiciliarios ya están recibiendo tu solicitud.');
      await fetchErrands();
      onRefreshParentOrders?.();
      setActiveTab('mis_envios');
    } catch (err: any) {
      showToast(err?.message || 'No pudimos enviar el mandado. Intenta de nuevo.');
    } finally {
      setIsSubmitting(false);
      setSubmitStage('');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelado' })
        .eq('id', orderId)
        .eq('status', 'solicitado');

      if (error) throw error;
      showToast('Envío cancelado');
      await fetchErrands();
      onRefreshParentOrders?.();
    } catch {
      showToast('No se pudo cancelar el envío (puede que ya lo haya tomado un domiciliario)');
    } finally {
      setCancellingId(null);
    }
  };

  const activeCount = orders.filter((o) =>
    ['solicitado', 'confirmado', 'en_camino', 'en_sitio'].includes(o.status)
  ).length;

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'solicitado':
        return {
          label: 'Buscando domiciliario',
          cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          pulse: true,
        };
      case 'confirmado':
        return {
          label: 'Domiciliario asignado',
          cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          pulse: true,
        };
      case 'en_camino':
      case 'en_sitio':
        return {
          label: 'En camino',
          cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
          pulse: true,
        };
      case 'finalizado':
        return {
          label: 'Entregado',
          cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
          pulse: false,
        };
      default:
        return {
          label: 'Cancelado',
          cls: 'bg-slate-800 text-slate-400 border-slate-700',
          pulse: false,
        };
    }
  };

  return (
    <div className="absolute inset-0 z-30 w-full h-full flex flex-col overflow-y-auto no-scrollbar pb-36 pt-[max(env(safe-area-inset-top),16px)] px-4 bg-slate-950 text-white">
      <div className="max-w-lg mx-auto w-full">
        {/* ENCABEZADO SIMPLE Y DIRECTO */}
        <div className="pt-1 pb-3 flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-black leading-tight text-white">
              Envíos y Mandados
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Escribe, manda un audio o una foto. Un domiciliario va enseguida.
            </p>
          </div>
          {activeTab === 'mis_envios' && (
            <button
              type="button"
              onClick={() => void fetchErrands()}
              disabled={loadingOrders}
              aria-label="Actualizar envíos"
              className="tap h-9 w-9 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-white grid place-items-center cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingOrders ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          )}
        </div>

        {/* PESTAÑAS: PEDIR ENVÍO / MIS ENVÍOS */}
        <div className="flex p-1 bg-slate-900 rounded-2xl mb-4 border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('nuevo')}
            className={`tap flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer ${
              activeTab === 'nuevo'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Pedir envío
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('mis_envios');
              void fetchErrands();
            }}
            className={`tap flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'mis_envios'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Mis envíos</span>
            {activeCount > 0 && (
              <span className="px-1.5 py-0.5 bg-emerald-500 text-slate-950 text-[10px] font-black rounded-full leading-none">
                {activeCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'nuevo' ? (
          <div className="space-y-3.5">
            {/* ATAJOS RÁPIDOS DE 1 TOQUE */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {QUICK_PROMPTS.map((chip) => {
                const Icon = chip.icon;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setLocationMode(chip.mode);
                      if (!instructions.trim()) {
                        setInstructions(chip.starter);
                      }
                      setComposerError(false);
                      instructionsRef.current?.focus();
                    }}
                    className="tap shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-bold text-slate-200 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            {/* COMPOSITOR TIPO WHATSAPP: TEXTO + AUDIO + FOTOS */}
            <div
              className={`p-4 rounded-3xl border space-y-3 transition-all ${
                composerError
                  ? 'bg-slate-900 border-rose-500 ring-2 ring-rose-500/20'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black text-white">
                  ¿Qué necesitas que haga el domiciliario?
                </label>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                  Texto, audio o foto
                </span>
              </div>

              <textarea
                ref={instructionsRef}
                rows={3}
                value={instructions}
                onChange={(e) => {
                  setInstructions(e.target.value);
                  if (composerError && e.target.value.trim()) setComposerError(false);
                }}
                placeholder="Ej: Ven a mi casa a recoger unas llaves y llévalas al parque... o ve a la tienda y tráeme esto."
                className="w-full p-3 rounded-2xl bg-slate-950/90 border border-slate-800 focus:border-emerald-500 text-sm text-white placeholder:text-slate-500 outline-none resize-none leading-relaxed"
              />

              {/* GRABACIÓN EN CURSO */}
              {isRecording ? (
                <div className="p-3 rounded-2xl bg-rose-500/12 border border-rose-500/35 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="relative flex h-3 w-3 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-rose-300">Grabando audio...</p>
                      <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                        {formatAudioDuration(recordingSec)} / 2:00
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCancelRecording}
                      className="tap h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="tap h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>Listo</span>
                    </button>
                  </div>
                </div>
              ) : recordedAudio ? (
                /* REPRODUCTOR DEL AUDIO GRABADO */
                <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2.5">
                  <audio
                    ref={draftAudioElRef}
                    src={recordedAudio.url}
                    onPlay={() => setIsPlayingDraftAudio(true)}
                    onPause={() => setIsPlayingDraftAudio(false)}
                    onEnded={() => setIsPlayingDraftAudio(false)}
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0 && recordedAudio.durationSec === 0) {
                        setRecordedAudio((prev) =>
                          prev ? { ...prev, durationSec: Math.round(d) } : null
                        );
                      }
                    }}
                  />
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        const el = draftAudioElRef.current;
                        if (!el) return;
                        if (isPlayingDraftAudio) el.pause();
                        else void el.play();
                      }}
                      className="tap h-9 w-9 rounded-full bg-emerald-500 text-slate-950 grid place-items-center shrink-0 cursor-pointer"
                      aria-label={isPlayingDraftAudio ? 'Pausar audio' : 'Escuchar audio'}
                    >
                      {isPlayingDraftAudio ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-emerald-300 truncate">
                        Nota de voz lista
                      </p>
                      <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                        Duración: {formatAudioDuration(recordedAudio.durationSec)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveDraftAudio}
                    className="tap h-9 w-9 rounded-xl bg-slate-900/90 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 grid place-items-center shrink-0 cursor-pointer"
                    title="Eliminar audio"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : null}

              {/* MINIATURAS DE FOTOS ADJUNTAS */}
              {localImages.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {localImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative h-16 w-16 rounded-xl overflow-hidden border border-slate-700 bg-slate-950"
                    >
                      <img
                        src={img.previewUrl}
                        alt="Foto adjunta"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img.id)}
                        aria-label="Quitar foto"
                        className="tap absolute top-1 right-1 h-5 w-5 rounded-full bg-black/80 text-white grid place-items-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* INPUTS OCULTOS PARA CÁMARA/GALERÍA Y FALLBACK DE AUDIO */}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleSelectImages}
              />
              <input
                ref={audioFileFallbackRef}
                type="file"
                accept="audio/*"
                capture="user"
                className="hidden"
                onChange={handleAudioFileSelected}
              />

              {/* BOTONES GRANDES DE AUDIO Y FOTO (ESTILO WHATSAPP) */}
              {!isRecording && (
                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => void handleStartRecording()}
                    className="tap h-11 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{recordedAudio ? 'Grabar otro audio' : 'Grabar audio'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={localImages.length >= MAX_IMAGES}
                    onClick={() => imageInputRef.current?.click()}
                    className="tap h-11 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                  >
                    <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {localImages.length > 0
                        ? `Fotos (${localImages.length}/${MAX_IMAGES})`
                        : 'Agregar foto'}
                    </span>
                  </button>
                </div>
              )}

              {composerError && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Escribe una indicación, graba un audio o agrega una foto.</span>
                </div>
              )}
            </div>

            {/* UBICACIÓN ULTRA-SIMPLE EN 1 TOQUE */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>¿Cómo empieza el domiciliario?</span>
                </span>
                <button
                  type="button"
                  onClick={handleRefreshGps}
                  disabled={locatingGps}
                  className="tap text-[11px] font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Navigation className={`w-3 h-3 ${locatingGps ? 'animate-pulse' : ''}`} />
                  <span>{localCoords ? 'GPS listo' : 'Usar GPS'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLocationMode('come_to_me')}
                  className={`tap p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    locationMode === 'come_to_me'
                      ? 'bg-emerald-500/15 border-emerald-500 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-black">Ven a mi ubicación</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                    Viene donde estás tú primero
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setLocationMode('go_and_bring')}
                  className={`tap p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    locationMode === 'go_and_bring'
                      ? 'bg-emerald-500/15 border-emerald-500 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-black">Ve y tráemelo</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                    Hace el mandado y viene a ti
                  </p>
                </button>
              </div>

              <input
                type="text"
                value={addressNote}
                onChange={(e) => setAddressNote(e.target.value)}
                placeholder={
                  locationMode === 'come_to_me'
                    ? 'Dirección o referencia (opcional: ej. Casa azul, Barrio Centro)'
                    : '¿A dónde debe ir o referencia de tu casa? (opcional)'
                }
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-emerald-500 text-xs font-medium text-white placeholder:text-slate-500 outline-none"
              />

              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={contactPhone}
                  onChange={(e) =>
                    setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="Tu celular de contacto (opcional)"
                  className="flex-1 h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-emerald-500 text-xs font-medium text-white placeholder:text-slate-500 outline-none"
                />
              </div>
            </div>

            {/* PAGO Y TARIFA */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('efectivo')}
                    className={`tap px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'efectivo'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    <span>Efectivo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transferencia')}
                    className={`tap px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'transferencia'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Transferencia</span>
                  </button>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none">
                    Tarifa envío
                  </span>
                  <span className="text-lg font-black text-emerald-400 tabular-nums">
                    {money(FIXED_ERRAND_PRICE)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleRequestDelivery()}
                disabled={isSubmitting || isRecording}
                className="tap w-full h-13 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{submitStage || 'Enviando solicitud...'}</span>
                  </>
                ) : (
                  <>
                    <Bike className="w-5 h-5 stroke-[2.2]" />
                    <span>Pedir domiciliario · {money(FIXED_ERRAND_PRICE)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* PESTAÑA: MIS ENVÍOS EN TIEMPO REAL */
          <div className="space-y-3">
            {loadingOrders && orders.length === 0 ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-32 rounded-3xl bg-slate-900 border border-slate-800" />
                <div className="h-32 rounded-3xl bg-slate-900 border border-slate-800" />
              </div>
            ) : orders.length === 0 ? (
              <div className="p-8 rounded-3xl border bg-slate-900 border-slate-800 text-center my-4">
                <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-400 grid place-items-center mx-auto mb-3">
                  <Package className="w-7 h-7" />
                </div>
                <h3 className="font-black text-sm mb-1 text-white">Aún no tienes envíos</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto mb-4">
                  Manda un mensaje, nota de voz o foto y un domiciliario atenderá tu solicitud al instante.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('nuevo')}
                  className="tap px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Bike className="w-4 h-4" />
                  <span>Pedir mi primer envío</span>
                </button>
              </div>
            ) : (
              orders.map((order) => {
                const badge = getStatusBadge(order.status);
                const createdLabel = new Date(order.created_at).toLocaleString('es-CO', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-3xl border bg-slate-900 border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase ${badge.cls}`}
                      >
                        {badge.pulse ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
                        ) : order.status === 'finalizado' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Check className="w-3 h-3" />
                        )}
                        <span>{badge.label}</span>
                      </span>
                      <span className="text-sm font-black text-emerald-400 tabular-nums">
                        {money(order.amount)}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-100 leading-relaxed whitespace-pre-wrap">
                      {order.description}
                    </p>

                    <OrderAttachmentsPreview
                      audioUrl={order.audio_url}
                      audioDurationSec={order.audio_duration_sec}
                      imageUrls={order.image_urls}
                    />

                    <div className="text-[11px] text-slate-400 space-y-1">
                      <p className="truncate">{order.pickup_address}</p>
                      <p className="truncate">{order.dropoff_address}</p>
                    </div>

                    {/* DATOS DEL DOMICILIARIO CUANDO YA ACEPTÓ */}
                    {order.driver_id && order.status !== 'cancelado' && (
                      <div className="p-3 rounded-2xl bg-slate-950/80 border border-emerald-500/25 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-400 grid place-items-center shrink-0">
                            <UserCheck className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-white truncate">
                              {order.driver_name || 'Domiciliario asignado'}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {order.driver_plate ? `Placa ${order.driver_plate}` : 'En moto Traigo'}
                            </p>
                          </div>
                        </div>
                        {order.driver_phone && (
                          <button
                            type="button"
                            onClick={() => window.open(`tel:${order.driver_phone}`, '_self')}
                            className="tap h-9 px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Llamar</span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-[11px]">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{createdLabel}</span>
                      </span>

                      {order.status === 'solicitado' && (
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => void handleCancelOrder(order.id)}
                          className="tap text-rose-400 hover:text-rose-300 font-bold cursor-pointer disabled:opacity-50"
                        >
                          {cancellingId === order.id ? 'Cancelando...' : 'Cancelar envío'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
});

EntregasView.displayName = 'EntregasView';
