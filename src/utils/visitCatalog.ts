import type { VisitCatalogItem } from '../components/visit/MiVisita';
import { places } from './places';
import { services } from './services';
import { events } from './events';
import { getCategoryLabel } from './categories';
import { getServiceLabel } from './serviceTypes';
import { getEventCategoryLabel } from './categoryLabels';

/** Catálogo ligero (sin descripciones) para la página «Mi visita». */
export function buildVisitCatalog(base: string): VisitCatalogItem[] {
  return [
    ...places.map((p) => ({
      kind: 'place' as const,
      id: p.id,
      name: p.name,
      label: getCategoryLabel(p.category),
      coordinates: p.coordinates,
      mapHref: `${base}?lugar=${p.slug}`,
    })),
    ...services.map((s) => ({
      kind: 'service' as const,
      id: s.id,
      name: s.name,
      label: getServiceLabel(s),
      coordinates: s.coordinates,
      mapHref: `${base}?servicio=${encodeURIComponent(s.id)}`,
    })),
    ...events
      .filter((event) => event.status === 'published' || event.status === 'expired')
      .map((event) => ({
        kind: 'event' as const,
        id: event.id,
        name: event.title,
        label: getEventCategoryLabel(event.category),
        coordinates: (event.coordinates ?? [-3.6835, 40.4155]) as [number, number],
        mapHref: event.coordinates
          ? `${base}?evento=${event.slug}`
          : `${base}agenda/${event.slug}/`,
      })),
  ];
}
