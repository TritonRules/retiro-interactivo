/**
 * El catálogo JSON de datos abiertos del Ayuntamiento de Madrid a veces incluye
 * caracteres de control (sobre todo saltos de línea) sin escapar dentro de
 * cadenas, lo que es JSON inválido y hace fallar JSON.parse.
 * Se reparan solo esos caracteres dentro de cadenas; el espacio entre tokens
 * no se toca.
 */

const CONTROL_ESCAPES = {
  8: '\\b',
  9: '\\t',
  10: '\\n',
  12: '\\f',
  13: '\\r',
};

/**
 * Escapa caracteres de control (U+0000–U+001F) que aparezcan en crudo
 * dentro de literales de cadena JSON.
 * @param {string} text
 * @returns {{ text: string, escaped: number }}
 */
export function escapeControlCharsInJsonStrings(text) {
  let escaped = 0;
  let inString = false;
  const parts = [];
  let chunkStart = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === '"') {
        inString = false;
        continue;
      }
      const code = text.charCodeAt(i);
      if (code <= 0x1f) {
        parts.push(text.slice(chunkStart, i));
        parts.push(CONTROL_ESCAPES[code] ?? `\\u${code.toString(16).padStart(4, '0')}`);
        chunkStart = i + 1;
        escaped += 1;
      }
    } else if (ch === '"') {
      inString = true;
    }
  }

  if (escaped === 0) return { text, escaped: 0 };
  parts.push(text.slice(chunkStart));
  return { text: parts.join(''), escaped };
}

/**
 * Intenta JSON.parse y, si falla por controles en crudo dentro de cadenas,
 * repara esos caracteres y vuelve a parsear.
 * @param {string} text
 * @param {{ warn?: (message: string) => void }} [options]
 */
export function parseJsonAllowingRawControlChars(text, { warn } = {}) {
  try {
    return JSON.parse(text);
  } catch (error) {
    const { text: repaired, escaped } = escapeControlCharsInJsonStrings(text);
    if (escaped === 0) throw error;
    try {
      const data = JSON.parse(repaired);
      const label =
        escaped === 1 ? '1 carácter de control' : `${escaped} caracteres de control`;
      warn?.(
        `Aviso: el JSON de la fuente tenía ${label} sin escapar en cadenas; se ha reparado para poder leerlo.`,
      );
      return data;
    } catch {
      throw error;
    }
  }
}
