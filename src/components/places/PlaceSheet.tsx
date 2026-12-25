import { lazy, Suspense } from 'react';
import type { Place } from '../../types/place';
import { formatArtworkCredit } from '../../utils/artwork';
import { FavoriteButton } from '../visit/FavoriteButton';
import { ShareButton } from '../share/ShareButton';
import { getCategoryLabel } from '../../utils/categories';
import { useSheetDialog } from '../../utils/useSheetDialog';
import { walkingDirectionsUrl } from '../../utils/directions';
import { formatDuration } from '../../utils/routes';
import { SheetHandle } from './SheetHandle';
import { useSheetSnap, type SheetSnap } from '../../utils/useSheetSnap';

const VideoBlock = lazy(() => import('../media/VideoBlock'));

interface Props {
  place: Place;
  placeHref: string;
  shareUrl?: string;
  onClose: () => void;
  onSnapChange?: (snap: SheetSnap) => void;
  variant: 'mobile' | 'desktop';
  saved?: boolean;
  onToggleSave?: () => void;
}

export function PlaceSheet({
  place,
  placeHref,
  shareUrl,
  onClose,
  onSnapChange,
  variant,
  saved = false,
  onToggleSave,
}: Props) {
  const credit = formatArtworkCredit(place);
  const dialogRef = useSheetDialog(onClose);
  const sheet = useSheetSnap('medium', onSnapChange);
  return (
    <aside
      ref={dialogRef}
      className={`ficha ficha--${variant}`}
      data-snap={variant === 'mobile' ? sheet.snap : undefined}
      role="dialog"
      aria-modal="false"
      aria-labelledby="ficha-titulo"
      tabIndex={-1}
    >
      {variant === 'mobile' ? (
        <SheetHandle
          snap={sheet.snap}
          onCycle={sheet.cycle}
          onKeyDown={sheet.onHandleKeyDown}
          onExpand={sheet.expand}
          onCollapse={sheet.collapse}
        />
      ) : null}
      <div className="ficha__header">
        <div>
          <span className="badge">{getCategoryLabel(place.category)}</span>
          {place.status === 'needs-review' ? (
            <span className="status-pill" style={{ marginLeft: '0.5rem' }}>
              Pendiente de revisión
            </span>
          ) : null}
          <h2 id="ficha-titulo" className="ficha__title">
            {place.name}
          </h2>
        </div>
        <button
          type="button"
          className="ficha__close"
          onClick={onClose}
          aria-label="Cerrar ficha del lugar"
        >
          ×
        </button>
      </div>
      {variant === 'desktop' && onToggleSave ? (
        <FavoriteButton saved={saved} onToggle={onToggleSave} name={place.name} />
      ) : null}
      <div className="ficha__body">
        <p className="ficha__desc">{place.shortDescription}</p>
        {place.recommendedDurationMinutes ? (
          <p className="ficha__fact">
            <strong>Duración:</strong> {formatDuration(place.recommendedDurationMinutes)}
          </p>
        ) : null}
        {place.accessibility?.length ? (
          <p className="ficha__fact">
            <strong>Accesibilidad:</strong> {place.accessibility.join(' · ')}
          </p>
        ) : null}
        {credit ? (
          <p className="ficha__credit">
            <span className="sr-only">Autoría y fecha: </span>
            {credit}
          </p>
        ) : null}
        <ul className="ficha__tags" aria-label="Etiquetas">
          {place.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        {place.videos?.length ? (
          <Suspense fallback={null}>
            <VideoBlock videos={place.videos} />
          </Suspense>
        ) : null}
      </div>
      <div className="ficha__footer">
        {variant === 'mobile' && onToggleSave ? (
          <FavoriteButton saved={saved} onToggle={onToggleSave} name={place.name} />
        ) : null}
        <div className="ficha__actions">
          <a className="btn btn--primary" href={placeHref}>
            Ver lugar
          </a>
          <a
            className="btn btn--secondary"
            href={walkingDirectionsUrl(place.coordinates)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Cómo llegar
          </a>
          <ShareButton title={place.name} url={shareUrl} />
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </aside>
  );
}
