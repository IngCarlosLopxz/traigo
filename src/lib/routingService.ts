/**
 * Servicio de enrutamiento vial real (OSRM - Open Source Routing Machine)
 * Calcula la geometría exacta sobre calles y carreteras (GeoJSON LineString)
 * evitando líneas rectas artificiales o cortes a través de manzanas.
 */

// Memoria caché en ejecución para evitar solicitudes repetidas sobre las mismas coordenadas
const routeCache = new Map<string, [number, number][]>();

const OSRM_ENDPOINTS = [
  "https://router.project-osrm.org/route/v1/driving",
  "https://routing.openstreetmap.de/routed-car/route/v1/driving",
];

/**
 * Consulta la geometría de la ruta vial entre dos coordenadas [longitud, latitud].
 * Incluye timeout automático, rotación de servidores espejo (fallback) y logs detallados.
 * NUNCA devuelve líneas rectas de 2 puntos si falla OSRM; devuelve [] para evitar atravesar manzanas.
 */
export async function getStreetRoute(
  start: [number, number],
  end: [number, number],
  timeoutMs = 6000
): Promise<[number, number][]> {
  if (!start || !end || (start[0] === end[0] && start[1] === end[1])) {
    return [];
  }

  // Redondear a 5 decimales (~1 metro) para la clave de caché
  const cacheKey = `${start[0].toFixed(5)},${start[1].toFixed(5)}->${end[0].toFixed(5)},${end[1].toFixed(5)}`;
  const cached = routeCache.get(cacheKey);
  if (cached && cached.length > 2) {
    return cached;
  }

  for (let i = 0; i < OSRM_ENDPOINTS.length; i++) {
    const endpoint = OSRM_ENDPOINTS[i];
    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), timeoutMs);

    const url = `${endpoint}/${start[0]},${start[1]};${end[0]},${end[1]}?overview=full&geometries=geojson`;

    try {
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
        const rawCoords = data.routes[0].geometry.coordinates as [number, number][];
        // Conectar desde el punto exacto de inicio hasta el punto exacto del usuario (ej. dentro de una casa)
        // para que la barra de ruta cruce desde la calle hasta el puntico verde sin dejar espacio vacío adelante.
        const coords: [number, number][] = [...rawCoords];
        const first = coords[0];
        if (!first || Math.abs(first[0] - start[0]) > 1e-6 || Math.abs(first[1] - start[1]) > 1e-6) {
          coords.unshift([start[0], start[1]]);
        }
        const last = coords[coords.length - 1];
        if (!last || Math.abs(last[0] - end[0]) > 1e-6 || Math.abs(last[1] - end[1]) > 1e-6) {
          coords.push([end[0], end[1]]);
        }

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
      // Continúa automáticamente al siguiente endpoint espejo
    }
  }

  // Devolver array vacío: NUNCA retornar una línea recta de 2 puntos que atraviese manzanas
  return [];
}
