import { describe, expect, it } from 'vitest';
import { filterBySearch, matchesSearch, placeSearchDoc } from './searchPlaces';
import type { Place } from '../types/place';

const palacio = {
  id: 'palacio-de-cristal',
  slug: 'palacio-de-cristal',
  name: 'Palacio de Cristal',
  category: 'iconico',
  shortDescription: 'Pabellón de vidrio junto al estanque.',
  description: 'Invernadero histórico del parque.',
  tags: ['vidrio', 'exposiciones'],
  coordinates: [-3.675, 40.4138],
  sourceName: 'test',
  sourceUrl: 'https://example.test',
  lastVerifiedAt: '2026-01-01',
  status: 'verified',
} as Place;

describe('buscador de puntos del parque', () => {
  it('encuentra por nombre, categoría, etiqueta y descripción', () => {
    const doc = placeSearchDoc(palacio);
    expect(matchesSearch(doc, 'cristal')).toBe(true);
    expect(matchesSearch(doc, 'iconico')).toBe(true);
    expect(matchesSearch(doc, 'vidrio')).toBe(true);
    expect(matchesSearch(doc, 'invernadero')).toBe(true);
    expect(matchesSearch(doc, 'estanque')).toBe(true);
    expect(matchesSearch(doc, 'fuente inexistente')).toBe(false);
  });

  it('ignora acentos y combina tokens', () => {
    const doc = placeSearchDoc({ ...palacio, name: 'Pabellón de Cristal' });
    expect(matchesSearch(doc, 'pabellon cristal')).toBe(true);
  });

  it('sin consulta deja todos los puntos', () => {
    expect(filterBySearch([palacio], '  ', placeSearchDoc)).toEqual([palacio]);
  });
});
