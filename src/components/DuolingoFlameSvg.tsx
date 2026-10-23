import React from 'react';

/**
 * Llama estilo Apple / iOS Fire Emoji 🔥
 * Fiel a la silueta con punta alargada hacia arriba, cresta izquierda con muesca, y gota amarilla interior
 */
export function DuolingoFlameSvg({
  isLit = true,
  className = "w-9 h-11",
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
      {/* 1. Llama exterior con degradado rojo base a naranja intenso */}
      <path
        d="M31 4C31 4 33.5 15 35.5 22C37.5 29 49 32 49 45C49 54.5 41.5 60 32 60C21.5 60 15 53 15 44C15 36 21 30.5 24.5 22.5C25.5 20.5 27.5 26 29.5 30C29.8 28 31 16 31 4Z"
        fill={isLit ? "url(#appleFlameOuterGrad)" : "#475569"}
      />

      {/* 2. Gota interior amarilla brillante */}
      <path
        d="M32 31C32 31 23 41 23 48C23 54 27 57.5 32 57.5C37 57.5 41 54 41 48C41 41 32 31 32 31Z"
        fill={isLit ? "url(#appleFlameInnerGrad)" : "#334155"}
      />

      {isLit && (
        <defs>
          {/* Degradado exterior de fuego: rojo en la base, naranja brillante en el cuerpo y punta */}
          <linearGradient
            id="appleFlameOuterGrad"
            x1="32"
            y1="4"
            x2="32"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FF8500" />
            <stop offset="35%" stopColor="#FF5500" />
            <stop offset="70%" stopColor="#FF2600" />
            <stop offset="100%" stopColor="#D91400" />
          </linearGradient>

          {/* Degradado interior: amarillo intenso a ámbar */}
          <linearGradient
            id="appleFlameInnerGrad"
            x1="32"
            y1="31"
            x2="32"
            y2="57.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFF24D" />
            <stop offset="60%" stopColor="#FFC800" />
            <stop offset="100%" stopColor="#FFA000" />
          </linearGradient>
        </defs>
      )}
    </svg>
  );
}

export default DuolingoFlameSvg;
