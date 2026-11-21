import React from 'react';

/**
 * Llama del sistema de rachas (Streak Flame)
 * Representación vectorial con llama exterior y gota interior
 */
export function StreakFlame({
  isLit = true,
  className = "w-12 h-14",
  style,
}: {
  isLit?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="210 55 655 880"
      preserveAspectRatio="none"
      className={className}
      style={style}
      fill="none"
      aria-hidden="true"
    >
      {/* Llama exterior */}
      <path
        fill={isLit ? "#E69500" : "#475569"}
        d="M487 95 C505 65 570 65 590 95 C700 255 860 440 860 595 C860 780 720 920 538 920 C355 920 215 780 215 595 C215 440 375 255 487 95 Z"
      />
      {/* Gota interior */}
      <path
        fill={isLit ? "#F8C200" : "#334155"}
        d="M513 405 C525 383 555 383 567 405 C630 490 703 560 703 635 C703 725 630 792 540 792 C448 792 375 725 375 635 C375 560 450 490 513 405 Z"
      />
    </svg>
  );
}

// Alias para compatibilidad
export const StreakFlameSvg = StreakFlame;

export default StreakFlame;
