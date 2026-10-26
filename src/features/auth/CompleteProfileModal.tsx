import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { TermsAndConditionsModal } from "../../components/TermsAndConditionsModal";
import type { UserRole } from "../../types/database.types";
import logoImg from "../../assets/traigo-logo-transparent.png";
import {
  User,
  Phone,
  Bike,
  CarFront,
  Car,
  Check,
  CircleCheck,
  Loader2,
  AlertCircle,
  ArrowRight,
  Info,
  LogOut,
  ShoppingBag,
  Sparkles,
  CreditCard,
} from "lucide-react";

export function CompleteProfileModal() {
  const { user, profile, updateProfile, refreshProfile, signOut } = useAuth();

  const [fullName, setFullName] = useState(
    profile?.full_name && profile.full_name !== "Usuario"
      ? profile.full_name
      : user?.user_metadata?.full_name || user?.user_metadata?.name || ""
  );
  const [phone, setPhone] = useState(profile?.phone || "");
  const [idNumber, setIdNumber] = useState(profile?.id_number || "");
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    (profile?.role as UserRole) || "cliente"
  );

  // Términos y Condiciones
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  // Conductor: tipo y placa
  const [vehicleType, setVehicleType] = useState<"motocarro" | "moto" | "bicicleta" | "carro">("motocarro");
  const [vehiclePlate, setVehiclePlate] = useState<string>(profile?.vehicle_plate || "");

  // Repartidor: gremio
  const [hasGuild, setHasGuild] = useState<boolean>(!!profile?.guild_code);
  const [guildCode, setGuildCode] = useState<string>(profile?.guild_code || "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneWarning, setPhoneWarning] = useState<string | null>(null);

  // Formateo y validación de placa colombiana (6 caracteres: 3 - 3)
  const handlePlateChange = (val: string) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (clean.length > 3) {
      setVehiclePlate(`${clean.slice(0, 3)}-${clean.slice(3)}`);
    } else {
      setVehiclePlate(clean);
    }
    setError(null);
  };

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

    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, "");
    const cleanIdNumber = idNumber.replace(/\D/g, "");

    const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/;
    if (!cleanName || cleanName.length < 3 || !nameRegex.test(cleanName)) {
      setError("El nombre solo debe contener letras y espacios, sin números ni caracteres especiales.");
      return;
    }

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

    // Validar conductor
    if (selectedRole === "conductor_motocarro") {
      const cleanPlate = vehiclePlate.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (cleanPlate.length < 5) {
        setError("Por favor ingresa la placa de tu vehículo (ej: UER-482).");
        return;
      }
    }

    // Validar repartidor
    if (selectedRole === "repartidor" && hasGuild) {
      if (!guildCode.trim()) {
        setError("Ingresa el código del gremio o desmarca la opción.");
        return;
      }
    }

    setLoading(true);
    try {
      const { error: updateErr } = await updateProfile({
        full_name: cleanName,
        phone: cleanPhone,
        id_number: cleanIdNumber,
        role: selectedRole,
        vehicle_plate: selectedRole === "conductor_motocarro" ? vehiclePlate.trim().toUpperCase() : undefined,
        vehicle_type: selectedRole === "conductor_motocarro" ? vehicleType : (selectedRole === "repartidor" ? (vehicleType === "carro" ? "moto" : vehicleType) : undefined),
        guild_code: (selectedRole === "repartidor" && hasGuild) ? guildCode.trim().toUpperCase() : undefined,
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
    <div className="min-h-[100dvh] w-full bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 md:p-8 font-sans select-none overflow-y-auto">
      {/* Barra superior con Logo y Logout */}
      <header className="max-w-2xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <img
            src={logoImg}
            alt="Traigo"
            className="h-9 w-auto object-contain"
          />
        </div>

        <button
          onClick={() => signOut()}
          className="tap flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 text-xs font-bold border border-slate-800 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Cerrar sesión</span>
        </button>
      </header>

      {/* Tarjeta Central Independiente */}
      <main className="max-w-2xl w-full mx-auto my-auto py-6">
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md space-y-6 animate-in fade-in zoom-in-95">
          {/* Título de bienvenida */}
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Configura tu Perfil</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              ¿Cómo deseas usar Traigo?
            </h1>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              Selecciona tu tipo de cuenta para personalizar tu experiencia en la plataforma:
            </p>
          </div>

          {/* Mensaje de Error */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* ========================================================== */}
            {/* SELECCIÓN DE ROL EN 3 TARJETAS VISUALES GRANDES             */}
            {/* ========================================================== */}
            <div className="space-y-2.5">
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400">
                Selecciona tu Rol:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Cliente */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("cliente");
                    setError(null);
                  }}
                  className={`tap p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    selectedRole === "cliente"
                      ? "bg-emerald-950/40 border-2 border-emerald-500 text-white shadow-lg shadow-emerald-950/40"
                      : "bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      {selectedRole === "cliente" && (
                        <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <h3 className="text-sm font-black leading-tight text-white">Cliente</h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Pide motocarros, comida a domicilio y mandados.
                    </p>
                  </div>
                  <span className="mt-3 inline-block px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 text-[9px] font-black uppercase tracking-wider w-fit">
                    Viajes & Comida
                  </span>
                </button>

                {/* 2. Conductor de Motocarro */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("conductor_motocarro");
                    setError(null);
                  }}
                  className={`tap p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    selectedRole === "conductor_motocarro"
                      ? "bg-amber-950/40 border-2 border-amber-500 text-white shadow-lg shadow-amber-950/40"
                      : "bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                        <CarFront className="w-5 h-5" />
                      </div>
                      {selectedRole === "conductor_motocarro" && (
                        <div className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <h3 className="text-sm font-black leading-tight text-white">Conductor</h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Realiza carreras y transporta pasajeros en motocarro.
                    </p>
                  </div>
                  <span className="mt-3 inline-block px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 text-[9px] font-black uppercase tracking-wider w-fit">
                    Transporte Pasajeros
                  </span>
                </button>

                {/* 3. Domiciliario / Repartidor */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("repartidor");
                    setError(null);
                  }}
                  className={`tap p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    selectedRole === "repartidor"
                      ? "bg-blue-950/40 border-2 border-blue-500 text-white shadow-lg shadow-blue-950/40"
                      : "bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                        <Bike className="w-5 h-5" />
                      </div>
                      {selectedRole === "repartidor" && (
                        <div className="w-5 h-5 rounded-full bg-blue-400 text-slate-950 flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <h3 className="text-sm font-black leading-tight text-white">Domiciliario</h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Entrega pedidos de comida y paquetes en moto o bicicleta.
                    </p>
                  </div>
                  <span className="mt-3 inline-block px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase tracking-wider w-fit">
                    Entregas Locales
                  </span>
                </button>
              </div>
            </div>

            {/* ========================================================== */}
            {/* DATOS BÁSICOS (NOMBRE, TELÉFONO, CÉDULA)                   */}
            {/* ========================================================== */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {/* Nombre Completo */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Nombre Completo
                </label>
                <div className="relative flex items-center bg-slate-800/80 border border-slate-700 rounded-2xl px-3.5 py-2.5 focus-within:border-emerald-500 transition-colors">
                  <User className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ej: Carlos Mendoza"
                    className="w-full bg-transparent font-bold text-xs text-white outline-none placeholder:text-slate-500"
                  />
                </div>
              </div>

              {/* Teléfono WhatsApp */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Teléfono (WhatsApp)
                </label>
                <div className={`relative flex items-center bg-slate-800/80 border rounded-2xl px-3.5 py-2.5 transition-colors ${
                  phoneWarning ? "border-amber-400 bg-amber-950/20" : "border-slate-700 focus-within:border-emerald-500"
                }`}>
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
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                {phoneWarning && (
                  <p className="text-[10px] font-bold text-amber-400 mt-1 pl-1">
                    {phoneWarning}
                  </p>
                )}
              </div>

              {/* Número de Cédula o Documento de Identidad */}
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Número de Cédula o Documento de Identidad
                </label>
                <div className="relative flex items-center bg-slate-800/80 border border-slate-700 rounded-2xl px-3.5 py-2.5 focus-within:border-emerald-500 transition-colors">
                  <CreditCard className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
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
                  Requerido por seguridad y validación de usuarios en Traigo.
                </p>
              </div>
            </div>

            {/* ========================================================== */}
            {/* CAMPOS ESPECÍFICOS PARA CONDUCTOR DE MOTOCARRO             */}
            {/* ========================================================== */}
            {selectedRole === "conductor_motocarro" && (
              <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-3 animate-in fade-in">
                <div className="flex items-center gap-2 text-amber-400">
                  <CarFront className="w-4 h-4" />
                  <h4 className="text-xs font-black uppercase tracking-wider">
                    Datos del Vehículo de Transporte
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Placa del Vehículo
                    </label>
                    <input
                      type="text"
                      required
                      value={vehiclePlate}
                      onChange={(e) => handlePlateChange(e.target.value)}
                      placeholder="Ej: UER-482"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white uppercase outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Tipo de Transporte
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                    >
                      <option value="motocarro">Motocarro (Torito / Bajaj)</option>
                      <option value="moto">Mototaxi (2 Ruedas)</option>
                      <option value="carro">Carro Particular / Taxi</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================== */}
            {/* CAMPOS ESPECÍFICOS PARA REPARTIDOR / DOMICILIARIO          */}
            {/* ========================================================== */}
            {selectedRole === "repartidor" && (
              <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/30 space-y-3 animate-in fade-in">
                <div className="flex items-center gap-2 text-blue-400">
                  <Bike className="w-4 h-4" />
                  <h4 className="text-xs font-black uppercase tracking-wider">
                    Datos del Repartidor
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Medio de Entrega
                    </label>
                    <select
                      value={vehicleType === "carro" ? "moto" : vehicleType}
                      onChange={(e) => setVehicleType(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-700 focus:border-blue-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                    >
                      <option value="moto">Motocicleta</option>
                      <option value="bicicleta">Bicicleta</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Código de Gremio (Opcional)
                    </label>
                    <input
                      type="text"
                      value={guildCode}
                      onChange={(e) => setGuildCode(e.target.value.toUpperCase())}
                      placeholder="Ej: GREMIO-SINCELEJO"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-blue-400 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white uppercase outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Check de Términos y Condiciones */}
            <div className="pt-1">
              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-800/60 border border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    setError(null);
                  }}
                  className="mt-0.5 w-4 h-4 rounded text-emerald-500 focus:ring-emerald-400 border-slate-600 bg-slate-900 cursor-pointer"
                />
                <span className="text-[11px] text-slate-300 leading-snug">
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
            {/* BOTÓN FINAL DE GUARDAR Y COMENZAR                          */}
            {/* ========================================================== */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || !!phoneWarning}
                className={`tap w-full h-13 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
                  selectedRole === "cliente"
                    ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-900/30"
                    : selectedRole === "conductor_motocarro"
                    ? "bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-900/30"
                    : "bg-blue-500 hover:bg-blue-400 text-white shadow-blue-900/30"
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Guardando tu selección...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {selectedRole === "cliente"
                        ? "Comenzar como Cliente"
                        : selectedRole === "conductor_motocarro"
                        ? "Comenzar como Conductor de Motocarro"
                        : "Comenzar como Domiciliario"}
                    </span>
                    <ArrowRight className="w-4 h-4 stroke-[3]" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-[11px] text-slate-500 font-medium py-2">
        <span>Creado por <strong className="text-slate-400">Leapcol</strong> · © 2026 Todos los derechos reservados</span>
      </footer>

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
