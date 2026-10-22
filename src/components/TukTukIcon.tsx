import React from 'react';

export interface TukTukIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  size?: number | string;
}

/**
 * Icono de Motocarro / Tuk-Tuk
 * Diseñado con estilo compatible con Lucide-react (trazo 2px, bordes redondeados)
 */
export const TukTukIcon: React.FC<TukTukIconProps> = ({
  className = 'w-6 h-6',
  size,
  ...props
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Rueda trasera */}
      <circle cx="6" cy="18" r="2.2" />
      {/* Rueda delantera */}
      <circle cx="18" cy="18" r="2.2" />

      {/* Chasis inferior entre ruedas */}
      <path d="M8.2 18h7.6" />

      {/* Carrocería de Motocarro: parte trasera, techo y frente aerodinámico */}
      <path d="M3.8 15.8V9.5A2.5 2.5 0 0 1 6.3 7h7.2a2.8 2.8 0 0 1 2.3 1.2l3.2 4.6a2 2 0 0 1 .3 1.2v1.8" />

      {/* Parabrisas delantero inclinado */}
      <path d="M13.5 7.5L16.8 12.2h-3.3" />

      {/* Entrada / cabina de pasajeros */}
      <path d="M6 10.5h4a1.2 1.2 0 0 1 1.2 1.2v4.1H6a1.2 1.2 0 0 1-1.2-1.2v-2.9A1.2 1.2 0 0 1 6 10.5z" />

      {/* Faro delantero */}
      <circle cx="19.5" cy="13.5" r="0.6" fill="currentColor" />
    </svg>
  );
};

export default TukTukIcon;
