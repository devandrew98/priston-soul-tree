import { describe, expect, it } from 'vitest';
import { GAME_EVENTS, dayNumber, groupEvents, todayIso, type GameEvent } from './events';

const ev = (id: string, start: string, end: string): GameEvent => ({ id, icon: '', pt: id, en: id, start, end });

describe('events', () => {
  it('formats local dates and counts days across month ends', () => {
    expect(todayIso(new Date(2026, 11, 5))).toBe('2026-12-05');
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1);
  });

  it('puts running events in active (inclusive of both ends) and future ones in upcoming', () => {
    const list = [ev('a', '2026-12-10', '2026-12-12'), ev('b', '2026-12-13', '2026-12-14'), ev('c', '2026-12-01', '2026-12-05')];
    const first = groupEvents(list, '2026-12-10');
    expect(first.active.map((x) => [x.event.id, x.days])).toEqual([['a', 2]]);
    expect(first.upcoming.map((x) => [x.event.id, x.days])).toEqual([['b', 3]]);
    const last = groupEvents(list, '2026-12-12');
    expect(last.active.map((x) => [x.event.id, x.days])).toEqual([['a', 0]]);
    expect(groupEvents(list, '2026-12-15').active).toEqual([]);
    expect(groupEvents(list, '2026-12-15').upcoming).toEqual([]);
  });

  it('orders active by soonest end and upcoming by soonest start', () => {
    const list = [ev('long', '2026-12-01', '2026-12-30'), ev('short', '2026-12-01', '2026-12-03'), ev('z', '2026-12-09', '2026-12-10'), ev('y', '2026-12-06', '2026-12-07')];
    const g = groupEvents(list, '2026-12-02');
    expect(g.active.map((x) => x.event.id)).toEqual(['short', 'long']);
    expect(g.upcoming.map((x) => x.event.id)).toEqual(['y', 'z']);
  });

  it('matches the December calendar on 17 Dec', () => {
    const g = groupEvents(GAME_EVENTS, '2026-12-17');
    expect(g.active.map((x) => x.event.id)).toEqual(['2026-12-code-dec20']);
    expect(g.upcoming.map((x) => x.event.id)).toEqual(['2026-12-christmas', '2026-12-fury-buff', '2026-12-potw-34']);
  });

  it('has valid, ordered dates and unique ids', () => {
    const ids = new Set<string>();
    for (const e of GAME_EVENTS) {
      expect(e.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.end).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(dayNumber(e.end)).toBeGreaterThanOrEqual(dayNumber(e.start));
      expect(ids.has(e.id)).toBe(false);
      ids.add(e.id);
    }
  });
});
