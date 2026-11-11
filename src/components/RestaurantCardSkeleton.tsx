import React from 'react';

interface RestaurantCardSkeletonProps {
  isDarkMode?: boolean;
  variant?: 'vertical' | 'compact';
}

export const RestaurantCardSkeleton: React.FC<RestaurantCardSkeletonProps> = ({
  isDarkMode = false,
  variant = 'vertical',
}) => {
  // Variante compacta (para carrusel horizontal / Cerca de ti)
  if (variant === 'compact') {
    return (
      <div
        className={`shrink-0 w-[180px] sm:w-[200px] lg:w-auto rounded-2xl p-2.5 border shadow-2xs select-none animate-pulse gpu-layer ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
        aria-hidden="true"
      >
        {/* Imagen rectangular superior con aspect ratio fijo */}
        <div
          className={`relative h-28 w-full rounded-xl overflow-hidden mb-2 ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
          }`}
        >
          {/* Badge superior izquierdo */}
          <div
            className={`absolute top-1.5 left-1.5 h-4 w-12 rounded-full ${
              isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
            }`}
          />
          {/* Badge superior derecho */}
          <div
            className={`absolute top-1.5 right-1.5 h-4 w-14 rounded-full ${
              isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
            }`}
          />
        </div>

        {/* Línea de Nombre del Restaurante */}
        <div
          className={`h-4 w-3/4 rounded-md mb-1.5 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}
        />

        {/* Línea de Tipo de Cocina */}
        <div
          className={`h-3 w-1/2 rounded-md mb-2 ${isDarkMode ? 'bg-slate-800/80' : 'bg-slate-200/80'}`}
        />

        {/* Barra inferior: Rating + Tiempo + Costo */}
        <div
          className={`pt-2 border-t flex items-center justify-between ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div
            className={`h-3 w-8 rounded-md ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}
          />
          <div
            className={`h-3 w-10 rounded-md ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}
          />
          <div
            className={`h-3 w-12 rounded-md ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}
          />
        </div>
      </div>
    );
  }

  // Variante vertical estándar (para lista principal de restaurantes)
  return (
    <div
      className={`rounded-3xl border shadow-2xs overflow-hidden select-none animate-pulse gpu-layer w-full ${
        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}
      aria-hidden="true"
    >
      {/* Portada rectangular con altura fija para evitar Cumulative Layout Shift (CLS) */}
      <div
        className={`relative h-36 sm:h-44 w-full overflow-hidden ${
          isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
        }`}
      >
        {/* Badges superiores simulados */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <div
            className={`h-5 w-16 rounded-full ${
              isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
            }`}
          />
          <div
            className={`h-5 w-20 rounded-full ${
              isDarkMode ? 'bg-slate-700/80' : 'bg-slate-300/80'
            }`}
          />
        </div>

        {/* Título y rating sobre la portada */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
          <div className="space-y-1.5 flex-1 max-w-[65%]">
            <div
              className={`h-4.5 w-40 rounded-md ${
                isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
              }`}
            />
            <div
              className={`h-3 w-24 rounded-md ${
                isDarkMode ? 'bg-slate-700/70' : 'bg-slate-300/70'
              }`}
            />
          </div>

          <div
            className={`h-6 w-12 rounded-xl shrink-0 ${
              isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
            }`}
          />
        </div>
      </div>

      {/* Info inferior (tiempo, costo de envío, botón menú) */}
      <div
        className={`p-3 flex items-center justify-between text-xs ${
          isDarkMode ? 'bg-slate-900' : 'bg-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`h-3.5 w-16 rounded-md ${
              isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
            }`}
          />
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <div
            className={`h-3.5 w-20 rounded-md ${
              isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
            }`}
          />
        </div>

        <div
          className={`h-3.5 w-16 rounded-md ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
          }`}
        />
      </div>
    </div>
  );
};
