import type { ExpressionSpecification, Map } from "maplibre-gl";

export const LA_JAGUA_CENTER: [number, number] = [-73.3375, 9.5612];
export const LA_JAGUA_PITCH = 52;
export const LA_JAGUA_BEARING = -15;
export const LA_JAGUA_STYLE_DARK =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

export const BUILDING_HEIGHT_EXPR: ExpressionSpecification = [
  "coalesce",
  ["get", "h"],
  ["get", "altura_m"],
  ["get", "height"],
  3.2,
];

export function setMap3DMode(map: Map, is3D: boolean): void {
  if (map.getLayer("casas-2d")) {
    map.setLayoutProperty("casas-2d", "visibility", is3D ? "none" : "visible");
  }
  if (map.getLayer("casas-3d")) {
    map.setLayoutProperty("casas-3d", "visibility", is3D ? "visible" : "none");
  }
  map.easeTo({
    pitch: is3D ? LA_JAGUA_PITCH : 0,
    bearing: is3D ? LA_JAGUA_BEARING : 0,
    duration: 500,
  });
}

function enhanceBasemapLabelsAndPlaces(map: Map, isDark: boolean): void {
  const roadZoomConfig: Record<string, number> = {
    roadname_minor: 14.5,
    roadname_sec: 13.5,
    roadname_pri: 13,
    roadname_major: 12,
  };

  for (const [layerId, minZoom] of Object.entries(roadZoomConfig)) {
    if (!map.getLayer(layerId)) continue;
    try {
      map.setLayerZoomRange(layerId, minZoom, 24);
      map.setLayoutProperty(layerId, "symbol-spacing", 120);
      map.setLayoutProperty(layerId, "text-padding", 1);
      map.setLayoutProperty(layerId, "text-allow-overlap", [
        "step",
        ["zoom"],
        false,
        16.2,
        true,
      ]);
      map.setLayoutProperty(layerId, "text-size", [
        "interpolate",
        ["linear"],
        ["zoom"],
        14,
        10,
        16,
        11.5,
        18,
        13,
      ]);
      map.setPaintProperty(
        layerId,
        "text-color",
        isDark ? "#cbd5e1" : "#334155"
      );
      map.setPaintProperty(
        layerId,
        "text-halo-color",
        isDark ? "#0f172a" : "#ffffff"
      );
      map.setPaintProperty(layerId, "text-halo-width", 1.5);
    } catch {}
  }

  // Incluir calles peatonales, pasajes y vías locales con nombre que CartoDB oculta por defecto
  if (map.getLayer("roadname_minor")) {
    try {
      map.setFilter("roadname_minor", [
        "all",
        ["has", "name"],
        [
          "!",
          ["in", ["get", "kind"], ["literal", ["highway", "major_road"]]],
        ],
      ]);
    } catch {}
  }

  // Mejorar visibilidad de parques y estadios existentes
  for (const poiId of ["poi_park", "poi_stadium"]) {
    if (!map.getLayer(poiId)) continue;
    try {
      map.setLayerZoomRange(poiId, 13.5, 24);
      map.setLayoutProperty(poiId, "text-size", [
        "interpolate",
        ["linear"],
        ["zoom"],
        13.5,
        10,
        16,
        11.5,
      ]);
      map.setPaintProperty(
        poiId,
        "text-color",
        poiId === "poi_park"
          ? isDark
            ? "#4ade80"
            : "#15803d"
          : isDark
          ? "#e2e8f0"
          : "#334155"
      );
      map.setPaintProperty(
        poiId,
        "text-halo-color",
        isDark ? "#0f172a" : "#ffffff"
      );
      map.setPaintProperty(poiId, "text-halo-width", 1.5);
    } catch {}
  }

  // Agregar lugares públicos (colegios, hospitales, iglesias, alcaldía, plazas, etc.) desde protomaps
  if (map.getSource("protomaps") && !map.getLayer("public-places-pois")) {
    try {
      map.addLayer({
        id: "public-places-pois",
        type: "symbol",
        source: "protomaps",
        "source-layer": "pois",
        minzoom: 14.2,
        filter: [
          "all",
          ["has", "name"],
          [
            "in",
            ["get", "kind"],
            [
              "literal",
              [
                "school",
                "college",
                "university",
                "hospital",
                "clinic",
                "pharmacy",
                "place_of_worship",
                "townhall",
                "police",
                "fire_station",
                "post_office",
                "library",
                "community_centre",
                "playground",
                "sports_centre",
                "pitch",
                "marketplace",
                "bank",
                "bus_station",
                "museum",
                "theatre",
              ],
            ],
          ],
        ],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14.2,
            10,
            16.5,
            11.5,
          ],
          "text-max-width": 8,
          "text-padding": 3,
          "text-optional": true,
        },
        paint: {
          "text-color": isDark ? "#93c5fd" : "#1e40af",
          "text-halo-color": isDark ? "#0f172a" : "#ffffff",
          "text-halo-width": 1.6,
        },
      });
    } catch {}
  }
}

export interface LaJaguaLayerOptions {
  isDark?: boolean;
  is3D?: boolean;
  beforeId?: string;
}

/**
 * Agrega el límite municipal completo de La Jagua de Ibirico y todas las
 * edificaciones (en 2D por defecto, o extruidas en 3D cuando is3D es true).
 */
export function addLaJagua3DLayers(
  map: Map,
  options: LaJaguaLayerOptions = {}
): void {
  const { isDark = false, is3D = false, beforeId } = options;
  const resolvedBeforeId =
    beforeId && map.getLayer(beforeId) ? beforeId : undefined;

  if (!map.getSource("limite-src")) {
    map.addSource("limite-src", {
      type: "geojson",
      data: "/map/limite_municipal.geojson",
    });
  }

  if (!map.getLayer("limite-municipal")) {
    map.addLayer(
      {
        id: "limite-municipal",
        type: "line",
        source: "limite-src",
        paint: {
          "line-color": "#eab308",
          "line-width": 2,
          "line-opacity": 0.75,
          "line-dasharray": [4, 3],
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getSource("casas-src")) {
    map.addSource("casas-src", {
      type: "geojson",
      data: "/map/casas_numeradas.geojson",
      maxzoom: 17,
      buffer: 64,
      tolerance: 0.45,
    });
  }

  if (!map.getLayer("casas-2d")) {
    map.addLayer(
      {
        id: "casas-2d",
        type: "fill",
        source: "casas-src",
        minzoom: 14,
        layout: {
          visibility: is3D ? "none" : "visible",
        },
        paint: {
          "fill-color": isDark ? "#1e293b" : "#cbd5e1",
          "fill-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14,
            0,
            15.2,
            0.45,
            17,
            0.55,
          ],
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getLayer("casas-3d")) {
    map.addLayer(
      {
        id: "casas-3d",
        type: "fill-extrusion",
        source: "casas-src",
        minzoom: 14,
        layout: {
          visibility: is3D ? "visible" : "none",
        },
        paint: {
          "fill-extrusion-color": isDark ? "#1e293b" : "#cbd5e1",
          "fill-extrusion-height": BUILDING_HEIGHT_EXPR,
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14,
            0,
            15.2,
            0.45,
            17,
            0.55,
          ],
          "fill-extrusion-vertical-gradient": true,
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getLayer("casas-outline")) {
    map.addLayer(
      {
        id: "casas-outline",
        type: "line",
        source: "casas-src",
        minzoom: 15,
        paint: {
          "line-color": isDark
            ? "rgba(148, 163, 184, 0.35)"
            : "rgba(71, 85, 105, 0.32)",
          "line-width": 0.7,
          "line-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            15,
            0.15,
            17.5,
            0.45,
          ],
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getSource("entorno-natural-src")) {
    map.addSource("entorno-natural-src", {
      type: "geojson",
      data: "/map/entorno_natural.geojson",
    });
  }

  if (!map.getLayer("entorno-parques-fill")) {
    map.addLayer(
      {
        id: "entorno-parques-fill",
        type: "fill",
        source: "entorno-natural-src",
        filter: ["==", ["get", "clase"], "parque"],
        minzoom: 12,
        paint: {
          "fill-color": isDark ? "#14532d" : "#bbf7d0",
          "fill-opacity": isDark ? 0.38 : 0.55,
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getLayer("entorno-agua-fill")) {
    map.addLayer(
      {
        id: "entorno-agua-fill",
        type: "fill",
        source: "entorno-natural-src",
        filter: ["==", ["get", "clase"], "agua_poligono"],
        minzoom: 11,
        paint: {
          "fill-color": isDark ? "#0c4a6e" : "#bae6fd",
          "fill-opacity": 0.55,
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getLayer("entorno-agua-line")) {
    map.addLayer(
      {
        id: "entorno-agua-line",
        type: "line",
        source: "entorno-natural-src",
        filter: ["==", ["get", "clase"], "agua_linea"],
        minzoom: 12,
        paint: {
          "line-color": isDark ? "#0284c7" : "#38bdf8",
          "line-width": 1.6,
          "line-opacity": 0.65,
        },
      },
      resolvedBeforeId
    );
  }

  if (!map.getLayer("entorno-labels")) {
    map.addLayer(
      {
        id: "entorno-labels",
        type: "symbol",
        source: "entorno-natural-src",
        filter: ["!=", ["coalesce", ["get", "nombre"], ""], ""],
        minzoom: 13,
        layout: {
          "text-field": ["get", "nombre"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-padding": 2,
        },
        paint: {
          "text-color": isDark ? "#86efac" : "#166534",
          "text-halo-color": isDark ? "#0f172a" : "#ffffff",
          "text-halo-width": 1.6,
        },
      },
      resolvedBeforeId
    );
  }

  enhanceBasemapLabelsAndPlaces(map, isDark);
}
