/**
 * Componente de Llama estilo Duolingo
 * Fiel a la silueta de 2 crestas (pico alto a la derecha, joroba a la izquierda) y núcleo interno
 */
import React from 'react';

export function DuolingoFlameSvg({
  isLit = true,
  className = "w-10 h-10",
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
      {/* Llama exterior principal */}
      <path
        d="M32 30C32 20 40 14 42 12C45 22 56 12 68 4C78 12 88 28 84 52C88 62 86 78 78 92C68 106 50 110 36 106C20 102 12 86 14 68C16 52 24 44 28 36C30 32 32 32 32 30Z"
        fill={isLit ? "url(#duoFlameOuter)" : "#475569"}
      />
      {/* Núcleo interno amarillo/dorado */}
      <path
        d="M40 52C42 42 48 38 52 34C55 42 62 36 68 44C72 50 72 64 68 76C64 88 54 94 46 92C38 90 34 82 36 72C38 64 40 58 40 52Z"
        fill={isLit ? "#FFC800" : "#64748B"}
      />
      {isLit && (
        <defs>
          <linearGradient
            id="duoFlameOuter"
            x1="50"
            y1="4"
            x2="50"
            y2="110"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFA100" />
            <stop offset="60%" stopColor="#FF7A00" />
            <stop offset="100%" stopColor="#E63E00" />
          </linearGradient>
        </defs>
      )}
    </svg>
  );
}
