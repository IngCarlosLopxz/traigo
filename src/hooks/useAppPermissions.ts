import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { AlertService } from '../lib/alertService';

/**
 * Hook global de permisos para la aplicación.
 * Se ejecuta al iniciar la aplicación en App.tsx y solicita de forma secuencial
 * y no bloqueante los permisos de:
 * 1. Notificaciones locales (con creación del canal de alta prioridad para Android).
 * 2. Ubicación precisa (Geolocation).
 */
export function useAppPermissions() {
  const hasRequestedRef = useRef<boolean>(false);

  useEffect(() => {
    if (hasRequestedRef.current) return;
    hasRequestedRef.current = true;

    const requestAllPermissions = async () => {
      // Si estamos en entorno web de escritorio, solo inicializar si el navegador lo soporta
      if (!Capacitor.isNativePlatform()) {
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            () => {},
            (e) => console.log('[useAppPermissions] GPS web listo o denegado:', e.message),
            { timeout: 5000, maximumAge: 60000 }
          );
        }
        return;
      }

      try {
        // 1. Inicializar canal nativo y solicitar permisos de notificaciones locales
        await AlertService.initHighPriorityChannel();

        const notifStatus = await LocalNotifications.checkPermissions();
        if (notifStatus.display !== 'granted') {
          await LocalNotifications.requestPermissions();
        }

        // 2. Solicitar permisos de Ubicación precisa
        const geoStatus = await Geolocation.checkPermissions();
        if (geoStatus.location !== 'granted') {
          await Geolocation.requestPermissions();
        }
      } catch (err) {
        console.warn('[useAppPermissions] Aviso al inicializar permisos nativos:', err);
      }
    };

    requestAllPermissions();
  }, []);
}
