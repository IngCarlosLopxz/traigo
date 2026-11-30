import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, Pause, Play, X, ZoomIn } from "lucide-react";
import { formatAudioDuration } from "../lib/orderMediaService";

interface OrderAttachmentsPreviewProps {
  audioUrl?: string | null;
  audioDurationSec?: number | null;
  imageUrls?: string[] | null;
  compact?: boolean;
}

export const OrderAttachmentsPreview: React.FC<OrderAttachmentsPreviewProps> = ({
  audioUrl,
  audioDurationSec,
  imageUrls,
  compact = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState<number>(Number(audioDurationSec) || 0);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const validImages = Array.isArray(imageUrls)
    ? imageUrls.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
    : [];

  useEffect(() => {
    setDurationSec(Number(audioDurationSec) || 0);
  }, [audioDurationSec]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  if (!audioUrl && validImages.length === 0) return null;

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      void audio.play().catch(() => {
        setIsPlaying(false);
      });
    }
  };

  const progressPct =
    durationSec > 0 ? Math.min(100, Math.max(0, (currentSec / durationSec) * 100)) : 0;

  return (
    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
      {audioUrl && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 ${
            compact ? "px-2.5 py-2" : "px-3 py-2.5"
          }`}
        >
          <audio
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentSec(0);
            }}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) {
                setDurationSec(Math.round(d));
              }
            }}
            onTimeUpdate={(e) => {
              setCurrentSec(e.currentTarget.currentTime);
            }}
          />
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pausar nota de voz" : "Escuchar nota de voz"}
            className="tap h-9 w-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 grid place-items-center shrink-0 shadow-sm cursor-pointer active:scale-95"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1 truncate">
                <Mic className="w-3 h-3 shrink-0" />
                <span>Nota de voz</span>
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-300 tabular-nums shrink-0">
                {isPlaying || currentSec > 0
                  ? `${formatAudioDuration(currentSec)} / ${formatAudioDuration(durationSec)}`
                  : formatAudioDuration(durationSec)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-[width] duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {validImages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {validImages.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setLightboxUrl(url)}
              className={`group relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shrink-0 cursor-pointer ${
                compact ? "h-14 w-14" : "h-16 w-16"
              }`}
              title="Ver imagen completa"
            >
              <img
                src={url}
                alt={`Adjunto ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover group-hover:scale-105 transition-transform"
              />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 grid place-items-center transition-colors">
                <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>
          ))}
        </div>
      )}

      {lightboxUrl &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-[99999] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Cerrar imagen"
              className="tap fixed top-[max(env(safe-area-inset-top,16px),16px)] right-4 h-11 w-11 rounded-full bg-slate-900/90 border border-white/20 text-white grid place-items-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxUrl}
              alt="Foto adjunta al envío"
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[85dvh] rounded-2xl object-contain border border-white/15 shadow-2xl"
            />
          </div>,
          document.body
        )}
    </div>
  );
};
