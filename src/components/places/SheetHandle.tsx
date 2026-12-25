import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { sheetSnapLabel, type SheetSnap } from '../../utils/useSheetSnap';

interface Props {
  snap: SheetSnap;
  onCycle: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  onExpand?: () => void;
  onCollapse?: () => void;
}

const SWIPE_THRESHOLD_PX = 24;

export function SheetHandle({ snap, onCycle, onKeyDown, onExpand, onCollapse }: Props) {
  const startYRef = useRef<number | null>(null);
  const swipedRef = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startYRef.current = event.clientY;
    swipedRef.current = false;
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (startYRef.current === null) return;
    const deltaY = event.clientY - startYRef.current;
    startYRef.current = null;
    if (Math.abs(deltaY) < SWIPE_THRESHOLD_PX) return;
    swipedRef.current = true;
    if (deltaY < 0) onExpand?.();
    else onCollapse?.();
  };

  const handleClick = () => {
    if (swipedRef.current) {
      swipedRef.current = false;
      return;
    }
    onCycle();
  };

  return (
    <button
      type="button"
      className="ficha__handle"
      aria-label={sheetSnapLabel(snap)}
      aria-expanded={snap !== 'collapsed'}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        startYRef.current = null;
      }}
      onClick={handleClick}
      onKeyDown={onKeyDown}
    >
      <span className="ficha__handle-bar" aria-hidden="true" />
    </button>
  );
}
