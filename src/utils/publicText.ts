/** Textos visibles: sin identificadores técnicos ni fechas ISO crudas. */

const OSM_ID = /\s*\((?:way|node|relation)\/\d+\)\s*/gi;

export function publicSourceName(name: string): string {
  const cleaned = name.replace(OSM_ID, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || 'OpenStreetMap';
}

export function formatPublicDate(iso: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const value = dateOnly ? `${iso}T12:00:00Z` : iso;
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatCoordinates(coordinates: [number, number]): string {
  const [lon, lat] = coordinates;
  const latAbs = Math.abs(lat).toFixed(5).replace('.', ',');
  const lonAbs = Math.abs(lon).toFixed(5).replace('.', ',');
  const latHem = lat >= 0 ? 'N' : 'S';
  const lonHem = lon >= 0 ? 'E' : 'O';
  return `${latAbs}° ${latHem}, ${lonAbs}° ${lonHem}`;
}

/** Recorta en el último espacio para no partir palabras. */
export function clipAtWord(text: string, max = 280): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= max) return normalized;
  const sliced = normalized.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = (lastSpace >= 40 ? sliced.slice(0, lastSpace) : sliced).trim();
  return `${base}…`;
}
