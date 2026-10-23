/**
 * Llama oficial estilo Duolingo con silueta exacta de 2 crestas (pico alto a la derecha, cresta redondeada a la izquierda)
 * y núcleo interior brillante.
 */
import React from 'react';

export function DuolingoFlameSvg({
  isLit = true,
  className = "w-12 h-14",
}: {
  isLit?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 115"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* 1. Llama exterior con curvatura exacta */}
      <path
        d="M0 68C2 46 8 24 16 14C20 9 26 10 32 18C38 12 44 2 50 0C56 3 66 12 76 22C86 34 96 50 99 68C102 86 92 104 76 112C60 118 40 118 24 112C8 104 -2 88 0 68Z"
        fill={isLit ? "url(#duoFlameOuterGlow)" : "#475569"}
      />

      {/* 2. Núcleo interior amarillo brillante */}
      <path
        d="M26 76C26 62 36 48 46 36C48 34 52 34 54 36C64 48 74 62 74 76C74 92 62 102 50 102C38 102 26 92 26 76Z"
        fill={isLit ? "url(#duoFlameInnerGlow)" : "#334155"}
      />

      {isLit && (
        <defs>
          {/* Degradado exterior naranja vivo a rojo fuego */}
          <linearGradient
            id="duoFlameOuterGlow"
            x1="50"
            y1="0"
            x2="50"
            y2="115"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFA600" />
            <stop offset="45%" stopColor="#FF7A00" />
            <stop offset="100%" stopColor="#E63500" />
          </linearGradient>

          {/* Degradado interior amarillo brillante a ámbar */}
          <linearGradient
            id="duoFlameInnerGlow"
            x1="50"
            y1="34"
            x2="50"
            y2="102"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFF24D" />
            <stop offset="60%" stopColor="#FFC800" />
            <stop offset="100%" stopColor="#FF9000" />
          </linearGradient>
        </defs>
      )}
    </svg>
  );
}

export default DuolingoFlameSvg;
