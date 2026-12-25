import type { MapEventPoint } from '../../types/event';
import { eventFreshness, freshnessCopy } from '../../utils/eventFreshness';
import { eventTimePrecision, isExpiredAt, nextValidSession } from '../../utils/eventSchedule';
import { eventWhenLabel } from '../../utils/eventPresentation';
import { formatMadridDateTime } from '../../utils/datetime';
import { useParkClock } from '../../utils/useParkClock';
import type { ParkEvent } from '../../types/event';
import { FavoriteButton } from '../visit/FavoriteButton';
import { ShareButton } from '../share/ShareButton';
import { useSheetDialog } from '../../utils/useSheetDialog';
import { getEventCategoryLabel } from '../../utils/categoryLabels';
import { walkingDirectionsUrl } from '../../utils/directions';
import { formatDuration } from '../../utils/routes';
import { SheetHandle } from './SheetHandle';
import { useSheetSnap, type SheetSnap } from '../../utils/useSheetSnap';

interface Props {
  event: MapEventPoint;
  eventHref: string;
  shareUrl?: string;
  onClose: () => void;
  onSnapChange?: (snap: SheetSnap) => void;
  variant: 'mobile' | 'desktop';
  saved?: boolean;
  onToggleSave?: () => void;
}

function asEvent(event: MapEventPoint): ParkEvent {
  return {
    shortDescription: event.shortDescription || event.title,
    sourceName: 'Agenda',
    sourceTier: 'A',
    confidence: 1,
    ...event,
  };
}

export function EventSheet({
  event,
  eventHref,
  shareUrl,
  onClose,
  onSnapChange,
  variant,
  saved = false,
  onToggleSave,
}: Props) {
  const now = useParkClock();
  const dialogRef = useSheetDialog(onClose);
  const sheet = useSheetSnap('medium', onSnapChange);
  const full = asEvent(event);
  const durationMinutes =
    event.endAt && event.startAt
      ? Math.max(1, Math.round((Date.parse(event.endAt) - Date.parse(event.startAt)) / 60000))
      : null;
  const expired = isExpiredAt(full, now) || event.status === 'expired';
  const cancelled = event.status === 'cancelled';
  const band = eventFreshness(full, now);
  const next = nextValidSession(full, now);
  const precision = eventTimePrecision(full);
  const notPlan =
    cancelled || expired || band === 'stale' || band === 'unknown' || event.status !== 'published';
  const description =
    event.shortDescription && event.shortDescription.trim() !== event.title.trim()
      ? event.shortDescription
      : null;

  return (
    <aside
      ref={dialogRef}
      className={`ficha ficha--${variant}`}
      data-snap={variant === 'mobile' ? sheet.snap : undefined}
      role="dialog"
      aria-modal="false"
      aria-labelledby="ficha-evento-titulo"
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
          <span className="badge">{getEventCategoryLabel(event.category)}</span>
          <h2 id="ficha-evento-titulo" className="ficha__title">
            {event.title}
          </h2>
        </div>
        <button
          type="button"
          className="ficha__close"
          onClick={onClose}
          aria-label="Cerrar ficha del evento"
        >
          ×
        </button>
      </div>
      {variant === 'desktop' && onToggleSave ? (
        <FavoriteButton saved={saved} onToggle={onToggleSave} name={event.title} />
      ) : null}
      <div className="ficha__body">
        {cancelled ? <p className="ficha__desc">Esta actividad está cancelada.</p> : null}
        {expired ? (
          <p className="ficha__desc">Esta actividad ya no forma parte de la programación vigente.</p>
        ) : null}
        {band === 'stale' || band === 'unknown' ? (
          <p className="ficha__desc">{freshnessCopy(band, event.lastCheckedAt)}</p>
        ) : null}
        <p className="ficha__desc">
          {now === 0 || (notPlan && !next)
            ? precision === 'exact'
              ? formatMadridDateTime(event.startAt, { dateStyle: 'medium', timeStyle: 'short' })
              : formatMadridDateTime(event.startAt, { dateStyle: 'medium' })
            : eventWhenLabel(full, next)}
        </p>
        {description ? <p className="ficha__desc">{description}</p> : null}
        {durationMinutes && durationMinutes < 24 * 60 ? (
          <p className="ficha__fact">
            <strong>Duración:</strong> {formatDuration(durationMinutes)}
          </p>
        ) : null}
        <p className="ficha__desc">{event.venue}</p>
        <p className="ficha__desc">
          <a href={event.sourceUrl} rel="noopener noreferrer" target="_blank">
            Fuente oficial
          </a>
        </p>
      </div>
      <div className="ficha__footer">
        {variant === 'mobile' && onToggleSave ? (
          <FavoriteButton saved={saved} onToggle={onToggleSave} name={event.title} />
        ) : null}
        <div className="ficha__actions">
          <a className="btn btn--primary" href={eventHref}>
            Ver ficha
          </a>
          <a
            className="btn btn--secondary"
            href={walkingDirectionsUrl(event.coordinates)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Cómo llegar
          </a>
          <ShareButton title={event.title} url={shareUrl} />
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </aside>
  );
}
