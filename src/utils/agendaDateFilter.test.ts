import { describe, expect, it } from 'vitest';
import { filterEventsByDate, parseAgendaDateFilter } from './agendaDateFilter';
import type { ParkEvent } from '../types/event';

const now = Date.parse('2026-09-06T08:00:00.000Z'); // 10:00 Madrid, domingo

const today: ParkEvent = {
  id: 'hoy',
  slug: 'hoy',
  title: 'Hoy',
  shortDescription: 'Hoy',
  startAt: '2026-09-06T18:30:00+02:00',
  expiresAt: '2026-09-06T20:00:00+02:00',
  venue: 'Retiro',
  category: 'Musica',
  sourceName: 'Agenda',
  sourceUrl: 'https://example.test',
  sourceTier: 'A',
  lastCheckedAt: '2026-09-06T08:00:00.000Z',
  confidence: 1,
  status: 'published',
};

const later: ParkEvent = {
  ...today,
  id: 'luego',
  slug: 'luego',
  title: 'Luego',
  startAt: '2026-09-20T18:30:00+02:00',
  expiresAt: '2026-09-20T20:00:00+02:00',
};

describe('filtros de fecha de la agenda', () => {
  it('interpreta el parámetro de fecha', () => {
    expect(parseAgendaDateFilter('hoy')).toBe('hoy');
    expect(parseAgendaDateFilter('semana')).toBe('semana');
    expect(parseAgendaDateFilter('otra')).toBe('todas');
  });

  it('Hoy deja solo los eventos del día civil de Madrid', () => {
    expect(filterEventsByDate([today, later], 'hoy', now).map((e) => e.id)).toEqual(['hoy']);
  });

  it('Esta semana incluye hoy y los seis días siguientes', () => {
    const midweek = { ...later, id: 'semana', startAt: '2026-09-10T12:00:00+02:00', expiresAt: '2026-09-10T14:00:00+02:00' };
    expect(filterEventsByDate([today, midweek, later], 'semana', now).map((e) => e.id)).toEqual([
      'hoy',
      'semana',
    ]);
  });
});
