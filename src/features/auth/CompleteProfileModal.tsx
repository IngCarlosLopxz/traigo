import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { TermsAndConditionsModal } from "../../components/TermsAndConditionsModal";
import type { UserRole } from "../../types/database.types";
import logoImg from "../../assets/traigo-logo-transparent.png";
import {
  Phone,
  Bike,
  CarFront,
  Loader2,
  AlertCircle,
  ArrowRight,
  ShoppingBag,
  CreditCard,
  LogOut,
} from "lucide-react";

export function CompleteProfileModal() {
  const { user, profile, updateProfile, refreshProfile, signOut } = useAuth();

  // Modo oscuro global permanente
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.add("dark");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", "#0c0c0e");
    }
  }, []);

  const [phone, setPhone] = useState(profile?.phone || "");
  const [idNumber, setIdNumber] = useState(profile?.id_number || "");
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    (profile?.role as UserRole) || "cliente"
  );

  // Términos y Condiciones
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneWarning, setPhoneWarning] = useState<string | null>(null);

  // Validación de teléfono
  const handlePhoneChange = async (val: string) => {
    const clean = val.replace(/\D/g, "").slice(0, 10);
    setPhone(clean);
    setError(null);

    if (clean.length === 10) {
      try {
        const { data, error: qErr } = await supabase
          .from("profiles")
          .select("id, phone")
          .eq("phone", clean)
          .neq("id", user?.id || "")
          .maybeSingle();

        if (!qErr && data) {
          setPhoneWarning("⚠️ Este número ya existe registrado en la base de datos.");
        } else {
          setPhoneWarning(null);
        }
      } catch {
        setPhoneWarning(null);
      }
    } else if (clean.length > 0 && clean.length < 10) {
      setPhoneWarning("El número debe tener 10 dígitos (ej: 3123456789).");
    } else {
      setPhoneWarning(null);
    }
  };

  // Guardar datos y avanzar
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPhone = phone.replace(/\D/g, "");
    const cleanIdNumber = idNumber.replace(/\D/g, "");

    // El nombre se toma directamente de la cuenta de Google o del perfil existente
    const resolvedName =
      profile?.full_name && profile.full_name !== "Usuario"
        ? profile.full_name
        : user?.user_metadata?.full_name ||
          user?.user_metadata?.name ||
          user?.email?.split("@")[0] ||
          "Usuario Traigo";

    if (cleanPhone.length < 10) {
      setError("Por favor ingresa un número de teléfono de 10 dígitos (WhatsApp).");
      return;
    }

    if (phoneWarning) {
      setError("Por favor corrige el número de teléfono.");
      return;
    }

    if (!cleanIdNumber || cleanIdNumber.length < 5) {
      setError("Por favor ingresa un número de cédula válido (mínimo 5 dígitos).");
      return;
    }

    if (!acceptedTerms) {
      setError("Debes aceptar los Términos y Condiciones para continuar.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateErr } = await updateProfile({
        full_name: resolvedName,
        phone: cleanPhone,
        id_number: cleanIdNumber,
        role: selectedRole,
      });

      if (updateErr) {
        setError(updateErr);
        return;
      }

      // Marcar como rol seleccionado para que no vuelva a pedirlo
      if (user?.id) {
        localStorage.setItem(`traigo_role_selected_${user.id}`, "true");
      }

      await refreshProfile();
    } catch (err: any) {
      setError(err?.message || "Ocurrió un error al guardar tu selección.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 font-sans overflow-y-auto overscroll-contain">
      <div className="max-w-md w-full mx-auto px-4 pt-10 pb-8 sm:pt-14 sm:pb-12 min-h-full flex flex-col justify-between">
        <div>
          {/* Logo centrado en la mitad, con margen superior seguro para evitar el panel de notificaciones */}
          <div className="flex flex-col items-center justify-center mb-6 pt-2">
            <img
              src={logoImg}
              alt="Traigo"
              className="h-18 sm:h-20 w-auto max-w-[260px] object-contain mx-auto"
            />
          </div>

          {/* Tarjeta Central en Modo Oscuro */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5">
            {/* Título de bienvenida */}
            <div className="text-center space-y-1">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                ¿Cómo deseas usar Traigo?
              </h1>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                Selecciona tu tipo de cuenta para continuar:
              </p>
            </div>

            {/* Mensaje de Error */}
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* ========================================================== */}
              {/* TRES CARTICAS EN LÍNEA HORIZONTAL (SIN PALOMITA)           */}
              {/* ========================================================== */}
              <div className="space-y-2">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Selecciona tu Rol:
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {/* 1. Cliente */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole("cliente");
                      setError(null);
                    }}
                    className={`tap p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[96px] ${
                      selectedRole === "cliente"
                        ? "bg-emerald-500/15 border-2 border-emerald-500 text-white shadow-sm ring-2 ring-emerald-500/20"
                        : "bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-colors ${
                        selectedRole === "cliente"
                          ? "bg-emerald-500 text-slate-950 shadow-sm"
                          : "bg-slate-900 border border-slate-800 text-emerald-400"
                      }`}
                    >
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div className="mt-2 text-center w-full">
                      <h3 className="text-xs font-extrabold text-white leading-tight">Cliente</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium leading-tight truncate">
                        Cliente
                      </p>
                    </div>
                  </button>

                  {/* 2. Conductor de Motocarro */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole("conductor_motocarro");
                      setError(null);
                    }}
                    className={`tap p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[96px] ${
                      selectedRole === "conductor_motocarro"
                        ? "bg-emerald-500/15 border-2 border-emerald-500 text-white shadow-sm ring-2 ring-emerald-500/20"
                        : "bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-colors ${
                        selectedRole === "conductor_motocarro"
                          ? "bg-emerald-500 text-slate-950 shadow-sm"
                          : "bg-slate-900 border border-slate-800 text-emerald-400"
                      }`}
                    >
                      <CarFront className="w-5 h-5" />
                    </div>
                    <div className="mt-2 text-center w-full">
                      <h3 className="text-xs font-extrabold text-white leading-tight">Conductor</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium leading-tight truncate">
                        Motocarro
                      </p>
                    </div>
                  </button>

                  {/* 3. Domiciliario / Repartidor */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole("repartidor");
                      setError(null);
                    }}
                    className={`tap p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[96px] ${
                      selectedRole === "repartidor"
                        ? "bg-emerald-500/15 border-2 border-emerald-500 text-white shadow-sm ring-2 ring-emerald-500/20"
                        : "bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-colors ${
                        selectedRole === "repartidor"
                          ? "bg-emerald-500 text-slate-950 shadow-sm"
                          : "bg-slate-900 border border-slate-800 text-emerald-400"
                      }`}
                    >
                      <Bike className="w-5 h-5" />
                    </div>
                    <div className="mt-2 text-center w-full">
                      <h3 className="text-xs font-extrabold text-white leading-tight">Domiciliario</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium leading-tight truncate">
                        Repartidor
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* ========================================================== */}
              {/* SOLO TELÉFONO Y CÉDULA (EL NOMBRE VIENE DE GOOGLE)         */}
              {/* ========================================================== */}
              <div className="space-y-3.5 pt-1">
                {/* Teléfono WhatsApp */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Teléfono (WhatsApp)
                  </label>
                  <div
                    className={`relative flex items-center rounded-2xl px-3.5 py-2.5 transition-all ${
                      phoneWarning
                        ? "border border-amber-500/60 bg-amber-500/10"
                        : "bg-slate-950/80 border border-slate-800 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/15"
                    }`}
                  >
                    <span className="text-xs font-black text-slate-400 mr-2">🇨🇴 +57</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(e.key) ||
                          (e.ctrlKey || e.metaKey)
                        ) {
                          return;
                        }
                        if (!/^[0-9]$/.test(e.key)) {
                          e.preventDefault();
                        }
                      }}
                      placeholder="300 123 4567"
                      className="w-full bg-transparent font-bold text-xs text-white outline-none placeholder:text-slate-500"
                    />
                    <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                  </div>
                  {phoneWarning && (
                    <p className="text-[10px] font-bold text-amber-400 mt-1 pl-1">
                      {phoneWarning}
                    </p>
                  )}
                </div>

                {/* Número de Cédula o Documento de Identidad */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Número de Cédula o Documento de Identidad
                  </label>
                  <div className="relative flex items-center bg-slate-950/80 border border-slate-800 rounded-2xl px-3.5 py-2.5 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/15 transition-all">
                    <CreditCard className="w-4 h-4 text-slate-500 shrink-0 mr-2.5" />
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={12}
                      required
                      value={idNumber}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/\D/g, "");
                        setIdNumber(clean);
                        setError(null);
                      }}
                      placeholder="Ej: 1102839201"
                      className="w-full bg-transparent font-bold text-xs text-white outline-none placeholder:text-slate-500"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 pl-1">
                    Requerido por seguridad y validación oficial en Traigo.
                  </p>
                </div>
              </div>

              {/* Check de Términos y Condiciones */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 hover:bg-slate-800/60 transition-colors cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      setError(null);
                    }}
                    className="mt-0.5 w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 border-slate-700 bg-slate-900 cursor-pointer accent-emerald-500"
                  />
                  <span className="text-[11px] text-slate-400 leading-snug">
                    He leído y acepto los{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsTermsModalOpen(true);
                      }}
                      className="text-emerald-400 font-bold underline hover:text-emerald-300 cursor-pointer"
                    >
                      Términos y Condiciones
                    </button>{" "}
                    y la Política de Privacidad de Traigo.
                  </span>
                </label>
              </div>

              {/* ========================================================== */}
              {/* BOTÓN FINAL DE COMENZAR (SOLO DICE "COMENZAR")            */}
              {/* ========================================================== */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading || !!phoneWarning}
                  className="tap w-full h-12 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <span>Comenzar</span>
                      <ArrowRight className="w-4 h-4 stroke-[3]" />
                    </>
                  )}
                </button>
              </div>

              {/* Botón de Cerrar Sesión claramente visible debajo de Comenzar */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="tap w-full h-11 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 border border-slate-800 bg-slate-950/60 hover:bg-rose-500/15 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Footer con marca From leapcol */}
        <div className="mt-5 flex items-center justify-center pb-2">
          <img
            src="/leapcolplash.png"
            alt="From leapcol"
            className="h-8 w-auto max-w-[98px] object-contain opacity-95 select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Modal de Términos y Condiciones */}
      <TermsAndConditionsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        onAccept={() => {
          setAcceptedTerms(true);
          setIsTermsModalOpen(false);
        }}
      />
    </div>
  );
}
