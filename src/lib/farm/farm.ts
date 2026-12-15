// Farm counter: the numbers of a farm session, the maps, and the local storage.
// Same rules as the farm calculator of the PristonZONE Overlay (sessions, history, map analysis, goals).
// Everything is kept in this browser (localStorage); nothing is sent to the server.

export type DropRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'stones' | 'craft' | 'boss' | 'other';

export const RARITY_ORDER: DropRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'stones', 'craft', 'boss', 'other'];

export const RARITY_COLOR: Record<DropRarity, string> = {
  common: '#9a9a9a', uncommon: '#4caf6a', rare: '#4a9fe0', epic: '#b06be0', legendary: '#e0a84a',
  stones: '#7ac9c9', craft: '#c98a4a', boss: '#e05a5a', other: '#8a8a8a',
};

export const RARITY_NAME: Record<DropRarity, { pt: string; en: string }> = {
  common: { pt: 'Common', en: 'Common' }, uncommon: { pt: 'Uncommon', en: 'Uncommon' }, rare: { pt: 'Rare', en: 'Rare' },
  epic: { pt: 'Epic', en: 'Epic' }, legendary: { pt: 'Legendary', en: 'Legendary' }, stones: { pt: 'Stones', en: 'Stones' },
  craft: { pt: 'Materiais de craft', en: 'Craft materials' }, boss: { pt: 'Itens de boss', en: 'Boss items' }, other: { pt: 'Outros', en: 'Other' },
};

export interface DropEntry { id: string; name: string; quantity: number; rarity: DropRarity; /** gold per unit */ estimatedValue: number }

/** The yes/no options of a session: buffs, events and the classes giving party buffs. */
export const TOGGLES = [
  { key: 'expBuff', group: 'effect', pt: 'EXP Buff ativo', en: 'EXP Buff active' },
  { key: 'dropBuff', group: 'effect', pt: 'Drop Buff ativo', en: 'Drop Buff active' },
  { key: 'furyActive', group: 'effect', pt: 'Fury ativo', en: 'Fury active' },
  { key: 'sixthSenseActive', group: 'effect', pt: 'Sixth Sense ativo', en: 'Sixth Sense active' },
  { key: 'eventDropActive', group: 'effect', pt: 'Evento +1 Drop ativo', en: 'Event +1 Drop active' },
  { key: 'eventExpActive', group: 'effect', pt: 'Evento EXP ativo', en: 'Event EXP active' },
  { key: 'worldBuffExpActive', group: 'effect', pt: 'World Buff EXP ativo', en: 'World Buff EXP active' },
  { key: 'worldBuffDropActive', group: 'effect', pt: 'World Buff Drop ativo', en: 'World Buff Drop active' },
  { key: 'systemPetActive', group: 'effect', pt: 'System Pet ativo', en: 'System Pet active' },
  { key: 'buffPartyArcher', group: 'party', pt: 'Archer', en: 'Archer' },
  { key: 'buffPartyAssassin', group: 'party', pt: 'Assassin', en: 'Assassin' },
  { key: 'buffPartyAtalanta', group: 'party', pt: 'Atalanta', en: 'Atalanta' },
  { key: 'buffPartyKnight', group: 'party', pt: 'Knight', en: 'Knight' },
  { key: 'buffPartyMagician', group: 'party', pt: 'Magician', en: 'Magician' },
  { key: 'buffPartyPriestess', group: 'party', pt: 'Priestess', en: 'Priestess' },
  { key: 'buffPartyShaman', group: 'party', pt: 'Shaman', en: 'Shaman' },
] as const;
export type ToggleKey = (typeof TOGGLES)[number]['key'];

export interface FarmSetup {
  characterName: string; characterClass: string; characterLevel: string; mapName: string;
  partyMode: 'solo' | 'party';
  toggles: Partial<Record<ToggleKey, boolean>>;
  notes: string;
  /** EXP in % of the level, and the optional total EXP, at the start. */
  expStart: number; expStartTotal: number; goldStart: number;
}

export interface ActiveFarm extends FarmSetup {
  id: string; startedAt: number;
  /** milliseconds paused so far */
  pausedMs: number;
  /** when the current pause began; null while running */
  pausedAt: number | null;
}

export interface FarmSession extends FarmSetup {
  id: string; startedAt: number; endedAt: number;
  /** time farmed, without the pauses */
  durationMs: number;
  expFinal: number; expFinalTotal: number; goldFinal: number; totalDrops: number; drops: DropEntry[];
}

export type GoalType = 'gold' | 'exp' | 'time';
export interface FarmGoal {
  id: string; type: GoalType;
  /** gold, EXP % or hours */
  target: number;
  label: string; mapFilter: string | null; characterFilter: string | null; createdAt: number;
}

export interface FarmData { sessions: FarmSession[]; goals: FarmGoal[]; active: ActiveFarm | null }

/** Maps of PristonTale EU (name, level) — a fixed list so the same map is always saved with the same name. */
export const FARM_MAPS: { name: string; level: number }[] = [
  { name: 'Road to the Wind', level: 1 }, { name: 'Valley of Tranquility', level: 1 }, { name: 'Land of Dusk', level: 1 },
  { name: 'Forest of Spirits', level: 1 }, { name: 'Acasia Forest', level: 1 }, { name: 'Bamboo Forest', level: 1 },
  { name: 'Garden of Freedom', level: 1 }, { name: 'Refuge of the Ancients', level: 1 }, { name: 'Castle of the Lost', level: 1 },
  { name: 'Ruinen Village', level: 1 }, { name: 'Cursed Land', level: 1 }, { name: 'Forgotten Land', level: 1 }, { name: 'Oasis', level: 1 },
  { name: 'Ancient Prison 1F', level: 40 }, { name: 'Ancient Prison 2F', level: 45 }, { name: 'Battlefield of the Ancients', level: 50 },
  { name: 'Mushroom Cave', level: 55 }, { name: 'Greedy Lake', level: 60 }, { name: 'Sanctuary of Darkness', level: 60 },
  { name: 'Forbidden Land', level: 65 }, { name: 'Cursed Temple 1F', level: 70 }, { name: 'Cursed Temple 2F', level: 75 },
  { name: 'Railway of Chaos', level: 80 }, { name: 'Heart of Perum', level: 85 }, { name: 'Gallubia Valley', level: 89 },
  { name: 'Frozen Sanctuary', level: 92 }, { name: 'Kelvezu Cave', level: 92 }, { name: 'Land of Chaos', level: 95 },
  { name: 'Lost Temple', level: 98 }, { name: 'Endless Tower 1F', level: 100 }, { name: 'Endless Tower 2F', level: 102 },
  { name: 'Ice Mine 1F', level: 105 }, { name: 'Secret Laboratory', level: 108 }, { name: 'Ancient Weapon', level: 110 },
  { name: 'Abyss of the Sea', level: 113 }, { name: 'Heart of Fire', level: 113 }, { name: 'Forge of the Ancients', level: 115 },
  { name: 'Forge of the Ancients [H]', level: 115 }, { name: 'Crystal Nest', level: 118 }, { name: 'Crystal Nest [H]', level: 118 },
  { name: 'Land Of Neuren', level: 120 }, { name: 'Land Of Neuren [H]', level: 120 }, { name: 'Whispering Vale', level: 150 },
];

// --- Numbers of a session ---------------------------------------------------

const HOUR = 3_600_000;
/** Hours, never 0, so the "per hour" numbers don't divide by zero. */
const hoursOf = (ms: number) => Math.max(ms, 1) / HOUR;

export interface SessionStats {
  durationMs: number; hours: number;
  expGained: number; expPerHour: number; expTotalGained: number; expTotalPerHour: number;
  goldGained: number; goldPerHour: number;
  totalDrops: number; dropsPerHour: number;
  estimatedValue: number; valuePerHour: number;
  rarityCounts: Record<DropRarity, number>;
}

export function sessionStats(s: FarmSession): SessionStats {
  const hours = hoursOf(s.durationMs);
  const expGained = s.expFinal - s.expStart;
  const expTotalGained = (s.expFinalTotal || 0) - (s.expStartTotal || 0);
  const goldGained = s.goldFinal - s.goldStart;
  const rarityCounts = Object.fromEntries(RARITY_ORDER.map((r) => [r, 0])) as Record<DropRarity, number>;
  let estimatedValue = 0;
  for (const d of s.drops) {
    rarityCounts[d.rarity] = (rarityCounts[d.rarity] || 0) + d.quantity;
    estimatedValue += d.quantity * d.estimatedValue;
  }
  return {
    durationMs: s.durationMs, hours, expGained, expPerHour: expGained / hours, expTotalGained, expTotalPerHour: expTotalGained / hours,
    goldGained, goldPerHour: goldGained / hours, totalDrops: s.totalDrops, dropsPerHour: s.totalDrops / hours,
    estimatedValue, valuePerHour: estimatedValue / hours, rarityCounts,
  };
}

export interface MapAggregate {
  mapName: string; sessionCount: number; totalFarmingMs: number;
  avgExpPerHour: number; avgGoldPerHour: number; avgValuePerHour: number; avgDropsPerHour: number;
  best: FarmSession | null; worst: FarmSession | null;
}

/** All the sessions of one map together. The best/worst session are ranked by `rankBy` (value per hour by default). */
export function aggregateMap(sessions: FarmSession[], rankBy: (s: SessionStats) => number = (s) => s.valuePerHour): MapAggregate | null {
  if (!sessions.length) return null;
  const list = sessions.map((s) => ({ s, st: sessionStats(s) }));
  const totalMs = sessions.reduce((a, s) => a + s.durationMs, 0);
  const hours = hoursOf(totalMs);
  const sum = (f: (x: { s: FarmSession; st: SessionStats }) => number) => list.reduce((a, x) => a + f(x), 0);
  let best = list[0];
  let worst = list[0];
  for (const x of list) {
    if (rankBy(x.st) > rankBy(best.st)) best = x;
    if (rankBy(x.st) < rankBy(worst.st)) worst = x;
  }
  return {
    mapName: sessions[0].mapName, sessionCount: sessions.length, totalFarmingMs: totalMs,
    avgExpPerHour: sum((x) => x.st.expGained) / hours, avgGoldPerHour: sum((x) => x.st.goldGained) / hours,
    avgValuePerHour: sum((x) => x.st.estimatedValue) / hours, avgDropsPerHour: sum((x) => x.s.totalDrops) / hours,
    best: list.length > 1 ? best.s : null, worst: list.length > 1 ? worst.s : null,
  };
}

export function groupByMap(sessions: FarmSession[]): Map<string, FarmSession[]> {
  const out = new Map<string, FarmSession[]>();
  for (const s of sessions) {
    const l = out.get(s.mapName);
    if (l) l.push(s); else out.set(s.mapName, [s]);
  }
  return out;
}

// --- Goals ------------------------------------------------------------------

export interface GoalProgress { goal: FarmGoal; current: number; pct: number; ratePerHour: number; remainingHours: number | null; done: boolean }

const matches = (g: FarmGoal, s: FarmSession) => (!g.mapFilter || s.mapName === g.mapFilter) && (!g.characterFilter || s.characterName === g.characterFilter);

export function goalProgress(goal: FarmGoal, all: FarmSession[]): GoalProgress {
  // Only sessions started after the goal was created count towards it; the pace uses every session that fits.
  const counted = all.filter((s) => matches(goal, s) && s.startedAt >= goal.createdAt);
  const forRate = all.filter((s) => matches(goal, s));
  const metric = (s: FarmSession) => (goal.type === 'gold' ? s.goldFinal - s.goldStart : goal.type === 'exp' ? s.expFinal - s.expStart : s.durationMs / HOUR);
  const current = counted.reduce((a, s) => a + metric(s), 0);
  const rate = forRate.length ? forRate.reduce((a, s) => a + metric(s), 0) / hoursOf(forRate.reduce((a, s) => a + s.durationMs, 0)) : 0;
  const remaining = Math.max(0, goal.target - current);
  const remainingHours = goal.type === 'time' ? remaining : rate > 0 ? remaining / rate : null;
  return { goal, current, pct: goal.target > 0 ? Math.min(100, (current / goal.target) * 100) : 0, ratePerHour: rate, remainingHours, done: goal.target > 0 && current >= goal.target };
}

// --- Time and formatting ------------------------------------------------------

/** Time farmed so far in an active session (frozen while paused). */
export function activeElapsed(a: ActiveFarm, now: number): number {
  return Math.max(0, (a.pausedAt ?? now) - a.startedAt - a.pausedMs);
}

export function formatDuration(ms: number): string {
  const t = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s).padStart(2, '0')}s`;
}

export function formatStopwatch(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
}

export const formatGold = (v: number) => Math.round(v).toLocaleString('pt-BR');

/** 1.5kk (million) / 2k (thousand). */
export function formatCompact(v: number): string {
  const a = Math.abs(v), sign = v < 0 ? '-' : '';
  if (a >= 1_000_000) return `${sign}${(a / 1_000_000).toFixed(1).replace(/\.0$/, '')}kk`;
  if (a >= 1_000) return `${sign}${(a / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}${Math.round(a)}`;
}

export const formatPct = (v: number, digits = 2) => `${v.toFixed(digits)}%`;
export const formatNum = (v: number, digits = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

// --- Local storage ---------------------------------------------------------------

export const FARM_KEY = 'pz-farm';
const EMPTY: FarmData = { sessions: [], goals: [], active: null };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Reads the saved data; anything broken or missing gives the empty state instead of an error. */
export function parseFarmData(raw: string | null): FarmData {
  if (!raw) return { ...EMPTY };
  try {
    const v = JSON.parse(raw);
    if (!isObj(v)) return { ...EMPTY };
    return {
      sessions: Array.isArray(v.sessions) ? (v.sessions.filter((s) => isObj(s) && typeof s.id === 'string' && typeof s.mapName === 'string') as unknown as FarmSession[]) : [],
      goals: Array.isArray(v.goals) ? (v.goals.filter((g) => isObj(g) && typeof g.id === 'string') as unknown as FarmGoal[]) : [],
      active: isObj(v.active) && typeof v.active.id === 'string' ? (v.active as unknown as ActiveFarm) : null,
    };
  } catch { return { ...EMPTY }; }
}

export const loadFarm = (): FarmData => {
  try { return parseFarmData(localStorage.getItem(FARM_KEY)); } catch { return { ...EMPTY }; }
};

export const saveFarm = (d: FarmData) => {
  try { localStorage.setItem(FARM_KEY, JSON.stringify(d)); } catch { /* storage full or blocked: keeps working in memory */ }
};

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export function startFarm(d: FarmData, setup: FarmSetup, now = Date.now()): FarmData {
  return { ...d, active: { ...setup, id: newId(), startedAt: now, pausedMs: 0, pausedAt: null } };
}

export function pauseFarm(d: FarmData, now = Date.now()): FarmData {
  return d.active && d.active.pausedAt == null ? { ...d, active: { ...d.active, pausedAt: now } } : d;
}

export function resumeFarm(d: FarmData, now = Date.now()): FarmData {
  return d.active && d.active.pausedAt != null ? { ...d, active: { ...d.active, pausedMs: d.active.pausedMs + (now - d.active.pausedAt), pausedAt: null } } : d;
}

export interface FinishInput { expFinal: number; expFinalTotal: number; goldFinal: number; totalDrops: number; drops: DropEntry[] }

/** Closes the active farm into a saved session. */
export function finishFarm(d: FarmData, fin: FinishInput, now = Date.now()): { data: FarmData; session: FarmSession | null } {
  const a = d.active;
  if (!a) return { data: d, session: null };
  const { pausedAt: _p, pausedMs: _m, ...setup } = a;
  const session: FarmSession = { ...setup, endedAt: now, durationMs: activeElapsed(a, now), ...fin };
  return { data: { ...d, sessions: [session, ...d.sessions], active: null }, session };
}
