// Sistema de Base de Datos Local para Traigo (IndexedDB + localStorage fallback)
// Guarda: Usuarios (Cliente, Conductor, Repartidor), Gremios y Vehículos

export type UserRole = "client" | "driver" | "courier";

export interface VehicleData {
  plate: string;
  vehicleType: "moto" | "carro" | "bicicleta";
  model?: string;
  color?: string;
}

export interface UserAccount {
  id: string;
  phone: string;
  fullName: string;
  role: UserRole;
  guildCode?: string; // Código de gremio para repartidores o conductores
  vehicle?: VehicleData; // Para conductores y repartidores
  points: number;
  status: "active" | "pending" | "suspended";
  createdAt: string;
}

export interface Guild {
  code: string;
  name: string;
  city: string;
  active: boolean;
}

// Códigos de gremios predeterminados en el sistema
export const PREDEFINED_GUILDS: Guild[] = [
  { code: "GREMIO-BOGOTA", name: "Asociación Domiciliarios Bogotá", city: "Bogotá", active: true },
  { code: "MOTO-PRO", name: "Red de Motos Unidos", city: "Bogotá", active: true },
  { code: "TRAIGO-OFFICIAL", name: "Gremio Oficial Traigo", city: "Nacional", active: true },
  { code: "FLEET-01", name: "Flota Express Norte", city: "Bogotá", active: true }
];

const DB_NAME = "TraigoAppDB";
const DB_VERSION = 1;
const USERS_STORE = "users";
const GUILDS_STORE = "guilds";
const LOCAL_STORAGE_SESSION_KEY = "traigo_current_user_session";
const LOCAL_STORAGE_USERS_BACKUP = "traigo_users_backup";

function getLocalUsersBackup(): UserAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_USERS_BACKUP);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalUsersBackup(users: UserAccount[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_USERS_BACKUP, JSON.stringify(users));
  } catch {
    // ignore
  }
}

// Inicialización de IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB no disponible"));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db: IDBDatabase = event.target.result;
      
      // Tabla users con índice único en teléfono
      if (!db.objectStoreNames.contains(USERS_STORE)) {
        const userStore = db.createObjectStore(USERS_STORE, { keyPath: "id" });
        userStore.createIndex("phone", "phone", { unique: true });
        userStore.createIndex("role", "role", { unique: false });
        userStore.createIndex("guildCode", "guildCode", { unique: false });
      }

      // Tabla guilds
      if (!db.objectStoreNames.contains(GUILDS_STORE)) {
        const guildStore = db.createObjectStore(GUILDS_STORE, { keyPath: "code" });
        PREDEFINED_GUILDS.forEach((g) => guildStore.add(g));
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Buscar usuario por teléfono
export async function findUserByPhone(phone: string): Promise<UserAccount | null> {
  const cleanPhone = phone.replace(/\D/g, "");
  
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(USERS_STORE, "readonly");
      const store = tx.objectStore(USERS_STORE);
      const index = store.index("phone");
      const req = index.get(cleanPhone);

      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result as UserAccount);
        } else {
          // Fallback a localStorage
          const backup = getLocalUsersBackup();
          const found = backup.find((u) => u.phone.replace(/\D/g, "") === cleanPhone);
          resolve(found || null);
        }
      };
      req.onerror = () => {
        const backup = getLocalUsersBackup();
        const found = backup.find((u) => u.phone.replace(/\D/g, "") === cleanPhone);
        resolve(found || null);
      };
    });
  } catch {
    const backup = getLocalUsersBackup();
    const found = backup.find((u) => u.phone.replace(/\D/g, "") === cleanPhone);
    return found || null;
  }
}

// Registrar nuevo usuario
export async function registerUser(user: Omit<UserAccount, "id" | "createdAt" | "points" | "status">): Promise<UserAccount> {
  const cleanPhone = user.phone.replace(/\D/g, "");
  
  // Validar si ya existe
  const existing = await findUserByPhone(cleanPhone);
  if (existing) {
    throw new Error(`El número ${cleanPhone} ya se encuentra registrado en el sistema.`);
  }

  const newAccount: UserAccount = {
    ...user,
    id: "usr_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
    phone: cleanPhone,
    points: 100, // Bono de bienvenida
    status: "active",
    createdAt: new Date().toISOString()
  };

  // Guardar en IndexedDB
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(USERS_STORE, "readwrite");
      const store = tx.objectStore(USERS_STORE);
      const req = store.add(newAccount);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn("Guardado en IndexedDB falló, usando respaldo:", err);
  }

  // Guardar también en respaldo de localStorage
  const backup = getLocalUsersBackup();
  backup.push(newAccount);
  saveLocalUsersBackup(backup);

  // Iniciar sesión activa
  setCurrentSession(newAccount);

  return newAccount;
}

// Validar código de gremio
export function validateGuildCode(code: string): { valid: boolean; guildName?: string } {
  const trimmed = code.trim().toUpperCase();
  const match = PREDEFINED_GUILDS.find((g) => g.code.toUpperCase() === trimmed);
  if (match) {
    return { valid: true, guildName: match.name };
  }
  return { valid: false };
}

// Manejo de sesión actual
export function getCurrentSession(): UserAccount | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCurrentSession(user: UserAccount | null) {
  try {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}
