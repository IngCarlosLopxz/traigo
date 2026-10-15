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
    console.log(`[OSRM Cache] Ruta recuperada de memoria (${cached.length} puntos): ${cacheKey}`);
    return cached;
  }

  for (let i = 0; i < OSRM_ENDPOINTS.length; i++) {
    const endpoint = OSRM_ENDPOINTS[i];
    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), timeoutMs);

    const url = `${endpoint}/${start[0]},${start[1]};${end[0]},${end[1]}?overview=full&geometries=geojson`;

    try {
      console.log(`[OSRM Request] Intento ${i + 1}/${OSRM_ENDPOINTS.length} -> ${url}`);
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });

      clearTimeout(timeoutTimer);

      if (!response.ok) {
        console.warn(`[OSRM Warning] Servidor ${endpoint} respondió con HTTP ${response.status} (${response.statusText})`);
        continue;
      }

      const data = await response.json();
      if (data.code === "Ok" && data.routes?.[0]?.geometry?.coordinates?.length) {
        const coords = data.routes[0].geometry.coordinates as [number, number][];
        console.log(`[OSRM Success] Ruta vial obtenida correctamente (${coords.length} puntos de calle) desde ${endpoint}`);

        // Guardar en caché (limitar tamaño a 60 rutas recientes)
        if (routeCache.size > 60) {
          const firstKey = routeCache.keys().next().value;
          if (firstKey) routeCache.delete(firstKey);
        }
        routeCache.set(cacheKey, coords);
        return coords;
      } else {
        console.warn(`[OSRM Warning] Respuesta sin geometría válida: code=${data.code}`);
      }
    } catch (err: any) {
      clearTimeout(timeoutTimer);
      if (err.name === "AbortError") {
        console.error(`[OSRM Timeout] El endpoint ${endpoint} superó el límite de ${timeoutMs}ms.`);
      } else {
        console.error(`[OSRM Error] Fallo al consultar ${endpoint}:`, err?.message || err);
      }
      // Continúa automáticamente al siguiente endpoint espejo
    }
  }

  console.error(`[OSRM Failure] Ningún servidor OSRM pudo calcular la ruta entre [${start}] y [${end}]. Se descarta la línea recta de fallback.`);
  // Devolver array vacío: NUNCA retornar una línea recta de 2 puntos que atraviese manzanas
  return [];
}
