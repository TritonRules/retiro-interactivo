import type { ParkEvent } from '../types/event';
import { addMadridDays, madridDayKey } from './madridTime';
import { sessionsOnMadridDay } from './eventSchedule';

export type AgendaDateFilter = 'hoy' | 'semana' | 'todas';

export function parseAgendaDateFilter(value: string | null | undefined): AgendaDateFilter {
  if (value === 'hoy' || value === 'semana' || value === 'todas') return value;
  return 'todas';
}

export function eventOccursOnDay(event: ParkEvent, dayKey: string): boolean {
  return sessionsOnMadridDay(event, dayKey).length > 0;
}

export function eventOccursInRange(event: ParkEvent, startDay: string, days: number): boolean {
  for (let i = 0; i < days; i += 1) {
    if (eventOccursOnDay(event, addMadridDays(startDay, i))) return true;
  }
  return false;
}

export function filterEventsByDate(
  events: ParkEvent[],
  filter: AgendaDateFilter,
  nowMs: number,
): ParkEvent[] {
  if (filter === 'todas') return events;
  const today = madridDayKey(nowMs);
  if (filter === 'hoy') return events.filter((event) => eventOccursOnDay(event, today));
  return events.filter((event) => eventOccursInRange(event, today, 7));
}
