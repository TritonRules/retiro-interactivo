import { lazy, Suspense } from 'react';
import type { Place } from '../../types/place';
import { formatArtworkCredit } from '../../utils/artwork';
import { FavoriteButton } from '../visit/FavoriteButton';
import { ShareButton } from '../share/ShareButton';
import { getCategoryLabel } from '../../utils/categories';
import { useSheetDialog } from '../../utils/useSheetDialog';

const VideoBlock = lazy(() => import('../media/VideoBlock'));

interface Props {
  place: Place;
  placeHref: string;
  shareUrl?: string;
  onClose: () => void;
  variant: 'mobile' | 'desktop';
  saved?: boolean;
  onToggleSave?: () => void;
}

export function PlaceSheet({
  place,
  placeHref,
  shareUrl,
  onClose,
  variant,
  saved = false,
  onToggleSave,
}: Props) {
  const credit = formatArtworkCredit(place);
  const dialogRef = useSheetDialog(onClose);
  return (
    <aside
      ref={dialogRef}
      className={`ficha ficha--${variant}`}
      role="dialog"
      aria-modal="false"
      aria-labelledby="ficha-titulo"
      tabIndex={-1}
    >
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
      {onToggleSave ? (
        <FavoriteButton saved={saved} onToggle={onToggleSave} name={place.name} />
      ) : null}
      <p className="ficha__desc">{place.shortDescription}</p>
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
      <div className="ficha__actions">
        <a className="btn btn--primary" href={placeHref}>
          Ver lugar
        </a>
        <ShareButton title={place.name} url={shareUrl} />
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </aside>
  );
}
