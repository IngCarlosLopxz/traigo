// ==============================================================================
// VALIDACIONES Y FORMATEADORES DE REGISTRO (ESTÁNDAR COLOMBIA)
// ==============================================================================

import type { UserRole } from "../types/database.types";

/**
 * Versión vigente de Términos, Condiciones y Política de Tratamiento de Datos (Ley 1581 de 2012).
 * Se registra junto con `terms_accepted_at` en `public.profiles` como respaldo probatorio (Ley 527 de 1999).
 */
export const CURRENT_TERMS_VERSION = "v2.0-2026";

export const MIN_FULL_NAME_LENGTH = 3;
export const MAX_FULL_NAME_LENGTH = 50;

export const COLOMBIA_PHONE_LENGTH = 10;
export const COLOMBIA_ID_MIN_LENGTH = 6;
export const COLOMBIA_ID_MAX_LENGTH = 10;
export const MAX_EMAIL_LENGTH = 100;

export interface FieldValidationResult {
  valid: boolean;
  error?: string;
  suggestion?: string;
}

// Dominios con errores tipográficos frecuentes → sugerencia automática
const COMMON_EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.om": "gmail.com",
  "gmai.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "hotmaill.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.cm": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "outlook.cm": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.con": "icloud.com",
  "live.con": "live.com",
  "protonmail.con": "protonmail.com",
};

// Dominios de correos temporales/desechables conocidos
const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "sharklasers.com",
  "10minutemail.com",
  "10minutemail.net",
  "temp-mail.org",
  "tempmail.com",
  "tempmail.net",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "trashmail.com",
  "throwawaymail.com",
  "getnada.com",
  "fakeinbox.com",
  "dispostable.com",
  "maildrop.cc",
  "mintemail.com",
  "mohmal.com",
  "emailondeck.com",
  "mailnesia.com",
]);

// ==============================================================================
// 1. NOMBRE COMPLETO
// ==============================================================================

/**
 * Limpia el texto del nombre mientras se escribe:
 * - Solo letras españolas (acentos, ü, ñ) y espacios.
 * - Sin espacios iniciales ni espacios dobles consecutivos.
 * - Limitado a MAX_FULL_NAME_LENGTH caracteres.
 */
export function sanitizeFullNameInput(raw: string): string {
  return raw
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]/g, "")
    .replace(/^\s+/, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, MAX_FULL_NAME_LENGTH);
}

export function validateFullName(raw: string): FieldValidationResult {
  const cleaned = raw.trim().replace(/\s{2,}/g, " ");

  if (!cleaned) {
    return { valid: false, error: "Ingresa tu nombre completo." };
  }

  if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/.test(cleaned)) {
    return {
      valid: false,
      error: "El nombre solo puede contener letras y espacios.",
    };
  }

  if (cleaned.length < MIN_FULL_NAME_LENGTH) {
    return {
      valid: false,
      error: `El nombre debe tener al menos ${MIN_FULL_NAME_LENGTH} caracteres.`,
    };
  }

  if (cleaned.length > MAX_FULL_NAME_LENGTH) {
    return {
      valid: false,
      error: `El nombre no puede superar los ${MAX_FULL_NAME_LENGTH} caracteres.`,
    };
  }

  if (/(.)\1{3,}/i.test(cleaned.replace(/\s/g, ""))) {
    return {
      valid: false,
      error: "Ingresa un nombre real (evita repetir letras seguidas).",
    };
  }

  return { valid: true };
}

// ==============================================================================
// 2. TELÉFONO CELULAR COLOMBIANO (+57, INICIA EN 3, 10 DÍGITOS)
// ==============================================================================

/**
 * Extrae únicamente los dígitos del número colombiano.
 * Si el usuario pega un número con prefijo +57/57 (12 dígitos iniciando en 573),
 * remueve automáticamente el código de país 57.
 */
export function extractColombianPhoneDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("573")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, COLOMBIA_PHONE_LENGTH);
}

/**
 * Formatea visualmente los dígitos de celular colombiano como: 3XX XXX XXXX
 */
export function formatColombianPhone(raw: string): string {
  const digits = extractColombianPhoneDigits(raw);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}`;
}

/**
 * Sanitiza la entrada del teléfono garantizando que siempre inicie en 3.
 * Devuelve los dígitos limpios y un indicador si se rechazó un primer dígito distinto de 3.
 */
export function sanitizeColombianPhoneInput(raw: string): {
  digits: string;
  rejectedStart: boolean;
} {
  const extracted = extractColombianPhoneDigits(raw);
  if (!extracted) {
    return { digits: "", rejectedStart: false };
  }

  if (!extracted.startsWith("3")) {
    // Si pegó algo que contiene un '3' después, no adivinamos; rechazamos para avisar claramente
    return { digits: "", rejectedStart: true };
  }

  return { digits: extracted, rejectedStart: false };
}

export function validateColombianPhone(raw: string): FieldValidationResult {
  const digits = extractColombianPhoneDigits(raw);

  if (!digits) {
    return { valid: false, error: "Ingresa tu número de celular colombiano." };
  }

  if (!digits.startsWith("3")) {
    return {
      valid: false,
      error: "El número celular en Colombia debe comenzar con 3 (ej. 300 123 4567).",
    };
  }

  if (digits.length < COLOMBIA_PHONE_LENGTH) {
    const remaining = COLOMBIA_PHONE_LENGTH - digits.length;
    return {
      valid: false,
      error: `Faltan ${remaining} ${remaining === 1 ? "dígito" : "dígitos"} (debe tener 10 dígitos).`,
    };
  }

  // Prefijos móviles válidos según Plan Nacional de Numeración de Colombia (CRC: 300-359)
  if (!/^3[0-5]\d{8}$/.test(digits)) {
    return {
      valid: false,
      error: "Prefijo celular colombiano no válido (debe iniciar entre 300 y 359).",
    };
  }

  // Evitar números evidentemente falsos (ej. 3000000000, 3333333333, 3111111111)
  if (/^3(\d)\1{8}$/.test(digits) || /^(\d)\1{9}$/.test(digits)) {
    return {
      valid: false,
      error: "Ingresa un número de celular real y activo.",
    };
  }

  return { valid: true };
}

// ==============================================================================
// 3. CÉDULA DE CIUDADANÍA COLOMBIANA (CON PUNTOS DE MILES)
// ==============================================================================

/**
 * Extrae solo los dígitos de la cédula (máximo 10 dígitos en Colombia).
 */
export function extractColombianIdDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, COLOMBIA_ID_MAX_LENGTH);
}

/**
 * Formatea la cédula colombiana con puntos separadores de miles mientras se escribe:
 * Ej: "1065812345" -> "1.065.812.345", "77123456" -> "77.123.456"
 */
export function formatColombianId(raw: string): string {
  const digits = extractColombianIdDigits(raw);
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Sanitiza la cédula al escribir, evitando que empiece por 0.
 */
export function sanitizeColombianIdInput(raw: string): {
  digits: string;
  rejectedLeadingZero: boolean;
} {
  const digits = extractColombianIdDigits(raw);
  if (!digits) {
    return { digits: "", rejectedLeadingZero: false };
  }
  if (digits.startsWith("0")) {
    const trimmed = digits.replace(/^0+/, "");
    return { digits: trimmed, rejectedLeadingZero: true };
  }
  return { digits, rejectedLeadingZero: false };
}

function isSequentialDigits(digits: string): boolean {
  const asc = "01234567890123456789";
  const desc = "98765432109876543210";
  return digits.length >= 6 && (asc.includes(digits) || desc.includes(digits));
}

export function validateColombianId(raw: string): FieldValidationResult {
  const digits = extractColombianIdDigits(raw);

  if (!digits) {
    return { valid: false, error: "Ingresa tu número de cédula de ciudadanía." };
  }

  if (digits.startsWith("0")) {
    return { valid: false, error: "La cédula colombiana no puede comenzar con 0." };
  }

  if (digits.length < COLOMBIA_ID_MIN_LENGTH) {
    return {
      valid: false,
      error: `La cédula colombiana debe tener mínimo ${COLOMBIA_ID_MIN_LENGTH} dígitos.`,
    };
  }

  if (digits.length > COLOMBIA_ID_MAX_LENGTH) {
    return {
      valid: false,
      error: `La cédula colombiana no puede superar ${COLOMBIA_ID_MAX_LENGTH} dígitos.`,
    };
  }

  // En Colombia las cédulas tradicionales tienen entre 6 y 8 dígitos, y las NUIP modernas tienen 10 dígitos iniciando en 1
  if (digits.length === 9) {
    return {
      valid: false,
      error: "En Colombia las cédulas tienen de 6 a 8 dígitos, o 10 dígitos iniciando en 1 (ej. 1.065.812.345).",
    };
  }

  if (digits.length === 10 && !digits.startsWith("1")) {
    return {
      valid: false,
      error: "Las cédulas colombianas de 10 dígitos (NUIP) deben iniciar con 1 (ej. 1.065.812.345).",
    };
  }

  // Rechazar todos los dígitos iguales (ej. 1111111111, 88888888) o secuencias triviales (12345678)
  if (/^(\d)\1+$/.test(digits) || isSequentialDigits(digits)) {
    return {
      valid: false,
      error: "Ingresa un número de cédula real y válido.",
    };
  }

  return { valid: true };
}

// ==============================================================================
// 4. CORREO ELECTRÓNICO (VALIDACIÓN ESTRICTA RFC + DOMINIO + TYPOS + DESECHABLES)
// ==============================================================================

export function sanitizeEmailInput(raw: string): string {
  return raw.replace(/\s/g, "").toLowerCase().slice(0, MAX_EMAIL_LENGTH);
}

export function validateEmail(raw: string): FieldValidationResult {
  const email = raw.trim().toLowerCase();

  if (!email) {
    return { valid: false, error: "Ingresa tu correo electrónico." };
  }

  if (/\s/.test(email)) {
    return { valid: false, error: "El correo electrónico no puede contener espacios." };
  }

  if (email.length > MAX_EMAIL_LENGTH) {
    return {
      valid: false,
      error: `El correo electrónico no puede superar los ${MAX_EMAIL_LENGTH} caracteres.`,
    };
  }

  const atParts = email.split("@");
  if (atParts.length === 1) {
    return { valid: false, error: "El correo electrónico debe incluir el símbolo @." };
  }
  if (atParts.length > 2) {
    return { valid: false, error: "El correo electrónico solo puede contener un símbolo @." };
  }

  const [localPart, domainPart] = atParts;

  // Validaciones de la parte local (antes de @)
  if (!localPart) {
    return { valid: false, error: "Escribe el nombre de usuario antes del @." };
  }
  if (localPart.length > 64) {
    return { valid: false, error: "La parte antes del @ no puede superar los 64 caracteres." };
  }
  if (localPart.startsWith(".") || localPart.endsWith(".")) {
    return { valid: false, error: "El correo no puede iniciar ni terminar con un punto antes del @." };
  }
  if (localPart.includes("..")) {
    return { valid: false, error: "El correo no puede contener dos puntos seguidos (..)." };
  }
  if (!/^[a-z0-9._%+-]+$/.test(localPart)) {
    return {
      valid: false,
      error: "El correo contiene caracteres no permitidos antes del @.",
    };
  }

  // Validaciones del dominio (después de @)
  if (!domainPart) {
    return { valid: false, error: "Ingresa el dominio después del @ (ej. gmail.com)." };
  }
  if (domainPart.length > 253) {
    return { valid: false, error: "El dominio del correo es demasiado largo." };
  }
  if (!domainPart.includes(".")) {
    return {
      valid: false,
      error: "El dominio debe incluir una extensión válida (ej. @gmail.com, @hotmail.com).",
    };
  }
  if (domainPart.startsWith(".") || domainPart.endsWith(".")) {
    return { valid: false, error: "El dominio no puede iniciar ni terminar con un punto." };
  }
  if (domainPart.includes("..")) {
    return { valid: false, error: "El dominio no puede contener puntos consecutivos (..)." };
  }

  const labels = domainPart.split(".");
  for (const label of labels) {
    if (!label || label.length > 63) {
      return { valid: false, error: "El formato del dominio del correo no es válido." };
    }
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) {
      return {
        valid: false,
        error: "El dominio solo puede contener letras, números y guiones internos.",
      };
    }
  }

  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(tld)) {
    return {
      valid: false,
      error: "La extensión del correo no es válida (ej. .com, .co, .net).",
    };
  }

  // Detectar errores de escritura en dominios populares (ej. gmial.com, gmail.con)
  const suggestedDomain = COMMON_EMAIL_DOMAIN_TYPOS[domainPart];
  if (suggestedDomain) {
    const suggestedEmail = `${localPart}@${suggestedDomain}`;
    return {
      valid: false,
      error: `Parece haber un error en el dominio "@${domainPart}".`,
      suggestion: suggestedEmail,
    };
  }

  // Bloquear correos temporales o desechables
  if (DISPOSABLE_EMAIL_DOMAINS.has(domainPart)) {
    return {
      valid: false,
      error: "No se permiten correos temporales o desechables. Usa tu correo personal.",
    };
  }

  return { valid: true };
}

// ==============================================================================
// 5. VALIDACIÓN PARA MOTOTAXIS, MOTOCARROS Y DOMICILIARIOS (PLACA COLOMBIANA Y VERIFICACIÓN)
// ==============================================================================

export type ColombianVehicleType = "motocarro" | "moto" | "carro" | "bicicleta";

export type DriverVerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected"
  | "suspended";

/** Formato oficial RUNT Colombia para moto y motocarro: 3 letras + 2 dígitos + 1 letra (ej. ABC12D) */
export const COLOMBIA_MOTO_PLATE_REGEX = /^[A-Z]{3}[0-9]{2}[A-Z]$/;

/** Formato oficial RUNT Colombia para automóvil / carro: 3 letras + 3 dígitos (ej. ABC123) */
export const COLOMBIA_CAR_PLATE_REGEX = /^[A-Z]{3}[0-9]{3}$/;

/**
 * Normaliza una placa colombiana: convierte a mayúsculas y elimina guiones, espacios y caracteres no alfanuméricos.
 */
export function normalizeColombianPlate(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[\s-]+/g, "")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

/**
 * Valida una placa vehicular colombiana según el tipo de vehículo:
 * - moto / motocarro: ^[A-Z]{3}[0-9]{2}[A-Z]$ (ej. ABC12D)
 * - carro: ^[A-Z]{3}[0-9]{3}$ (ej. ABC123)
 * - bicicleta: no requiere placa
 */
export function validateColombianPlate(
  raw: string,
  vehicleType?: ColombianVehicleType
): FieldValidationResult & { normalizedPlate: string } {
  const normalizedPlate = normalizeColombianPlate(raw);

  if (vehicleType === "bicicleta") {
    return { valid: true, normalizedPlate: "" };
  }

  if (!normalizedPlate) {
    return {
      valid: false,
      normalizedPlate,
      error: "Ingresa la placa oficial de tu vehículo (sin guiones ni espacios).",
    };
  }

  if (vehicleType === "moto" || vehicleType === "motocarro") {
    if (!COLOMBIA_MOTO_PLATE_REGEX.test(normalizedPlate)) {
      return {
        valid: false,
        normalizedPlate,
        error: "Placa de moto/motocarro inválida. Usa el formato colombiano: 3 letras, 2 números y 1 letra (ej. ABC12D).",
      };
    }
    return { valid: true, normalizedPlate };
  }

  if (vehicleType === "carro") {
    if (!COLOMBIA_CAR_PLATE_REGEX.test(normalizedPlate)) {
      return {
        valid: false,
        normalizedPlate,
        error: "Placa de vehículo inválida. Usa el formato colombiano: 3 letras y 3 números (ej. ABC123).",
      };
    }
    return { valid: true, normalizedPlate };
  }

  // Si no se especifica tipo de vehículo, acepta cualquiera de los dos formatos oficiales colombianos
  if (
    !COLOMBIA_MOTO_PLATE_REGEX.test(normalizedPlate) &&
    !COLOMBIA_CAR_PLATE_REGEX.test(normalizedPlate)
  ) {
    return {
      valid: false,
      normalizedPlate,
      error: "Formato de placa colombiana inválido (moto/motocarro: ABC12D • carro: ABC123).",
    };
  }

  return { valid: true, normalizedPlate };
}

/**
 * Determina el estado inicial de verificación según el rol:
 * Mototaxis/conductores de motocarro y domiciliarios/repartidores inician en `pending_verification`.
 */
export function getInitialVerificationStatus(
  role: UserRole
): DriverVerificationStatus | null {
  if (role === "conductor_motocarro" || role === "repartidor") {
    return "pending_verification";
  }
  return null;
}

/**
 * Comprueba si un conductor o domiciliario ya fue aprobado para aceptar servicios.
 */
export function canDriverAcceptServices(
  role: UserRole | null | undefined,
  verificationStatus: DriverVerificationStatus | null | undefined
): boolean {
  if (role !== "conductor_motocarro" && role !== "repartidor") {
    return false;
  }
  return verificationStatus === "verified";
}
