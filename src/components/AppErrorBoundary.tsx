import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { baseUrl } from "../lib/appConfig";
import logoImg from "../assets/traigo-logo-transparent.png";

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error("[AppErrorBoundary] Error inesperado:", error);
  }

  private handleReload = () => {
    window.location.replace(baseUrl());
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-between px-6 pt-10 pb-6 select-none">
          <div className="my-auto w-full max-w-sm flex flex-col items-center">
            <div className="flex justify-center items-center mb-6">
              <img
                src={logoImg}
                alt="Traigo"
                className="h-20 sm:h-24 w-auto max-w-[290px] object-contain"
              />
            </div>

            <div className="w-full rounded-3xl bg-slate-900 border border-slate-800 p-7 text-center shadow-2xl">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h1 className="text-base font-extrabold text-white mb-2">
                Algo salió mal en la pantalla
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                Ocurrió un inconveniente inesperado al cargar la vista. Recarga la aplicación para continuar.
              </p>
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reintentar</span>
              </button>
            </div>
          </div>

          <div className="pt-6 pb-2 flex items-center justify-center shrink-0">
            <img
              src="/leapcolplash.png"
              alt="From leapcol"
              className="h-8 w-auto max-w-[98px] object-contain opacity-95 select-none pointer-events-none"
            />
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AppErrorBoundary;
