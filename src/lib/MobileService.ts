import { Capacitor } from "@capacitor/core";
import { Geolocation, type Position } from "@capacitor/geolocation";
import { Preferences } from "@capacitor/preferences";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { supabase } from "./supabase";

/**
 * SERVICIO MULTIPLATAFORMA DE GEOLOCALIZACIÓN
 * Usa @capacitor/geolocation en dispositivos móviles nativos (Android/iOS)
 * con fallback transparente a navigator.geolocation en la web.
 */
export class MobileLocationService {
  private static watchId: string | number | null = null;

  /**
   * Solicita permisos de ubicación (indispensable en Android 10+ e iOS)
   */
  public static async requestPermissions(): Promise<boolean> {
    if (Capacitor.isNativePlatform()) {
      try {
        const status = await Geolocation.requestPermissions();
        return status.location === "granted";
      } catch (e) {
        console.warn("Error pidiendo permisos de ubicación nativa:", e);
        return false;
      }
    }
    return true; // En web el navegador se encarga al consultar getCurrentPosition
  }

  /**
   * Obtiene la posición actual precisa
   */
  public static async getCurrentPosition(): Promise<{ lat: number; lng: number } | null> {
    try {
      if (Capacitor.isNativePlatform()) {
        const hasPerms = await this.requestPermissions();
        if (!hasPerms) return null;

        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
        });
        return {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
      } else if ("geolocation" in navigator) {
        return new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve(null),
            { enableHighAccuracy: true, timeout: 10000 }
          );
        });
      }
    } catch (err) {
      console.warn("Error al obtener posición:", err);
    }
    return null;
  }

  /**
   * Rastreo continuo de posición del conductor/repartidor sincronizado con Supabase
   */
  public static async startLocationTracking(
    userId: string,
    onPositionUpdate?: (coords: { lat: number; lng: number }) => void
  ): Promise<void> {
    if (this.watchId) return;

    if (Capacitor.isNativePlatform()) {
      await this.requestPermissions();
      this.watchId = await Geolocation.watchPosition(
        { enableHighAccuracy: true, timeout: 10000 },
        async (position: Position | null) => {
          if (position?.coords) {
            const { latitude, longitude } = position.coords;
            if (onPositionUpdate) onPositionUpdate({ lat: latitude, lng: longitude });

            // Sincronizar en tiempo real con Supabase
            try {
              await supabase
                .from("profiles")
                .update({ current_lat: latitude, current_lng: longitude })
                .eq("id", userId);
            } catch (err) {
              console.warn("Fallo sincronizando GPS con Supabase:", err);
            }
          }
        }
      );
    } else if ("geolocation" in navigator) {
      this.watchId = navigator.geolocation.watchPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          if (onPositionUpdate) onPositionUpdate({ lat: latitude, lng: longitude });

          try {
            await supabase
              .from("profiles")
              .update({ current_lat: latitude, current_lng: longitude })
              .eq("id", userId);
          } catch {}
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
      );
    }
  }

  /**
   * Detener el rastreo
   */
  public static async stopLocationTracking(): Promise<void> {
    if (this.watchId !== null) {
      if (Capacitor.isNativePlatform() && typeof this.watchId === "string") {
        await Geolocation.clearWatch({ id: this.watchId });
      } else if (typeof this.watchId === "number") {
        navigator.geolocation.clearWatch(this.watchId);
      }
      this.watchId = null;
    }
  }
}

/**
 * SERVICIO MULTIPLATAFORMA DE ALMACENAMIENTO Y PREFERENCIAS
 * Reemplaza o complementa localStorage usando @capacitor/preferences
 * garantizando que la sesión de Supabase persista incluso si el SO limpia caché.
 */
export class MobileStorageService {
  public static async setItem(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
    }
    try {
      localStorage.setItem(key, value);
    } catch {}
  }

  public static async getItem(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      if (value !== null) return value;
    }
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  public static async removeItem(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
    }
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  /**
   * Guarda una imagen en Base64 en el almacenamiento del dispositivo
   */
  public static async saveImageFile(fileName: string, base64Data: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      try {
        const saved = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Data,
        });
        return saved.uri;
      } catch (e) {
        console.warn("Error guardando imagen en filesystem nativo:", e);
      }
    }
    return null;
  }
}
