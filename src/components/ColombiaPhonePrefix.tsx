import React from "react";

interface ColombiaPhonePrefixProps {
  className?: string;
}

/**
 * Contenedor independiente con la bandera de Colombia (SVG) y el prefijo telefónico +57.
 */
export const ColombiaPhonePrefix: React.FC<ColombiaPhonePrefixProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-900 sm:bg-slate-950/90 border border-slate-800 rounded-2xl shrink-0 select-none ${className}`}
      aria-label="Prefijo telefónico de Colombia +57"
      title="Colombia (+57)"
    >
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[3px] shadow-sm ring-1 ring-white/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="8" y="0" fill="#FCD116" />
        <rect width="24" height="4" y="8" fill="#003893" />
        <rect width="24" height="4" y="12" fill="#CE1126" />
      </svg>
      <span className="text-xs font-extrabold text-slate-200 tracking-tight">
        +57
      </span>
    </div>
  );
};

export default ColombiaPhonePrefix;
