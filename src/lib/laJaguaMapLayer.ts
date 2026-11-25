import type { ExpressionSpecification, Map } from "maplibre-gl";

export const LA_JAGUA_CENTER: [number, number] = [-73.3375, 9.5612];
export const LA_JAGUA_PITCH = 0;
export const LA_JAGUA_BEARING = 0;
export const LA_JAGUA_STYLE_DARK =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

const OPENFREEMAP_PLANET_URL = "https://tiles.openfreemap.org/planet";

export const BUILDING_HEIGHT_EXPR: ExpressionSpecification = [
  "coalesce",
  ["get", "h"],
  ["get", "altura_m"],
  ["get", "height"],
  3.2,
];

/**
 * Mantiene el mapa en vista 2D plana y limpia (sin extrusión 3D ni inclinación).
 */
export function setMap3DMode(map: Map, _is3D?: boolean): void {
  try {
    map.easeTo({
      pitch: 0,
      bearing: 0,
      duration: 300,
    });
  } catch {}
}

/**
 * Oculta todas las capas de edificios / casas del mapa base
 * para mantener un mapa limpio, 2D y enfocado en vías y lugares.
 */
function hideBasemapBuildingLayers(map: Map): void {
  try {
    const style = map.getStyle();
    const layers = style?.layers || [];
    for (const layer of layers) {
      const idLower = layer.id.toLowerCase();
      const sourceLayer = String((layer as any)["source-layer"] || "").toLowerCase();
      if (
        idLower.includes("building") ||
        idLower.includes("housenumber") ||
        idLower.includes("casas") ||
        idLower.includes("terrenos") ||
        sourceLayer === "buildings" ||
        sourceLayer === "building"
      ) {
        if (map.getLayer(layer.id)) {
          map.setLayoutProperty(layer.id, "visibility", "none");
        }
      }
    }
  } catch {}
}

/**
 * Aplica una paleta oscura gris mate (sin tinte azul) y ensancha todas las vías
 * para máxima claridad y legibilidad en conducción y ubicación.
 */
function styleMatteDarkBasemapAndWiderRoads(map: Map): void {
  // 1. Fondo y áreas base en gris mate neutro (cero azulado)
  const fillOverrides: Array<[string, "background-color" | "fill-color", string]> = [
    ["background", "background-color", "#111113"],
    ["landcover", "fill-color", "#151a17"],
    ["park_national_park", "fill-color", "#152019"],
    ["park_nature_reserve", "fill-color", "#152019"],
    ["landuse_residential", "fill-color", "#141417"],
    ["landuse", "fill-color", "#18181b"],
    ["water", "fill-color", "#1a1e22"],
    ["water_shadow", "fill-color", "#14171a"],
  ];

  for (const [layerId, prop, value] of fillOverrides) {
    if (!map.getLayer(layerId)) continue;
    try {
      map.setPaintProperty(layerId, prop, value);
    } catch {}
  }

  // 2. Calles y avenidas más anchas en gris asfalto mate (reemplazando el tono azulado original)
  const roadStyles: Record<
    string,
    { color: string; width: ExpressionSpecification }
  > = {
    road_service_case: {
      color: "#1a1a1d",
      width: ["interpolate", ["linear"], ["zoom"], 14, 2.5, 15, 4.5, 16, 7.5, 17, 11, 18, 15],
    },
    road_service_fill: {
      color: "#27272b",
      width: ["interpolate", ["linear"], ["zoom"], 14, 1.8, 15, 3.2, 16, 5.5, 17, 8.5, 18, 12],
    },
    road_minor_case: {
      color: "#1b1b1f",
      width: ["interpolate", ["linear"], ["zoom"], 12, 1.2, 14, 4.2, 15, 6.8, 16, 10.2, 17, 15.5, 18, 21],
    },
    road_minor_fill: {
      color: "#2b2b30",
      width: ["interpolate", ["linear"], ["zoom"], 12, 0.8, 14, 3.2, 15, 5.4, 16, 8.4, 17, 13, 18, 18],
    },
    road_sec_case_noramp: {
      color: "#1b1b1f",
      width: ["interpolate", ["linear"], ["zoom"], 11, 1.8, 13, 5, 14, 8, 15, 10.8, 16, 14, 17, 19.5, 18, 26],
    },
    road_sec_fill_noramp: {
      color: "#36363c",
      width: ["interpolate", ["linear"], ["zoom"], 11, 1.2, 13, 3.8, 14, 6.2, 15, 8.8, 16, 11.8, 17, 16.8, 18, 22.5],
    },
    road_pri_case_noramp: {
      color: "#1c1c20",
      width: ["interpolate", ["linear"], ["zoom"], 10, 1.8, 13, 6.5, 14, 9.5, 15, 12.8, 16, 16.5, 17, 22, 18, 29],
    },
    road_pri_fill_noramp: {
      color: "#43434b",
      width: ["interpolate", ["linear"], ["zoom"], 10, 1.2, 13, 5, 14, 7.6, 15, 10.5, 16, 14, 17, 19, 18, 25],
    },
    road_trunk_case_noramp: {
      color: "#1d1d21",
      width: ["interpolate", ["linear"], ["zoom"], 10, 2, 13, 7, 14, 10.5, 15, 14, 16, 18, 17, 24, 18, 31],
    },
    road_trunk_fill_noramp: {
      color: "#4d4d56",
      width: ["interpolate", ["linear"], ["zoom"], 10, 1.4, 13, 5.4, 14, 8.4, 15, 11.5, 16, 15, 17, 20.5, 18, 27],
    },
    road_mot_case_noramp: {
      color: "#1d1d21",
      width: ["interpolate", ["linear"], ["zoom"], 10, 2.2, 13, 7.5, 14, 11, 15, 15, 16, 19, 17, 25, 18, 32],
    },
    road_mot_fill_noramp: {
      color: "#55555f",
      width: ["interpolate", ["linear"], ["zoom"], 10, 1.5, 13, 5.8, 14, 8.8, 15, 12.2, 16, 16, 17, 21.5, 18, 28],
    },
    bridge_minor_fill: {
      color: "#2b2b30",
      width: ["interpolate", ["linear"], ["zoom"], 14, 3.2, 15, 5.4, 16, 8.4, 17, 13, 18, 18],
    },
    bridge_sec_fill: {
      color: "#36363c",
      width: ["interpolate", ["linear"], ["zoom"], 13, 3.8, 14, 6.2, 15, 8.8, 16, 11.8, 17, 16.8, 18, 22.5],
    },
    bridge_pri_fill: {
      color: "#43434b",
      width: ["interpolate", ["linear"], ["zoom"], 13, 5, 14, 7.6, 15, 10.5, 16, 14, 17, 19, 18, 25],
    },
    bridge_trunk_fill: {
      color: "#4d4d56",
      width: ["interpolate", ["linear"], ["zoom"], 13, 5.4, 14, 8.4, 15, 11.5, 16, 15, 17, 20.5, 18, 27],
    },
  };

  for (const [layerId, cfg] of Object.entries(roadStyles)) {
    if (!map.getLayer(layerId)) continue;
    try {
      map.setPaintProperty(layerId, "line-color", cfg.color);
      map.setPaintProperty(layerId, "line-width", cfg.width);
    } catch {}
  }
}

function addOpenFreeMapPoiLayers(map: Map): void {
  try {
    if (!map.getSource("openfreemap-pois")) {
      map.addSource("openfreemap-pois", {
        type: "vector",
        url: OPENFREEMAP_PLANET_URL,
      });
    }
  } catch {
    return;
  }

  const nameField: ExpressionSpecification = [
    "coalesce",
    ["get", "name:es"],
    ["get", "name"],
    ["get", "name:latin"],
  ];

  const publicClasses = [
    "school",
    "college",
    "university",
    "hospital",
    "clinic",
    "pharmacy",
    "doctors",
    "dentist",
    "place_of_worship",
    "town_hall",
    "police",
    "fire_station",
    "post",
    "library",
    "stadium",
    "park",
    "pitch",
    "playground",
    "bank",
    "atm",
    "bus",
    "railway",
    "museum",
    "theatre",
    "cinema",
    "attraction",
    "monument",
    "zoo",
    "swimming_pool",
    "amusement_ride",
    "aquarium",
    "art_gallery",
  ];

  const hotelClasses = ["lodging", "campsite"];

  const publicFilter: any = [
    "all",
    ["has", "name"],
    ["in", ["get", "class"], ["literal", publicClasses]],
  ];

  const hotelFilter: any = [
    "all",
    ["has", "name"],
    ["in", ["get", "class"], ["literal", hotelClasses]],
  ];

  const commerceFilter: any = [
    "all",
    ["has", "name"],
    [
      "!",
      [
        "in",
        ["get", "class"],
        ["literal", [...publicClasses, ...hotelClasses, "cemetery", "water"]],
      ],
    ],
  ];

  // Puntos discretos de ubicación
  const dotConfigs: Array<{ id: string; filter: any; color: string; minzoom: number }> = [
    { id: "ofm-commerce-dots", filter: commerceFilter, color: "#fbbf24", minzoom: 13.5 },
    { id: "ofm-hotel-dots", filter: hotelFilter, color: "#a78bfa", minzoom: 13.0 },
    { id: "ofm-public-dots", filter: publicFilter, color: "#38bdf8", minzoom: 12.8 },
  ];

  for (const cfg of dotConfigs) {
    if (map.getLayer(cfg.id)) continue;
    try {
      map.addLayer({
        id: cfg.id,
        type: "circle",
        source: "openfreemap-pois",
        "source-layer": "poi",
        minzoom: cfg.minzoom,
        filter: cfg.filter,
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 13, 2.5, 17, 4.2],
          "circle-color": cfg.color,
          "circle-stroke-color": "#0c0c0e",
          "circle-stroke-width": 1.3,
          "circle-opacity": 0.95,
        },
      });
    } catch {}
  }

  // Etiquetas de lugares públicos
  if (!map.getLayer("ofm-public-labels")) {
    try {
      map.addLayer({
        id: "ofm-public-labels",
        type: "symbol",
        source: "openfreemap-pois",
        "source-layer": "poi",
        minzoom: 12.2,
        filter: publicFilter,
        layout: {
          "text-field": nameField,
          "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 12.2, 9.5, 15, 11, 17.5, 12.5],
          "text-anchor": "top",
          "text-offset": [0, 0.55],
          "text-max-width": 9,
          "text-padding": 3,
          "symbol-sort-key": 1,
        },
        paint: {
          "text-color": "#7dd3fc",
          "text-halo-color": "#0c0c0e",
          "text-halo-width": 2,
        },
      });
    } catch {}
  }

  // Etiquetas de hoteles y hospedajes
  if (!map.getLayer("ofm-hotel-labels")) {
    try {
      map.addLayer({
        id: "ofm-hotel-labels",
        type: "symbol",
        source: "openfreemap-pois",
        "source-layer": "poi",
        minzoom: 12.5,
        filter: hotelFilter,
        layout: {
          "text-field": nameField,
          "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 9.5, 15.5, 11, 17.5, 12.5],
          "text-anchor": "top",
          "text-offset": [0, 0.55],
          "text-max-width": 9,
          "text-padding": 3,
          "symbol-sort-key": 2,
        },
        paint: {
          "text-color": "#c4b5fd",
          "text-halo-color": "#0c0c0e",
          "text-halo-width": 2,
        },
      });
    } catch {}
  }

  // Etiquetas de tiendas, supermercados, restaurantes, droguerías y comercios
  if (!map.getLayer("ofm-commerce-labels")) {
    try {
      map.addLayer({
        id: "ofm-commerce-labels",
        type: "symbol",
        source: "openfreemap-pois",
        "source-layer": "poi",
        minzoom: 12.8,
        filter: commerceFilter,
        layout: {
          "text-field": nameField,
          "text-font": ["Montserrat Medium", "Open Sans Regular", "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 12.8, 9.5, 15.5, 11, 17.5, 12],
          "text-anchor": "top",
          "text-offset": [0, 0.55],
          "text-max-width": 9,
          "text-padding": 3,
          "symbol-sort-key": 3,
        },
        paint: {
          "text-color": "#fcd34d",
          "text-halo-color": "#0c0c0e",
          "text-halo-width": 2,
        },
      });
    } catch {}
  }
}

function enhanceBasemapLabelsAndPlaces(map: Map): void {
  // 1. Ocultar cualquier vector de casas / edificios del estilo base
  hideBasemapBuildingLayers(map);

  // 2. Aplicar tonos gris mate y ensanchar vías
  styleMatteDarkBasemapAndWiderRoads(map);

  // 3. Nombres de calles y carreras nítidos en gris mate oscuro
  const roadZoomConfig: Record<string, number> = {
    roadname_minor: 14.0,
    roadname_sec: 13.0,
    roadname_pri: 12.5,
    roadname_major: 11.5,
  };

  for (const [layerId, minZoom] of Object.entries(roadZoomConfig)) {
    if (!map.getLayer(layerId)) continue;
    try {
      map.setLayerZoomRange(layerId, minZoom, 24);
      map.setLayoutProperty(layerId, "symbol-spacing", 160);
      map.setLayoutProperty(layerId, "text-padding", 2);
      map.setLayoutProperty(layerId, "text-allow-overlap", false);
      map.setLayoutProperty(layerId, "text-size", [
        "interpolate",
        ["linear"],
        ["zoom"],
        13.5,
        10,
        16,
        11.5,
        18,
        13,
      ]);
      map.setPaintProperty(layerId, "text-color", "#e4e4e7");
      map.setPaintProperty(layerId, "text-halo-color", "#0c0c0e");
      map.setPaintProperty(layerId, "text-halo-width", 2);
    } catch {}
  }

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

  // 4. Realzar nombres de barrios, sectores y localidades
  const placeLayers = [
    "place_suburbs",
    "place_suburb",
    "place_neighbourhood",
    "place_hamlet",
    "place_villages",
    "place_village",
    "place_town",
  ];
  for (const placeId of placeLayers) {
    if (!map.getLayer(placeId)) continue;
    try {
      map.setPaintProperty(placeId, "text-color", "#f4f4f5");
      map.setPaintProperty(placeId, "text-halo-color", "#0c0c0e");
      map.setPaintProperty(placeId, "text-halo-width", 2.2);
    } catch {}
  }

  // 5. Mejorar visibilidad de parques y estadios existentes
  for (const poiId of ["poi_park", "poi_stadium"]) {
    if (!map.getLayer(poiId)) continue;
    try {
      map.setLayerZoomRange(poiId, 12.2, 24);
      map.setLayoutProperty(poiId, "text-size", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12.5,
        10,
        15.5,
        12,
      ]);
      map.setPaintProperty(
        poiId,
        "text-color",
        poiId === "poi_park" ? "#4ade80" : "#e4e4e7"
      );
      map.setPaintProperty(poiId, "text-halo-color", "#0c0c0e");
      map.setPaintProperty(poiId, "text-halo-width", 2);
    } catch {}
  }

  // 6. Capa global de POIs (tiendas, hoteles, restaurantes, colegios, hospitales, bancos, iglesias) vía OpenFreeMap (OSM)
  addOpenFreeMapPoiLayers(map);

  // 7. Fallback complementario desde protomaps (Carto)
  if (!map.getSource("protomaps")) return;

  const publicKinds = [
    "school",
    "college",
    "university",
    "kindergarten",
    "hospital",
    "clinic",
    "pharmacy",
    "doctors",
    "dentist",
    "place_of_worship",
    "church",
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
    "atm",
    "bus_station",
    "museum",
    "theatre",
    "cinema",
    "government",
    "courthouse",
  ];

  const hotelKinds = [
    "hotel",
    "motel",
    "guest_house",
    "hostel",
    "lodging",
    "camp_site",
    "resort",
  ];

  if (!map.getLayer("public-places-pois")) {
    try {
      map.addLayer({
        id: "public-places-pois",
        type: "symbol",
        source: "protomaps",
        "source-layer": "pois",
        minzoom: 12.5,
        filter: ["all", ["has", "name"], ["in", ["get", "kind"], ["literal", publicKinds]]],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 9.5, 16, 11.5],
          "text-max-width": 9,
          "text-padding": 3,
        },
        paint: {
          "text-color": "#7dd3fc",
          "text-halo-color": "#0c0c0e",
          "text-halo-width": 2,
        },
      });
    } catch {}
  }

  if (!map.getLayer("hotel-places-pois")) {
    try {
      map.addLayer({
        id: "hotel-places-pois",
        type: "symbol",
        source: "protomaps",
        "source-layer": "pois",
        minzoom: 12.8,
        filter: ["all", ["has", "name"], ["in", ["get", "kind"], ["literal", hotelKinds]]],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 12.8, 9.5, 16, 11.5],
          "text-max-width": 9,
          "text-padding": 3,
        },
        paint: {
          "text-color": "#c4b5fd",
          "text-halo-color": "#0c0c0e",
          "text-halo-width": 2,
        },
      });
    } catch {}
  }

  if (!map.getLayer("commerce-places-pois")) {
    try {
      map.addLayer({
        id: "commerce-places-pois",
        type: "symbol",
        source: "protomaps",
        "source-layer": "pois",
        minzoom: 13.0,
        filter: [
          "all",
          ["has", "name"],
          [
            "!",
            [
              "in",
              ["get", "kind"],
              ["literal", [...publicKinds, ...hotelKinds, "water", "park", "stadium", "cemetery"]],
            ],
          ],
        ],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Montserrat Medium", "Open Sans Regular", "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 13.0, 9.5, 16, 11.5],
          "text-max-width": 9,
          "text-padding": 3,
        },
        paint: {
          "text-color": "#fcd34d",
          "text-halo-color": "#0c0c0e",
          "text-halo-width": 2,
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
 * Configura el mapa oscuro mate 2D de Traigo:
 * - Cero vectores de casas / edificios
 * - Calles más anchas en gris asfalto mate (sin tinte azul)
 * - Etiquetas de tiendas, hoteles, restaurantes y lugares públicos (OpenFreeMap + Protomaps)
 */
export function addLaJagua3DLayers(
  map: Map,
  _options: LaJaguaLayerOptions = {}
): void {
  enhanceBasemapLabelsAndPlaces(map);
}
