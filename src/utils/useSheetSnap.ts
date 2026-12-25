import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';

export type SheetSnap = 'collapsed' | 'medium' | 'expanded';

const ORDER: SheetSnap[] = ['collapsed', 'medium', 'expanded'];

export function nextSnap(current: SheetSnap, direction: 1 | -1): SheetSnap {
  const index = ORDER.indexOf(current);
  return ORDER[Math.min(ORDER.length - 1, Math.max(0, index + direction))];
}

export function useSheetSnap(
  initial: SheetSnap = 'medium',
  onSnapChange?: (snap: SheetSnap) => void,
) {
  const [snap, setSnap] = useState<SheetSnap>(initial);
  const onSnapChangeRef = useRef(onSnapChange);
  onSnapChangeRef.current = onSnapChange;
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    onSnapChangeRef.current?.(snap);
  }, [snap]);

  const expand = useCallback(() => setSnap((current) => nextSnap(current, 1)), []);
  const collapse = useCallback(() => setSnap((current) => nextSnap(current, -1)), []);
  const cycle = useCallback(
    () => setSnap((current) => (current === 'expanded' ? 'collapsed' : nextSnap(current, 1))),
    [],
  );

  const onHandleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
        event.preventDefault();
        expand();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
        event.preventDefault();
        collapse();
      } else if (event.key === 'Home') {
        event.preventDefault();
        setSnap('collapsed');
      } else if (event.key === 'End') {
        event.preventDefault();
        setSnap('expanded');
      }
    },
    [collapse, expand],
  );

  return { snap, setSnap, expand, collapse, cycle, onHandleKeyDown };
}

export function sheetSnapLabel(snap: SheetSnap): string {
  if (snap === 'collapsed') return 'Ficha plegada. Pulsa o desliza hacia arriba para ver más.';
  if (snap === 'expanded') return 'Ficha expandida. Pulsa o desliza hacia abajo para plegar.';
  return 'Ficha a media altura. Pulsa o desliza para cambiar el tamaño.';
}
