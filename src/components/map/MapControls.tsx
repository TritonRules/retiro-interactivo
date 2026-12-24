import type { GeoPermissionState } from '../../utils/geolocation';

interface Props {
  walking: boolean;
  followUser: boolean;
  walkPositionVisible: boolean;
  geoState: GeoPermissionState;
  hasUserLocation: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onFollow: () => void;
  onLocate: () => void;
  onClearLocation: () => void;
}

export function MapControls({
  walking,
  followUser,
  walkPositionVisible,
  geoState,
  hasUserLocation,
  onZoomIn,
  onZoomOut,
  onReset,
  onFollow,
  onLocate,
  onClearLocation,
}: Props) {
  return (
    <div className="mapa-controls" role="group" aria-label="Controles del mapa">
      <button type="button" className="mapa-control-btn" onClick={onZoomIn} aria-label="Acercar mapa">
        +
      </button>
      <button type="button" className="mapa-control-btn" onClick={onZoomOut} aria-label="Alejar mapa">
        −
      </button>
      <button
        type="button"
        className="mapa-control-btn"
        onClick={onReset}
        aria-label="Restablecer vista del Retiro"
        title="Restablecer vista"
      >
        ⌂
      </button>
      {walking ? (
        walkPositionVisible && !followUser ? (
          <button
            type="button"
            className="mapa-control-btn mapa-control-btn--wide mapa-control-btn--accent"
            onClick={onFollow}
            aria-label="Centrar en mi posición y seguirla"
            title="Centrar en mi posición"
          >
            ⌖
          </button>
        ) : null
      ) : (
        <button
          type="button"
          className="mapa-control-btn mapa-control-btn--wide"
          onClick={onLocate}
          aria-label="Mi ubicación"
          aria-describedby="geo-status"
          disabled={geoState === 'prompting'}
        >
          ◎
        </button>
      )}
      {hasUserLocation && !walking ? (
        <button
          type="button"
          className="mapa-control-btn mapa-control-btn--wide"
          onClick={onClearLocation}
          aria-label="Quitar mi ubicación y volver a la vista inicial"
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}
