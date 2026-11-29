import { Popup, type ExpressionSpecification, type Map } from "maplibre-gl";

export const LA_JAGUA_CENTER: [number, number] = [-73.3375, 9.5612];
export const LA_JAGUA_PITCH = 0;
export const LA_JAGUA_BEARING = 0;
export const LA_JAGUA_STYLE_DARK =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

const LOCAL_LA_JAGUA_PLACES_URL = "/map/la_jagua_places.geojson";
const LOCAL_LA_JAGUA_GREEN_ZONES_URL = "/map/la_jagua_green_zones.geojson";

const interactiveMapsBound = new WeakSet<Map>();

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
 * para mantener un mapa limpio, 2D y enfocado en vías, zonas verdes y lugares.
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
 * Encuentra la primera capa de vías del mapa base para insertar debajo
 * todas las zonas verdes, parques y huella urbana (sin tapar ninguna calle).
 */
function findFirstRoadLayerId(map: Map): string | undefined {
  try {
    const layers = map.getStyle()?.layers || [];
    for (const layer of layers) {
      const id = layer.id.toLowerCase();
      if (
        id.startsWith("road_") ||
        id.startsWith("tunnel_") ||
        id.startsWith("bridge_") ||
        id.includes("road_service") ||
        id.includes("road_minor")
      ) {
        return layer.id;
      }
    }
  } catch {}
  return undefined;
}

/**
 * Aplica paleta oscura mate con zonas verdes naturales estilo Google Maps Dark Mode
 * y ensancha todas las vías para máxima legibilidad.
 */
function styleMatteDarkBasemapAndWiderRoads(map: Map): void {
  // 1. Fondo y áreas base en gris mate neutro (cero verde fuera de La Jagua)
  const fillOverrides: Array<[string, "background-color" | "fill-color", string]> = [
    ["background", "background-color", "#111113"],
    ["landcover", "fill-color", "#141615"],
    ["park_national_park", "fill-color", "#141615"],
    ["park_nature_reserve", "fill-color", "#141615"],
    ["landuse_residential", "fill-color", "#141417"],
    ["landuse", "fill-color", "#16161a"],
    ["water", "fill-color", "#1a1e22"],
    ["water_shadow", "fill-color", "#14171a"],
  ];

  for (const [layerId, prop, value] of fillOverrides) {
    if (!map.getLayer(layerId)) continue;
    try {
      map.setPaintProperty(layerId, prop, value);
    } catch {}
  }

  // 2. Calles y avenidas más anchas en gris asfalto mate
  const roadStyles: Record<
    string,
    { color: string; width: ExpressionSpecification }
  > = {
    road_service_case: {
      color: "#1a1a1d",
      width: ["interpolate", ["linear"], ["zoom"], 14, 2.5, 15, 4.5, 16, 7.5, 17, 11, 18, 15],
    },
    road_service_fill: {
      color: "#29292f",
      width: ["interpolate", ["linear"], ["zoom"], 14, 1.8, 15, 3.2, 16, 5.5, 17, 8.5, 18, 12],
    },
    road_minor_case: {
      color: "#1b1b1f",
      width: ["interpolate", ["linear"], ["zoom"], 12, 1.2, 14, 4.2, 15, 6.8, 16, 10.2, 17, 15.5, 18, 21],
    },
    road_minor_fill: {
      color: "#2d2d33",
      width: ["interpolate", ["linear"], ["zoom"], 12, 0.8, 14, 3.2, 15, 5.4, 16, 8.4, 17, 13, 18, 18],
    },
    road_sec_case_noramp: {
      color: "#1b1b1f",
      width: ["interpolate", ["linear"], ["zoom"], 11, 1.8, 13, 5, 14, 8, 15, 10.8, 16, 14, 17, 19.5, 18, 26],
    },
    road_sec_fill_noramp: {
      color: "#383840",
      width: ["interpolate", ["linear"], ["zoom"], 11, 1.2, 13, 3.8, 14, 6.2, 15, 8.8, 16, 11.8, 17, 16.8, 18, 22.5],
    },
    road_pri_case_noramp: {
      color: "#1c1c20",
      width: ["interpolate", ["linear"], ["zoom"], 10, 1.8, 13, 6.5, 14, 9.5, 15, 12.8, 16, 16.5, 17, 22, 18, 29],
    },
    road_pri_fill_noramp: {
      color: "#45454e",
      width: ["interpolate", ["linear"], ["zoom"], 10, 1.2, 13, 5, 14, 7.6, 15, 10.5, 16, 14, 17, 19, 18, 25],
    },
    road_trunk_case_noramp: {
      color: "#1c1c20",
      width: ["interpolate", ["linear"], ["zoom"], 9, 2.2, 13, 7.5, 14, 10.5, 15, 14, 16, 18, 17, 23.5, 18, 31],
    },
    road_trunk_fill_noramp: {
      color: "#52525c",
      width: ["interpolate", ["linear"], ["zoom"], 9, 1.5, 13, 5.8, 14, 8.5, 15, 11.5, 16, 15, 17, 20, 18, 26.5],
    },
    road_mot_case_noramp: {
      color: "#1c1c20",
      width: ["interpolate", ["linear"], ["zoom"], 8, 2.2, 13, 8, 15, 14.5, 17, 24],
    },
    road_mot_fill_noramp: {
      color: "#575763",
      width: ["interpolate", ["linear"], ["zoom"], 8, 1.5, 13, 6, 15, 12, 17, 20],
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

/**
 * Dibuja únicamente los polígonos catastrales exactos de parques y escenarios deportivos
 * dentro del casco urbano de La Jagua de Ibirico (debajo de las calles, sin salirse de sus perímetros).
 */
function addLaJaguaGreenZonesLayers(map: Map): void {
  try {
    if (!map.getSource("traigo-green-zones")) {
      map.addSource("traigo-green-zones", {
        type: "geojson",
        data: LOCAL_LA_JAGUA_GREEN_ZONES_URL,
      });
    }
  } catch {
    return;
  }

  const beforeRoadId = findFirstRoadLayerId(map);

  // Parques, zonas verdes urbanas, plazas y canchas en verde pastel suave
  if (!map.getLayer("traigo-green-parks-fill")) {
    try {
      map.addLayer(
        {
          id: "traigo-green-parks-fill",
          type: "fill",
          source: "traigo-green-zones",
          filter: ["==", ["get", "layer"], "park"],
          paint: {
            "fill-color": "#6ba882",
            "fill-opacity": 0.22,
          },
        },
        beforeRoadId
      );
    } catch {}
  }

  if (!map.getLayer("traigo-green-parks-outline")) {
    try {
      map.addLayer(
        {
          id: "traigo-green-parks-outline",
          type: "line",
          source: "traigo-green-zones",
          filter: ["==", ["get", "layer"], "park"],
          paint: {
            "line-color": "#8ac4a0",
            "line-width": 0.8,
            "line-opacity": 0.24,
          },
        },
        beforeRoadId
      );
    } catch {}
  }
}

/**
 * Genera un pin tipo gota (teardrop) estilo Google Maps en canvas (retina @2x)
 * con borde blanco suave, punta inferior de anclaje y símbolo blanco nítido.
 */
function createGooglePoiPinImage(
  bgColor: string,
  drawGlyph: (ctx: CanvasRenderingContext2D) => void
): ImageData | null {
  if (typeof document === "undefined") return null;
  const width = 48; // 24px @ 2x
  const height = 56; // 28px @ 2x (incluye la punta del pin)
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const cx = width / 2;
  const cy = 22;
  const r = 17.5;

  // Sombra sutil bajo la punta
  ctx.beginPath();
  ctx.ellipse(cx, 50.5, 6.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.fill();

  // Forma de pin (gota) con contorno blanco
  const tracePinPath = (radius: number, tipY: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI * 0.78, Math.PI * 2.22, false);
    ctx.quadraticCurveTo(cx + radius * 0.45, tipY - 8, cx, tipY);
    ctx.quadraticCurveTo(cx - radius * 0.45, tipY - 8, cx - radius * Math.cos(Math.PI * 0.22), cy + radius * Math.sin(Math.PI * 0.22));
    ctx.closePath();
  };

  // Borde exterior blanco suave
  tracePinPath(r + 2.2, 50);
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fill();

  // Cuerpo interior con el color de categoría
  tracePinPath(r, 46.5);
  ctx.fillStyle = bgColor;
  ctx.fill();

  // Símbolo interior blanco centrado en (24, 22)
  ctx.save();
  ctx.translate(0, -2);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  drawGlyph(ctx);
  ctx.restore();

  return ctx.getImageData(0, 0, width, height);
}

function registerGoogleStylePoiIcons(map: Map): void {
  const iconSpecs: Array<{
    id: string;
    color: string;
    draw: (ctx: CanvasRenderingContext2D) => void;
  }> = [
    {
      // Parques y zonas verdes: Árbol de pino blanco sobre verde pastel suave
      id: "traigo-poi-park",
      color: "#529e6d",
      draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(24, 13);
        ctx.lineTo(16, 23.5);
        ctx.lineTo(20, 23.5);
        ctx.lineTo(15, 29.8);
        ctx.lineTo(33, 29.8);
        ctx.lineTo(28, 23.5);
        ctx.lineTo(32, 23.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(22.4, 29.8, 3.2, 4.2);
      },
    },
    {
      // Escenarios deportivos y canchas: Aro blanco sobre verde pastel suave
      id: "traigo-poi-sport",
      color: "#4b8f66",
      draw: (ctx) => {
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(24, 24, 6.2, 0, Math.PI * 2);
        ctx.stroke();
      },
    },
    {
      // Hospitales, clínicas, droguerías: Cruz médica blanca
      id: "traigo-poi-health",
      color: "#dc2626",
      draw: (ctx) => {
        ctx.fillRect(21.6, 15, 4.8, 18);
        ctx.fillRect(15, 21.6, 18, 4.8);
      },
    },
    {
      // Restaurantes, cafés, comidas rápidas: Tenedor y cuchillo
      id: "traigo-poi-food",
      color: "#ea580c",
      draw: (ctx) => {
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(18.5, 15);
        ctx.lineTo(18.5, 21.5);
        ctx.moveTo(16, 15);
        ctx.lineTo(16, 20);
        ctx.moveTo(21, 15);
        ctx.lineTo(21, 20);
        ctx.moveTo(16, 20);
        ctx.lineTo(21, 20);
        ctx.moveTo(18.5, 21.5);
        ctx.lineTo(18.5, 33);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(29, 15);
        ctx.lineTo(29, 33);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(28, 19, 2.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      // Tiendas, supermercados, centros comerciales: Bolsa de compras
      id: "traigo-poi-shop",
      color: "#2563eb",
      draw: (ctx) => {
        ctx.beginPath();
        ctx.roundRect(16, 20, 16, 13, 2.5);
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(24, 20, 4, Math.PI, 0);
        ctx.stroke();
      },
    },
    {
      // Hoteles y hospedajes: Cama
      id: "traigo-poi-hotel",
      color: "#db2777",
      draw: (ctx) => {
        ctx.fillRect(14.5, 19, 2.6, 13.5);
        ctx.fillRect(30.9, 22.5, 2.6, 10);
        ctx.fillRect(14.5, 27, 19, 2.8);
        ctx.beginPath();
        ctx.arc(19.5, 23.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(23, 22, 9.5, 4);
      },
    },
    {
      // Colegios, escuelas, institutos, SENA: Birrete
      id: "traigo-poi-education",
      color: "#475569",
      draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(24, 15.5);
        ctx.lineTo(13.5, 21.5);
        ctx.lineTo(24, 27);
        ctx.lineTo(34.5, 21.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(18.5, 25, 11, 5);
      },
    },
    {
      // Entidades públicas, notarías, alcaldía, terminales: Edificio cívico
      id: "traigo-poi-public",
      color: "#0284c7",
      draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(24, 14);
        ctx.lineTo(14.5, 20);
        ctx.lineTo(33.5, 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(16.2, 21.5, 2.6, 8.5);
        ctx.fillRect(22.7, 21.5, 2.6, 8.5);
        ctx.fillRect(29.2, 21.5, 2.6, 8.5);
        ctx.fillRect(14.5, 30.5, 19, 2.6);
      },
    },
    {
      // Iglesias y templos: Cruz
      id: "traigo-poi-worship",
      color: "#6366f1",
      draw: (ctx) => {
        ctx.fillRect(22.2, 14.5, 3.6, 19);
        ctx.fillRect(16.8, 20, 14.4, 3.6);
      },
    },
    {
      // Bancos, cajeros, giros: Símbolo $
      id: "traigo-poi-finance",
      color: "#0d9488",
      draw: (ctx) => {
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("$", 24, 24.5);
      },
    },
    {
      // Otros comercios y servicios: Punto blanco
      id: "traigo-poi-other",
      color: "#52525b",
      draw: (ctx) => {
        ctx.beginPath();
        ctx.arc(24, 24, 5, 0, Math.PI * 2);
        ctx.fill();
      },
    },
  ];

  for (const spec of iconSpecs) {
    if (map.hasImage(spec.id)) continue;
    const imgData = createGooglePoiPinImage(spec.color, spec.draw);
    if (imgData) {
      try {
        map.addImage(spec.id, imgData, { pixelRatio: 2 });
      } catch {}
    }
  }
}

const GROUP_LABELS_ES: Record<string, { label: string; badgeBg: string; badgeText: string }> = {
  park: { label: "Parque y zona verde", badgeBg: "rgba(22,163,74,0.2)", badgeText: "#86efac" },
  sport: { label: "Escenario deportivo", badgeBg: "rgba(21,128,61,0.22)", badgeText: "#86efac" },
  health: { label: "Salud y droguería", badgeBg: "rgba(220,38,38,0.2)", badgeText: "#fca5a5" },
  food: { label: "Restaurante y comida", badgeBg: "rgba(234,88,12,0.2)", badgeText: "#fdba74" },
  shop: { label: "Tienda y comercio", badgeBg: "rgba(37,99,235,0.2)", badgeText: "#93c5fd" },
  hotel: { label: "Hotel y hospedaje", badgeBg: "rgba(219,39,119,0.2)", badgeText: "#f9a8d4" },
  education: { label: "Educación", badgeBg: "rgba(71,85,105,0.3)", badgeText: "#cbd5e1" },
  public: { label: "Lugar público", badgeBg: "rgba(2,132,199,0.2)", badgeText: "#7dd3fc" },
  worship: { label: "Iglesia / Templo", badgeBg: "rgba(99,102,241,0.2)", badgeText: "#c4b5fd" },
  finance: { label: "Banco / Giros", badgeBg: "rgba(13,148,136,0.2)", badgeText: "#5eead4" },
  other: { label: "Servicio local", badgeBg: "rgba(82,82,91,0.3)", badgeText: "#e4e4e7" },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Interactividad estilo Google Maps al tocar cualquier parque o etiqueta del mapa:
 * muestra una tarjeta oscura flotante con nombre, categoría y acercamiento suave.
 */
function attachPoiInteractions(map: Map): void {
  if (interactiveMapsBound.has(map)) return;
  interactiveMapsBound.add(map);

  const interactiveLayers = ["traigo-parks-pois", "traigo-places-pois"];
  let activePopup: Popup | null = null;

  for (const layerId of interactiveLayers) {
    map.on("mouseenter", layerId, () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", layerId, () => {
      map.getCanvas().style.cursor = "";
    });
    map.on("click", layerId, (e) => {
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      const coords = feature.geometry.coordinates as [number, number];
      const name = String(feature.properties?.name || "Lugar");
      const group = String(feature.properties?.group || "other");
      const meta = GROUP_LABELS_ES[group] || GROUP_LABELS_ES.other;

      if (activePopup) {
        activePopup.remove();
        activePopup = null;
      }

      const html = `
        <div style="background:#141418;color:#f8fafc;border:1px solid #27272a;border-radius:14px;padding:10px 12px;min-width:170px;max-width:230px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;box-shadow:0 12px 28px rgba(0,0,0,0.55);">
          <div style="display:inline-block;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:${meta.badgeBg};color:${meta.badgeText};margin-bottom:6px;">
            ${escapeHtml(meta.label)}
          </div>
          <div style="font-size:12.5px;font-weight:800;color:#ffffff;line-height:1.3;">
            ${escapeHtml(name)}
          </div>
        </div>
      `;

      activePopup = new Popup({
        closeButton: false,
        closeOnClick: true,
        offset: [0, -26],
        className: "traigo-poi-popup",
      })
        .setLngLat(coords)
        .setHTML(html)
        .addTo(map);

      // Asegurar fondo transparente en el contenedor por defecto de MapLibre Popup
      const popupEl = activePopup.getElement();
      if (popupEl) {
        const contentEl = popupEl.querySelector(".maplibregl-popup-content") as HTMLElement | null;
        if (contentEl) {
          contentEl.style.background = "transparent";
          contentEl.style.padding = "0";
          contentEl.style.boxShadow = "none";
        }
        const tipEl = popupEl.querySelector(".maplibregl-popup-tip") as HTMLElement | null;
        if (tipEl) {
          tipEl.style.borderTopColor = "#141418";
        }
      }

      if (map.getZoom() < 15.8) {
        map.easeTo({ center: coords, zoom: 16, duration: 450 });
      } else {
        map.easeTo({ center: coords, duration: 350 });
      }
    });
  }
}

/**
 * Capas de lugares estilo Google Maps sin duplicados:
 * 1) Parques y escenarios deportivos: siempre visibles con pin verde (text-optional: true).
 * 2) Comercios, salud, educación, hoteles y lugares públicos: opacidad suave y text-optional.
 */
function addTraigoGoogleStylePlacesLayer(map: Map, beforeId?: string): void {
  registerGoogleStylePoiIcons(map);

  try {
    if (!map.getSource("traigo-local-places")) {
      map.addSource("traigo-local-places", {
        type: "geojson",
        data: LOCAL_LA_JAGUA_PLACES_URL,
      });
    }
  } catch {
    return;
  }

  const resolvedBefore = beforeId && map.getLayer(beforeId) ? beforeId : undefined;

  // 1. Capa prioritaria para TODOS los parques, zonas verdes y canchas (siempre visibles)
  if (!map.getLayer("traigo-parks-pois")) {
    try {
      map.addLayer(
        {
          id: "traigo-parks-pois",
          type: "symbol",
          source: "traigo-local-places",
          minzoom: 11.2,
          filter: ["in", ["get", "group"], ["literal", ["park", "sport"]]],
          layout: {
            "icon-image": [
              "match",
              ["get", "group"],
              "sport",
              "traigo-poi-sport",
              "traigo-poi-park",
            ] as ExpressionSpecification,
            "icon-anchor": "bottom",
            "icon-size": ["interpolate", ["linear"], ["zoom"], 11.5, 0.72, 14.5, 0.88, 17.5, 1.02],
            "icon-allow-overlap": true,
            "icon-ignore-placement": false,
            "icon-padding": 1,
            "text-field": ["get", "name"],
            "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 11.5, 9.5, 14.5, 11, 17.5, 12.5],
            "text-variable-anchor": ["left", "right", "top", "bottom"],
            "text-radial-offset": 1.15,
            "text-justify": "auto",
            "text-max-width": 10,
            "text-padding": 2,
            "text-optional": true,
            "symbol-sort-key": 1,
          },
          paint: {
            "icon-opacity": 0.72,
            "text-color": "#b7dec4",
            "text-opacity": 0.74,
            "text-halo-color": "#0c0c0e",
            "text-halo-width": 2.0,
          },
        },
        resolvedBefore
      );
    } catch {}
  }

  // 2. Resto de lugares (tiendas, restaurantes, hospitales, colegios, hoteles, entidades públicas)
  const textColorExpr: ExpressionSpecification = [
    "match",
    ["get", "group"],
    "health",
    "#e5a9a9",
    "food",
    "#e6b89c",
    "shop",
    "#a3c2e8",
    "hotel",
    "#dfb0cb",
    "public",
    "#9ccbe3",
    "education",
    "#cbd5e1",
    "worship",
    "#bdb4e8",
    "finance",
    "#99d5cf",
    "#d4d4d8",
  ];

  const sortKeyExpr: ExpressionSpecification = [
    "match",
    ["get", "group"],
    "health",
    2,
    "public",
    2,
    "education",
    3,
    "hotel",
    4,
    "food",
    5,
    "shop",
    6,
    "worship",
    7,
    "finance",
    7,
    8,
  ];

  if (!map.getLayer("traigo-places-pois")) {
    try {
      map.addLayer(
        {
          id: "traigo-places-pois",
          type: "symbol",
          source: "traigo-local-places",
          minzoom: 12.6,
          filter: ["!", ["in", ["get", "group"], ["literal", ["park", "sport"]]]],
          layout: {
            "icon-image": [
              "match",
              ["get", "group"],
              "health",
              "traigo-poi-health",
              "food",
              "traigo-poi-food",
              "shop",
              "traigo-poi-shop",
              "hotel",
              "traigo-poi-hotel",
              "education",
              "traigo-poi-education",
              "public",
              "traigo-poi-public",
              "worship",
              "traigo-poi-worship",
              "finance",
              "traigo-poi-finance",
              "traigo-poi-other",
            ] as ExpressionSpecification,
            "icon-anchor": "bottom",
            "icon-size": ["interpolate", ["linear"], ["zoom"], 12.6, 0.68, 15.5, 0.84, 18, 0.98],
            "icon-allow-overlap": false,
            "icon-padding": 2,
            "text-field": ["get", "name"],
            "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 12.6, 9.2, 15.5, 10.8, 18, 12],
            "text-variable-anchor": ["left", "right", "top", "bottom"],
            "text-radial-offset": 1.1,
            "text-justify": "auto",
            "text-max-width": 9.5,
            "text-padding": 2,
            "text-optional": true,
            "symbol-sort-key": sortKeyExpr,
          },
          paint: {
            "icon-opacity": 0.68,
            "text-color": textColorExpr,
            "text-opacity": 0.72,
            "text-halo-color": "#0c0c0e",
            "text-halo-width": 2.0,
          },
        },
        resolvedBefore
      );
    } catch {}
  }

  attachPoiInteractions(map);
}

function enhanceBasemapLabelsAndPlaces(map: Map, beforeId?: string): void {
  // 1. Ocultar cualquier vector de casas / edificios del estilo base
  hideBasemapBuildingLayers(map);

  // 2. Aplicar paleta mate oscura con zonas verdes naturales y vías anchas
  styleMatteDarkBasemapAndWiderRoads(map);

  // 3. Zonas verdes rurales, huella urbana y parques urbanos (debajo de las calles)
  addLaJaguaGreenZonesLayers(map);

  // 4. Nombres de calles y carreras nítidos en gris mate oscuro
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

  // 5. Realzar nombres de barrios, sectores y localidades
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

  // 6. Ocultar etiquetas redundantes de poi_park / poi_stadium del mapa base para evitar duplicados con traigo-parks-pois
  for (const poiId of ["poi_park", "poi_stadium"]) {
    if (!map.getLayer(poiId)) continue;
    try {
      map.setLayoutProperty(poiId, "visibility", "none");
    } catch {}
  }

  // 7. Parques + lugares interactivos estilo Google Maps (pins tipo gota, text-optional, popup al tocar)
  addTraigoGoogleStylePlacesLayer(map, beforeId);
}

export interface LaJaguaLayerOptions {
  isDark?: boolean;
  is3D?: boolean;
  beforeId?: string;
}

/**
 * Configura el mapa oscuro mate 2D de Traigo:
 * - Zonas verdes naturales, huella urbana y parques urbanos en verde estilo Google Maps
 * - Calles anchas en gris asfalto mate (sin vectores de edificios)
 * - Pines tipo gota estilo Google Maps con todos los parques visibles e interactivos al tocar
 */
export function addLaJagua3DLayers(
  map: Map,
  options: LaJaguaLayerOptions = {}
): void {
  enhanceBasemapLabelsAndPlaces(map, options.beforeId);
}
