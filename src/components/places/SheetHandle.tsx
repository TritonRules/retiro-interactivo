import type { KeyboardEvent } from 'react';
import { sheetSnapLabel, type SheetSnap } from '../../utils/useSheetSnap';

interface Props {
  snap: SheetSnap;
  onCycle: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export function SheetHandle({ snap, onCycle, onKeyDown }: Props) {
  return (
    <button
      type="button"
      className="ficha__handle"
      aria-label={sheetSnapLabel(snap)}
      aria-expanded={snap !== 'collapsed'}
      onClick={onCycle}
      onKeyDown={onKeyDown}
    >
      <span className="ficha__handle-bar" aria-hidden="true" />
    </button>
  );
}
