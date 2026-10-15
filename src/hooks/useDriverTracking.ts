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

// Payload ultraligero para minimizar consumo de Egress en Supabase Realtime
export interface CompactLocationPayload {
  lat: number;
  lng: number;
  b: number; // bearing
  s: number; // speed
  t: number; // timestamp
}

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
  distanceFilterMeters?: number; // default 20m para bajo consumo
}

export function useDriverTracking({
  rideId,
  driverId,
  isActive = false,
  distanceFilterMeters = 20, // 20 metros para reducir drásticamente el tráfico de red
}: UseDriverTrackingProps) {
  const [currentLocation, setCurrentLocation] = useState<DriverLocation | null>(null);
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // Filtro de bearing en semáforos: guardar el último ángulo válido
  const lastValidBearingRef = useRef<number>(0);
  
  // Throttle estricto de emisión en tiempo real (mínimo 5 segundos entre paquetes)
  const lastBroadcastTimeRef = useRef<number>(0);
  const MIN_BROADCAST_INTERVAL_MS = 5000; // 5 segundos

  // Control de persistencia híbrida en DB (cada 25 segundos para ahorrar escrituras)
  const lastDbPersistTimeRef = useRef<number>(0);
  const DB_PERSIST_INTERVAL_MS = 25000; // 25s

  // Referencias a watchers y canal
  const nativeWatcherIdRef = useRef<string | null>(null);
  const webWatchIdRef = useRef<number | null>(null);
  const channelRef = useRef<any>(null);

  // Inicializar canal de Supabase Realtime Broadcast únicamente si hay un rideId específico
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
          self: false, // No reenviarse a sí mismo para ahorrar 50% del ancho de banda de salida
          ack: false,  // Máxima velocidad y sin overhead de confirmación
        },
      },
    });

    channel.subscribe();
    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [rideId]);

  // Función procesadora unificada con filtrado estricto
  const handleLocationUpdate = useCallback(
    async (coords: {
      latitude: number;
      longitude: number;
      bearing?: number | null;
      speed?: number | null;
    }) => {
      const now = Date.now();
      const speed = coords.speed && coords.speed > 0 ? coords.speed : 0;

      // Filtro de rumbo en reposo
      let validBearing = lastValidBearingRef.current;
      if (coords.bearing !== undefined && coords.bearing !== null) {
        if (speed >= 1 || coords.bearing !== 0) {
          validBearing = coords.bearing;
          lastValidBearingRef.current = validBearing;
        }
      }

      const fullLocation: DriverLocation = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        bearing: validBearing,
        speed,
        timestamp: now,
      };

      setCurrentLocation(fullLocation);

      // 1. EMISIÓN EN TIEMPO REAL CON THROTTLE TEMPORAL (Mínimo 5s entre envíos)
      if (channelRef.current && rideId) {
        if (now - lastBroadcastTimeRef.current >= MIN_BROADCAST_INTERVAL_MS) {
          lastBroadcastTimeRef.current = now;

          // Payload ultraligero abreviado (ahorra hasta 70% de bytes por frame)
          const compactPayload: CompactLocationPayload = {
            lat: Number(coords.latitude.toFixed(6)),
            lng: Number(coords.longitude.toFixed(6)),
            b: Math.round(validBearing),
            s: Math.round(speed * 10) / 10,
            t: now,
          };

          channelRef.current.send({
            type: 'broadcast',
            event: 'location_update',
            payload: compactPayload,
          });
        }
      }

      // 2. PERSISTENCIA HÍBRIDA EN DB (THROTTLE 25s)
      if (now - lastDbPersistTimeRef.current >= DB_PERSIST_INTERVAL_MS) {
        lastDbPersistTimeRef.current = now;
        try {
          if (rideId) {
            await supabase
              .from('orders')
              .update({
                driver_lat: coords.latitude,
                driver_lng: coords.longitude,
                driver_bearing: validBearing,
                updated_at: new Date().toISOString(),
              })
              .eq('id', rideId);
          } else if (driverId) {
            await supabase
              .from('profiles')
              .update({
                current_lat: coords.latitude,
                current_lng: coords.longitude,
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
      if (nativeWatcherIdRef.current) {
        BackgroundGeolocation.removeWatcher({ id: nativeWatcherIdRef.current }).catch(console.error);
        nativeWatcherIdRef.current = null;
      }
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

    const isNative = Capacitor.isNativePlatform();

    if (isNative) {
      BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: 'Servicio de entrega en curso',
          backgroundMessage: 'Transmitiendo ubicación con optimización de datos...',
          requestPermissions: true,
          stale: false,
          distanceFilter: distanceFilterMeters, // Configurado en 20m para bajo consumo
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
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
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
