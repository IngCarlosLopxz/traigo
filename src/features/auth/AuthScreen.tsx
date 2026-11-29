import React, { useState, useEffect, useMemo } from "react";
import { Capacitor } from "@capacitor/core";
import { useAuth } from "../../context/AuthContext";
import { TermsAndConditionsModal } from "../../components/TermsAndConditionsModal";
import { ColombiaPhonePrefix } from "../../components/ColombiaPhonePrefix";
import {
  CURRENT_TERMS_VERSION,
  MAX_FULL_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  sanitizeFullNameInput,
  validateFullName,
  sanitizeColombianPhoneInput,
  formatColombianPhone,
  validateColombianPhone,
  sanitizeColombianIdInput,
  formatColombianId,
  validateColombianId,
  sanitizeEmailInput,
  validateEmail,
} from "../../lib/authValidation";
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
  CreditCard,
} from "lucide-react";

export const AuthScreen: React.FC = () => {
  const {
    signIn,
    signUp,
    resetPassword,
    validateRegistration,
    signInWithGoogle,
    signInWithApple,
  } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);

  // Mostrar inicio de sesión con Apple únicamente en dispositivos iOS / iPhone / iPad
  const isAppleDevice = useMemo(() => {
    const platform = Capacitor.getPlatform();
    if (platform === "ios") return true;
    if (platform === "android") return false;
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent || "";
      return (
        /iPhone|iPad|iPod/i.test(ua) ||
        (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
      );
    }
    return false;
  }, []);

  // Modo oscuro global permanente en toda la aplicación
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.add("dark");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", "#0c0c0e");
    }
  }, []);

  // Estados del formulario
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("cliente");
  const [idNumber, setIdNumber] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  // Estados de control
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Avisos instantáneos de entrada (ej. intentar iniciar celular sin 3 o cédula con 0)
  const [phoneStartHint, setPhoneStartHint] = useState<string | null>(null);
  const [idZeroHint, setIdZeroHint] = useState<string | null>(null);
  const [touchedFields, setTouchedFields] = useState<{
    fullName: boolean;
    phone: boolean;
    idNumber: boolean;
    email: boolean;
  }>({
    fullName: false,
    phone: false,
    idNumber: false,
    email: false,
  });

  // Validaciones en tiempo real para la vista de Crear cuenta
  const fullNameValidation = useMemo(() => validateFullName(fullName), [fullName]);
  const phoneValidation = useMemo(() => validateColombianPhone(phone), [phone]);
  const idValidation = useMemo(() => validateColombianId(idNumber), [idNumber]);
  const emailValidation = useMemo(() => validateEmail(email), [email]);

  const formattedPhone = useMemo(() => formatColombianPhone(phone), [phone]);
  const formattedIdNumber = useMemo(() => formatColombianId(idNumber), [idNumber]);

  // Criterios de contraseña segura
  const passwordCriteria = {
    hasMinLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const passwordScore = [
    passwordCriteria.hasMinLength,
    passwordCriteria.hasUpper,
    passwordCriteria.hasLower,
    passwordCriteria.hasNumber,
    passwordCriteria.hasSpecial,
  ].filter(Boolean).length;

  const isPasswordSecure =
    passwordCriteria.hasMinLength &&
    passwordCriteria.hasUpper &&
    passwordCriteria.hasLower &&
    passwordCriteria.hasNumber;

  const handleGoogleSignIn = async () => {
    if (isSubmitting || isOAuthSubmitting) return;
    setErrorMessage(null);
    setIsOAuthSubmitting(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        setErrorMessage(error);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Error al conectar con Google");
    } finally {
      setIsOAuthSubmitting(false);
    }
  };

  const handleAppleSignIn = async () => {
    if (isSubmitting || isOAuthSubmitting) return;
    setErrorMessage(null);
    setIsOAuthSubmitting(true);
    try {
      const { error } = await signInWithApple();
      if (error) {
        setErrorMessage(error);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Error al conectar con Apple");
    } finally {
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
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        setErrorMessage("Por favor ingresa tu correo y contraseña.");
        setIsSubmitting(false);
        return;
      }

      const emailCheck = validateEmail(cleanEmail);
      if (!emailCheck.valid) {
        setErrorMessage(
          emailCheck.suggestion
            ? `${emailCheck.error} ¿Quisiste decir ${emailCheck.suggestion}?`
            : emailCheck.error || "Por favor ingresa un correo electrónico válido (ejemplo: usuario@correo.com)."
        );
        setIsSubmitting(false);
        return;
      }

      const { error } = await signIn(cleanEmail, password);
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
    setTouchedFields({ fullName: true, phone: true, idNumber: true, email: true });

    const cleanName = fullName.trim().replace(/\s{2,}/g, " ");
    const cleanPhone = phone.replace(/\D/g, "");
    const cleanEmail = email.trim().toLowerCase();
    const cleanIdNumber = idNumber.replace(/\D/g, "");

    if (!cleanName || !cleanPhone || !cleanIdNumber || !cleanEmail || !password) {
      setErrorMessage("Por favor completa todos los campos del formulario.");
      return;
    }

    // 1. Validación estricta de nombre (límite de caracteres y solo letras)
    const nameCheck = validateFullName(cleanName);
    if (!nameCheck.valid) {
      setErrorMessage(nameCheck.error || "Ingresa un nombre completo válido.");
      return;
    }

    // 2. Validación de celular colombiano (+57, inicia en 3, 10 dígitos)
    const phoneCheck = validateColombianPhone(cleanPhone);
    if (!phoneCheck.valid) {
      setErrorMessage(phoneCheck.error || "Ingresa un número celular colombiano válido.");
      return;
    }

    // 3. Validación de cédula de ciudadanía colombiana
    const idCheck = validateColombianId(cleanIdNumber);
    if (!idCheck.valid) {
      setErrorMessage(idCheck.error || "Ingresa un número de cédula colombiana válido.");
      return;
    }

    // 4. Validación exhaustiva de correo electrónico
    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.valid) {
      setErrorMessage(
        emailCheck.suggestion
          ? `${emailCheck.error} ¿Quisiste decir ${emailCheck.suggestion}?`
          : emailCheck.error || "Por favor ingresa un correo electrónico válido."
      );
      return;
    }

    // 5. Validación de contraseña segura
    if (!isPasswordSecure) {
      setErrorMessage(
        "Para proteger tu cuenta, la contraseña debe tener al menos 8 caracteres e incluir mayúsculas, minúsculas y números."
      );
      return;
    }

    // 6. Aceptación de Términos y Política de Datos (Ley 1581 de 2012)
    if (!acceptedTerms) {
      setErrorMessage("Debes leer y aceptar los Términos y Condiciones y la Política de Privacidad para continuar.");
      return;
    }

    setIsSubmitting(true);
    try {
      const validation = await validateRegistration(cleanEmail, cleanPhone, cleanIdNumber);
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

  // Envío de recuperación de contraseña
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.valid) {
      setErrorMessage(
        emailCheck.suggestion
          ? `${emailCheck.error} ¿Quisiste decir ${emailCheck.suggestion}?`
          : emailCheck.error || "Por favor ingresa un correo electrónico válido."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await resetPassword(cleanEmail);
      if (error) {
        setErrorMessage(error);
      } else {
        setSuccessMessage(
          "Si el correo está registrado en Traigo, recibirás un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada o spam."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Paso 2 de Registro: Finalizar creación de cuenta en Supabase e ingresar inmediatamente al sistema
  const handleFinalSignUp = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const { error } = await signUp({
        email: email.trim().toLowerCase(),
        password,
        fullName: fullName.trim().replace(/\s{2,}/g, " "),
        phone: phone.replace(/\D/g, ""),
        role,
        idNumber: idNumber.replace(/\D/g, ""),
        termsAcceptedAt: new Date().toISOString(),
        termsVersion: CURRENT_TERMS_VERSION,
      });

      if (error) {
        setErrorMessage(error);
      } else {
        setSuccessMessage("¡Cuenta creada con éxito! Ingresando a tu cuenta...");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full h-[100dvh] min-h-[100dvh] bg-slate-950 overflow-y-auto overflow-x-hidden flex flex-col items-center sm:justify-center p-0 sm:p-4 md:p-6 lg:p-8 font-sans select-none text-slate-100 overscroll-contain">
      {/* Marco adaptable a cualquier pantalla */}
      <div
        id="app-auth"
        className="relative w-full sm:max-w-md md:max-w-lg min-h-full sm:min-h-0 bg-slate-950 sm:bg-slate-900 flex flex-col justify-between sm:justify-center px-6 pt-10 pb-28 sm:pb-8 sm:px-8 md:px-10 sm:rounded-3xl sm:shadow-2xl sm:border sm:border-slate-800 my-auto shrink-0 transition-all"
      >
        <div className="w-full my-auto shrink-0">
          {/* Cabecera: Logo centrado */}
          <div className="text-center mb-6 flex flex-col items-center shrink-0">
            <div className="flex justify-center items-center mb-1">
              <img
                src={logoImg}
                alt="Traigo"
                className="h-20 sm:h-24 w-auto max-w-[290px] object-contain transition-transform hover:scale-105"
              />
            </div>
            <p className="text-[12px] font-medium text-slate-400">
              Viajes en motocarro, domicilios y encargos locales
            </p>
          </div>

          {/* Segmented Control de Iniciar sesión / Crear cuenta */}
          <div
            className="relative h-12 rounded-full bg-slate-900 sm:bg-slate-950 p-1 grid grid-cols-2 mb-5 border border-slate-800 shrink-0"
            role="tablist"
          >
            {/* Pastilla deslizante animada */}
            <div
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/20 transition-transform duration-300 ease-out pointer-events-none ${
                isLogin ? "translate-x-0 left-1" : "translate-x-full left-1"
              }`}
            />

            {/* Botón Iniciar sesión */}
            <button
              type="button"
              role="tab"
              onClick={() => {
                setIsLogin(true);
                setIsForgotPassword(false);
                setRegisterStep(1);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`relative z-10 flex items-center justify-center text-xs font-extrabold rounded-full transition-colors duration-200 cursor-pointer ${
                isLogin ? "text-slate-950" : "text-slate-400 hover:text-slate-200"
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
                setIsForgotPassword(false);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`relative z-10 flex items-center justify-center text-xs font-extrabold rounded-full transition-colors duration-200 cursor-pointer ${
                !isLogin ? "text-slate-950" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {/* Mensajes de Alerta */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 shrink-0">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {/* VISTA 1A: Recuperar Contraseña */}
          {isLogin && isForgotPassword && (
            <form onSubmit={handleForgotPasswordSubmit} noValidate className="space-y-3.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a iniciar sesión</span>
              </button>

              <div>
                <h3 className="text-sm font-extrabold text-white mb-1">
                  Recuperar contraseña
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Ingresa el correo asociado a tu cuenta y te enviaremos un enlace seguro para restablecer tu contraseña.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    maxLength={MAX_EMAIL_LENGTH}
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(sanitizeEmailInput(e.target.value));
                      setErrorMessage(null);
                    }}
                    placeholder="usuario@correo.com"
                    className="w-full pl-10 pr-4 py-3 bg-slate-900 sm:bg-slate-950/90 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="tap w-full mt-2 py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Enviando enlace...</span>
                  </>
                ) : (
                  <>
                    <span>Enviar enlace de recuperación</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* VISTA 1: Iniciar Sesión */}
          {isLogin && !isForgotPassword && (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5 shrink-0">
              {/* Correo Electrónico */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    maxLength={MAX_EMAIL_LENGTH}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value.replace(/\s/g, ""))}
                    placeholder="Correo electrónico"
                    className="w-full pl-10 pr-4 py-3 bg-slate-900 sm:bg-slate-950/90 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              {/* Contraseña */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-slate-300">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-3 bg-slate-900 sm:bg-slate-950/90 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none transition-colors flex items-center justify-center cursor-pointer"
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
                className="tap w-full mt-3 py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Procesando...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar a Traigo</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </>
                )}
              </button>

              {/* Divisor */}
              <div className="relative my-4 flex items-center">
                <div className="grow border-t border-slate-800" aria-hidden="true" />
                <span className="shrink-0 px-3 text-[11px] font-semibold text-slate-500">
                  o continúa con
                </span>
                <div className="grow border-t border-slate-800" aria-hidden="true" />
              </div>

              {/* Botones Continuar con Google (y Apple solo en iPhone/iOS) */}
              <div className={`grid gap-2.5 ${isAppleDevice ? "grid-cols-2" : "grid-cols-1"}`}>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting || isOAuthSubmitting}
                  className="tap py-3 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed border border-slate-700/80 text-slate-100 font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isOAuthSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                      <span>Conectando...</span>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </button>

                {isAppleDevice && (
                  <button
                    type="button"
                    onClick={handleAppleSignIn}
                    disabled={isSubmitting || isOAuthSubmitting}
                    className="tap py-3 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-white font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4 fill-current shrink-0 object-contain" viewBox="0 0 24 24">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.98.6-2.61 1.34-.56.65-.96 1.7-0.83 2.73.99.08 2.01-.5 2.51-1.22z" />
                    </svg>
                    <span>Apple</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* VISTA 2 - PASO 1: Crear Cuenta (Solo Datos Personales) */}
          {!isLogin && registerStep === 1 && (
            <form onSubmit={handleStep1Proceed} noValidate className="space-y-3 shrink-0">
              {/* Nombre completo */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-300">
                    Nombre completo
                  </label>
                  <span
                    className={`text-[10px] font-bold tabular-nums ${
                      fullName.length >= MAX_FULL_NAME_LENGTH
                        ? "text-amber-400"
                        : fullName.length > 0 && fullNameValidation.valid
                        ? "text-emerald-400"
                        : "text-slate-500"
                    }`}
                  >
                    {fullName.length}/{MAX_FULL_NAME_LENGTH}
                  </span>
                </div>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    maxLength={MAX_FULL_NAME_LENGTH}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(sanitizeFullNameInput(e.target.value));
                      setErrorMessage(null);
                    }}
                    onBlur={() => setTouchedFields((prev) => ({ ...prev, fullName: true }))}
                    placeholder="Ej. Carlos Mendoza"
                    className={`w-full pl-10 pr-9 py-2.5 bg-slate-900 sm:bg-slate-950/90 border rounded-2xl text-xs text-white placeholder:text-slate-500 focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                      touchedFields.fullName && !fullNameValidation.valid
                        ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20"
                        : fullName.length > 0 && fullNameValidation.valid
                        ? "border-emerald-500/50 focus:border-emerald-500 focus:ring-emerald-500/20"
                        : "border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                  {fullName.length > 0 && fullNameValidation.valid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
                {touchedFields.fullName && !fullNameValidation.valid && (
                  <p className="mt-1 pl-1 text-[10px] font-semibold text-rose-400">
                    {fullNameValidation.error}
                  </p>
                )}
              </div>

              {/* Teléfono de contacto en formato colombiano (+57 en div separado, inicia en 3) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Teléfono de contacto (WhatsApp)
                </label>
                <div className="flex items-stretch gap-2">
                  {/* Div independiente con la bandera de Colombia y +57 */}
                  <ColombiaPhonePrefix />

                  {/* Div independiente con el campo de número celular */}
                  <div className="relative flex-1 min-w-0">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={12}
                      required
                      value={formattedPhone}
                      onChange={(e) => {
                        const { digits, rejectedStart } = sanitizeColombianPhoneInput(e.target.value);
                        if (rejectedStart) {
                          setPhoneStartHint(
                            "El celular colombiano debe comenzar con 3 (ej. 300 123 4567)."
                          );
                          return;
                        }
                        setPhoneStartHint(null);
                        setPhone(digits);
                        setErrorMessage(null);
                      }}
                      onKeyDown={(e) => {
                        if (
                          ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(e.key) ||
                          e.ctrlKey ||
                          e.metaKey
                        ) {
                          return;
                        }
                        if (!/^[0-9]$/.test(e.key)) {
                          e.preventDefault();
                          return;
                        }
                        // Si el campo está vacío, solo permite iniciar con el dígito 3
                        if (phone.length === 0 && e.key !== "3") {
                          e.preventDefault();
                          setPhoneStartHint(
                            "El celular colombiano debe comenzar con 3 (ej. 300 123 4567)."
                          );
                        }
                      }}
                      onBlur={() => setTouchedFields((prev) => ({ ...prev, phone: true }))}
                      placeholder="300 123 4567"
                      className={`w-full pl-10 pr-9 py-2.5 bg-slate-900 sm:bg-slate-950/90 border rounded-2xl text-xs text-white font-medium tracking-wide placeholder:text-slate-500 placeholder:font-normal placeholder:tracking-normal focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                        phoneStartHint || (touchedFields.phone && !phoneValidation.valid)
                          ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20"
                          : phone.length > 0 && phoneValidation.valid
                          ? "border-emerald-500/50 focus:border-emerald-500 focus:ring-emerald-500/20"
                          : "border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                      }`}
                    />
                    {phone.length > 0 && phoneValidation.valid && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                </div>
                {phoneStartHint ? (
                  <p className="mt-1 pl-1 text-[10px] font-semibold text-amber-400">
                    {phoneStartHint}
                  </p>
                ) : (touchedFields.phone || phone.length > 0) && !phoneValidation.valid ? (
                  <p className="mt-1 pl-1 text-[10px] font-semibold text-rose-400">
                    {phoneValidation.error}
                  </p>
                ) : null}
              </div>

              {/* Número de Cédula de Ciudadanía Colombiana (con puntos automáticos) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Cédula de ciudadanía (Colombia)
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={13}
                    required
                    value={formattedIdNumber}
                    onChange={(e) => {
                      const { digits, rejectedLeadingZero } = sanitizeColombianIdInput(e.target.value);
                      if (rejectedLeadingZero) {
                        setIdZeroHint("La cédula colombiana no puede comenzar con 0.");
                      } else {
                        setIdZeroHint(null);
                      }
                      setIdNumber(digits);
                      setErrorMessage(null);
                    }}
                    onKeyDown={(e) => {
                      if (
                        ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(e.key) ||
                        e.ctrlKey ||
                        e.metaKey
                      ) {
                        return;
                      }
                      if (!/^[0-9]$/.test(e.key)) {
                        e.preventDefault();
                        return;
                      }
                      if (idNumber.length === 0 && e.key === "0") {
                        e.preventDefault();
                        setIdZeroHint("La cédula colombiana no puede comenzar con 0.");
                      }
                    }}
                    onBlur={() => setTouchedFields((prev) => ({ ...prev, idNumber: true }))}
                    placeholder="Ej. 1.065.812.345"
                    className={`w-full pl-10 pr-9 py-2.5 bg-slate-900 sm:bg-slate-950/90 border rounded-2xl text-xs text-white font-medium tracking-wide placeholder:text-slate-500 placeholder:font-normal placeholder:tracking-normal focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                      idZeroHint || (touchedFields.idNumber && !idValidation.valid)
                        ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20"
                        : idNumber.length > 0 && idValidation.valid
                        ? "border-emerald-500/50 focus:border-emerald-500 focus:ring-emerald-500/20"
                        : "border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                  {idNumber.length > 0 && idValidation.valid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
                {idZeroHint ? (
                  <p className="mt-1 pl-1 text-[10px] font-semibold text-amber-400">
                    {idZeroHint}
                  </p>
                ) : (touchedFields.idNumber || idNumber.length >= 6) && !idValidation.valid ? (
                  <p className="mt-1 pl-1 text-[10px] font-semibold text-rose-400">
                    {idValidation.error}
                  </p>
                ) : null}
              </div>

              {/* Correo Electrónico con validación exhaustiva y sugerencia de typos */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    maxLength={MAX_EMAIL_LENGTH}
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(sanitizeEmailInput(e.target.value));
                      setErrorMessage(null);
                    }}
                    onBlur={() => setTouchedFields((prev) => ({ ...prev, email: true }))}
                    placeholder="usuario@correo.com"
                    className={`w-full pl-10 pr-9 py-2.5 bg-slate-900 sm:bg-slate-950/90 border rounded-2xl text-xs text-white placeholder:text-slate-500 focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                      touchedFields.email && !emailValidation.valid
                        ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20"
                        : email.length > 0 && emailValidation.valid
                        ? "border-emerald-500/50 focus:border-emerald-500 focus:ring-emerald-500/20"
                        : "border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                  {email.length > 0 && emailValidation.valid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
                {(touchedFields.email || Boolean(emailValidation.suggestion)) &&
                  email.length > 0 &&
                  !emailValidation.valid && (
                    <div className="mt-1 pl-1 space-y-1">
                      <p className="text-[10px] font-semibold text-rose-400">
                        {emailValidation.error}
                      </p>
                      {emailValidation.suggestion && (
                        <button
                          type="button"
                          onClick={() => {
                            setEmail(emailValidation.suggestion!);
                            setErrorMessage(null);
                          }}
                          className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 cursor-pointer"
                        >
                          ¿Quisiste decir {emailValidation.suggestion}? Toca para corregir
                        </button>
                      )}
                    </div>
                  )}
                {touchedFields.email && email.length === 0 && (
                  <p className="mt-1 pl-1 text-[10px] font-semibold text-rose-400">
                    {emailValidation.error}
                  </p>
                )}
              </div>

              {/* Contraseña */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-900 sm:bg-slate-950/90 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none transition-colors flex items-center justify-center cursor-pointer"
                    aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Indicador interactivo de Contraseña Segura */}
                {password.length > 0 && (
                  <div className="mt-2 space-y-2 p-3 bg-slate-900/90 border border-slate-800 rounded-2xl animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-300">
                        Nivel de seguridad:
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          passwordScore <= 2
                            ? "bg-rose-500/20 text-rose-300"
                            : passwordScore === 3
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {passwordScore <= 1
                          ? "Muy débil"
                          : passwordScore === 2
                          ? "Débil"
                          : passwordScore === 3
                          ? "Aceptable"
                          : passwordScore === 4
                          ? "Segura"
                          : "Excelente"}
                      </span>
                    </div>

                    {/* Barras dinámicas de fortaleza */}
                    <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                      {[1, 2, 3, 4].map((step) => {
                        const isActive = passwordScore >= step;
                        const barColor =
                          passwordScore <= 2
                            ? "bg-rose-500"
                            : passwordScore === 3
                            ? "bg-amber-500"
                            : "bg-emerald-500";
                        return (
                          <div
                            key={step}
                            className={`h-full rounded-full transition-all duration-300 ${
                              isActive ? barColor : "bg-slate-800"
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Requisitos visuales */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px]">
                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          passwordCriteria.hasMinLength ? "text-emerald-400 font-bold" : "text-slate-500"
                        }`}
                      >
                        {passwordCriteria.hasMinLength ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 stroke-[2.5]" />
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-600 ml-1 mr-1" />
                        )}
                        <span>Mínimo 8 caracteres</span>
                      </div>

                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          passwordCriteria.hasUpper && passwordCriteria.hasLower
                            ? "text-emerald-400 font-bold"
                            : "text-slate-500"
                        }`}
                      >
                        {passwordCriteria.hasUpper && passwordCriteria.hasLower ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 stroke-[2.5]" />
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-600 ml-1 mr-1" />
                        )}
                        <span>Mayúscula y minúscula</span>
                      </div>

                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          passwordCriteria.hasNumber ? "text-emerald-400 font-bold" : "text-slate-500"
                        }`}
                      >
                        {passwordCriteria.hasNumber ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 stroke-[2.5]" />
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-600 ml-1 mr-1" />
                        )}
                        <span>Al menos un número</span>
                      </div>

                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          passwordCriteria.hasSpecial ? "text-emerald-400 font-bold" : "text-slate-500"
                        }`}
                      >
                        {passwordCriteria.hasSpecial ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 stroke-[2.5]" />
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-600 ml-1 mr-1" />
                        )}
                        <span>Símbolo especial (!@#$)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Checkbox de Términos y Condiciones */}
              <div className="pt-2 pb-1">
                <label className="flex items-start gap-2.5 text-xs text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded-md border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500/30 accent-emerald-500 cursor-pointer shrink-0"
                  />
                  <span className="leading-snug text-[11px]">
                    He leído y acepto los{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsTermsModalOpen(true);
                      }}
                      className="font-extrabold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 cursor-pointer"
                    >
                      Términos, Condiciones y Política de Privacidad
                    </button>{" "}
                    de Traigo.
                  </span>
                </label>
              </div>

              {/* Botón Comenzar ahora que avanza al selector de rol */}
              <button
                type="submit"
                disabled={isSubmitting || isOAuthSubmitting}
                className="tap w-full mt-3 py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando datos...</span>
                  </>
                ) : (
                  <>
                    <span>Comenzar ahora</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </>
                )}
              </button>

              {/* Divisor */}
              <div className="relative my-4 flex items-center">
                <div className="grow border-t border-slate-800" aria-hidden="true" />
                <span className="shrink-0 px-3 text-[11px] font-semibold text-slate-500">
                  o continúa con
                </span>
                <div className="grow border-t border-slate-800" aria-hidden="true" />
              </div>

              {/* Botones Continuar con Google (y Apple solo en iPhone/iOS) */}
              <div className={`grid gap-2.5 ${isAppleDevice ? "grid-cols-2" : "grid-cols-1"}`}>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting || isOAuthSubmitting}
                  className="tap py-3 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed border border-slate-700/80 text-slate-100 font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isOAuthSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                      <span>Conectando...</span>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </button>

                {isAppleDevice && (
                  <button
                    type="button"
                    onClick={handleAppleSignIn}
                    disabled={isSubmitting || isOAuthSubmitting}
                    className="tap py-3 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-white font-bold text-xs rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4 fill-current shrink-0 object-contain" viewBox="0 0 24 24">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.98.6-2.61 1.34-.56.65-.96 1.7-0.83 2.73.99.08 2.01-.5 2.51-1.22z" />
                    </svg>
                    <span>Apple</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* VISTA 2 - PASO 2: Selección de Rol tras dar 'Comenzar ahora' */}
          {!isLogin && registerStep === 2 && (
            <div className="space-y-4 shrink-0 animate-in fade-in slide-in-from-right-4 duration-300">
              {/* Botón Volver */}
              <button
                type="button"
                onClick={() => setRegisterStep(1)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a mis datos</span>
              </button>

              {/* Título de la vista */}
              <div>
                <h3 className="text-base font-extrabold text-white mb-1">
                  ¿Cómo usarás Traigo?
                </h3>
                <p className="text-[12px] text-slate-400 font-medium">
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
                      ? "bg-emerald-500/15 border-emerald-500 shadow-sm"
                      : "bg-slate-900/80 border-slate-800 hover:bg-slate-800/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        role === "cliente"
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Cliente</h4>
                      <p className="text-[11px] text-slate-400">
                        Pedir domicilios, comida y solicitar motocarros
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      role === "cliente"
                        ? "border-emerald-500 bg-emerald-500 text-slate-950"
                        : "border-slate-700 bg-slate-900"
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
                      ? "bg-emerald-500/15 border-emerald-500 shadow-sm"
                      : "bg-slate-900/80 border-slate-800 hover:bg-slate-800/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        role === "repartidor"
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Repartidor</h4>
                      <p className="text-[11px] text-slate-400">
                        Entregar pedidos en moto o bicicleta y generar ingresos
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      role === "repartidor"
                        ? "border-emerald-500 bg-emerald-500 text-slate-950"
                        : "border-slate-700 bg-slate-900"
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
                      ? "bg-emerald-500/15 border-emerald-500 shadow-sm"
                      : "bg-slate-900/80 border-slate-800 hover:bg-slate-800/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        role === "conductor_motocarro"
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      <CarFront className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Motocarro</h4>
                      <p className="text-[11px] text-slate-400">
                        Realizar viajes de transporte de pasajeros
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      role === "conductor_motocarro"
                        ? "border-emerald-500 bg-emerald-500 text-slate-950"
                        : "border-slate-700 bg-slate-900"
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
                className="tap w-full mt-4 py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creando e ingresando...</span>
                  </>
                ) : (
                  <>
                    <span>Completar registro y entrar</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Footer: From leapcol (mismo tamaño y proporción que el Splash Screen) */}
        <div className="pt-6 pb-2 flex items-center justify-center shrink-0">
          <img
            src="/leapcolplash.png"
            alt="From leapcol"
            className="h-8 w-auto max-w-[98px] object-contain opacity-95 select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Modal de Términos, Condiciones y Política de Privacidad */}
      <TermsAndConditionsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        onAccept={() => setAcceptedTerms(true)}
      />
    </div>
  );
};

