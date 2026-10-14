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
  const { signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  // Estados del formulario
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("cliente");

  // Estados de control
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
              disabled={isSubmitting}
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
