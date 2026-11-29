import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { Smartphone } from "lucide-react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { SocialLogin } from "@capgo/capacitor-social-login";
import { supabase } from "../lib/supabase";
import { APP_BASE_URL, baseUrl } from "../lib/appConfig";
import {
  CURRENT_TERMS_VERSION,
  validateFullName,
  validateColombianPhone,
  validateColombianId,
  validateEmail,
  extractColombianPhoneDigits,
  extractColombianIdDigits,
  getInitialVerificationStatus,
  type DriverVerificationStatus,
} from "../lib/authValidation";
import type { Profile, UserRole } from "../types/database.types";
import { applyAppTheme } from "../lib/theme";
import { setNativeOAuthActive } from "../hooks/useAppPermissions";

interface NativeGoogleAuthPlugin {
  closeCustomTab(): Promise<{ closed: boolean }>;
}

const NativeGoogleAuth = registerPlugin<NativeGoogleAuthPlugin>("NativeGoogleAuth");

const SESSION_TOKEN_KEY = "traigo_active_session_token";
const GOOGLE_WEB_CLIENT_ID = "535055951488-qef0uhmbc1p4oqbfsq2liatrchuagg83.apps.googleusercontent.com";
const OAUTH_BRIDGE_CHANNEL = "traigo_android_oauth_bridge";

export const KNOWN_ADMIN_EMAILS = [
  "admin@traigo.app",
];

function extractTokensFromUrl(urlStr: string): { access_token: string; refresh_token: string } | null {
  try {
    const hashIndex = urlStr.indexOf("#");
    const queryIndex = urlStr.indexOf("?");
    const rawParams =
      hashIndex !== -1
        ? urlStr.substring(hashIndex + 1)
        : queryIndex !== -1
          ? urlStr.substring(queryIndex + 1)
          : "";
    if (!rawParams) return null;
    const params = new URLSearchParams(rawParams);
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (access_token && refresh_token) {
      return { access_token, refresh_token };
    }
  } catch {}
  return null;
}

let isSocialLoginInit = false;
async function initializeSocialLogin() {
  if (isSocialLoginInit) return;
  try {
    await SocialLogin.initialize({
      google: {
        webClientId: GOOGLE_WEB_CLIENT_ID,
        mode: "online",
      },
    });
    isSocialLoginInit = true;
  } catch (err) {
    console.warn("[SocialLogin] Initialization warning:", err);
  }
}

const generateSessionToken = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  role: UserRole;
  idNumber?: string;
  termsAcceptedAt?: string;
  termsVersion?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (data: SignUpData) => Promise<{ error: string | null }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  validateRegistration: (
    email: string,
    phone: string,
    idNumber?: string
  ) => Promise<{ isValid: boolean; error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInWithApple: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: {
    full_name?: string;
    phone?: string;
    id_number?: string;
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
    terms_accepted_at?: string;
    terms_version?: string;
    verification_status?: DriverVerificationStatus | null;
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
  resetPassword: async () => ({ error: null }),
  validateRegistration: async () => ({ isValid: true, error: null }),
  signInWithGoogle: async () => ({ error: null }),
  signInWithApple: async () => ({ error: null }),
  signOut: async () => {},
  refreshProfile: async () => {},
  updateProfile: async () => ({ error: null }),
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showSessionKickedModal, setShowSessionKickedModal] = useState<boolean>(false);

  const currentSessionTokenRef = useRef<string | null>(
    typeof window !== "undefined" ? localStorage.getItem(SESSION_TOKEN_KEY) : null
  );
  const isKickedRef = useRef<boolean>(false);
  const isEstablishingSessionRef = useRef<boolean>(false);
  const sessionGuardChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lastSessionCheckRef = useRef<number>(0);

  const removeSessionGuardChannel = () => {
    if (sessionGuardChannelRef.current) {
      const ch = sessionGuardChannelRef.current;
      sessionGuardChannelRef.current = null;
      try {
        supabase.removeChannel(ch);
      } catch {}
    }
  };

  const establishSingleSession = async (userId: string): Promise<string> => {
    const newSessionToken = generateSessionToken();
    try {
      localStorage.setItem(SESSION_TOKEN_KEY, newSessionToken);
    } catch {}
    currentSessionTokenRef.current = newSessionToken;
    isKickedRef.current = false;
    setShowSessionKickedModal(false);
    lastSessionCheckRef.current = Date.now();

    // 1. Única fuente de escritura para active_session_id en profiles
    const { error: dbErr } = await supabase
      .from("profiles")
      .update({ active_session_id: newSessionToken })
      .eq("id", userId);

    if (dbErr) {
      console.warn("[Auth] Aviso actualizando active_session_id:", dbErr.message);
    }

    // 2. Emitir Realtime Broadcast `session_replaced` para expulsar al instante a otro dispositivo
    const guardTopic = `session_guard:${userId}`;
    const existingChannel = sessionGuardChannelRef.current;

    if (existingChannel && existingChannel.topic === `realtime:${guardTopic}`) {
      try {
        await existingChannel.send({
          type: "broadcast",
          event: "session_replaced",
          payload: { token: newSessionToken },
        });
      } catch {}
    } else {
      await new Promise<void>((resolve) => {
        const ch = supabase.channel(guardTopic, {
          config: { broadcast: { self: false } },
        });
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutId);
          try {
            supabase.removeChannel(ch);
          } catch {}
          resolve();
        };
        const timeoutId = setTimeout(finish, 1800);

        ch.subscribe((status) => {
          if (status === "SUBSCRIBED") {
            ch.send({
              type: "broadcast",
              event: "session_replaced",
              payload: { token: newSessionToken },
            })
              .catch(() => {})
              .finally(finish);
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            finish();
          }
        });
      });
    }

    // 3. Invalidar otras sesiones en Supabase Auth sin bloquear si falla
    try {
      await supabase.auth.signOut({ scope: "others" });
    } catch (e) {
      console.warn("[Auth] Aviso en signOut(others):", e);
    }

    return newSessionToken;
  };

  const triggerSessionKicked = async () => {
    if (isKickedRef.current || isEstablishingSessionRef.current) return;
    isKickedRef.current = true;

    removeSessionGuardChannel();

    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (e) {
      console.warn("Aviso al cerrar sesión local por concurrencia:", e);
    }

    applyAppTheme(true);

    try {
      localStorage.removeItem(SESSION_TOKEN_KEY);
      localStorage.removeItem("traigo_theme_active_uid");
      localStorage.removeItem("traigo_theme");
      localStorage.removeItem("traigo_theme_manual");
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("traigo_profile_") || k.startsWith("traigo_role_selected_") || k.startsWith("traigo_device_session_")) {
          localStorage.removeItem(k);
        }
      });
      sessionStorage.removeItem("traigo_tab_session_id");
    } catch {}

    currentSessionTokenRef.current = null;
    setUser(null);
    setSession(null);
    setProfile(null);
    setShowSessionKickedModal(true);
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

      const userEmail = (user?.email || "").toLowerCase();
      const metaEmail = (userMeta?.email || "").toLowerCase();
      const isKnownAdmin =
        KNOWN_ADMIN_EMAILS.includes(userEmail) ||
        KNOWN_ADMIN_EMAILS.includes(metaEmail) ||
        userMeta?.role === "administrador" ||
        data?.role === "administrador";

      if (data) {
        // Control de sesión única (solo lectura: nunca genera tokens ni hace UPDATE aquí)
        const dbSessionId = (data as any)?.active_session_id;
        const localToken = currentSessionTokenRef.current || localStorage.getItem(SESSION_TOKEN_KEY);

        if (!isEstablishingSessionRef.current && dbSessionId && localToken && localToken !== dbSessionId) {
          console.warn("[Auth] Sesión activa en otro dispositivo detectada al sincronizar perfil.");
          await triggerSessionKicked();
          return;
        }

        const resolvedRole: UserRole =
          isKnownAdmin || data.role === "administrador"
            ? "administrador"
            : (data.role as UserRole) || "cliente";

        setProfile({
          ...(data as Profile),
          email: data.email || userMeta?.email || user?.email || "",
          role: resolvedRole,
          avatar_url: data.avatar_url || userMeta?.avatar_url || localSaved?.avatar_url || "",
          full_name: data.full_name || localSaved?.full_name || userMeta?.full_name || (isKnownAdmin ? "Administrador Traigo" : "Usuario"),
          phone: data.phone || localSaved?.phone || userMeta?.phone || (isKnownAdmin ? "+573001234567" : ""),
          id_number: data.id_number || localSaved?.id_number || userMeta?.id_number || "",
        });
      } else if (userMeta || localSaved || isKnownAdmin) {
        // Fallback mientras se sincroniza el trigger
        setProfile({
          id: userId,
          email: userMeta?.email || user?.email || "",
          full_name: localSaved?.full_name || userMeta?.full_name || (isKnownAdmin ? "Administrador Traigo" : "Usuario"),
          phone: localSaved?.phone || userMeta?.phone || (isKnownAdmin ? "+573001234567" : ""),
          id_number: localSaved?.id_number || userMeta?.id_number || "",
          role: isKnownAdmin ? "administrador" : (localSaved?.role as UserRole) || (userMeta?.role as UserRole) || "cliente",
          avatar_url: localSaved?.avatar_url || userMeta?.avatar_url || "",
          is_available: true,
        });
      }
    } catch (err) {
      console.error("Error al cargar perfil:", err);
    }
  };

  const applyOAuthTokens = async (access_token: string, refresh_token: string): Promise<{ error: string | null }> => {
    isEstablishingSessionRef.current = true;
    try {
      const { data: sbData, error: sbError } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });

      if (sbError) return { error: sbError.message };

      if (sbData?.user) {
        applyAppTheme(undefined, sbData.user.id);
        await establishSingleSession(sbData.user.id);
        await fetchProfile(sbData.user.id, sbData.user.user_metadata);
        setSession(sbData.session);
        setUser(sbData.user);
        setIsLoading(false);
      }

      return { error: null };
    } finally {
      isEstablishingSessionRef.current = false;
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id, user.user_metadata);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Si estamos dentro de una Chrome Custom Tab en Android tras completar OAuth,
    // transmitir los tokens inmediatamente a la app nativa y disparar el deep link de retorno.
    let cleanupBridgeChannel: (() => void) | null = null;
    if (
      typeof window !== "undefined" &&
      !Capacitor.isNativePlatform() &&
      /Android/i.test(navigator.userAgent) &&
      window.location.hash.includes("access_token=")
    ) {
      const tokens = extractTokensFromUrl(window.location.href);
      if (tokens) {
        const ch = supabase.channel(OAUTH_BRIDGE_CHANNEL);
        let bridgeCleaned = false;
        const removeBridge = () => {
          if (bridgeCleaned) return;
          bridgeCleaned = true;
          clearTimeout(bridgeTimeout);
          try {
            supabase.removeChannel(ch);
          } catch {}
        };
        const bridgeTimeout = setTimeout(removeBridge, 3000);
        cleanupBridgeChannel = removeBridge;

        ch.subscribe((status) => {
          if (status === "SUBSCRIBED") {
            ch.send({
              type: "broadcast",
              event: "oauth_tokens",
              payload: tokens,
            })
              .catch(() => {})
              .finally(removeBridge);
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            removeBridge();
          }
        });
        setTimeout(() => {
          window.location.replace(`com.traigo.app://oauth-callback${window.location.hash}`);
        }, 120);
      }
    }

    // Listener de deep links en Capacitor (com.traigo.app://oauth-callback#access_token=...)
    let urlListenerPromise: Promise<{ remove: () => Promise<void> }> | null = null;
    if (Capacitor.isNativePlatform()) {
      urlListenerPromise = App.addListener("appUrlOpen", (event) => {
        if (event?.url) {
          const tokens = extractTokensFromUrl(event.url);
          if (tokens) {
            void applyOAuthTokens(tokens.access_token, tokens.refresh_token);
          }
        }
      });
    }

    // Única fuente de arranque y sincronización de sesión: `onAuthStateChange` emite `INITIAL_SESSION`
    // inmediatamente al suscribirse (elimina la llamada redundante a `getSession()` y doble `fetchProfile()`).
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Si un flujo explícito (signIn, signUp, signInWithGoogle, applyOAuthTokens) está estableciendo
      // la sesión única, ignorar el evento para evitar condiciones de carrera.
      if (isEstablishingSessionRef.current) return;

      const currentUser = newSession?.user ?? null;

      if (!currentUser) {
        if (!isMounted) return;
        applyAppTheme(true);
        setProfile(null);
        setSession(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      // Renovación silenciosa de JWT: actualizar sesión sin re-consultar profiles ni rotar token
      if (event === "TOKEN_REFRESHED") {
        if (!isMounted) return;
        setSession(newSession);
        setUser(currentUser);
        setIsLoading(false);
        return;
      }

      // Diferir consultas async fuera del callback sincrónico de Auth para evitar deadlocks en SDK v2
      setTimeout(async () => {
        if (!isMounted || isEstablishingSessionRef.current) return;

        applyAppTheme(undefined, currentUser.id);

        const localToken = currentSessionTokenRef.current || localStorage.getItem(SESSION_TOKEN_KEY);

        // Caso OAuth Web (redirección) o sesión sin token local todavía: establecer sesión única una sola vez
        if (!localToken && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
          isEstablishingSessionRef.current = true;
          try {
            await establishSingleSession(currentUser.id);
            await fetchProfile(currentUser.id, currentUser.user_metadata);
            if (isMounted && !isKickedRef.current) {
              setSession(newSession);
              setUser(currentUser);
            }
          } finally {
            isEstablishingSessionRef.current = false;
            if (isMounted) setIsLoading(false);
          }
          return;
        }

        await fetchProfile(currentUser.id, currentUser.user_metadata);
        if (isMounted && !isKickedRef.current) {
          setSession(newSession);
          setUser(currentUser);
        }
        if (isMounted) setIsLoading(false);
      }, 0);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      if (cleanupBridgeChannel) {
        cleanupBridgeChannel();
      }
      if (urlListenerPromise) {
        urlListenerPromise.then((h) => h.remove()).catch(() => {});
      }
    };
  }, []);

  // 3. Guardián de Sesión Única vía Realtime Broadcast + verificación ligera al volver a primer plano
  useEffect(() => {
    if (!user?.id) {
      removeSessionGuardChannel();
      return;
    }

    const activeUserId = user.id;
    const channel = supabase
      .channel(`session_guard:${activeUserId}`, {
        config: { broadcast: { self: false } },
      })
      .on("broadcast", { event: "session_replaced" }, ({ payload }) => {
        if (isEstablishingSessionRef.current || isKickedRef.current) return;
        const incomingToken = (payload as any)?.token;
        const currentToken = currentSessionTokenRef.current || localStorage.getItem(SESSION_TOKEN_KEY);

        if (incomingToken && currentToken && incomingToken !== currentToken) {
          console.warn("[Auth] Sesión tomada por otro dispositivo (Broadcast). Cerrando sesión local...");
          void triggerSessionKicked();
        }
      })
      .subscribe();

    sessionGuardChannelRef.current = channel;

    const SESSION_RESUME_COOLDOWN_MS = 30_000;
    const verifySessionOnForeground = async () => {
      if (isEstablishingSessionRef.current || isKickedRef.current) return;
      const now = Date.now();
      if (now - lastSessionCheckRef.current < SESSION_RESUME_COOLDOWN_MS) return;
      lastSessionCheckRef.current = now;

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("active_session_id")
          .eq("id", activeUserId)
          .maybeSingle();

        if (error || !data) return;
        const dbSessionId = (data as any)?.active_session_id;
        const currentToken = currentSessionTokenRef.current || localStorage.getItem(SESSION_TOKEN_KEY);

        if (!isEstablishingSessionRef.current && dbSessionId && currentToken && dbSessionId !== currentToken) {
          console.warn("[Auth] Sesión reemplazada mientras la app estuvo en segundo plano.");
          void triggerSessionKicked();
        }
      } catch {}
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void verifySessionOnForeground();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    let appStateListenerPromise: Promise<{ remove: () => Promise<void> }> | null = null;
    if (Capacitor.isNativePlatform()) {
      appStateListenerPromise = App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) {
          void verifySessionOnForeground();
        }
      });
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (appStateListenerPromise) {
        appStateListenerPromise.then((h) => h.remove()).catch(() => {});
      }
      if (sessionGuardChannelRef.current === channel) {
        sessionGuardChannelRef.current = null;
      }
      try {
        supabase.removeChannel(channel);
      } catch {}
    };
  }, [user?.id]);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    const cleanEmail = email.trim().toLowerCase();

    isEstablishingSessionRef.current = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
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
        applyAppTheme(undefined, data.user.id);
        await establishSingleSession(data.user.id);
        await fetchProfile(data.user.id, data.user.user_metadata);
        setSession(data.session);
        setUser(data.user);
        setIsLoading(false);
      }
      return { error: null };
    } catch (err: any) {
      return { error: err.message || "Error al iniciar sesión" };
    } finally {
      isEstablishingSessionRef.current = false;
    }
  };

  const resetPassword = async (email: string): Promise<{ error: string | null }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const emailCheck = validateEmail(cleanEmail);
      if (!emailCheck.valid) {
        return {
          error: emailCheck.error || "Por favor ingresa un correo electrónico válido.",
        };
      }

      const redirectTo = APP_BASE_URL;

      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        redirectTo ? { redirectTo } : undefined
      );

      if (error) {
        const lower = (error.message || "").toLowerCase();
        if (lower.includes("rate limit") || lower.includes("too many")) {
          return {
            error: "Has enviado varias solicitudes recientes. Espera unos minutos antes de intentarlo de nuevo.",
          };
        }
        return { error: error.message || "No se pudo enviar el correo de recuperación." };
      }

      return { error: null };
    } catch (err: any) {
      return { error: err?.message || "No se pudo procesar la recuperación de contraseña." };
    }
  };

  const validateRegistration = async (
    email: string,
    phone: string,
    idNumber?: string
  ): Promise<{ isValid: boolean; error: string | null }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = extractColombianPhoneDigits(phone);
    const cleanIdNumber = extractColombianIdDigits(idNumber || "");

    if (!cleanEmail || !cleanPhone) {
      return { isValid: false, error: "Por favor completa el correo y teléfono de contacto." };
    }

    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.valid) {
      return {
        isValid: false,
        error: emailCheck.error || "Por favor ingresa un correo electrónico válido.",
      };
    }

    const phoneCheck = validateColombianPhone(cleanPhone);
    if (!phoneCheck.valid) {
      return {
        isValid: false,
        error: phoneCheck.error || "Por favor ingresa un número celular colombiano válido.",
      };
    }

    if (cleanIdNumber) {
      const idCheck = validateColombianId(cleanIdNumber);
      if (!idCheck.valid) {
        return {
          isValid: false,
          error: idCheck.error || "Por favor ingresa un número de cédula colombiana válido.",
        };
      }
    }

    try {
      const { data, error } = await supabase.rpc("check_registration_credentials", {
        target_email: cleanEmail,
        target_phone: cleanPhone,
        target_id_number: cleanIdNumber || null,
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
        if (data.id_number_exists) {
          return {
            isValid: false,
            error: "Este número de cédula ya se encuentra registrado en otra cuenta.",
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
    idNumber,
    termsAcceptedAt,
    termsVersion,
  }: SignUpData): Promise<{ error: string | null }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = extractColombianPhoneDigits(phone);
      const cleanFullName = fullName.trim().replace(/\s{2,}/g, " ");
      const cleanIdNumber = extractColombianIdDigits(idNumber || "");
      const acceptedAt = termsAcceptedAt || new Date().toISOString();
      const acceptedVersion = termsVersion || CURRENT_TERMS_VERSION;
      const initialVerificationStatus = getInitialVerificationStatus(role || "cliente");

      // Validación de nombre completo (letras, espacios y límite de caracteres)
      const nameCheck = validateFullName(cleanFullName);
      if (!nameCheck.valid) {
        return {
          error: nameCheck.error || "El nombre solo debe contener letras y espacios.",
        };
      }

      // Validación de celular colombiano
      const phoneCheck = validateColombianPhone(cleanPhone);
      if (!phoneCheck.valid) {
        return {
          error: phoneCheck.error || "Por favor ingresa un número celular colombiano válido.",
        };
      }

      // Validación de cédula colombiana (si se suministra)
      if (cleanIdNumber) {
        const idCheck = validateColombianId(cleanIdNumber);
        if (!idCheck.valid) {
          return {
            error: idCheck.error || "Por favor ingresa una cédula colombiana válida.",
          };
        }
      }

      // Validación estricta de correo electrónico
      const emailCheck = validateEmail(cleanEmail);
      if (!emailCheck.valid) {
        return {
          error: emailCheck.error || "Por favor ingresa un correo electrónico válido (ejemplo: usuario@correo.com).",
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

      // Bloquear eventos onAuthStateChange durante registro + auto-login (incluye fallback supabase.auth.signUp)
      isEstablishingSessionRef.current = true;
      try {
        // 2. Registro directo en Supabase (evita bloqueos de límite de correos SMTP y errores 429)
        const { data, error } = await supabase.rpc("register_user_direct", {
          p_email: cleanEmail,
          p_password: password,
          p_full_name: cleanFullName,
          p_phone: cleanPhone,
          p_role: role || "cliente",
          p_id_number: cleanIdNumber || null,
          p_terms_accepted_at: acceptedAt,
          p_terms_version: acceptedVersion,
        });

        if (error) {
          console.warn("Aviso en register_user_direct RPC:", error);
          // Si hay algún problema con la RPC, fallback a validación previa
          const validation = await validateRegistration(cleanEmail, cleanPhone, cleanIdNumber);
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
                id_number: cleanIdNumber || null,
                terms_accepted_at: acceptedAt,
                terms_version: acceptedVersion,
                verification_status: initialVerificationStatus,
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
                error: "No se puede crear la cuenta: las credenciales, cédula o teléfono ya existen en el sistema.",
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
          applyAppTheme(true);
          await establishSingleSession(authData.user.id);

          const legalProfileUpdate: Record<string, any> = {
            ...(cleanIdNumber ? { id_number: cleanIdNumber } : {}),
            terms_accepted_at: acceptedAt,
            terms_version: acceptedVersion,
            ...(initialVerificationStatus ? { verification_status: initialVerificationStatus } : {}),
          };

          const { error: legalUpdateErr } = await supabase
            .from("profiles")
            .update(legalProfileUpdate)
            .eq("id", authData.user.id);

          // Fallback si el entorno remoto aún no tiene las nuevas columnas migradas
          if (legalUpdateErr && cleanIdNumber) {
            console.warn("Aviso guardando respaldo legal en profiles:", legalUpdateErr.message);
            await supabase
              .from("profiles")
              .update({
                id_number: cleanIdNumber,
              })
              .eq("id", authData.user.id);
          }

          // Marcar que el usuario ya seleccionó su rol y completó sus datos
          try {
            localStorage.setItem(`traigo_role_selected_${authData.user.id}`, "true");
            localStorage.setItem(
              `traigo_profile_${authData.user.id}`,
              JSON.stringify({
                full_name: cleanFullName,
                phone: cleanPhone,
                id_number: cleanIdNumber,
                role: role || "cliente",
                terms_accepted_at: acceptedAt,
                terms_version: acceptedVersion,
                verification_status: initialVerificationStatus,
              })
            );
          } catch {}

          await fetchProfile(authData.user.id, {
            full_name: cleanFullName,
            phone: cleanPhone,
            id_number: cleanIdNumber,
            role: role || "cliente",
            terms_accepted_at: acceptedAt,
            terms_version: acceptedVersion,
            verification_status: initialVerificationStatus,
          });
          setSession(authData.session);
          setUser(authData.user);
          setIsLoading(false);
        }
      } finally {
        isEstablishingSessionRef.current = false;
      }

      return { error: null };
    } catch (err: any) {
      console.warn("Error en signUp:", err);
      return { error: "No fue posible crear la cuenta. Por favor verifica tus datos." };
    }
  };

  const openGoogleCustomTabOAuth = async (): Promise<{ error: string | null }> => {
    const { data: oauthData, error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: baseUrl("/?native_oauth=1"),
        skipBrowserRedirect: true,
        queryParams: {
          prompt: "select_account",
          access_type: "offline",
        },
      },
    });

    if (oauthErr || !oauthData?.url) {
      return { error: oauthErr?.message || "No se pudo iniciar la sesión con Google." };
    }

    let resolvedByBridge = false;
    const bridgeChannel = supabase.channel(OAUTH_BRIDGE_CHANNEL);

    const bridgePromise = new Promise<{ access_token: string; refresh_token: string } | null>((resolve) => {
      bridgeChannel
        .on("broadcast", { event: "oauth_tokens" }, ({ payload }) => {
          if (payload?.access_token && payload?.refresh_token) {
            resolvedByBridge = true;
            NativeGoogleAuth.closeCustomTab().catch(() => {});
            resolve({
              access_token: payload.access_token,
              refresh_token: payload.refresh_token,
            });
          }
        })
        .subscribe();
    });

    try {
      const customTabPromise = SocialLogin.openAuthSession({
        url: oauthData.url,
        callbackURLScheme: "com.traigo.app",
      }).then((res) => {
        if (res?.callbackURL) {
          return extractTokensFromUrl(res.callbackURL);
        }
        return null;
      });

      const tokens = await Promise.race([bridgePromise, customTabPromise]);
      if (!tokens) {
        return { error: null };
      }

      return await applyOAuthTokens(tokens.access_token, tokens.refresh_token);
    } catch (tabErr: any) {
      if (resolvedByBridge) {
        const tokens = await bridgePromise;
        if (tokens) {
          return await applyOAuthTokens(tokens.access_token, tokens.refresh_token);
        }
      }

      const tabMsg = (tabErr?.message || tabErr?.error || String(tabErr)).toLowerCase();
      const tabCode = String(tabErr?.code || "");
      if (
        tabCode === "USER_CANCELLED" ||
        tabMsg.includes("cancel") ||
        tabMsg.includes("dismiss") ||
        tabMsg.includes("no callback")
      ) {
        return { error: null };
      }

      return { error: tabErr?.message || "Error al conectar con Google" };
    } finally {
      supabase.removeChannel(bridgeChannel);
    }
  };

  const signInWithGoogle = async (): Promise<{ error: string | null }> => {
    try {
      if (Capacitor.isNativePlatform()) {
        setNativeOAuthActive(true);
        try {
          await initializeSocialLogin();

          // Abrir la tarjeta flotante original y moderna de Google Sign-In (con el logo de Google,
          // avatares circulares y las cuentas del dispositivo, nunca el diálogo gris básico del sistema)
          const res = await SocialLogin.login({
            provider: "google",
            options: {
              style: "bottom",
              filterByAuthorizedAccounts: false,
              autoSelectEnabled: false,
            },
          });

          const idToken = (res?.result as any)?.idToken;
          if (!idToken) {
            return { error: null };
          }

          isEstablishingSessionRef.current = true;
          try {
            const { data: sbData, error: sbError } = await supabase.auth.signInWithIdToken({
              provider: "google",
              token: idToken,
            });

            if (sbError) return { error: sbError.message };

            if (sbData?.user) {
              applyAppTheme(undefined, sbData.user.id);
              await establishSingleSession(sbData.user.id);
              await fetchProfile(sbData.user.id, sbData.user.user_metadata);
              setSession(sbData.session);
              setUser(sbData.user);
              setIsLoading(false);
            }
          } finally {
            isEstablishingSessionRef.current = false;
          }

          return { error: null };
        } finally {
          setTimeout(() => {
            setNativeOAuthActive(false);
          }, 1200);
        }
      }

      // En navegador Web de escritorio
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: APP_BASE_URL,
          queryParams: {
            prompt: "select_account",
            access_type: "offline",
          },
        },
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err: any) {
      const msg = (err?.message || err?.error || String(err)).toLowerCase();
      const code = String(err?.code || "");

      // Si el usuario cerró voluntariamente la tarjeta flotante de Google
      const isUserCancelled =
        code === "USER_CANCELLED" ||
        code === "12501" ||
        code === "-5" ||
        msg.includes("cancelled by user") ||
        msg.includes("canceled by user") ||
        msg.includes("user_cancelled") ||
        msg.includes("popup_closed") ||
        msg.includes("dismiss");

      if (isUserCancelled) {
        return { error: null };
      }

      // Si Credential Manager devuelve error de huella SHA-1 local en pruebas,
      // abrir el flujo limpio mediante Chrome Custom Tabs (con las cuentas activas de Google y prompt: select_account)
      if (
        Capacitor.isNativePlatform() &&
        (code === "ACCOUNT_REAUTH_FAILED" ||
          msg.includes("account reauth failed") ||
          msg.includes("developer console") ||
          msg.includes("unregistered_on_api_console") ||
          msg.includes("28444") ||
          msg.includes("10:"))
      ) {
        console.warn("[signInWithGoogle] Continuando mediante Chrome Custom Tab OAuth con prompt=select_account...");
        return await openGoogleCustomTabOAuth();
      }

      console.error("[signInWithGoogle] Error:", err);
      return { error: err?.message || "Error al conectar con Google" };
    }
  };

  const signInWithApple = async (): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "apple",
        options: {
          redirectTo: APP_BASE_URL,
        },
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err: any) {
      return { error: err.message || "Error al conectar con Apple" };
    }
  };

  const signOut = async () => {
    // 1. Remover canal de sesión ANTES de limpiar BD/sesión local
    removeSessionGuardChannel();

    try {
      if (user?.id) {
        const currentToken = currentSessionTokenRef.current || localStorage.getItem(SESSION_TOKEN_KEY);
        const query = supabase
          .from("profiles")
          .update({ active_session_id: null })
          .eq("id", user.id);

        await (currentToken ? query.eq("active_session_id", currentToken) : query);
      }
      await supabase.auth.signOut({ scope: "local" });
    } catch (e) {
      console.warn("Aviso al cerrar sesión:", e);
    }
    // El Login SIEMPRE debe estar en modo blanco: forzar inmediatamente al cerrar sesión
    applyAppTheme(true);
    try {
      localStorage.removeItem(SESSION_TOKEN_KEY);
      localStorage.removeItem("traigo_theme_active_uid");
      localStorage.removeItem("traigo_theme");
      localStorage.removeItem("traigo_theme_manual");
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("traigo_profile_") || k.startsWith("traigo_role_selected_") || k.startsWith("traigo_device_session_")) {
          localStorage.removeItem(k);
        }
      });
      sessionStorage.removeItem("traigo_tab_session_id");
    } catch {}
    currentSessionTokenRef.current = null;
    isKickedRef.current = false;
    setShowSessionKickedModal(false);
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const updateProfile = async (updates: {
    full_name?: string;
    phone?: string;
    id_number?: string;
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
    terms_accepted_at?: string;
    terms_version?: string;
    verification_status?: DriverVerificationStatus | null;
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
          ...(updates.id_number !== undefined ? { id_number: updates.id_number } : {}),
          ...(updates.avatar_url !== undefined ? { avatar_url: updates.avatar_url } : {}),
          ...(updates.role !== undefined ? { role: updates.role } : {}),
          ...(updates.vehicle_plate !== undefined ? { vehicle_plate: updates.vehicle_plate } : {}),
          ...(updates.vehicle_type !== undefined ? { vehicle_type: updates.vehicle_type } : {}),
          ...(updates.guild_code !== undefined ? { guild_code: updates.guild_code } : {}),
          ...(updates.vehicle_model !== undefined ? { vehicle_model: updates.vehicle_model } : {}),
          ...(updates.vehicle_color !== undefined ? { vehicle_color: updates.vehicle_color } : {}),
          ...(updates.vehicle_photo_url !== undefined ? { vehicle_photo_url: updates.vehicle_photo_url } : {}),
          ...(updates.terms_accepted_at !== undefined ? { terms_accepted_at: updates.terms_accepted_at } : {}),
          ...(updates.terms_version !== undefined ? { terms_version: updates.terms_version } : {}),
          ...(updates.verification_status !== undefined ? { verification_status: updates.verification_status } : {}),
        },
      });
      if (authError) console.warn("Aviso auth updateUser:", authError.message);

      // Guardar también en localStorage para persistencia offline inmediata
      try {
        localStorage.setItem(`traigo_profile_${user.id}`, JSON.stringify({
          full_name: updates.full_name ?? profile?.full_name ?? "Usuario",
          phone: updates.phone ?? profile?.phone ?? "",
          id_number: updates.id_number ?? profile?.id_number ?? "",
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
          terms_accepted_at: updates.terms_accepted_at ?? profile?.terms_accepted_at ?? null,
          terms_version: updates.terms_version ?? profile?.terms_version ?? null,
          verification_status: updates.verification_status ?? profile?.verification_status ?? null,
        }));
      } catch {}

      // Actualizar registro en tabla profiles
      let dbError: any = null;
      try {
        const fullPayload: any = {
          full_name: updates.full_name ?? profile?.full_name ?? "Usuario",
          phone: updates.phone ?? profile?.phone ?? "",
          id_number: updates.id_number ?? profile?.id_number ?? null,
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
          ...(updates.terms_accepted_at !== undefined
            ? { terms_accepted_at: updates.terms_accepted_at }
            : {}),
          ...(updates.terms_version !== undefined
            ? { terms_version: updates.terms_version }
            : {}),
          ...(updates.verification_status !== undefined
            ? { verification_status: updates.verification_status }
            : {}),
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
        const msg = (dbError.message || "").toLowerCase();
        if (msg.includes("duplicate") || msg.includes("unique") || dbError.code === "23505") {
          if (msg.includes("id_number")) {
            return { error: "Este número de cédula ya se encuentra registrado en otra cuenta." };
          }
          if (msg.includes("phone")) {
            return { error: "Este número de teléfono ya se encuentra registrado en otra cuenta." };
          }
          return { error: "El teléfono o cédula ingresado ya existe en otra cuenta." };
        }
        console.warn("Aviso profiles update completo:", dbError.message, "- Reintentando con campos esenciales...");
        const basePayload: any = {
          full_name: updates.full_name ?? profile?.full_name ?? "Usuario",
          phone: updates.phone ?? profile?.phone ?? "",
          id_number: updates.id_number ?? profile?.id_number ?? null,
          role: updates.role ?? profile?.role ?? "cliente",
          is_available: profile?.is_available ?? true,
          updated_at: new Date().toISOString(),
        };
        const resRetry = await supabase.from("profiles").update(basePayload).eq("id", user.id);
        if (resRetry.error) {
          console.error("Error definitivo profiles update base:", resRetry.error.message);
          return { error: resRetry.error.message };
        }
      }

      // Actualizar estado local inmediatamente
      setProfile((prev) => ({
        id: user.id,
        full_name: updates.full_name ?? prev?.full_name ?? "Usuario",
        phone: updates.phone ?? prev?.phone ?? "",
        id_number: updates.id_number ?? prev?.id_number ?? "",
        role: updates.role ?? prev?.role ?? "cliente",
        avatar_url: updates.avatar_url ?? prev?.avatar_url ?? "",
        vehicle_plate: updates.vehicle_plate ?? prev?.vehicle_plate ?? "",
        vehicle_type: updates.vehicle_type ?? prev?.vehicle_type,
        guild_code: updates.guild_code ?? prev?.guild_code ?? "",
        terms_accepted_at: updates.terms_accepted_at ?? prev?.terms_accepted_at ?? null,
        terms_version: updates.terms_version ?? prev?.terms_version ?? null,
        verification_status: updates.verification_status ?? prev?.verification_status ?? null,
        is_available: prev?.is_available ?? true,
        updated_at: new Date().toISOString(),
      }));

      return { error: null };
    } catch (err: any) {
      return { error: err.message || "Error al actualizar perfil" };
    }
  };

  const currentEmail = (user?.email || "").toLowerCase();
  const isAdmin =
    KNOWN_ADMIN_EMAILS.includes(currentEmail) ||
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
        resetPassword,
        validateRegistration,
        signInWithGoogle,
        signInWithApple,
        signOut,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}

      {/* Modal estilo Roblox: Sesión iniciada en otro dispositivo */}
      {showSessionKickedModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4 shadow-sm">
              <Smartphone className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              Sesión cerrada
            </h3>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              Tu sesión se ha cerrado porque iniciaste sesión en otro dispositivo. En Traigo solo se permite una sesión activa a la vez.
            </p>
            <button
              type="button"
              onClick={() => {
                setShowSessionKickedModal(false);
                isKickedRef.current = false;
              }}
              className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
            >
              Entendido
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
