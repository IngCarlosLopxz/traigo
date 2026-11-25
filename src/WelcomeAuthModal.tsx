"use client";

import React, { useState } from "react";
import { 
  Phone, 
  User, 
  CarFront, 
  Bike, 
  ArrowRight, 
  AlertCircle, 
  Sparkles
} from "lucide-react";
import { 
  registerUser, 
  findUserByPhone, 
  setCurrentSession, 
  validateGuildCode, 
  type UserRole, 
  type UserAccount,
  PREDEFINED_GUILDS 
} from "./db";

interface WelcomeAuthProps {
  onSuccess: (user: UserAccount) => void;
}

export const WelcomeAuthModal: React.FC<WelcomeAuthProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<"register" | "login">("register");
  
  // Campos
  const [role, setRole] = useState<UserRole>("client");
  const [phone, setPhone] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  
  // Campos conductor / repartidor
  const [vehicleType, setVehicleType] = useState<"moto" | "carro" | "bicicleta">("moto");
  const [plate, setPlate] = useState<string>("");
  const [hasGuild, setHasGuild] = useState<boolean>(false);
  const [guildCode, setGuildCode] = useState<string>("");

  // Estados de validación
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Validación de teléfono en tiempo real
  const handlePhoneChange = async (val: string) => {
    // Solo números
    const clean = val.replace(/\D/g, "").slice(0, 10);
    setPhone(clean);
    setErrorMsg(null);

    if (clean.length === 10) {
      if (mode === "register") {
        const exists = await findUserByPhone(clean);
        if (exists) {
          setPhoneError("¡Este número de teléfono ya está registrado!");
        } else {
          setPhoneError(null);
        }
      } else {
        setPhoneError(null);
      }
    } else if (clean.length > 0 && clean.length < 10) {
      setPhoneError("El número debe tener 10 dígitos (ej. 3123456789)");
    } else {
      setPhoneError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanPhone = phone.replace(/\D/g, "");

    // Validaciones base
    if (cleanPhone.length !== 10) {
      setErrorMsg("Ingresa un número de celular válido de 10 dígitos.");
      return;
    }

    if (mode === "login") {
      setIsSubmitting(true);
      try {
        const user = await findUserByPhone(cleanPhone);
        if (!user) {
          setErrorMsg("Número no encontrado. Por favor regístrate primero.");
          setIsSubmitting(false);
          return;
        }
        setCurrentSession(user);
        onSuccess(user);
      } catch (err: any) {
        setErrorMsg(err.message || "Error al iniciar sesión");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Modo Registro
    if (!fullName.trim() || fullName.trim().length < 3) {
      setErrorMsg("Ingresa tu nombre y apellido completo.");
      return;
    }

    // Validación Conductor / Repartidor
    if (role === "driver" || (role === "courier" && vehicleType !== "bicicleta")) {
      const cleanPlate = plate.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (cleanPlate.length < 5 || cleanPlate.length > 7) {
        setErrorMsg("Ingresa una placa válida (ej. UER482 o ABC12D).");
        return;
      }
    }

    // Validación de Gremio
    if (hasGuild && (role === "courier" || role === "driver")) {
      if (!guildCode.trim()) {
        setErrorMsg("Ingresa el código del gremio o desmarca la casilla si no perteneces a uno.");
        return;
      }
      const val = validateGuildCode(guildCode);
      if (!val.valid) {
        setErrorMsg(`El código de gremio '${guildCode}' no es válido o no está activo.`);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const created = await registerUser({
        phone: cleanPhone,
        fullName: fullName.trim(),
        role,
        guildCode: hasGuild ? guildCode.trim().toUpperCase() : undefined,
        vehicle: (role === "driver" || role === "courier") ? {
          plate: plate.trim().toUpperCase(),
          vehicleType: role === "driver" ? "carro" : vehicleType
        } : undefined
      });

      onSuccess(created);
    } catch (err: any) {
      setErrorMsg(err.message || "Error al completar el registro");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      {/* Contenedor adaptado a pantalla completa en teléfonos móviles y tarjeta elegante en desktop */}
      <div className="w-full max-w-md sm:max-w-lg min-h-[95vh] sm:min-h-0 bg-slate-900 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Cabecera con Logo y Bienvenida */}
        <div className="p-6 pb-4 bg-gradient-to-b from-slate-900 to-slate-900 text-center flex flex-col items-center">
          <div className="relative mb-3">
            <img 
              src="/favicooscuro.png" 
              alt="Traigo App" 
              className="h-16 w-16 rounded-3xl object-cover shadow-soft ring-4 ring-slate-900"
            />
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm ring-2 ring-slate-900">
              <Sparkles className="h-3 w-3" />
            </span>
          </div>
          
          <h2 className="text-2xl font-black text-white tracking-tight">
            {mode === "register" ? "¡Te damos la bienvenida!" : "Bienvenido de nuevo"}
          </h2>
          <p className="text-xs font-semibold text-slate-400 mt-1 max-w-[280px]">
            {mode === "register" 
              ? "Crea tu cuenta para comenzar a pedir viajes, domicilios o generar ingresos." 
              : "Ingresa tu número registrado para acceder a tu cuenta."}
          </p>

          {/* Selector de Modo: Registro vs Login */}
          <div className="mt-4 flex w-full bg-slate-800 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => { setMode("register"); setErrorMsg(null); }}
              className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${
                mode === "register" ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-slate-100"
              }`}
            >
              Nuevo Usuario
            </button>
            <button
              type="button"
              onClick={() => { setMode("login"); setErrorMsg(null); }}
              className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${
                mode === "login" ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-slate-100"
              }`}
            >
              Ya tengo cuenta
            </button>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex-1 p-6 pt-2 flex flex-col space-y-4 justify-between">
          <div className="space-y-4">
            
            {/* Si es registro, elegir Rol */}
            {mode === "register" && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                  ¿Cómo usarás Traigo?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "client", label: "Pasajero / Cliente", icon: User },
                    { id: "driver", label: "Conductor", icon: CarFront },
                    { id: "courier", label: "Repartidor", icon: Bike }
                  ].map((item) => {
                    const active = role === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setRole(item.id as UserRole);
                          setErrorMsg(null);
                        }}
                        className={`p-3 rounded-2xl flex flex-col items-center text-center gap-1.5 transition-all border ${
                          active 
                            ? "bg-emerald-500 text-slate-950 border-emerald-500 shadow-soft" 
                            : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800"
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${active ? "text-brand-400" : "text-slate-400"}`} />
                        <span className="text-[11px] font-bold leading-tight">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Campo Teléfono con Prefijo +57 */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider flex justify-between">
                <span>Número de Celular</span>
                <span className="text-slate-400 font-medium">10 dígitos</span>
              </label>
              <div className={`flex items-center bg-slate-950 border rounded-2xl px-3.5 py-3 transition-colors ${
                phoneError ? "border-rose-400 bg-rose-500/15" : "border-slate-800 focus-within:border-emerald-500 focus-within:bg-slate-900"
              }`}>
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-400 pr-2.5 border-r border-slate-800">
                  <span>🇨🇴</span>
                  <span>+57</span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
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
                  placeholder="312 345 6789"
                  className="w-full pl-3 bg-transparent font-bold text-sm text-white outline-none placeholder:text-slate-500"
                  required
                />
                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              </div>
              {phoneError && (
                <p className="text-[11px] font-bold text-rose-500 flex items-center gap-1 mt-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{phoneError}</span>
                </p>
              )}
            </div>

            {/* Campos adicionales para REGISTRO */}
            {mode === "register" && (
              <>
                {/* Nombre y Apellido */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                    Nombre Completo
                  </label>
                  <div className="flex items-center bg-slate-950 border border-slate-800 rounded-2xl px-3.5 py-3 focus-within:border-emerald-500 focus-within:bg-slate-900 transition-colors">
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. Carlos López"
                      className="w-full bg-transparent font-bold text-sm text-white outline-none placeholder:text-slate-500"
                      required
                    />
                    <User className="h-4 w-4 text-slate-400 shrink-0" />
                  </div>
                </div>

                {/* Si es CONDUCTOR: Placa de vehículo */}
                {role === "driver" && (
                  <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-3xl space-y-3">
                    <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-xs">
                      <CarFront className="h-4 w-4 text-emerald-400" />
                      <span>Datos del Vehículo (Automóvil)</span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400">Placa del Carro</label>
                      <input
                        type="text"
                        value={plate}
                        onChange={(e) => setPlate(e.target.value.toUpperCase())}
                        placeholder="Ej. UER 482"
                        maxLength={7}
                        className="w-full bg-slate-900 border border-emerald-500/30 font-black text-sm text-white uppercase tracking-widest px-3.5 py-2.5 rounded-xl outline-none placeholder:text-slate-500"
                        required
                      />
                    </div>
                  </div>
                )}

                {/* Si es REPARTIDOR: Tipo de vehículo + Placa si aplica */}
                {role === "courier" && (
                  <div className="p-4 bg-amber-500/15 border border-amber-500/30 rounded-3xl space-y-3">
                    <div className="flex items-center gap-2 text-amber-300 font-extrabold text-xs">
                      <Bike className="h-4 w-4 text-amber-400" />
                      <span>Tipo de Transporte para Entregas</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "moto", label: "Moto" },
                        { id: "bicicleta", label: "Bici" },
                        { id: "carro", label: "Carro" }
                      ].map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVehicleType(v.id as any)}
                          className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                            vehicleType === v.id
                              ? "bg-emerald-500 text-slate-950 border-emerald-500"
                              : "bg-slate-900 text-slate-200 border-slate-800"
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    {vehicleType !== "bicicleta" && (
                      <div className="space-y-1 pt-1">
                        <label className="text-[10px] font-black uppercase text-slate-400">Placa</label>
                        <input
                          type="text"
                          value={plate}
                          onChange={(e) => setPlate(e.target.value.toUpperCase())}
                          placeholder={vehicleType === "moto" ? "Ej. ABC 12D" : "Ej. XYZ 987"}
                          maxLength={7}
                          className="w-full bg-slate-900 border border-amber-500/30 font-black text-sm text-white uppercase tracking-widest px-3.5 py-2.5 rounded-xl outline-none placeholder:text-slate-500"
                          required
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Pertenencia a un Gremio (para repartidores y conductores) */}
                {(role === "courier" || role === "driver") && (
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-3xl space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasGuild}
                        onChange={(e) => setHasGuild(e.target.checked)}
                        className="h-5 w-5 rounded-lg text-brand-600 focus:ring-brand-500 accent-brand-500 cursor-pointer"
                      />
                      <div className="flex-1">
                        <p className="text-xs font-extrabold text-white">¿Perteneces a un gremio o sindicato?</p>
                        <p className="text-[10px] text-slate-400">Accede a tarifas y beneficios grupales</p>
                      </div>
                    </label>

                    {hasGuild && (
                      <div className="space-y-1.5 pt-1">
                        <label className="text-[10px] font-black uppercase text-slate-400">
                          Código de verificación del gremio
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={guildCode}
                            onChange={(e) => setGuildCode(e.target.value.toUpperCase())}
                            placeholder="Ej. GREMIO-BOGOTA"
                            className="w-full bg-slate-900 border border-slate-800 font-mono font-bold text-xs text-white px-3.5 py-2.5 rounded-xl outline-none focus:border-emerald-500 uppercase"
                            required={hasGuild}
                          />
                        </div>

                        {/* Sugerencias de gremios válidos */}
                        <div className="pt-1">
                          <span className="text-[10px] text-slate-400 font-medium">Gremios activos en el sistema: </span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {PREDEFINED_GUILDS.map((g) => (
                              <button
                                key={g.code}
                                type="button"
                                onClick={() => setGuildCode(g.code)}
                                className="text-[10px] font-mono font-bold bg-slate-900 border border-slate-800 hover:border-brand-500 text-slate-200 px-2 py-0.5 rounded-lg"
                              >
                                {g.code}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Mensaje de Error General */}
            {errorMsg && (
              <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-2xl flex items-center gap-2 text-rose-300 text-xs font-bold animate-in fade-in">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Botón de Envío */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting || !!phoneError}
              className="tap w-full h-14 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-sm rounded-2xl shadow-float flex items-center justify-center gap-2 transition-all"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Procesando datos…</span>
                </div>
              ) : (
                <>
                  <span>{mode === "register" ? "Crear cuenta y comenzar" : "Entrar a mi cuenta"}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="text-center text-[10px] text-slate-400 font-medium mt-3">
              Tus datos están protegidos y validados localmente en Traigo DB.
            </p>
          </div>
        </form>

      </div>
    </div>
  );
};
