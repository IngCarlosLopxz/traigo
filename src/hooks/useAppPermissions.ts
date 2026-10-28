import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { AlertService } from '../lib/alertService';

/**
 * Variable global para pausar temporalmente la verificación de permisos en `appStateChange`
 * mientras un flujo nativo de autenticación (Google / Apple) está activo y devuelve el foco al WebView.
 */
let isNativeOAuthActive = false;
export function setNativeOAuthActive(active: boolean) {
  isNativeOAuthActive = active;
}

/**
 * Hook global de permisos para la aplicación.
 * Se ejecuta al iniciar la aplicación en App.tsx y cada vez que la app vuelve al primer plano (resume):
 * 1. Notificaciones locales (con canal de alta prioridad para llamadas y viajes en Android).
 * 2. Ubicación precisa (Geolocation).
 */
export function useAppPermissions() {
  const requestAllPermissions = async () => {
    if (isNativeOAuthActive) return;
    // Si estamos en entorno web de escritorio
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
      // 1. Canal nativo y permisos de notificaciones locales
      await AlertService.initHighPriorityChannel();

      const notifStatus = await LocalNotifications.checkPermissions();
      if (notifStatus.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }

      // 2. Permisos de Ubicación precisa
      const geoStatus = await Geolocation.checkPermissions();
      if (geoStatus.location !== 'granted') {
        await Geolocation.requestPermissions();
      }
    } catch (err) {
      console.warn('[useAppPermissions] Aviso al inicializar permisos nativos:', err);
    }
  };

  useEffect(() => {
    // 1. Solicitar al montar
    requestAllPermissions();

    // 2. Re-verificar y solicitar cada vez que la app vuelve al primer plano si el usuario los evadió
    let resumeHandle: any = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', (state) => {
        if (state.isActive) {
          requestAllPermissions();
        }
      }).then((handle) => {
        resumeHandle = handle;
      }).catch(() => {});
    }

    return () => {
      if (resumeHandle) {
        resumeHandle.remove();
      }
    };
  }, []);
}
