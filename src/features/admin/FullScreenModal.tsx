import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft } from "lucide-react";

interface FullScreenModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const FullScreenModal: React.FC<FullScreenModalProps> = ({
  open,
  onClose,
  title,
  headerRight,
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[9999] w-full h-[100dvh] bg-slate-950 text-slate-100 flex flex-col overflow-hidden transform-gpu"
        >
          {/* Barra superior fija con safe-area */}
          <div className="shrink-0 bg-slate-900 border-b border-slate-800 px-4 pt-[max(env(safe-area-inset-top,14px),14px)] pb-3">
            <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="tap h-9 w-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 grid place-items-center shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
                </button>
                <h2 className="text-base font-bold text-white truncate">
                  {title}
                </h2>
              </div>
              {headerRight && <div className="shrink-0 flex items-center gap-1.5">{headerRight}</div>}
            </div>
          </div>

          {/* Cuerpo desplazable */}
          <div className="flex-1 overflow-y-auto overscroll-contain bg-slate-950 px-4 pt-5 pb-10">
            <div className="max-w-xl mx-auto w-full space-y-4">
              {children}
            </div>
          </div>

          {/* Barra inferior fija de acciones con margen seguro del borde inferior */}
          {footer && (
            <div className="shrink-0 bg-slate-900 border-t border-slate-800 px-4 pt-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+36px)]">
              <div className="max-w-xl mx-auto w-full flex items-center justify-end gap-2.5">
                {footer}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
