// Vengeful Saint spawn schedule (same list and conversion as the PristonZONE Overlay).
// Source: https://adolphopizzolio.wixsite.com/pristontale/vengeful (créditos: BeroCosta)
// The source page lists Brasília time (UTC-3). It is kept verbatim below and converted to the game's
// clock (GMT 0) in code, plus the 3 minutes the server's real spawns run behind the published times.
import { nextOccurrence, RECENT_SEC } from './bosses';

const BRASILIA_OFFSET_HOURS = 3;
const SERVER_DELAY_MINUTES = 3;

/** [Brasília time, map] exactly as published. */
export const VENGEFUL_RAW: [string, string][] = [
  ['00:00', 'Battlefield of the Ancients (50)'],
  ['00:20', 'Forgotten Land'],
  ['00:40', 'Railway of Chaos (80)'],
  ['01:00', 'Crystal Nest [H] (118)'],
  ['01:20', 'Ruinen Village'],
  ['01:40', 'Ancient Prision 1F (40)'],
  ['02:00', 'Endless Tower 2F (102)'],
  ['02:40', 'Secret Laboratory (108)'],
  ['03:20', 'Cursed Temple 1F (70)'],
  ['03:40', 'Battlefield of the Ancients (50)'],
  ['04:00', 'Cursed Temple 1F (70)'],
  ['04:20', 'Abyss of the Sea (113)'],
  ['04:40', 'Ruinen Village'],
  ['05:00', 'Railway of Chaos (80)'],
  ['05:20', 'Forgotten Land'],
  ['05:40', 'Crystal Nest [H] (118)'],
  ['06:00', 'Sanctuary of Darkness (60)'],
  ['06:20', 'Ruinen Village'],
  ['06:40', 'Ancient Prision 1F (40)'],
  ['07:00', 'Endless Tower 2F (102)'],
  ['07:20', 'Cursed Temple 1F (70)'],
  ['07:40', 'Battlefield of the Ancients (50)'],
  ['08:00', 'Forgotten Land'],
  ['08:20', 'Sanctuary of Darkness (60)'],
  ['08:40', 'Secret Laboratory (108)'],
  ['09:00', 'Railway of Chaos (80)'],
  ['09:20', 'Forgotten Land'],
  ['09:40', 'Battlefield of the Ancients (50)'],
  // The source page really does list 10h08 here (not 10h00); kept as published.
  ['10:08', 'Battlefield of the Ancients (50)'],
  ['10:20', 'Frozen Sanctuary (92)'],
  ['10:40', 'Abyss of the Sea (113)'],
  ['11:00', 'Ancient Prision 1F (40)'],
  ['11:20', 'Cursed Temple 1F (70)'],
  ['11:40', 'Railway of Chaos (80)'],
  ['12:00', 'Bless Castle'],
  ['12:40', 'Ruinen Village'],
  ['13:00', 'Ancient Prision 1F (40)'],
  ['13:20', 'Forgotten Land'],
  ['13:40', 'Battlefield of the Ancients (50)'],
  ['14:00', 'Endless Tower 2F (102)'],
  ['14:20', 'Sanctuary of Darkness (60)'],
  ['14:40', 'Railway of Chaos (80)'],
  ['15:00', 'Ruinen Village'],
  ['15:20', 'Secret Laboratory (108)'],
  ['15:40', 'Forgotten Land'],
  ['16:00', 'Ancient Prision 1F (40)'],
  ['16:20', 'Battlefield of the Ancients (50)'],
  ['16:40', 'Sanctuary of Darkness (60)'],
  ['17:00', 'Railway of Chaos (80)'],
  ['17:20', 'Abyss of the Sea (113)'],
  ['17:40', 'Cursed Temple 1F (70)'],
  ['18:00', 'Ruinen Village'],
  ['18:20', 'Battlefield of the Ancients (50)'],
  ['18:40', 'Forgotten Land'],
  ['19:00', 'Sanctuary of Darkness (60)'],
  ['19:20', 'Crystal Nest [H] (118)'],
  ['19:40', 'Ancient Prision 1F (40)'],
  ['20:00', 'Railway of Chaos (80)'],
  ['20:20', 'Cursed Temple 1F (70)'],
  ['20:40', 'Ruinen Village'],
  ['21:00', 'Sanctuary of Darkness (60)'],
  ['21:20', 'Ruinen Village'],
  ['21:40', 'Endless Tower 2F (102)'],
  ['22:00', 'Ancient Prision 1F (40)'],
  ['22:20', 'Forgotten Land'],
  ['22:40', 'Secret Laboratory (108)'],
  ['23:00', 'Railway of Chaos (80)'],
];

export interface VengefulSlot {
  /** Minute of the day in GMT 0 (the game's clock). */
  utcMin: number;
  map: string;
}

/** The daily list in GMT 0, sorted by time. It repeats every day. */
export const VENGEFUL_SLOTS: VengefulSlot[] = VENGEFUL_RAW.map(([time, map]) => {
  const [h, mm] = time.split(':').map(Number);
  return { utcMin: ((h + BRASILIA_OFFSET_HOURS) * 60 + mm + SERVER_DELAY_MINUTES) % (24 * 60), map: map.replace('Prision', 'Prison') };
}).sort((a, b) => a.utcMin - b.utcMin);

export const formatUtcMin = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export interface VengefulEvent {
  slot: VengefulSlot;
  when: Date;
  state: 'spawned' | 'upcoming';
  /** seconds since the spawn, or until it */
  sec: number;
}

const DAY_MS = 86400000;

/** The next `count` spawns, plus the one that has just happened (kept for RECENT_SEC like the bosses). */
export function buildVengefulEvents(now: Date, count = 6): VengefulEvent[] {
  const all: VengefulEvent[] = [];
  for (const slot of VENGEFUL_SLOTS) {
    const next = nextOccurrence(slot.utcMin, now);
    const last = new Date(next.getTime() - DAY_MS);
    const sinceLast = Math.round((now.getTime() - last.getTime()) / 1000);
    if (sinceLast >= 0 && sinceLast <= RECENT_SEC) all.push({ slot, when: last, state: 'spawned', sec: sinceLast });
    all.push({ slot, when: next, state: 'upcoming', sec: Math.round((next.getTime() - now.getTime()) / 1000) });
  }
  const spawned = all.filter((e) => e.state === 'spawned');
  const upcoming = all.filter((e) => e.state === 'upcoming').sort((a, b) => a.sec - b.sec).slice(0, count);
  return [...spawned, ...upcoming];
}

/** A map name as the voice should read it: "Crystal Nest [H] (118)" -> "Crystal Nest Hard, level 118". */
export function speechMap(map: string, lang: 'pt' | 'en'): string {
  return map
    .replace(/\s*\[H\]/g, ' Hard')
    .replace(/\s*\((\d+)\)/g, (_m, n) => (lang === 'pt' ? `, nível ${n}` : `, level ${n}`))
    .trim();
}
