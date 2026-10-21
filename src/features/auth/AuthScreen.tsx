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
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";

export const AuthScreen: React.FC = () => {
  const { signIn, signUp, validateRegistration, signInWithGoogle, signInWithApple } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);

  // Estados del formulario
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

  // Envío del Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      if (!email.trim() || !password) {
        setErrorMessage("Por favor ingresa tu correo y contraseña.");
        setIsSubmitting(false);
        return;
      }

      const { error } = await signIn(email, password);
      if (error) {
        setErrorMessage(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Paso 1 de Registro: Validar datos y verificar si existen antes de rotar a selección de rol
  const handleStep1Proceed = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanPhone || !cleanEmail || !password) {
      setErrorMessage("Por favor completa todos los campos del formulario.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMessage("Por favor ingresa un correo electrónico válido.");
      return;
    }

    const phoneDigits = cleanPhone.replace(/\D/g, "");
    if (phoneDigits.length < 7) {
      setErrorMessage("Por favor ingresa un número de teléfono válido (mínimo 7 dígitos).");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setIsSubmitting(true);
    try {
      const validation = await validateRegistration(cleanEmail, cleanPhone);
      if (!validation.isValid) {
        setErrorMessage(validation.error);
        return;
      }

      // Si las credenciales están disponibles, avanza a la selección de rol
      setRegisterStep(2);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Paso 2 de Registro: Finalizar creación de cuenta en Supabase y redirigir al Login
  const handleFinalSignUp = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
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
        // Redirige al login con su nueva cuenta ya lista
        setIsLogin(true);
        setRegisterStep(1);
        setPassword("");
        setSuccessMessage(
          "¡Cuenta creada con éxito en Traigo! Por favor ingresa tu contraseña para iniciar sesión."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full min-h-[100dvh] bg-white flex justify-center items-center overflow-x-hidden font-sans select-none text-slate-900">
      {/* Marco de teléfono centrado */}
      <div
        id="app-auth"
        className="relative w-full max-w-[430px] min-h-[100dvh] md:min-h-[820px] md:my-6 md:rounded-[40px] bg-white overflow-y-auto no-scrollbar flex flex-col justify-center px-6 py-8 md:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_rgba(0,0,0,0.5)]"
      >
        <div className="w-full my-auto">
          {/* Cabecera: Logo centrado */}
          <div className="text-center mb-5 flex flex-col items-center">
            <div className="flex justify-center items-center mb-2">
              <img
                src={logoImg}
                alt="Traigo"
                className="h-12 w-auto max-w-[220px] object-contain transition-transform hover:scale-105"
              />
            </div>
            <p className="text-[12px] font-semibold text-slate-400">
              Viajes en motocarro, domicilios y encargos locales
            </p>
          </div>

          {/* Segmented Control de Iniciar sesión / Crear cuenta */}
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
                setRegisterStep(1);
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

          {/* VISTA 1: Iniciar Sesión */}
          {isLogin && (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              {/* Correo Electrónico */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Correo electronico"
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
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition-colors flex items-center justify-center cursor-pointer"
                    aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Botón Principal */}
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
                    <span>Entrar a Traigo</span>
                    <ArrowRight className="w-4 h-4 text-brand-400" />
                  </>
                )}
              </button>

              {/* Divisor */}
              <div className="relative my-4 flex items-center">
                <div className="grow border-t border-slate-200" aria-hidden="true" />
                <span className="shrink-0 px-3 text-[11px] font-semibold text-slate-400">
                  o continúa con
                </span>
                <div className="grow border-t border-slate-200" aria-hidden="true" />
              </div>

              {/* Botones Continuar con Google y Apple */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting || isOAuthSubmitting}
                  className="tap py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0 object-contain" viewBox="0 0 24 24">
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
                  <svg className="w-4 h-4 fill-current shrink-0 object-contain" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.98.6-2.61 1.34-.56.65-.96 1.7-0.83 2.73.99.08 2.01-.5 2.51-1.22z" />
                  </svg>
                  <span>Apple</span>
                </button>
              </div>
            </form>
          )}

          {/* VISTA 2 - PASO 1: Crear Cuenta (Solo Datos Personales) */}
          {!isLogin && registerStep === 1 && (
            <form onSubmit={handleStep1Proceed} className="space-y-3">
              {/* Nombre completo */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nombre completo
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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

              {/* Teléfono de contacto */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Teléfono de contacto (WhatsApp)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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

              {/* Correo Electrónico */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Correo electronico"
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
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition-colors flex items-center justify-center cursor-pointer"
                    aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Botón Comenzar ahora que avanza al selector de rol */}
              <button
                type="submit"
                disabled={isSubmitting || isOAuthSubmitting}
                className="tap w-full mt-3 py-3.5 px-4 bg-slate-900 hover:bg-black active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando datos...</span>
                  </>
                ) : (
                  <>
                    <span>Comenzar ahora</span>
                    <ArrowRight className="w-4 h-4 text-brand-400" />
                  </>
                )}
              </button>

              {/* Divisor */}
              <div className="relative my-4 flex items-center">
                <div className="grow border-t border-slate-200" aria-hidden="true" />
                <span className="shrink-0 px-3 text-[11px] font-semibold text-slate-400">
                  o continúa con
                </span>
                <div className="grow border-t border-slate-200" aria-hidden="true" />
              </div>

              {/* Botones Continuar con Google y Apple */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting || isOAuthSubmitting}
                  className="tap py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0 object-contain" viewBox="0 0 24 24">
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
                  <svg className="w-4 h-4 fill-current shrink-0 object-contain" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.98.6-2.61 1.34-.56.65-.96 1.7-0.83 2.73.99.08 2.01-.5 2.51-1.22z" />
                  </svg>
                  <span>Apple</span>
                </button>
              </div>
            </form>
          )}

          {/* VISTA 2 - PASO 2: Selección de Rol tras dar 'Comenzar ahora' */}
          {!isLogin && registerStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              {/* Botón Volver */}
              <button
                type="button"
                onClick={() => setRegisterStep(1)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a mis datos</span>
              </button>

              {/* Título de la vista */}
              <div>
                <h3 className="text-base font-extrabold text-slate-900 mb-1">
                  ¿Cómo usarás Traigo?
                </h3>
                <p className="text-[12px] text-slate-500 font-medium">
                  Elige la opción que mejor se adapte a tu actividad
                </p>
              </div>

              {/* Tarjetas de Selección de Rol */}
              <div className="space-y-2.5">
                {/* 1. Cliente */}
                <div
                  onClick={() => setRole("cliente")}
                  className={`p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer ${
                    role === "cliente"
                      ? "bg-brand-50 border-brand-500 shadow-sm"
                      : "bg-slate-50 border-slate-200/80 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        role === "cliente"
                          ? "bg-brand-500 text-white"
                          : "bg-white text-slate-600 shadow-xs"
                      }`}
                    >
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Cliente</h4>
                      <p className="text-[11px] text-slate-500">
                        Pedir domicilios, comida y solicitar motocarros
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      role === "cliente"
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {role === "cliente" && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {/* 2. Repartidor */}
                <div
                  onClick={() => setRole("repartidor")}
                  className={`p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer ${
                    role === "repartidor"
                      ? "bg-brand-50 border-brand-500 shadow-sm"
                      : "bg-slate-50 border-slate-200/80 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        role === "repartidor"
                          ? "bg-brand-500 text-white"
                          : "bg-white text-slate-600 shadow-xs"
                      }`}
                    >
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Repartidor</h4>
                      <p className="text-[11px] text-slate-500">
                        Entregar pedidos en moto o bicicleta y generar ingresos
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      role === "repartidor"
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {role === "repartidor" && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {/* 3. Motocarro */}
                <div
                  onClick={() => setRole("conductor_motocarro")}
                  className={`p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer ${
                    role === "conductor_motocarro"
                      ? "bg-brand-50 border-brand-500 shadow-sm"
                      : "bg-slate-50 border-slate-200/80 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        role === "conductor_motocarro"
                          ? "bg-brand-500 text-white"
                          : "bg-white text-slate-600 shadow-xs"
                      }`}
                    >
                      <CarFront className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Motocarro</h4>
                      <p className="text-[11px] text-slate-500">
                        Realizar viajes de transporte de pasajeros
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      role === "conductor_motocarro"
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {role === "conductor_motocarro" && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
              </div>

              {/* Botón Finalizar Registro */}
              <button
                type="button"
                onClick={handleFinalSignUp}
                disabled={isSubmitting}
                className="tap w-full mt-4 py-3.5 px-4 bg-slate-900 hover:bg-black active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creando tu cuenta...</span>
                  </>
                ) : (
                  <>
                    <span>Completar registro</span>
                    <ArrowRight className="w-4 h-4 text-brand-400" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Footer: Creado por Leapcol */}
        <div className="pt-6 pb-2 text-center border-t border-slate-100 text-[11px] text-slate-400 font-medium">
          <span>Creado por <strong className="text-slate-700 font-bold">Leapcol</strong></span>
        </div>
      </div>
    </div>
  );
};

