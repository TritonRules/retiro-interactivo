import type { GeoJSONSource, Map } from 'maplibre-gl';
import { circlePolygon } from '../../utils/guidedWalk';
import type { UserLocation } from '../../utils/geolocation';
import type { MapEventPoint, ParkEvent } from '../../types/event';

export const ROUTE_SOURCE = 'active-route';
export const ROUTE_LINE = 'active-route-line';
export const ACCURACY_SOURCE = 'user-accuracy';

export const MAP_UNAVAILABLE_MESSAGE =
  'No se puede mostrar el mapa en este navegador. Puedes seguir consultando lugares, rutas y agenda.';

export function withBase(baseUrl: string, path: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${base}${path.replace(/^\//, '')}`;
}

export function applyStopMarkerState(
  el: HTMLElement,
  index: number,
  state: { phase: string; index: number; visited: boolean[] },
) {
  const walking = state.phase !== 'idle';
  el.classList.toggle('is-visited', walking && Boolean(state.visited[index]));
  el.classList.toggle('is-next', state.phase === 'active' && state.index === index);
}

export function asParkEvent(event: MapEventPoint): ParkEvent {
  return {
    shortDescription: event.title,
    sourceName: 'Agenda',
    sourceTier: 'A',
    confidence: 1,
    ...event,
  };
}

/** Dibuja (o actualiza) el círculo de precisión de la ubicación del usuario. */
export function drawAccuracyCircle(map: Map, location: UserLocation) {
  const radius = Math.min(Math.max(location.accuracy, 15), 120);
  const data = {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [circlePolygon(location.coordinates, radius, 64)],
    },
    properties: {},
  };
  const source = map.getSource(ACCURACY_SOURCE) as GeoJSONSource | undefined;
  if (source) {
    source.setData(data);
    return;
  }
  map.addSource(ACCURACY_SOURCE, { type: 'geojson', data });
  map.addLayer({
    id: `${ACCURACY_SOURCE}-fill`,
    type: 'fill',
    source: ACCURACY_SOURCE,
    paint: { 'fill-color': '#2F6F8F', 'fill-opacity': 0.12 },
  });
  map.addLayer({
    id: `${ACCURACY_SOURCE}-line`,
    type: 'line',
    source: ACCURACY_SOURCE,
    paint: { 'line-color': '#2F6F8F', 'line-width': 1.5, 'line-opacity': 0.45 },
  });
}

export function removeAccuracyCircle(map: Map | null) {
  if (!map?.getSource(ACCURACY_SOURCE)) return;
  if (map.getLayer(`${ACCURACY_SOURCE}-fill`)) map.removeLayer(`${ACCURACY_SOURCE}-fill`);
  if (map.getLayer(`${ACCURACY_SOURCE}-line`)) map.removeLayer(`${ACCURACY_SOURCE}-line`);
  map.removeSource(ACCURACY_SOURCE);
}

const styleLoadedMaps = new WeakSet<Map>();

export function markStyleLoaded(map: Map) {
  styleLoadedMaps.add(map);
}

/**
 * `addSource` y `addLayer` lanzan si el estilo aún no terminó de cargar.
 * Tras el primer `load` basta con eso: `isStyleLoaded()` vuelve a ser falso mientras cargan
 * teselas o se actualiza una fuente GeoJSON.
 */
export function whenStyleReady(map: Map): Promise<void> {
  if (styleLoadedMaps.has(map) || map.isStyleLoaded()) return Promise.resolve();
  return new Promise((resolve) => {
    map.once('load', () => resolve());
  });
}

export interface MapOverlayPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Padding real de fichas, ruta y controles para que el pin o la parada 1 no queden tapados. */
export function readMapOverlayPadding(map: Map): MapOverlayPadding {
  const canvas = map.getContainer();
  const wrap = canvas.parentElement;
  const mobileSheet = wrap?.querySelector<HTMLElement>('.ficha--mobile');
  const desktopSheet = wrap?.querySelector<HTMLElement>('.ficha--desktop');
  const route = document.querySelector<HTMLElement>('.route-active-card');
  const walkPanel = document.querySelector<HTMLElement>('.walk-panel');
  const height = canvas.clientHeight || 1;
  const width = canvas.clientWidth || 1;
  const mobile = width < 768;
  const bottom = mobileSheet
    ? Math.min(mobileSheet.getBoundingClientRect().height + 20, height * 0.72)
    : 28;
  const topOverlay = mobile ? (walkPanel ?? route) : null;
  const top = topOverlay
    ? Math.min(topOverlay.getBoundingClientRect().height + 12, height * 0.42)
    : 48;
  const right =
    !mobile && desktopSheet
      ? Math.min(desktopSheet.getBoundingClientRect().width + 24, width * 0.48)
      : 28;
  return { top, right, bottom, left: 28 };
}

export function boundsFromCoordinates(
  coordinates: [number, number][],
): [[number, number], [number, number]] {
  return coordinates.reduce(
    (acc, coord) => {
      acc[0][0] = Math.min(acc[0][0], coord[0]);
      acc[0][1] = Math.min(acc[0][1], coord[1]);
      acc[1][0] = Math.max(acc[1][0], coord[0]);
      acc[1][1] = Math.max(acc[1][1], coord[1]);
      return acc;
    },
    [
      [Infinity, Infinity],
      [-Infinity, -Infinity],
    ] as [[number, number], [number, number]],
  );
}
