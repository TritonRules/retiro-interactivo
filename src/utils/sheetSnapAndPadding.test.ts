import { describe, expect, it } from 'vitest';
import { nextSnap, sheetSnapLabel } from './useSheetSnap';
import { readMapOverlayPadding } from '../components/map/mapExplorerRuntime';
import type { Map as MapLibreMap } from 'maplibre-gl';

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = Math.max(luminance(fg), luminance(bg));
  const l2 = Math.min(luminance(fg), luminance(bg));
  return (l1 + 0.05) / (l2 + 0.05);
}

function makeFakeMap({
  width,
  height,
  mobileSheetHeight,
  desktopSheetWidth,
}: {
  width: number;
  height: number;
  mobileSheetHeight?: number;
  desktopSheetWidth?: number;
}): MapLibreMap {
  const parentElement = {
    querySelector: (selector: string) => {
      if (selector === '.ficha--mobile' && mobileSheetHeight !== undefined) {
        return { getBoundingClientRect: () => ({ height: mobileSheetHeight, width }) };
      }
      if (selector === '.ficha--desktop' && desktopSheetWidth !== undefined) {
        return { getBoundingClientRect: () => ({ height, width: desktopSheetWidth }) };
      }
      return null;
    },
  };
  const container = { clientWidth: width, clientHeight: height, parentElement };
  return { getContainer: () => container } as unknown as MapLibreMap;
}

describe('useSheetSnap y readMapOverlayPadding', () => {
  it('recorre los estados collapsed -> medium -> expanded sin salirse de rango', () => {
    expect(nextSnap('collapsed', 1)).toBe('medium');
    expect(nextSnap('medium', 1)).toBe('expanded');
    expect(nextSnap('expanded', 1)).toBe('expanded');
    expect(nextSnap('expanded', -1)).toBe('medium');
    expect(nextSnap('medium', -1)).toBe('collapsed');
    expect(nextSnap('collapsed', -1)).toBe('collapsed');
  });

  it('ofrece etiquetas accesibles diferenciadas por estado del panel', () => {
    expect(sheetSnapLabel('collapsed')).toContain('plegada');
    expect(sheetSnapLabel('medium')).toContain('media altura');
    expect(sheetSnapLabel('expanded')).toContain('expandida');
  });

  it('calcula padding inferior para ficha móvil y derecho para ficha de escritorio', () => {
    const prevDoc = globalThis.document;
    (globalThis as unknown as { document: { querySelector: () => null } }).document = {
      querySelector: () => null,
    };
    try {
      const mobilePad = readMapOverlayPadding(
        makeFakeMap({ width: 390, height: 680, mobileSheetHeight: 312 }),
      );
      expect(mobilePad.bottom).toBe(332);
      expect(mobilePad.right).toBe(28);

      const desktopPad = readMapOverlayPadding(
        makeFakeMap({ width: 1280, height: 800, desktopSheetWidth: 360 }),
      );
      expect(desktopPad.bottom).toBe(28);
      expect(desktopPad.right).toBe(384);
    } finally {
      (globalThis as unknown as { document: Document }).document = prevDoc;
    }
  });

  it('mantiene contraste WCAG AA (>= 4.5:1) para --color-accent-text (#9a4318)', () => {
    expect(contrastRatio('#9a4318', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#9a4318', '#f7f3eb')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#9a4318', '#f6ebe4')).toBeGreaterThanOrEqual(4.5);
  });
});
