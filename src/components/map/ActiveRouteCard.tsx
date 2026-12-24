import { lazy, Suspense, useState } from 'react';
import type { ParkRoute } from '../../types/route';
import { formatDistance, formatDuration } from '../../utils/routes';
import { CUSTOM_ROUTE_SLUG } from '../../utils/customRoute';
import { ShareButton } from '../share/ShareButton';
import { withBase } from './mapExplorerRuntime';

const VideoBlock = lazy(() => import('../media/VideoBlock'));

export interface RouteStopView {
  key: string;
  kind: 'place' | 'service' | 'event';
  id: string;
  name: string;
  coordinates: [number, number];
}

interface Props {
  route: ParkRoute;
  stops: RouteStopView[];
  baseUrl: string;
  pathNote: string | null;
  onStartWalk: () => void;
  onLocate: () => void;
  onClear: () => void;
  onSelectStop: (stop: RouteStopView) => void;
}

export function ActiveRouteCard({
  route,
  stops,
  baseUrl,
  pathNote,
  onStartWalk,
  onLocate,
  onClear,
  onSelectStop,
}: Props) {
  const [stopsOpen, setStopsOpen] = useState(false);
  return (
    <div
      className="route-active-card"
      role="region"
      aria-label="Ruta activa"
      data-path-points={route.geometry.coordinates.length}
    >
      <div>
        <strong>{route.name}</strong>
        <p>
          {formatDuration(route.estimatedDurationMinutes)} ·{' '}
          {formatDistance(route.approximateDistanceMeters)} · {route.stopIds.length} paradas
        </p>
        {pathNote ? <p className="route-active-card__note">{pathNote}</p> : null}
        {route.slug === CUSTOM_ROUTE_SLUG ? (
          <p className="route-active-card__note">
            <a href={withBase(baseUrl, 'mi-visita/')}>Editar en Mi visita</a>
          </p>
        ) : null}
        <p className="route-active-card__note">
          Recorrido orientativo. Sin navegación giro a giro. Condiciones del parque pueden variar.
        </p>
      </div>
      <div className="route-active-card__actions">
        <button type="button" className="btn btn--primary" onClick={onStartWalk}>
          Empezar ruta
        </button>
        <button type="button" className="btn btn--secondary" onClick={onLocate}>
          Usar mi ubicación
        </button>
        <ShareButton title={route.name} />
        <button type="button" className="btn btn--secondary" onClick={onClear}>
          Cerrar ruta
        </button>
      </div>
      <button
        type="button"
        className="btn btn--secondary route-active-card__toggle"
        aria-expanded={stopsOpen}
        aria-controls="ruta-paradas"
        onClick={() => setStopsOpen((open) => !open)}
      >
        {stopsOpen ? 'Ocultar paradas' : `Ver paradas (${stops.length})`}
      </button>
      {stopsOpen ? (
        <ol className="route-active-card__stops" id="ruta-paradas">
          {stops.map((stop, index) => (
            <li key={`${stop.key}-${index}`}>
              <button type="button" onClick={() => onSelectStop(stop)}>
                {index + 1}. {stop.name}
              </button>
            </li>
          ))}
        </ol>
      ) : null}
      <Suspense fallback={null}>
        <VideoBlock key={route.id} videos={route.videos} collapsible readScenarioFromUrl />
      </Suspense>
    </div>
  );
}
