import React, { useState, useEffect, useRef } from "react";
import { UtensilsCrossed } from "lucide-react";

export function ImageWithSkeleton({
  src,
  alt,
  className = "",
  containerClassName = "",
}: {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}) {
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    if (!src) {
      setHasError(true);
      return;
    }

    let rafId: number | undefined;
    let observer: IntersectionObserver | undefined;

    const triggerLoad = () => {
      rafId = requestAnimationFrame(() => {
        setShouldLoad(true);
      });
    };

    if (typeof IntersectionObserver !== "undefined" && containerRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            triggerLoad();
            observer?.disconnect();
          }
        },
        { rootMargin: "180px" }
      );
      observer.observe(containerRef.current);
    } else {
      triggerLoad();
    }

    return () => {
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [src]);

  const hasPositionClass = /\b(absolute|fixed|sticky|static)\b/.test(containerClassName);

  return (
    <div
      ref={containerRef}
      className={`${hasPositionClass ? "" : "relative"} overflow-hidden bg-slate-100 dark:bg-slate-800 ${containerClassName}`}
    >
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 animate-pulse flex items-center justify-center z-0">
          <div className="h-5 w-5 rounded-full border-2 border-slate-300 dark:border-slate-600 border-t-slate-500 animate-spin opacity-50" />
        </div>
      )}
      {hasError ? (
        <div className="absolute inset-0 bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center text-slate-400 p-2 text-center">
          <UtensilsCrossed className="h-5 w-5 opacity-30 mb-0.5" />
          <span className="text-[10px] font-bold opacity-60">Sin imagen</span>
        </div>
      ) : (
        shouldLoad && (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            ref={(el) => {
              if (el && el.complete && el.naturalWidth > 0) {
                setIsLoaded(true);
              }
            }}
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            className={`${className} transition-opacity duration-300 ${
              isLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        )
      )}
    </div>
  );
}
