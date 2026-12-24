import { decodeVisitParam } from '../../utils/customRoute';

export interface ClientMapQuery {
  category: string | undefined;
  focusSlug: string | undefined;
  routeSlug: string | undefined;
  eventSlug: string | undefined;
  serviceGroup: string | undefined;
  serviceId: string | undefined;
  visit: string[];
  from: string | undefined;
  walk: boolean;
  query: string | undefined;
}

/** En build estático Astro no ve `?ruta=`/`?lugar=`; leer en el cliente. */
export function readClientMapQuery(): ClientMapQuery {
  if (typeof window === 'undefined') {
    return {
      category: undefined,
      focusSlug: undefined,
      routeSlug: undefined,
      eventSlug: undefined,
      serviceGroup: undefined,
      serviceId: undefined,
      visit: [],
      from: undefined,
      walk: false,
      query: undefined,
    };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get('categoria') ?? undefined,
    focusSlug: params.get('lugar') ?? undefined,
    routeSlug: params.get('ruta') ?? undefined,
    eventSlug: params.get('evento') ?? undefined,
    serviceGroup: params.get('servicios') ?? undefined,
    walk: params.get('paseo') === '1',
    serviceId: params.get('servicio') ?? undefined,
    visit: decodeVisitParam(params.get('visita')),
    from: params.get('desde') ?? undefined,
    query: params.get('q') ?? undefined,
  };
}
