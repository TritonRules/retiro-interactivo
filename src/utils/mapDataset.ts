import type { ParkEvent } from '../types/event';
import type { Place } from '../types/place';
import type { ParkRoute } from '../types/route';
import type { ParkService } from '../types/service';
import { osmServicesDatasetSchema } from './osmServices.shared.mjs';
import { serviceInfoDatasetSchema } from './serviceInfo.shared.mjs';
import { applyServiceInfo, mergeServices } from './servicesMerge';
import { validateEvents } from './validateEvents';
import { validatePlaces } from './validatePlaces';
import { validateRoutes } from './validateRoutes';
import { validateServices } from './validateServices';
import { buildWalkGraph, isWalkGraphData, type WalkGraph } from './walkGraph';

export interface MapDataset {
  places: Place[];
  services: ParkService[];
  routes: ParkRoute[];
  events: ParkEvent[];
  parkBoundary: [number, number][][];
  walkGraph: WalkGraph | null;
}

function dataUrl(baseUrl: string, file: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${base}data/${file}`;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo cargar ${url}`);
  return response.json();
}

/** Carga el dataset del mapa desde `/data/*.json` (sin incrustarlo en el HTML). */
export async function loadMapDataset(baseUrl: string): Promise<MapDataset> {
  const [placesRaw, servicesRaw, osmRaw, infoRaw, routesRaw, eventsRaw, graphRaw] = await Promise.all([
    fetchJson(dataUrl(baseUrl, 'places.json')),
    fetchJson(dataUrl(baseUrl, 'services.json')),
    fetchJson(dataUrl(baseUrl, 'services-osm.json')),
    fetchJson(dataUrl(baseUrl, 'services-info.json')),
    fetchJson(dataUrl(baseUrl, 'routes.json')),
    fetchJson(dataUrl(baseUrl, 'events.json')),
    fetchJson(dataUrl(baseUrl, 'walk-graph.json')).catch(() => null),
  ]);

  const placesResult = validatePlaces(placesRaw);
  if (!placesResult.ok) throw new Error('Lugares inválidos');
  const servicesResult = validateServices(servicesRaw);
  if (!servicesResult.ok) throw new Error('Servicios inválidos');
  const osmParsed = osmServicesDatasetSchema.safeParse(osmRaw);
  if (!osmParsed.success) throw new Error('Servicios OSM inválidos');
  const infoParsed = serviceInfoDatasetSchema.safeParse(infoRaw);
  if (!infoParsed.success) throw new Error('Información de servicios inválida');
  const placeIds = new Set(placesResult.places.map((place) => place.id));
  const routesResult = validateRoutes(routesRaw, placeIds);
  if (!routesResult.ok) throw new Error('Rutas inválidas');
  const eventsResult = validateEvents(eventsRaw);
  if (!eventsResult.ok) throw new Error('Eventos inválidos');

  return {
    places: placesResult.places,
    services: applyServiceInfo(
      mergeServices(
        servicesResult.services,
        osmParsed.data.services,
        osmParsed.data.matches,
      ),
      infoParsed.data.services,
    ),
    routes: routesResult.routes,
    events: eventsResult.events,
    parkBoundary: osmParsed.data.boundary,
    walkGraph: isWalkGraphData(graphRaw) ? buildWalkGraph(graphRaw) : null,
  };
}

export function toMapEvents(events: ParkEvent[]) {
  return events
    .filter((event) => event.coordinates)
    .map((event) => ({
      id: event.id,
      slug: event.slug,
      title: event.title,
      shortDescription: event.shortDescription,
      coordinates: event.coordinates as [number, number],
      startAt: event.startAt,
      endAt: event.endAt,
      expiresAt: event.expiresAt,
      venue: event.venue,
      status: event.status,
      lastCheckedAt: event.lastCheckedAt,
      schedule: event.schedule,
      sourceUrl: event.sourceUrl,
      category: event.category,
      allDay: event.allDay,
    }));
}
