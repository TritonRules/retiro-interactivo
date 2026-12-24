import { getCategoryLabel } from './categories';
import { normalizeSearchText } from './categoryLabels';
import { getServiceLabel } from './serviceTypes';
import type { Place } from '../types/place';
import type { ParkService } from '../types/service';
import type { MapEventPoint } from '../types/event';

export interface SearchablePoint {
  kind: 'place' | 'service' | 'event';
  id: string;
  name: string;
  categoryLabel: string;
  haystack: string;
}

function haystackOf(parts: Array<string | undefined | null>): string {
  return normalizeSearchText(parts.filter(Boolean).join(' '));
}

export function placeSearchDoc(place: Place): SearchablePoint {
  return {
    kind: 'place',
    id: place.id,
    name: place.name,
    categoryLabel: getCategoryLabel(place.category),
    haystack: haystackOf([
      place.name,
      ...(place.alternativeNames ?? []),
      getCategoryLabel(place.category),
      place.category,
      place.shortDescription,
      place.description,
      ...place.tags,
    ]),
  };
}

export function serviceSearchDoc(service: ParkService): SearchablePoint {
  return {
    kind: 'service',
    id: service.id,
    name: service.name,
    categoryLabel: getServiceLabel(service),
    haystack: haystackOf([
      service.name,
      getServiceLabel(service),
      service.shortDescription,
      service.type,
    ]),
  };
}

export function eventSearchDoc(event: MapEventPoint): SearchablePoint {
  return {
    kind: 'event',
    id: event.id,
    name: event.title,
    categoryLabel: event.category,
    haystack: haystackOf([event.title, event.venue, event.shortDescription, event.category]),
  };
}

export function matchesSearch(doc: SearchablePoint, query: string): boolean {
  const needle = normalizeSearchText(query);
  if (!needle) return true;
  return needle.split(/\s+/).every((token) => doc.haystack.includes(token));
}

export function filterBySearch<T>(
  items: T[],
  query: string,
  toDoc: (item: T) => SearchablePoint,
): T[] {
  if (!normalizeSearchText(query)) return items;
  return items.filter((item) => matchesSearch(toDoc(item), query));
}
