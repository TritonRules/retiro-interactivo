import type { MapEventPoint, ParkEvent } from '../../types/event';
import { nextValidSession } from '../../utils/eventSchedule';
import { eventWhenLabel } from '../../utils/eventPresentation';
import { useParkClock } from '../../utils/useParkClock';
import { useSheetDialog } from '../../utils/useSheetDialog';
import { SheetHandle } from './SheetHandle';
import { useSheetSnap, type SheetSnap } from '../../utils/useSheetSnap';

interface Props {
  events: MapEventPoint[];
  venue: string;
  onSelect: (eventId: string) => void;
  onClose: () => void;
  onSnapChange?: (snap: SheetSnap) => void;
  variant: 'mobile' | 'desktop';
}

function asEvent(event: MapEventPoint): ParkEvent {
  return {
    shortDescription: event.title,
    sourceName: 'Agenda',
    sourceTier: 'A',
    confidence: 1,
    ...event,
  };
}

/** Lista de los eventos agrupados en un mismo marcador (misma sede). */
export function EventGroupSheet({ events, venue, onSelect, onClose, onSnapChange, variant }: Props) {
  const now = useParkClock();
  const dialogRef = useSheetDialog(onClose);
  const sheet = useSheetSnap('medium', onSnapChange);
  return (
    <aside
      ref={dialogRef}
      className={`ficha ficha--${variant}`}
      data-snap={variant === 'mobile' ? sheet.snap : undefined}
      role="dialog"
      aria-modal="false"
      aria-labelledby="ficha-grupo-eventos-titulo"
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
          <h2 id="ficha-grupo-eventos-titulo" className="ficha__title">
            {events.length} eventos aquí
          </h2>
          <p className="ficha__desc">{venue}</p>
        </div>
        <button
          type="button"
          className="ficha__close"
          onClick={onClose}
          aria-label="Cerrar lista de eventos"
        >
          ×
        </button>
      </div>
      <div className="ficha__body">
        <ul className="ficha__list">
          {events.map((event) => {
            const full = asEvent(event);
            return (
              <li key={event.id}>
                <button
                  type="button"
                  className="ficha__list-item"
                  onClick={() => onSelect(event.id)}
                >
                  <span className="ficha__list-title">{event.title}</span>
                  <span className="ficha__list-meta">
                    {eventWhenLabel(full, nextValidSession(full, now))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
