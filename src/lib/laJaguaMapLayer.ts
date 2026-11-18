import type { ExpressionSpecification, Map } from "maplibre-gl";

export const LA_JAGUA_CENTER: [number, number] = [-73.3375, 9.5612];
export const LA_JAGUA_PITCH = 52;
export const LA_JAGUA_BEARING = -15;
export const LA_JAGUA_STYLE_DARK =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

export const BUILDING_HEIGHT_EXPR: ExpressionSpecification = [
  "+",
  [
    "interpolate",
    ["linear"],
    ["coalesce", ["get", "area_m2"], 50],
    15,
    2.2,
    45,
    3.0,
    90,
    3.8,
    180,
    5.0,
    350,
    6.8,
    800,
    9.0,
  ],
  ["*", ["%", ["coalesce", ["get", "id"], 0], 4], 0.3],
];

export function setMap3DMode(map: Map, is3D: boolean): void {
  if (map.getLayer("casas-3d")) {
    map.setPaintProperty(
      "casas-3d",
      "fill-extrusion-height",
      is3D ? BUILDING_HEIGHT_EXPR : 0
    );
  }
  map.easeTo({
    pitch: is3D ? LA_JAGUA_PITCH : 0,
    bearing: is3D ? LA_JAGUA_BEARING : 0,
    duration: 500,
  });
}

export interface LaJaguaLayerOptions {
  isDark?: boolean;
  beforeId?: string;
}

/**
 * Agrega el límite municipal completo de La Jagua de Ibirico y todas las
 * edificaciones en 3D (sin números de casa ni nomenclatura).
 */
export function addLaJagua3DLayers(
  map: Map,
  options: LaJaguaLayerOptions = {}
): void {
  const { isDark = true, beforeId } = options;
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
    });
  }

  if (!map.getLayer("casas-3d")) {
    map.addLayer(
      {
        id: "casas-3d",
        type: "fill-extrusion",
        source: "casas-src",
        minzoom: 14,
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
}
