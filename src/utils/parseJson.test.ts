import { describe, expect, it, vi } from 'vitest';
import {
  escapeControlCharsInJsonStrings,
  parseJsonAllowingRawControlChars,
} from '../../automation/lib/parse-json.mjs';

describe('parseJsonAllowingRawControlChars', () => {
  it('deja intacto un JSON válido con saltos de línea entre tokens', () => {
    const text = '{\n\t"title": "Taller",\n\t"ok": true\n}';
    expect(escapeControlCharsInJsonStrings(text)).toEqual({ text, escaped: 0 });
    expect(parseJsonAllowingRawControlChars(text)).toEqual({ title: 'Taller', ok: true });
  });

  it('repara un salto de línea en crudo dentro de event-location, como el catálogo municipal', () => {
    const text =
      '{\n\t"event-location": "Centro Intergeneracional Ouka Leele.\nCentro de Ocio y Asesoramiento Juvenil - 2 planta."\n}';
    expect(() => JSON.parse(text)).toThrow(/Bad control character/);
    const { text: repaired, escaped } = escapeControlCharsInJsonStrings(text);
    expect(escaped).toBe(1);
    expect(repaired).toContain('\\nCentro de Ocio');
    expect(JSON.parse(repaired)['event-location']).toBe(
      'Centro Intergeneracional Ouka Leele.\nCentro de Ocio y Asesoramiento Juvenil - 2 planta.',
    );

    const warn = vi.fn();
    const data = parseJsonAllowingRawControlChars(text, { warn });
    expect(data['event-location']).toContain('Ouka Leele');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/1 carácter de control/);
  });

  it('no vuelve a escapar un \\n ya válido ni corta la cadena en una comilla escapada', () => {
    const text = '{"title":"Dijo \\"hola\\nadiós\\" aquí","n":1}';
    expect(escapeControlCharsInJsonStrings(text).escaped).toBe(0);
    expect(parseJsonAllowingRawControlChars(text)).toEqual({
      title: 'Dijo "hola\nadiós" aquí',
      n: 1,
    });
  });

  it('escapa tabuladores y otros controles dentro de cadenas, no entre tokens', () => {
    const text = '{\n"note": "uno\tdos\u0001tres"\n}';
    expect(() => JSON.parse(text)).toThrow(/Bad control character/);
    const data = parseJsonAllowingRawControlChars(text);
    expect(data).toEqual({ note: 'uno\tdos\u0001tres' });
  });

  it('relanza el error original si el JSON sigue siendo inválido', () => {
    expect(() => parseJsonAllowingRawControlChars('{"title":')).toThrow(/JSON/);
  });
});
