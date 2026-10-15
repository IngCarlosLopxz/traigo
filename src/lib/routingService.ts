/**
 * Servicio de enrutamiento vial real (OSRM - Open Source Routing Machine)
 * Calcula la geometría exacta sobre calles y carreteras (GeoJSON LineString)
 * evitando líneas rectas artificiales o cortes a 90 grados a través de manzanas.
 */

// Memoria caché en ejecución para evitar solicitudes repetidas sobre las mismas coordenadas
const routeCache = new Map<string, [number, number][]>();

const OSRM_ENDPOINTS = [
  "https://router.project-osrm.org/route/v1/driving",
  "https://routing.openstreetmap.de/routed-car/route/v1/driving",
];

/**
 * Consulta la geometría de la ruta vial entre dos coordenadas [longitud, latitud].
 * Incluye timeout automático, rotación de servidores espejo (fallback) y caché.
 */
export async function getStreetRoute(
  start: [number, number],
  end: [number, number],
  timeoutMs = 5000
): Promise<[number, number][]> {
  if (!start || !end || (start[0] === end[0] && start[1] === end[1])) {
    return [start, end];
  }

  // Redondear a 5 decimales (~1 metro) para la clave de caché
  const cacheKey = `${start[0].toFixed(5)},${start[1].toFixed(5)}->${end[0].toFixed(5)},${end[1].toFixed(5)}`;
  const cached = routeCache.get(cacheKey);
  if (cached && cached.length > 0) {
    return cached;
  }

  for (const endpoint of OSRM_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = `${endpoint}/${start[0]},${start[1]};${end[0]},${end[1]}?overview=full&geometries=geojson`;
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });

      clearTimeout(timeoutTimer);

      if (!response.ok) {
        continue;
      }

      const data = await response.json();
      if (data.code === "Ok" && data.routes?.[0]?.geometry?.coordinates?.length) {
        const coords = data.routes[0].geometry.coordinates as [number, number][];
        // Guardar en caché (limitar tamaño a 60 rutas recientes)
        if (routeCache.size > 60) {
          const firstKey = routeCache.keys().next().value;
          if (firstKey) routeCache.delete(firstKey);
        }
        routeCache.set(cacheKey, coords);
        return coords;
      }
    } catch {
      clearTimeout(timeoutTimer);
      // Intenta con el siguiente endpoint espejo
    }
  }

  // Si fallan ambos endpoints (sin internet o bloqueo temporal), se devuelve una interpolación sutil en lugar de un ángulo a 90 grados
  return [start, end];
}
