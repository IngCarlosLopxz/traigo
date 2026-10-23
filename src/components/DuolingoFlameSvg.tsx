import React from 'react';

/**
 * Llama estilo Apple / iOS Fire Emoji 🔥
 * Con silueta más ancha, robusta y grande (belly ancho y presencia viva)
 */
export function DuolingoFlameSvg({
  isLit = true,
  className = "w-12 h-14",
}: {
  isLit?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* 1. Llama exterior ancha y robusta */}
      <path
        d="M32 2C32 2 34 14 36.5 22C39 30 57 32 57 45.5C57 56 46 62 32 62C18 62 7 56 7 45.5C7 36 14 29 19 20C20 18 23.5 24 26.5 28.5C27 26 32 15 32 2Z"
        fill={isLit ? "url(#appleFlameOuterGradWide)" : "#475569"}
      />

      {/* 2. Gota interior amarilla brillante y ancha */}
      <path
        d="M32 27C32 27 18 39 18 48C18 55.5 24 59.5 32 59.5C40 59.5 46 55.5 46 48C46 39 32 27 32 27Z"
        fill={isLit ? "url(#appleFlameInnerGradWide)" : "#334155"}
      />

      {isLit && (
        <defs>
          {/* Degradado exterior de fuego: rojo intenso en la base a naranja brillante */}
          <linearGradient
            id="appleFlameOuterGradWide"
            x1="32"
            y1="2"
            x2="32"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFA600" />
            <stop offset="30%" stopColor="#FF7300" />
            <stop offset="70%" stopColor="#FF2600" />
            <stop offset="100%" stopColor="#D91200" />
          </linearGradient>

          {/* Degradado interior: amarillo intenso brillante a ámbar */}
          <linearGradient
            id="appleFlameInnerGradWide"
            x1="32"
            y1="27"
            x2="32"
            y2="59.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFF45A" />
            <stop offset="55%" stopColor="#FFC800" />
            <stop offset="100%" stopColor="#FF9500" />
          </linearGradient>
        </defs>
      )}
    </svg>
  );
}

export default DuolingoFlameSvg;
