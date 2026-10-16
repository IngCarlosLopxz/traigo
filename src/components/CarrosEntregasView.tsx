import React, { useState } from 'react';
import { CarFront, Package } from 'lucide-react';
import { CarrosView } from './CarrosView';
import { EntregasView } from './EntregasView';

interface CarrosEntregasViewProps {
  isDarkMode: boolean;
  onOpenMenu?: () => void;
  showToast: (msg: string) => void;
  initialSubTab?: 'carros' | 'entregas';
}

export const CarrosEntregasView: React.FC<CarrosEntregasViewProps> = ({
  isDarkMode,
  onOpenMenu,
  showToast,
  initialSubTab = 'carros',
}) => {
  const [subTab, setSubTab] = useState<'carros' | 'entregas'>(initialSubTab);

  return (
    <div className="absolute inset-0 z-30 w-full h-full flex flex-col pointer-events-auto">
      {/* Selector Superior Tipo Píldora para alternar entre Carros y Entregas */}
      <header
        className={`sticky top-0 z-40 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 border-b backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'bg-slate-950/95 border-slate-800/80 text-white'
            : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-2xs'
        }`}
      >
        <div className="max-w-md mx-auto">
          <div
            role="tablist"
            aria-label="Selección de servicio"
            className={`p-1 rounded-2xl flex items-center border transition-all ${
              isDarkMode
                ? 'bg-slate-900/90 border-slate-800'
                : 'bg-slate-100 border-slate-200/90'
            }`}
          >
            {/* Subtab Carros */}
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'carros'}
              onClick={() => setSubTab('carros')}
              className={`tap flex-1 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                subTab === 'carros'
                  ? isDarkMode
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-white shadow-md'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CarFront className="w-4 h-4 stroke-[2.3]" />
              <span>Agendar Carro</span>
            </button>

            {/* Subtab Entregas */}
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'entregas'}
              onClick={() => setSubTab('entregas')}
              className={`tap flex-1 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                subTab === 'entregas'
                  ? isDarkMode
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-white shadow-md'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="w-4 h-4 stroke-[2.3]" />
              <span>Pedir Entrega</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido según la pestaña seleccionada */}
      <div className="flex-1 relative overflow-hidden">
        {subTab === 'carros' ? (
          <CarrosView
            isDarkMode={isDarkMode}
            onOpenMenu={onOpenMenu}
            showToast={showToast}
          />
        ) : (
          <EntregasView
            isDarkMode={isDarkMode}
            onOpenMenu={onOpenMenu}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
};
