import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  addLaJagua3DLayers,
  LA_JAGUA_BEARING,
  LA_JAGUA_CENTER,
  LA_JAGUA_PITCH,
  LA_JAGUA_STYLE_DARK,
} from '../lib/laJaguaMapLayer';
import { supabase } from '../lib/supabase';

// Corrección de bug angular 360° en JS: módulo positivo real
function lerpAngle(start: number, end: number, t: number): number {
  const diff = ((((end - start) % 360) + 540) % 360) - 180;
  return (start + diff * t + 360) % 360;
}

// Interpolación lineal estándar para latitud y longitud
function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

interface PassengerTrackingMapProps {
  rideId: string;
  initialDriverPosition?: {
    latitude: number;
    longitude: number;
    bearing?: number;
  } | null;
  pickupLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
  } | null;
  destinationLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
  } | null;
  className?: string;
}

export const PassengerTrackingMap: React.FC<PassengerTrackingMapProps> = ({
  rideId,
  initialDriverPosition,
  pickupLocation,
  destinationLocation,
  className = 'w-full h-full min-h-[350px] rounded-2xl overflow-hidden',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const driverMarkerRef = useRef<maplibregl.Marker | null>(null);
  const pickupMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);

  // Estados de animación e interpolación fluida
  const prevCoordsRef = useRef<{ lat: number; lng: number; bearing: number } | null>(null);
  const targetCoordsRef = useRef<{ lat: number; lng: number; bearing: number } | null>(null);
  const currentRenderedCoordsRef = useRef<{ lat: number; lng: number; bearing: number } | null>(null);
  const animationStartTimeRef = useRef<number>(0);
  const ANIMATION_DURATION_MS = 1200; // 1.2 segundos para una transición suave entre pings
  const animFrameIdRef = useRef<number | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [lastSpeed, setLastSpeed] = useState<number>(0);

  // Inicializar Mapa
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const defaultLat = initialDriverPosition?.latitude || pickupLocation?.latitude || LA_JAGUA_CENTER[1];
    const defaultLng = initialDriverPosition?.longitude || pickupLocation?.longitude || LA_JAGUA_CENTER[0];

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: LA_JAGUA_STYLE_DARK,
      center: [defaultLng, defaultLat],
      zoom: 16.5,
      pitch: LA_JAGUA_PITCH,
      maxPitch: 85,
      bearing: LA_JAGUA_BEARING,
    });

    map.on('load', () => {
      addLaJagua3DLayers(map, { isDark: true });
    });

    mapRef.current = map;

    // Crear marcador de vehículo con SVG rotativo
    const el = document.createElement('div');
    el.className = 'driver-marker-container';
    el.style.width = '44px';
    el.style.height = '44px';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.cursor = 'pointer';

    // SVG de Motocarro / Vehículo con sombra y diseño nítido
    el.innerHTML = `
      <div id="driver-icon-wrapper" style="
        width: 40px;
        height: 40px;
        background: #10b981;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 14px rgba(16, 185, 129, 0.45);
        border: 2.5px solid #ffffff;
        transition: transform 0.1s linear;
      ">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2L19 21L12 17L5 21L12 2Z" fill="#ffffff" />
        </svg>
      </div>
    `;

    const marker = new maplibregl.Marker({
      element: el,
      rotationAlignment: 'map',
      pitchAlignment: 'map',
    })
      .setLngLat([defaultLng, defaultLat])
      .addTo(map);

    driverMarkerRef.current = marker;

    if (initialDriverPosition) {
      const initial = {
        lat: initialDriverPosition.latitude,
        lng: initialDriverPosition.longitude,
        bearing: initialDriverPosition.bearing || 0,
      };
      prevCoordsRef.current = initial;
      targetCoordsRef.current = initial;
      currentRenderedCoordsRef.current = initial;
    }

    // Agregar marcador de punto de recogida si está presente
    if (pickupLocation) {
      const pickupEl = document.createElement('div');
      pickupEl.innerHTML = `
        <div style="background: #3b82f6; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
          <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
        </div>
      `;
      pickupMarkerRef.current = new maplibregl.Marker({ element: pickupEl })
        .setLngLat([pickupLocation.longitude, pickupLocation.latitude])
        .addTo(map);
    }

    // Agregar marcador de destino si está presente
    if (destinationLocation) {
      const destEl = document.createElement('div');
      destEl.innerHTML = `
        <div style="background: #ef4444; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
        </div>
      `;
      destMarkerRef.current = new maplibregl.Marker({ element: destEl })
        .setLngLat([destinationLocation.longitude, destinationLocation.latitude])
        .addTo(map);
    }

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Función de animación interpolada en requestAnimationFrame
  const animateMarkerStep = (timestamp: number) => {
    if (!animationStartTimeRef.current) {
      animationStartTimeRef.current = timestamp;
    }

    const elapsed = timestamp - animationStartTimeRef.current;
    const progress = Math.min(elapsed / ANIMATION_DURATION_MS, 1);

    if (prevCoordsRef.current && targetCoordsRef.current && driverMarkerRef.current) {
      const currentLat = lerp(prevCoordsRef.current.lat, targetCoordsRef.current.lat, progress);
      const currentLng = lerp(prevCoordsRef.current.lng, targetCoordsRef.current.lng, progress);
      const currentBearing = lerpAngle(prevCoordsRef.current.bearing, targetCoordsRef.current.bearing, progress);

      currentRenderedCoordsRef.current = { lat: currentLat, lng: currentLng, bearing: currentBearing };

      // Actualizar posición del marcador MapLibre
      driverMarkerRef.current.setLngLat([currentLng, currentLat]);

      // Rotar el SVG del auto con la orientación interpolada
      const iconWrapper = document.getElementById('driver-icon-wrapper');
      if (iconWrapper) {
        iconWrapper.style.transform = `rotate(${currentBearing}deg)`;
      }

      // Suavizar seguimiento de cámara
      if (mapRef.current && progress < 1) {
        mapRef.current.easeTo({
          center: [currentLng, currentLat],
          duration: 0,
        });
      }
    }

    if (progress < 1) {
      animFrameIdRef.current = requestAnimationFrame(animateMarkerStep);
    }
  };

  // Suscripción al Canal Broadcast de Supabase Realtime
  useEffect(() => {
    if (!rideId) return;

    const channelName = `tracking:ride-${rideId}`;
    const channel = supabase.channel(channelName);

    channel
      .on('broadcast', { event: 'location_update' }, ({ payload }: { payload: any }) => {
        if (!payload) return;

        // Soporte dual para payload compacto { lat, lng, b, s } o legacy { latitude, longitude, bearing, speed }
        const lat = typeof payload.lat === 'number' ? payload.lat : payload.latitude;
        const lng = typeof payload.lng === 'number' ? payload.lng : payload.longitude;
        const bearing = typeof payload.b === 'number' ? payload.b : (payload.bearing || 0);
        const speed = typeof payload.s === 'number' ? payload.s : (payload.speed || 0);

        if (typeof lat !== 'number' || typeof lng !== 'number') {
          return;
        }

        setLastSpeed(speed);

        // Configurar punto de partida y de llegada para la animación fluida
        const currentCoord = currentRenderedCoordsRef.current || {
          lat,
          lng,
          bearing,
        };

        prevCoordsRef.current = currentCoord;
        targetCoordsRef.current = {
          lat,
          lng,
          bearing,
        };

        // Iniciar loop fluido de interpolación
        if (animFrameIdRef.current) {
          cancelAnimationFrame(animFrameIdRef.current);
        }
        animationStartTimeRef.current = 0;
        animFrameIdRef.current = requestAnimationFrame(animateMarkerStep);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('connected');
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setConnectionStatus('disconnected');
        }
      });

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [rideId]);

  return (
    <div className={`relative ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Badge Flotante de Estado en Vivo */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-slate-900/85 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-700/60 shadow-lg text-xs font-semibold text-white">
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            connectionStatus === 'connected'
              ? 'bg-emerald-500 animate-pulse'
              : connectionStatus === 'connecting'
              ? 'bg-amber-400 animate-bounce'
              : 'bg-red-500'
          }`}
        />
        <span>
          {connectionStatus === 'connected'
            ? 'GPS En Vivo'
            : connectionStatus === 'connecting'
            ? 'Sintonizando señal...'
            : 'Reconectando señal...'}
        </span>
        {connectionStatus === 'connected' && lastSpeed > 0 && (
          <span className="text-emerald-400 font-mono ml-1">
            {(lastSpeed * 3.6).toFixed(0)} km/h
          </span>
        )}
      </div>
    </div>
  );
};
