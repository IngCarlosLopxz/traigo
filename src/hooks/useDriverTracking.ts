import { useEffect, useRef, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { registerPlugin } from '@capacitor/core';
import { supabase } from '../lib/supabase';

// Tipo de BackgroundGeolocation según el plugin de la comunidad
interface BackgroundGeolocationPlugin {
  addWatcher(
    options: {
      backgroundMessage?: string;
      backgroundTitle?: string;
      requestPermissions?: boolean;
      stale?: boolean;
      distanceFilter?: number;
    },
    callback: (location: {
      latitude: number;
      longitude: number;
      bearing?: number | null;
      speed?: number | null;
      accuracy?: number | null;
      time?: number | null;
    } | null, error?: any) => void
  ): Promise<string>;
  removeWatcher(options: { id: string }): Promise<void>;
  openSettings(): Promise<void>;
}

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

export interface DriverLocation {
  latitude: number;
  longitude: number;
  bearing: number;
  speed: number;
  timestamp: number;
}

interface UseDriverTrackingProps {
  rideId?: string | null;
  driverId?: string | null;
  isActive?: boolean;
  distanceFilterMeters?: number; // default 10m
}

export function useDriverTracking({
  rideId,
  driverId,
  isActive = false,
  distanceFilterMeters = 10,
}: UseDriverTrackingProps) {
  const [currentLocation, setCurrentLocation] = useState<DriverLocation | null>(null);
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // 1. Filtro de Bearing en semáforos: guardar el último ángulo válido
  const lastValidBearingRef = useRef<number>(0);
  
  // 2. Control de persistencia híbrida (throttle cada 20 segundos)
  const lastDbPersistTimeRef = useRef<number>(0);
  const DB_PERSIST_INTERVAL_MS = 20000; // 20s

  // Referencias a los watchers para limpieza
  const nativeWatcherIdRef = useRef<string | null>(null);
  const webWatchIdRef = useRef<number | null>(null);
  const channelRef = useRef<any>(null);

  // Inicializar o reutilizar canal de Supabase Realtime Broadcast
  useEffect(() => {
    if (!rideId) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      return;
    }

    const channelName = `tracking:ride-${rideId}`;
    const channel = supabase.channel(channelName, {
      config: {
        broadcast: {
          self: true, // Permite que el emisor también reciba si lo necesita
          ack: false, // Máxima velocidad y mínima latencia
        },
      },
    });

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log(`[useDriverTracking] Conectado al canal broadcast: ${channelName}`);
      }
    });

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [rideId]);

  // Función procesadora unificada de coordenadas (nativas o web)
  const handleLocationUpdate = useCallback(
    async (coords: {
      latitude: number;
      longitude: number;
      bearing?: number | null;
      speed?: number | null;
    }) => {
      const now = Date.now();
      const speed = coords.speed && coords.speed > 0 ? coords.speed : 0;

      // FILTRO DE BEARING EN SEMÁFOROS / DETENCIÓN:
      // Si el GPS devuelve bearing null, undefined o 0 cuando speed < 1 m/s (vehículo quieto),
      // conservamos el último ángulo conocido para que el auto no gire bruscamente al Norte.
      let validBearing = lastValidBearingRef.current;
      if (coords.bearing !== undefined && coords.bearing !== null) {
        if (speed >= 1 || coords.bearing !== 0) {
          validBearing = coords.bearing;
          lastValidBearingRef.current = validBearing;
        }
      }

      const payload: DriverLocation = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        bearing: validBearing,
        speed,
        timestamp: now,
      };

      setCurrentLocation(payload);

      // EMISIÓN INMEDIATA POR SUPABASE REALTIME BROADCAST
      if (channelRef.current && rideId) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'location_update',
          payload,
        });
      }

      // PERSISTENCIA HÍBRIDA EN BASE DE DATOS (THROTTLE 20s)
      if (now - lastDbPersistTimeRef.current >= DB_PERSIST_INTERVAL_MS) {
        lastDbPersistTimeRef.current = now;
        try {
          if (rideId) {
            // Actualizar tabla orders si aplica
            await supabase
              .from('orders')
              .update({
                driver_lat: payload.latitude,
                driver_lng: payload.longitude,
                driver_bearing: payload.bearing,
                updated_at: new Date().toISOString(),
              })
              .eq('id', rideId);
          } else if (driverId) {
            // Actualizar perfil del conductor
            await supabase
              .from('profiles')
              .update({
                current_lat: payload.latitude,
                current_lng: payload.longitude,
                updated_at: new Date().toISOString(),
              })
              .eq('id', driverId);
          }
        } catch (dbErr) {
          console.warn('[useDriverTracking] Error en persistencia periódica DB:', dbErr);
        }
      }
    },
    [rideId, driverId]
  );

  // Iniciar / detener rastreo según `isActive`
  useEffect(() => {
    if (!isActive) {
      // Detener tracking nativo
      if (nativeWatcherIdRef.current) {
        BackgroundGeolocation.removeWatcher({ id: nativeWatcherIdRef.current }).catch(console.error);
        nativeWatcherIdRef.current = null;
      }
      // Detener tracking web
      if (webWatchIdRef.current !== null && typeof navigator !== 'undefined') {
        navigator.geolocation.clearWatch(webWatchIdRef.current);
        webWatchIdRef.current = null;
      }
      setIsTracking(false);
      return;
    }

    let isMounted = true;
    setIsTracking(true);
    setTrackingError(null);

    // DETERMINAR SI ESTAMOS EN PLATAFORMA NATIVA (ANDROID/IOS) O EN WEB (PC/DEV)
    const isNative = Capacitor.isNativePlatform();

    if (isNative) {
      // 1. Geolocalización en Segundo Plano Nativa
      BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: 'Servicio de entrega en curso',
          backgroundMessage: 'Transmitiendo ubicación en segundo plano...',
          requestPermissions: true,
          stale: false,
          distanceFilter: distanceFilterMeters,
        },
        (location, error) => {
          if (error) {
            console.error('[useDriverTracking] Error en BackgroundGeolocation nativo:', error);
            if (isMounted) setTrackingError(error.message || 'Error en GPS nativo');
            return;
          }
          if (location && isMounted) {
            handleLocationUpdate({
              latitude: location.latitude,
              longitude: location.longitude,
              bearing: location.bearing ?? null,
              speed: location.speed ?? null,
            });
          }
        }
      )
        .then((watcherId) => {
          if (isMounted) {
            nativeWatcherIdRef.current = watcherId;
          } else {
            BackgroundGeolocation.removeWatcher({ id: watcherId }).catch(console.error);
          }
        })
        .catch((err) => {
          console.error('[useDriverTracking] Fallo al iniciar watcher nativo:', err);
          if (isMounted) setTrackingError(err.message || 'Error al iniciar GPS nativo');
        });
    } else {
      // 2. Fallback Web para Desarrollo en PC (Vite / Navegador)
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        console.log('[useDriverTracking] Iniciando fallback con navigator.geolocation.watchPosition');
        const watchId = navigator.geolocation.watchPosition(
          (pos) => {
            if (isMounted) {
              handleLocationUpdate({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                bearing: pos.coords.heading ?? null,
                speed: pos.coords.speed ?? null,
              });
            }
          },
          (err) => {
            console.warn('[useDriverTracking] Error en navigator.geolocation:', err.message);
            if (isMounted) setTrackingError(err.message);
          },
          {
            enableHighAccuracy: true,
            maximumAge: 5000,
            timeout: 10000,
          }
        );
        webWatchIdRef.current = watchId;
      } else {
        setTrackingError('Geolocalización no soportada en este entorno web.');
      }
    }

    return () => {
      isMounted = false;
      if (nativeWatcherIdRef.current) {
        BackgroundGeolocation.removeWatcher({ id: nativeWatcherIdRef.current }).catch(console.error);
        nativeWatcherIdRef.current = null;
      }
      if (webWatchIdRef.current !== null && typeof navigator !== 'undefined') {
        navigator.geolocation.clearWatch(webWatchIdRef.current);
        webWatchIdRef.current = null;
      }
      setIsTracking(false);
    };
  }, [isActive, distanceFilterMeters, handleLocationUpdate]);

  return {
    currentLocation,
    isTracking,
    trackingError,
  };
}
