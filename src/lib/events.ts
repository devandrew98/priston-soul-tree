/**
 * Server events shown on the Home page ("happening now" and "coming up").
 *
 * Dates come from the PristonTale EU monthly calendar. They are whole days
 * (start and end are both inclusive); the calendar does not give hours, so
 * none are shown. Compared against the visitor's local date.
 *
 * To add a month: append entries below.
 */
export type GameEvent = {
  id: string;
  icon: string;
  pt: string;
  en: string;
  /** First day, YYYY-MM-DD. */
  start: string;
  /** Last day, YYYY-MM-DD (inclusive). */
  end: string;
};

export const GAME_EVENTS: GameEvent[] = [
  { id: '2026-12-fusion', icon: '🔮', pt: 'Fusion Level: novo limite de nível 216', en: 'Fusion Level: new level cap 216', start: '2026-12-01', end: '2026-12-01' },
  { id: '2026-12-drop-1', icon: '💎', pt: '+1 Drop (48h)', en: '+1 Drop (48h)', start: '2026-12-05', end: '2026-12-06' },
  { id: '2026-12-potw-33', icon: '🖼', pt: 'Picture of the Week #33', en: 'Picture of the Week #33', start: '2026-12-08', end: '2026-12-11' },
  { id: '2026-12-exp-20', icon: '✨', pt: '+20% EXP (48h)', en: '+20% EXP (48h)', start: '2026-12-12', end: '2026-12-13' },
  { id: '2026-12-code-dec20', icon: '🏷', pt: 'Código DEC20: 20% de desconto', en: '20% Code DEC20', start: '2026-12-16', end: '2026-12-23' },
  { id: '2026-12-christmas', icon: '🎄', pt: 'Evento de Natal', en: 'Christmas Event', start: '2026-12-18', end: '2026-12-31' },
  { id: '2026-12-fury-buff', icon: '⚔', pt: 'Double Fury Time Buff (48h)', en: 'Double Fury Time Buff (48h)', start: '2026-12-19', end: '2026-12-20' },
  { id: '2026-12-potw-34', icon: '🖼', pt: 'Picture of the Week #34', en: 'Picture of the Week #34', start: '2026-12-22', end: '2026-12-25' },
];

/** Local calendar date as YYYY-MM-DD. */
export function todayIso(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Whole days since 1970-01-01 for a YYYY-MM-DD string (timezone and DST free). */
export function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export type EventStatus = {
  event: GameEvent;
  /** Active: days left after today (0 = last day). Upcoming: days until it starts (1 = tomorrow). */
  days: number;
};

export type EventGroups = { active: EventStatus[]; upcoming: EventStatus[] };

/** Splits events into those running on `today` and those still to come. Past events are dropped. */
export function groupEvents(events: GameEvent[], today: string): EventGroups {
  const t = dayNumber(today);
  const active: EventStatus[] = [];
  const upcoming: EventStatus[] = [];
  for (const event of events) {
    const s = dayNumber(event.start);
    const e = dayNumber(event.end);
    if (t > e) continue;
    if (t >= s) active.push({ event, days: e - t });
    else upcoming.push({ event, days: s - t });
  }
  // Ending soonest first; starting soonest first.
  active.sort((a, b) => a.days - b.days || a.event.start.localeCompare(b.event.start));
  upcoming.sort((a, b) => a.days - b.days || a.event.start.localeCompare(b.event.start));
  return { active, upcoming };
}
