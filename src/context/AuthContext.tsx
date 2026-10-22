import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { ShieldAlert } from "lucide-react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import type { Profile, UserRole } from "../types/database.types";

interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (data: SignUpData) => Promise<{ error: string | null }>;
  validateRegistration: (email: string, phone: string) => Promise<{ isValid: boolean; error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInWithApple: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: {
    full_name?: string;
    phone?: string;
    avatar_url?: string;
    role?: UserRole;
    vehicle_plate?: string;
    vehicle_type?: "motocarro" | "moto" | "bicicleta" | "carro";
    guild_code?: string;
    vehicle_model?: string;
    vehicle_color?: string;
    vehicle_photo_url?: string;
    license_doc_url?: string;
    soat_doc_url?: string;
    driver_rating?: number;
    total_rides_count?: number;
    is_available?: boolean;
    current_lat?: number;
    current_lng?: number;
  }) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  role: null,
  isLoading: true,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  validateRegistration: async () => ({ isValid: true, error: null }),
  signInWithGoogle: async () => ({ error: null }),
  signInWithApple: async () => ({ error: null }),
  signOut: async () => {},
  refreshProfile: async () => {},
  updateProfile: async () => ({ error: null }),
});


const generateSessionId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "sess_" + Date.now() + "_" + Math.random().toString(36).substring(2, 15);
};

const getDeviceInfo = (): string => {
  if (typeof navigator === "undefined") return "Dispositivo";
  const ua = navigator.userAgent || "";
  let os = "Dispositivo";
  if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Windows/i.test(ua)) os = "Windows PC";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "Mac";
  else if (/Linux/i.test(ua)) os = "Linux";

  let client = "Navegador Web";
  if ((window as any)?.Capacitor?.isNativePlatform?.()) {
    client = "App Móvil";
  } else if (/Chrome/i.test(ua) && !/Edg/i.test(ua)) {
    client = "Google Chrome";
  } else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) {
    client = "Safari";
  } else if (/Firefox/i.test(ua)) {
    client = "Firefox";
  } else if (/Edg/i.test(ua)) {
    client = "Microsoft Edge";
  }

  return `${os} · ${client}`;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [concurrentSessionAlert, setConcurrentSessionAlert] = useState<{
    open: boolean;
    otherDevice?: string;
  } | null>(null);

  // Identificador de sesión exclusivo en memoria de esta instancia
  const currentSessionIdRef = useRef<string>("");
  // Bandera de guardia para evitar auto-invalidación del dispositivo que acaba de iniciar sesión
  const isLoggingInRef = useRef<boolean>(false);

  const getMySessionId = (): string => {
    if (currentSessionIdRef.current) return currentSessionIdRef.current;
    try {
      const tabSession = sessionStorage.getItem("traigo_tab_session_id");
      if (tabSession) {
        currentSessionIdRef.current = tabSession;
        return tabSession;
      }
    } catch {}
    const localSession = localStorage.getItem("traigo_device_session_id") || "";
    if (localSession) {
      currentSessionIdRef.current = localSession;
    }
    return localSession;
  };

  const setMySessionId = (newId: string) => {
    currentSessionIdRef.current = newId;
    try {
      localStorage.setItem("traigo_device_session_id", newId);
    } catch {}
    try {
      sessionStorage.setItem("traigo_tab_session_id", newId);
    } catch {}
  };

  const handleConcurrentSession = async (otherDeviceInfo?: string) => {
    if (isLoggingInRef.current) return;

    setConcurrentSessionAlert({
      open: true,
      otherDevice: otherDeviceInfo || "Otro dispositivo",
    });

    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {}

    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("dark");
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) metaThemeColor.setAttribute("content", "#ffffff");
      try {
        localStorage.removeItem("traigo_theme");
        localStorage.removeItem("traigo_theme_manual");
      } catch {}
    }

    currentSessionIdRef.current = "";
    try {
      sessionStorage.removeItem("traigo_tab_session_id");
    } catch {}

    setUser(null);
    setSession(null);
    setProfile(null);

    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("traigo_profile_") || k.startsWith("traigo_role_selected_")) {
          localStorage.removeItem(k);
        }
      });
    } catch {}
  };

  const fetchProfile = async (userId: string, userMeta?: any) => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      let localSaved: any = null;
      try {
        const raw = localStorage.getItem(`traigo_profile_${userId}`);
        if (raw) localSaved = JSON.parse(raw);
      } catch {}

      const isKnownAdmin =
        user?.email?.toLowerCase() === "admin@traigo.app" ||
        userMeta?.email?.toLowerCase() === "admin@traigo.app" ||
        userMeta?.role === "administrador";

      if (data) {
        // Control de Sesión Concurrente: Solo un dispositivo activo permitido
        if (!isLoggingInRef.current) {
          const mySession = getMySessionId();
          if (data.active_session_id) {
            if (mySession && data.active_session_id !== mySession) {
              console.warn("Sesión previa obsoleta: Se detectó otro inicio de sesión activo.");
              handleConcurrentSession(data.last_device_info);
              return;
            } else if (!mySession) {
              setMySessionId(data.active_session_id);
            }
          } else {
            const sid = mySession || generateSessionId();
            setMySessionId(sid);
            await supabase.rpc("register_active_session", {
              p_user_id: userId,
              p_session_id: sid,
              p_device_info: getDeviceInfo(),
            });
          }
        }

        const resolvedRole: UserRole =
          isKnownAdmin || data.role === "administrador"
            ? "administrador"
            : (data.role as UserRole) || "cliente";

        setProfile({
          ...(data as Profile),
          role: resolvedRole,
          avatar_url: data.avatar_url || userMeta?.avatar_url || localSaved?.avatar_url || "",
          full_name: data.full_name || localSaved?.full_name || userMeta?.full_name || (isKnownAdmin ? "Administrador Traigo" : "Usuario"),
          phone: data.phone || localSaved?.phone || userMeta?.phone || (isKnownAdmin ? "+573001234567" : ""),
        });
      } else if (userMeta || localSaved || isKnownAdmin) {
        // Fallback mientras se sincroniza el trigger
        setProfile({
          id: userId,
          full_name: localSaved?.full_name || userMeta?.full_name || (isKnownAdmin ? "Administrador Traigo" : "Usuario"),
          phone: localSaved?.phone || userMeta?.phone || (isKnownAdmin ? "+573001234567" : ""),
          role: isKnownAdmin ? "administrador" : (localSaved?.role as UserRole) || (userMeta?.role as UserRole) || "cliente",
          avatar_url: localSaved?.avatar_url || userMeta?.avatar_url || "",
          is_available: true,
        });
      }
    } catch (err) {
      console.error("Error al cargar perfil:", err);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id, user.user_metadata);
    }
  };

  useEffect(() => {
    // 1. Obtener sesión inicial sin demoras artificiales
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchProfile(currentUser.id, currentUser.user_metadata).finally(() => {
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    });

    // 2. Escuchar cambios de autenticación en tiempo real
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      setSession(newSession);
      const currentUser = newSession?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        if (event === "SIGNED_IN" && !isLoggingInRef.current) {
          let mySession = getMySessionId();
          if (!mySession) {
            mySession = generateSessionId();
            setMySessionId(mySession);
          }
          try {
            await supabase.rpc("register_active_session", {
              p_user_id: currentUser.id,
              p_session_id: mySession,
              p_device_info: getDeviceInfo(),
            });
          } catch (e) {
            console.warn("Aviso al registrar sesión activa en onAuthStateChange:", e);
          }
        }
        await fetchProfile(currentUser.id, currentUser.user_metadata);
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 3. Listener en Tiempo Real y Comprobación Periódica de Sesión Única (Auditoría Anti-Concurrencia)
  useEffect(() => {
    if (!user) return;

    // A. Canal Realtime para invalidación instantánea (evento UPDATE en tabla profiles)
    const channel = supabase
      .channel(`profile-concurrency-watch-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload: any) => {
          if (isLoggingInRef.current) return;

          const newSessionId = payload.new?.active_session_id;
          const mySessionId = getMySessionId();

          // Solo si la sesión activa de Supabase cambió a otro token diferente de esta instancia
          if (newSessionId && mySessionId && newSessionId !== mySessionId) {
            console.warn("Detección en tiempo real: Se inició sesión en otro dispositivo.");
            handleConcurrentSession(payload.new?.last_device_info);
          }
        }
      )
      .subscribe();

    // B. Verificación activa (ante cambio de visibilidad, foco o intervalo de seguridad)
    const verifySession = async () => {
      if (isLoggingInRef.current) return;
      try {
        const mySessionId = getMySessionId();
        if (!mySessionId || !user) return;

        const { data } = await supabase
          .from("profiles")
          .select("active_session_id, last_device_info")
          .eq("id", user.id)
          .maybeSingle();

        if (data?.active_session_id && data.active_session_id !== mySessionId) {
          console.warn("Auditoría de seguridad: Sesión activa no coincide con este equipo.");
          handleConcurrentSession(data.last_device_info);
        }
      } catch (err) {
        console.warn("Aviso en verificación periódica de sesión:", err);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifySession();
      }
    };
    const onWindowFocus = () => {
      verifySession();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onWindowFocus);
    const intervalId = setInterval(verifySession, 12000);

    return () => {
      channel.unsubscribe();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onWindowFocus);
      clearInterval(intervalId);
    };
  }, [user?.id]);


  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    const cleanEmail = email.trim().toLowerCase();

    // Proteger a esta instancia que se está autenticando
    isLoggingInRef.current = true;
    const newDeviceSession = generateSessionId();
    setMySessionId(newDeviceSession);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        isLoggingInRef.current = false;
        try {
          const { data: userExists } = await supabase.rpc("check_user_exists", {
            target_email: cleanEmail,
          });

          if (userExists === false) {
            return { error: "Usuario no existe" };
          } else {
            return { error: "Credenciales incorrectas" };
          }
        } catch {
          return { error: "Credenciales incorrectas" };
        }
      }

      if (data.user) {
        try {
          await supabase.rpc("register_active_session", {
            p_user_id: data.user.id,
            p_session_id: newDeviceSession,
            p_device_info: getDeviceInfo(),
          });
        } catch (e) {
          console.warn("Aviso al registrar sesión activa en signIn:", e);
        }
        await fetchProfile(data.user.id, data.user.user_metadata);
      }
      setTimeout(() => { isLoggingInRef.current = false; }, 1500);
      return { error: null };
    } catch (err: any) {
      isLoggingInRef.current = false;
      return { error: err.message || "Error al iniciar sesión" };
    } finally {
      setTimeout(() => {
        isLoggingInRef.current = false;
      }, 1500);
    }
  };

  const validateRegistration = async (
    email: string,
    phone: string
  ): Promise<{ isValid: boolean; error: string | null }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanEmail || !cleanPhone) {
      return { isValid: false, error: "Por favor completa el correo y teléfono de contacto." };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return { isValid: false, error: "Por favor ingresa un correo electrónico válido." };
    }

    const phoneDigits = cleanPhone.replace(/\D/g, "");
    if (phoneDigits.length < 7) {
      return { isValid: false, error: "Por favor ingresa un número de teléfono válido (mínimo 7 dígitos)." };
    }

    try {
      const { data, error } = await supabase.rpc("check_registration_credentials", {
        target_email: cleanEmail,
        target_phone: cleanPhone,
      });

      if (error) {
        console.warn("Aviso al validar credenciales en Supabase:", error);
        return { isValid: true, error: null };
      }

      if (data) {
        if (data.email_exists && data.phone_exists) {
          return {
            isValid: false,
            error: "El correo y el número de teléfono ya se encuentran registrados.",
          };
        }
        if (data.email_exists) {
          return {
            isValid: false,
            error: "El correo electrónico ya se encuentra registrado. Por favor inicia sesión.",
          };
        }
        if (data.phone_exists) {
          return {
            isValid: false,
            error: "El número de teléfono ya se encuentra registrado. Por favor usa otro o inicia sesión.",
          };
        }
      }

      return { isValid: true, error: null };
    } catch (err) {
      console.warn("Error en validación previa:", err);
      return { isValid: true, error: null };
    }
  };

  const signUp = async ({
    email,
    password,
    fullName,
    phone,
    role,
  }: SignUpData): Promise<{ error: string | null }> => {
    try {

      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();
      const cleanFullName = fullName.trim();

      // Validación de nombre: solo letras y espacios
      const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/;
      if (!nameRegex.test(cleanFullName) || cleanFullName.length < 3) {
        return {
          error: "El nombre solo debe contener letras y espacios, sin números ni caracteres especiales.",
        };
      }

      // Validación de correo electrónico
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(cleanEmail)) {
        return {
          error: "Por favor ingresa un correo electrónico válido (ejemplo: usuario@correo.com).",
        };
      }

      // 1. Validación de contraseña segura
      if (
        password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password)
      ) {
        return {
          error:
            "Para tu seguridad, la contraseña debe tener al menos 8 caracteres e incluir mayúsculas, minúsculas y números.",
        };
      }

      // 2. Registro directo en Supabase (evita bloqueos de límite de correos SMTP y errores 429)
      const { data, error } = await supabase.rpc("register_user_direct", {
        p_email: cleanEmail,
        p_password: password,
        p_full_name: cleanFullName,
        p_phone: cleanPhone,
        p_role: role || "cliente",
      });

      if (error) {
        console.warn("Aviso en register_user_direct RPC:", error);
        // Si hay algún problema con la RPC, fallback a validación previa
        const validation = await validateRegistration(cleanEmail, cleanPhone);
        if (!validation.isValid) {
          return { error: validation.error };
        }

        const { error: nativeError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanFullName,
              phone: cleanPhone,
              role,
            },
          },
        });

        if (nativeError) {
          const lower = (nativeError.message || "").toLowerCase();
          if (
            lower.includes("already registered") ||
            lower.includes("already exists") ||
            lower.includes("database error") ||
            lower.includes("duplicate") ||
            lower.includes("unique") ||
            lower.includes("violates")
          ) {
            return {
              error: "No se puede crear la cuenta: las credenciales o el teléfono ya existen en el sistema.",
            };
          }
          return { error: "No fue posible crear la cuenta. Por favor verifica tus datos." };
        }
      } else if (data) {
        if (!data.success) {
          return { error: data.error || "No fue posible crear la cuenta. Por favor verifica tus datos." };
        }
      }

      // 3. Iniciar sesión automáticamente de inmediato con la cuenta recién creada
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (authError) {
        console.warn("Aviso al auto-iniciar sesión:", authError.message);
        return { error: authError.message };
      }

      if (authData.user) {
        isLoggingInRef.current = true;
        const newDeviceSession = generateSessionId();
        setMySessionId(newDeviceSession);
        try {
          await supabase.rpc("register_active_session", {
            p_user_id: authData.user.id,
            p_session_id: newDeviceSession,
            p_device_info: getDeviceInfo(),
          });
        } catch (e) {
          console.warn("Aviso al registrar sesión activa en signUp:", e);
        }

        // Marcar que el usuario ya seleccionó su rol y completó sus datos
        try {
          localStorage.setItem(`traigo_role_selected_${authData.user.id}`, "true");
          localStorage.setItem(
            `traigo_profile_${authData.user.id}`,
            JSON.stringify({
              full_name: cleanFullName,
              phone: cleanPhone,
              role: role || "cliente",
            })
          );
        } catch {}

        setUser(authData.user);
        setSession(authData.session);
        await fetchProfile(authData.user.id, {
          full_name: cleanFullName,
          phone: cleanPhone,
          role: role || "cliente",
        });
      }

      return { error: null };
    } catch (err: any) {
      console.warn("Error en signUp:", err);
      return { error: "No fue posible crear la cuenta. Por favor verifica tus datos." };
    }
  };

  const signInWithGoogle = async (): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: "select_account",
            access_type: "offline",
          },
        },
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err: any) {
      return { error: err.message || "Error al conectar con Google" };
    }
  };

  const signInWithApple = async (): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "apple",
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err: any) {
      return { error: err.message || "Error al conectar con Apple" };
    }
  };


  const signOut = async () => {
    try {
      if (user) {
        await supabase.rpc("register_active_session", {
          p_user_id: user.id,
          p_session_id: null,
          p_device_info: null,
        });
      }
      await supabase.auth.signOut({ scope: "local" });
    } catch (e) {
      console.warn("Aviso al cerrar sesión:", e);
    }
    try {
      localStorage.removeItem("traigo_device_session_id");
    } catch {}
    // El Login SIEMPRE debe estar en modo blanco: forzar inmediatamente al cerrar sesión
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("dark");
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) metaThemeColor.setAttribute("content", "#ffffff");
      try {
        localStorage.removeItem("traigo_theme");
        localStorage.removeItem("traigo_theme_manual");
      } catch {}
    }
    setUser(null);
    setSession(null);
    setProfile(null);
    // Limpieza de caché local para evitar re-inicios automáticos
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("traigo_profile_") || k.startsWith("traigo_role_selected_")) {
          localStorage.removeItem(k);
        }
      });
    } catch {}
  };

  const updateProfile = async (updates: {
    full_name?: string;
    phone?: string;
    avatar_url?: string;
    role?: UserRole;
    vehicle_plate?: string;
    vehicle_type?: "motocarro" | "moto" | "bicicleta" | "carro";
    guild_code?: string;
    vehicle_model?: string;
    vehicle_color?: string;
    vehicle_photo_url?: string;
    license_doc_url?: string;
    soat_doc_url?: string;
    driver_rating?: number;
    total_rides_count?: number;
    is_available?: boolean;
    current_lat?: number;
    current_lng?: number;
  }): Promise<{ error: string | null }> => {
    try {
      if (!user) return { error: "No hay sesión activa" };

      // Actualizar en auth metadata de Supabase
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          ...(updates.full_name !== undefined ? { full_name: updates.full_name } : {}),
          ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
          ...(updates.avatar_url !== undefined ? { avatar_url: updates.avatar_url } : {}),
          ...(updates.role !== undefined ? { role: updates.role } : {}),
          ...(updates.vehicle_plate !== undefined ? { vehicle_plate: updates.vehicle_plate } : {}),
          ...(updates.vehicle_type !== undefined ? { vehicle_type: updates.vehicle_type } : {}),
          ...(updates.guild_code !== undefined ? { guild_code: updates.guild_code } : {}),
          ...(updates.vehicle_model !== undefined ? { vehicle_model: updates.vehicle_model } : {}),
          ...(updates.vehicle_color !== undefined ? { vehicle_color: updates.vehicle_color } : {}),
          ...(updates.vehicle_photo_url !== undefined ? { vehicle_photo_url: updates.vehicle_photo_url } : {}),
        },
      });
      if (authError) console.warn("Aviso auth updateUser:", authError.message);

      // Guardar también en localStorage para persistencia offline inmediata
      try {
        localStorage.setItem(`traigo_profile_${user.id}`, JSON.stringify({
          full_name: updates.full_name ?? profile?.full_name ?? "Usuario",
          phone: updates.phone ?? profile?.phone ?? "",
          role: updates.role ?? profile?.role ?? "cliente",
          avatar_url: updates.avatar_url ?? profile?.avatar_url ?? "",
          vehicle_plate: updates.vehicle_plate ?? profile?.vehicle_plate ?? "",
          vehicle_type: updates.vehicle_type ?? profile?.vehicle_type,
          guild_code: updates.guild_code ?? profile?.guild_code ?? "",
          vehicle_model: updates.vehicle_model ?? profile?.vehicle_model ?? "",
          vehicle_color: updates.vehicle_color ?? profile?.vehicle_color ?? "",
          vehicle_photo_url: updates.vehicle_photo_url ?? profile?.vehicle_photo_url ?? "",
          driver_rating: updates.driver_rating ?? profile?.driver_rating ?? 5.0,
          total_rides_count: updates.total_rides_count ?? profile?.total_rides_count ?? 0,
        }));
      } catch {}

      // Intentar upsert con todos los campos; si alguna columna aún no existe en Supabase, reintentar con campos base
      let dbError: any = null;
      try {
        const fullPayload: any = {
          id: user.id,
          full_name: updates.full_name ?? profile?.full_name ?? "Usuario",
          phone: updates.phone ?? profile?.phone ?? "",
          role: updates.role ?? profile?.role ?? "cliente",
          avatar_url: updates.avatar_url ?? profile?.avatar_url ?? "",
          vehicle_plate: updates.vehicle_plate ?? profile?.vehicle_plate ?? "",
          vehicle_type: updates.vehicle_type ?? profile?.vehicle_type,
          guild_code: updates.guild_code ?? profile?.guild_code ?? "",
          vehicle_model: updates.vehicle_model ?? profile?.vehicle_model,
          vehicle_color: updates.vehicle_color ?? profile?.vehicle_color,
          vehicle_photo_url: updates.vehicle_photo_url ?? profile?.vehicle_photo_url,
          license_doc_url: updates.license_doc_url ?? profile?.license_doc_url,
          soat_doc_url: updates.soat_doc_url ?? profile?.soat_doc_url,
          driver_rating: updates.driver_rating ?? profile?.driver_rating ?? 5.0,
          total_rides_count: updates.total_rides_count ?? profile?.total_rides_count ?? 0,
          is_available: updates.is_available ?? profile?.is_available ?? true,
          current_lat: updates.current_lat ?? profile?.current_lat,
          current_lng: updates.current_lng ?? profile?.current_lng,
          updated_at: new Date().toISOString(),
        };
        const res = await supabase.from("profiles").update(fullPayload).eq("id", user.id);
        dbError = res.error;
      } catch (e: any) {
        dbError = e;
      }

      // Si falla por columnas adicionales no migradas aún en Supabase, reintentar con campos estándar
      if (dbError) {
        console.warn("Aviso profiles upsert completo:", dbError.message, "- Reintentando con campos esenciales...");
        const basePayload: any = {
          id: user.id,
          full_name: updates.full_name ?? profile?.full_name ?? "Usuario",
          phone: updates.phone ?? profile?.phone ?? "",
          role: updates.role ?? profile?.role ?? "cliente",
          is_available: profile?.is_available ?? true,
          updated_at: new Date().toISOString(),
        };
        const resRetry = await supabase.from("profiles").update(basePayload).eq("id", user.id);
        if (resRetry.error) {
          console.warn("Aviso profiles upsert base:", resRetry.error.message);
        }
      }

      // Actualizar estado local inmediatamente
      setProfile((prev) => ({
        id: user.id,
        full_name: updates.full_name ?? prev?.full_name ?? "Usuario",
        phone: updates.phone ?? prev?.phone ?? "",
        role: updates.role ?? prev?.role ?? "cliente",
        avatar_url: updates.avatar_url ?? prev?.avatar_url ?? "",
        vehicle_plate: updates.vehicle_plate ?? prev?.vehicle_plate ?? "",
        vehicle_type: updates.vehicle_type ?? prev?.vehicle_type,
        guild_code: updates.guild_code ?? prev?.guild_code ?? "",
        is_available: prev?.is_available ?? true,
        updated_at: new Date().toISOString(),
      }));

      return { error: null };
    } catch (err: any) {
      return { error: err.message || "Error al actualizar perfil" };
    }
  };

  const isAdmin =
    user?.email?.toLowerCase() === "admin@traigo.app" ||
    profile?.role === "administrador" ||
    user?.user_metadata?.role === "administrador";

  const currentRole: UserRole | null = isAdmin
    ? "administrador"
    : profile?.role || (user?.user_metadata?.role as UserRole) || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role: currentRole,
        isLoading,
        signIn,
        signUp,
        validateRegistration,
        signInWithGoogle,
        signInWithApple,
        signOut,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}

      {/* MODAL DE SEGURIDAD: SESIÓN INICIADA EN OTRO DISPOSITIVO */}
      {concurrentSessionAlert?.open && (
        <div className="fixed inset-0 z-[999999] bg-slate-950/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-sm bg-white rounded-t-[32px] sm:rounded-3xl p-6 sm:p-7 text-center space-y-4 shadow-2xl border border-slate-100">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-2" />
            <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
              <ShieldAlert className="w-8 h-8 stroke-[2.2]" />
            </div>
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700">
                Aviso de Seguridad
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                Sesión iniciada en otro dispositivo
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Se registró un nuevo inicio de sesión en tu cuenta
                {concurrentSessionAlert.otherDevice && (
                  <span className="font-bold text-slate-800 block mt-1">
                    ({concurrentSessionAlert.otherDevice})
                  </span>
                )}
                . Por tu seguridad y la de tus datos, solo se permite un dispositivo activo a la vez y tu sesión en este dispositivo ha sido cerrada automáticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConcurrentSessionAlert(null)}
              className="w-full py-3.5 bg-slate-900 hover:bg-black text-white font-black text-xs rounded-2xl shadow-lg transition-colors cursor-pointer"
            >
              Entendido / Iniciar Sesión
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  }
  return context;
};
