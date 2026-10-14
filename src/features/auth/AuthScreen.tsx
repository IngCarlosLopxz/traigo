import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../types/database.types";
import logoImg from "../../assets/traigo-logo-transparent.png";
import {
  Mail,
  Lock,
  User,
  Phone,
  Bike,
  CarFront,
  ShoppingBag,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export const AuthScreen: React.FC = () => {
  const { signIn, signUp, signInWithGoogle, signInWithApple } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  // Estados del formulario
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("cliente");

  // Estados de control
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsOAuthSubmitting(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setErrorMessage(error);
      setIsOAuthSubmitting(false);
    }
  };

  const handleAppleSignIn = async () => {
    setErrorMessage(null);
    setIsOAuthSubmitting(true);
    const { error } = await signInWithApple();
    if (error) {
      setErrorMessage(error);
      setIsOAuthSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      if (isLogin) {
        if (!email.trim() || !password) {
          setErrorMessage("Por favor ingresa tu correo y contraseña.");
          setIsSubmitting(false);
          return;
        }

        const { error } = await signIn(email, password);
        if (error) {
          setErrorMessage(error);
        }
      } else {
        if (!fullName.trim() || !phone.trim() || !email.trim() || !password) {
          setErrorMessage("Por favor completa todos los campos del formulario.");
          setIsSubmitting(false);
          return;
        }

        if (password.length < 6) {
          setErrorMessage("La contraseña debe tener al menos 6 caracteres.");
          setIsSubmitting(false);
          return;
        }

        const { error } = await signUp({
          email,
          password,
          fullName,
          phone,
          role,
        });

        if (error) {
          setErrorMessage(error);
        } else {
          setSuccessMessage("¡Cuenta creada con éxito! Iniciando tu sesión...");
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full min-h-[100dvh] bg-[#0f172a] flex justify-center items-center overflow-x-hidden font-sans select-none text-slate-900">
      {/* Marco de teléfono centrado */}
      <div
        id="app-auth"
        className="relative w-full max-w-[430px] min-h-[100dvh] md:min-h-[820px] md:my-6 md:rounded-[40px] bg-white overflow-y-auto no-scrollbar flex flex-col justify-center px-6 py-8 md:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_rgba(0,0,0,0.5)]"
      >
        <div className="w-full my-auto">
          {/* Cabecera: Logo centrado y más pequeño */}
          <div className="text-center mb-5 flex flex-col items-center">
            <div className="flex justify-center items-center mb-2">
              <img
                src={logoImg}
                alt="Traigo"
                className="h-10 w-auto object-contain transition-transform hover:scale-105"
              />
            </div>
            <p className="text-[12px] font-semibold text-slate-400">
              Viajes en motocarro, domicilios y encargos locales
            </p>
          </div>

          {/* Segmented Control con la misma animación fluida que en la pantalla principal */}
          <div
            className="relative h-12 rounded-full bg-slate-100 p-1 grid grid-cols-2 mb-5 border border-slate-200/70"
            role="tablist"
          >
            {/* Pastilla deslizante animada */}
            <div
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-slate-900 shadow-sm transition-transform duration-300 ease-out pointer-events-none ${
                isLogin ? "translate-x-0 left-1" : "translate-x-full left-1"
              }`}
            />

            {/* Botón Iniciar sesión */}
            <button
              type="button"
              role="tab"
              onClick={() => {
                setIsLogin(true);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`relative z-10 flex items-center justify-center text-xs font-bold rounded-full transition-colors duration-200 cursor-pointer ${
                isLogin ? "text-white" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Iniciar sesión
            </button>

            {/* Botón Crear cuenta */}
            <button
              type="button"
              role="tab"
              onClick={() => {
                setIsLogin(false);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`relative z-10 flex items-center justify-center text-xs font-bold rounded-full transition-colors duration-200 cursor-pointer ${
                !isLogin ? "text-white" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {/* Mensajes de Alerta */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {!isLogin && (
              <>
                {/* Nombre completo */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nombre completo
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. Carlos Mendoza"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Teléfono */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Teléfono de contacto (WhatsApp)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ej. 312 456 7890"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Selector de Rol */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    ¿Cómo usarás Traigo?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole("cliente")}
                      className={`p-2 rounded-2xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        role === "cliente"
                          ? "bg-brand-50 border-2 border-brand-500 text-brand-700 shadow-sm"
                          : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span className="text-[10px] font-bold">Cliente</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole("repartidor")}
                      className={`p-2 rounded-2xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        role === "repartidor"
                          ? "bg-brand-50 border-2 border-brand-500 text-brand-700 shadow-sm"
                          : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      <Bike className="w-4 h-4" />
                      <span className="text-[10px] font-bold">Repartidor</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole("conductor_motocarro")}
                      className={`p-2 rounded-2xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        role === "conductor_motocarro"
                          ? "bg-brand-50 border-2 border-brand-500 text-brand-700 shadow-sm"
                          : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      <CarFront className="w-4 h-4" />
                      <span className="text-[10px] font-bold">Motocarro</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Correo Electrónico */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                />
              </div>
            </div>

            {/* Contraseña */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                />
              </div>
            </div>

            {/* Botón Principal Negro */}
            <button
              type="submit"
              disabled={isSubmitting || isOAuthSubmitting}
              className="tap w-full mt-3 py-3.5 px-4 bg-slate-900 hover:bg-black active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <span>{isLogin ? "Entrar a Traigo" : "Comenzar ahora"}</span>
                  <ArrowRight className="w-4 h-4 text-brand-400" />
                </>
              )}
            </button>

            {/* Divisor */}
            <div className="relative my-4 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 absolute">
                o continúa con
              </span>
            </div>

            {/* Botones Continuar con Google y Apple */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting || isOAuthSubmitting}
                className="tap py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Google</span>
              </button>

              <button
                type="button"
                onClick={handleAppleSignIn}
                disabled={isSubmitting || isOAuthSubmitting}
                className="tap py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 170 170">
                  <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.07-7.7-7.92-12-14.54-6.32-9.67-11.05-20.73-14.2-33.19-3.15-12.46-4.72-24.36-4.72-35.71 0-14.52 3.59-26.68 10.77-36.48 7.18-9.8 16.31-14.84 27.39-15.11 4.9 0 10.11 1.24 15.63 3.72 5.52 2.48 9.07 3.78 10.66 3.9 1.95-.26 5.61-1.63 10.97-4.11 5.37-2.48 10.28-3.61 14.75-3.39 12.3.65 22.04 4.88 29.21 12.69-10.77 6.53-16.03 15.54-15.8 27.02.23 8.92 3.63 16.3 10.2 22.14 6.57 5.84 14.18 9.3 22.84 10.37-2.07 6.32-4.59 13.06-7.54 20.21zm-24.81-105.77c0 6.64-2.4 12.79-7.2 18.45-4.8 5.66-10.74 9.17-17.82 10.53-.26-.91-.39-1.95-.39-3.12 0-6.76 2.62-13.14 7.86-19.14 5.24-6 11.23-9.44 17.97-10.33.26 1.17.39 2.17.39 3.01z" />
                </svg>
                <span>Apple</span>
              </button>
            </div>
          </form>
        </div>

        {/* Footer: Creado por Leapcol · Copyright */}
        <div className="pt-6 pb-2 text-center border-t border-slate-100 text-[11px] text-slate-400 font-medium">
          <span>Creado por <strong className="text-slate-700 font-bold">Leapcol</strong> · © 2026 Todos los derechos reservados</span>
        </div>
      </div>
    </div>
  );
};
