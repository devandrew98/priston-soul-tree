import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createPublicKey, verify } from 'node:crypto';

// Discord bot: the slash commands /boss, /fury and /venge, answered by this function.
// Discord calls it (an "Interactions Endpoint URL") each time someone uses a command, so there is no bot
// process to host. Every request is signed by Discord; we check the signature with the app's public key.
//
// Self-contained on purpose (no imports from src/), like api/share.ts. The schedules below are copies of the
// ones the site uses; src/lib/discordBot.test.ts fails if they ever drift apart.

// ---- Schedules (GMT 0, the game's clock) -------------------------------------------------

export const BOSS_INFO: Record<string, { name: string; location: string }> = {
  valento: { name: 'Valento', location: 'Frozen Sanctuary' },
  kelvezu: { name: 'Kelvezu', location: 'Kelvezu Cave' },
  gorgoniac: { name: 'Gorgoniac', location: 'Endless Tower #1' },
  draxos: { name: 'Draxos', location: 'Secret Lab' },
  eadric: { name: 'Eadric / Vault', location: 'Vaults of Ricarten' },
  dayane: { name: 'Dayane', location: 'Whispering Vale' },
  'bloody-king': { name: 'Blood Prince', location: 'Land of Chaos' },
  'devil-shy': { name: 'Devil Shy', location: 'Endless Tower #2' },
  'primal-golem': { name: 'Primal Golem', location: 'Forge of the Ancients' },
  deius: { name: 'Deius', location: 'Land of Neuren' },
  mokova: { name: 'Mokova', location: 'Lost Temple' },
  tulla: { name: 'Tulla', location: 'Ice Mine' },
  greedy: { name: 'Greedy', location: 'Ancient Weapon' },
  aragonian: { name: 'Aragonian', location: 'Cave Crystal Nest' },
  yagditha: { name: 'Yagditha', location: 'Abyss of the Sea' },
  ignis: { name: 'Ignis', location: 'Heart of Fire' },
};

export const BOSS_SCHEDULE: [string, string[]][] = [
  ['00:30', ['kelvezu', 'gorgoniac', 'devil-shy', 'greedy', 'aragonian', 'eadric']],
  ['01:30', ['valento', 'bloody-king', 'yagditha', 'tulla']],
  ['02:00', ['deius']],
  ['02:30', ['mokova', 'ignis']],
  ['03:30', ['valento', 'kelvezu', 'gorgoniac', 'draxos', 'eadric', 'dayane']],
  ['04:00', ['deius']],
  ['04:30', ['bloody-king', 'devil-shy', 'primal-golem']],
  ['05:30', ['valento', 'mokova', 'tulla']],
  ['06:00', ['deius']],
  ['06:30', ['kelvezu', 'gorgoniac', 'greedy', 'aragonian', 'eadric']],
  ['07:30', ['valento', 'bloody-king', 'draxos', 'yagditha']],
  ['08:00', ['deius']],
  ['08:30', ['mokova', 'devil-shy', 'ignis']],
  ['09:30', ['valento', 'kelvezu', 'gorgoniac', 'tulla', 'eadric', 'dayane']],
  ['10:00', ['deius']],
  ['10:30', ['bloody-king', 'primal-golem']],
  ['11:30', ['valento', 'mokova', 'draxos']],
  ['12:00', ['deius']],
  ['12:30', ['kelvezu', 'gorgoniac', 'devil-shy', 'greedy', 'aragonian', 'eadric']],
  ['13:30', ['valento', 'bloody-king', 'yagditha', 'tulla']],
  ['14:00', ['deius']],
  ['14:30', ['mokova', 'ignis']],
  ['15:30', ['valento', 'kelvezu', 'gorgoniac', 'draxos', 'eadric', 'dayane']],
  ['16:00', ['deius']],
  ['16:30', ['bloody-king', 'devil-shy', 'primal-golem']],
  ['17:30', ['valento', 'mokova', 'tulla']],
  ['18:00', ['deius']],
  ['18:30', ['kelvezu', 'gorgoniac', 'greedy', 'aragonian', 'eadric']],
  ['19:30', ['valento', 'bloody-king', 'draxos', 'yagditha']],
  ['20:00', ['deius']],
  ['20:30', ['mokova', 'devil-shy', 'ignis']],
  ['21:30', ['valento', 'kelvezu', 'gorgoniac', 'tulla', 'eadric', 'dayane']],
  ['22:00', ['deius']],
  ['22:30', ['bloody-king', 'primal-golem']],
  ['23:30', ['valento', 'mokova', 'draxos']],
];

/** Primal Golem is the Hard version at these times. */
const HARD_PRIMAL = new Set(['10:30', '22:30']);

export const FURY_LEVELS: { id: string; name: string; hours: number[] }[] = [
  { id: 'fury-70-88', name: 'Level 70–88', hours: [0, 3, 6, 9, 12, 15, 18] },
  { id: 'fury-89-103', name: 'Level 89–103', hours: [1, 4, 7, 10, 13, 16, 19, 22] },
  { id: 'fury-104', name: 'Level 104+', hours: [2, 5, 8, 11, 14, 17, 20, 23] },
];

/** [Brasília time, map] as published; the game's clock is this + 3 h, + 3 min the server runs behind. */
export const VENGEFUL_RAW: [string, string][] = [
  ['00:00', 'Battlefield of the Ancients (50)'], ['00:20', 'Forgotten Land'], ['00:40', 'Railway of Chaos (80)'],
  ['01:00', 'Crystal Nest [H] (118)'], ['01:20', 'Ruinen Village'], ['01:40', 'Ancient Prision 1F (40)'],
  ['02:00', 'Endless Tower 2F (102)'], ['02:40', 'Secret Laboratory (108)'], ['03:20', 'Cursed Temple 1F (70)'],
  ['03:40', 'Battlefield of the Ancients (50)'], ['04:00', 'Cursed Temple 1F (70)'], ['04:20', 'Abyss of the Sea (113)'],
  ['04:40', 'Ruinen Village'], ['05:00', 'Railway of Chaos (80)'], ['05:20', 'Forgotten Land'],
  ['05:40', 'Crystal Nest [H] (118)'], ['06:00', 'Sanctuary of Darkness (60)'], ['06:20', 'Ruinen Village'],
  ['06:40', 'Ancient Prision 1F (40)'], ['07:00', 'Endless Tower 2F (102)'], ['07:20', 'Cursed Temple 1F (70)'],
  ['07:40', 'Battlefield of the Ancients (50)'], ['08:00', 'Forgotten Land'], ['08:20', 'Sanctuary of Darkness (60)'],
  ['08:40', 'Secret Laboratory (108)'], ['09:00', 'Railway of Chaos (80)'], ['09:20', 'Forgotten Land'],
  ['09:40', 'Battlefield of the Ancients (50)'], ['10:08', 'Battlefield of the Ancients (50)'], ['10:20', 'Frozen Sanctuary (92)'],
  ['10:40', 'Abyss of the Sea (113)'], ['11:00', 'Ancient Prision 1F (40)'], ['11:20', 'Cursed Temple 1F (70)'],
  ['11:40', 'Railway of Chaos (80)'], ['12:00', 'Bless Castle'], ['12:40', 'Ruinen Village'],
  ['13:00', 'Ancient Prision 1F (40)'], ['13:20', 'Forgotten Land'], ['13:40', 'Battlefield of the Ancients (50)'],
  ['14:00', 'Endless Tower 2F (102)'], ['14:20', 'Sanctuary of Darkness (60)'], ['14:40', 'Railway of Chaos (80)'],
  ['15:00', 'Ruinen Village'], ['15:20', 'Secret Laboratory (108)'], ['15:40', 'Forgotten Land'],
  ['16:00', 'Ancient Prision 1F (40)'], ['16:20', 'Battlefield of the Ancients (50)'], ['16:40', 'Sanctuary of Darkness (60)'],
  ['17:00', 'Railway of Chaos (80)'], ['17:20', 'Abyss of the Sea (113)'], ['17:40', 'Cursed Temple 1F (70)'],
  ['18:00', 'Ruinen Village'], ['18:20', 'Battlefield of the Ancients (50)'], ['18:40', 'Forgotten Land'],
  ['19:00', 'Sanctuary of Darkness (60)'], ['19:20', 'Crystal Nest [H] (118)'], ['19:40', 'Ancient Prision 1F (40)'],
  ['20:00', 'Railway of Chaos (80)'], ['20:20', 'Cursed Temple 1F (70)'], ['20:40', 'Ruinen Village'],
  ['21:00', 'Sanctuary of Darkness (60)'], ['21:20', 'Ruinen Village'], ['21:40', 'Endless Tower 2F (102)'],
  ['22:00', 'Ancient Prision 1F (40)'], ['22:20', 'Forgotten Land'], ['22:40', 'Secret Laboratory (108)'],
  ['23:00', 'Railway of Chaos (80)'],
];

export const VENGEFUL: { utcMin: number; map: string }[] = VENGEFUL_RAW.map(([time, map]) => {
  const [h, m] = time.split(':').map(Number);
  return { utcMin: ((h + 3) * 60 + m + 3) % 1440, map: map.replace('Prision', 'Prison') };
}).sort((a, b) => a.utcMin - b.utcMin);

// ---- Time helpers ---------------------------------------------------------------------

const DAY_MS = 86_400_000;
/** Like the site: a spawn still counts as "now" for 3 minutes. */
const RECENT_MS = 180_000;

/** The next `count` occurrences (ms) of a daily GMT 0 time, starting from RECENT_MS ago. */
export function occurrences(utcMin: number, now: Date, count: number): number[] {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const out: number[] = [];
  for (let day = -1; out.length < count; day++) {
    const t = midnight + day * DAY_MS + utcMin * 60_000;
    if (t >= now.getTime() - RECENT_MS) out.push(t);
  }
  return out;
}

const toMin = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

interface Spawn { at: number; lines: string[]; }

const stamp = (ms: number) => `<t:${Math.floor(ms / 1000)}:t> · <t:${Math.floor(ms / 1000)}:R>`;
const gmt = (ms: number) => `${new Date(ms).toISOString().slice(11, 16)} GMT`;
const heading = (s: Spawn) => `${stamp(s.at)} (${gmt(s.at)})`;

// ---- Commands -----------------------------------------------------------------------------

const GOLD = 0xd4af6a;
const SITE = 'https://www.pristonzone.com';

interface Embed { title: string; description?: string; color: number; fields?: { name: string; value: string }[]; url: string; footer: { text: string } }

const embed = (title: string, path: string, fields: { name: string; value: string }[], description?: string): Embed => ({
  title, description, color: GOLD, fields, url: `${SITE}${path}`, footer: { text: 'pristonzone.com · horários do jogo (GMT 0), mostrados no seu fuso' },
});

const bossLine = (id: string, hm: string) => {
  const b = BOSS_INFO[id];
  return `**${b.name}${id === 'primal-golem' && HARD_PRIMAL.has(hm) ? ' (H)' : ''}** — ${b.location}`;
};

export function bossCommand(now: Date, bossId?: string): Embed {
  if (bossId) {
    const b = BOSS_INFO[bossId];
    if (!b) return embed('Boss não encontrado', '/timers/boss', [], 'Escolha um boss da lista.');
    const times = BOSS_SCHEDULE.filter(([, ids]) => ids.includes(bossId)).map(([hm]) => toMin(hm));
    const next = times.flatMap((m) => occurrences(m, now, 3)).sort((a, c) => a - c).slice(0, 4);
    return embed(`🕐 ${b.name}`, '/timers/boss', next.map((at, i) => ({ name: i === 0 ? 'Próximo' : 'Depois', value: heading({ at, lines: [] }) })), `📍 ${b.location}`);
  }
  const groups: Spawn[] = BOSS_SCHEDULE.map(([hm, ids]) => ({ at: occurrences(toMin(hm), now, 1)[0], lines: ids.map((id) => bossLine(id, hm)) })).sort((a, c) => a.at - c.at).slice(0, 3);
  return embed('🕐 Próximos bosses', '/timers/boss', groups.map((g, i) => ({ name: `${i === 0 ? '▶ ' : ''}${heading(g)}`, value: g.lines.join('\n') })));
}

export function furyCommand(now: Date, levelId?: string): Embed {
  const level = FURY_LEVELS.find((l) => l.id === levelId);
  if (level) {
    const next = level.hours.flatMap((h) => occurrences(h * 60, now, 2)).sort((a, c) => a - c).slice(0, 4);
    return embed(`🔥 Fury ${level.name}`, '/timers/fury', next.map((at, i) => ({ name: i === 0 ? 'Próximo' : 'Depois', value: heading({ at, lines: [] }) })));
  }
  return embed('🔥 Próximos Furys', '/timers/fury', FURY_LEVELS.map((l) => ({
    name: l.name, value: heading({ at: l.hours.flatMap((h) => occurrences(h * 60, now, 1)).sort((a, c) => a - c)[0], lines: [] }),
  })));
}

export function vengeCommand(now: Date): Embed {
  const next = VENGEFUL.flatMap((s) => occurrences(s.utcMin, now, 1).map((at) => ({ at, map: s.map }))).sort((a, c) => a.at - c.at).slice(0, 5);
  return embed('⚔ Próximos Vengeful', '/timers/vengeful', next.map((s, i) => ({ name: `${i === 0 ? '▶ ' : ''}${heading({ at: s.at, lines: [] })}`, value: `📍 ${s.map}` })));
}

interface Interaction {
  type: number;
  data?: { name?: string; options?: { name: string; value: string }[] };
}

/** What to answer to a Discord interaction (already verified). */
export function respond(body: Interaction, now = new Date()): { type: number; data?: { embeds: Embed[] } } {
  if (body.type === 1) return { type: 1 }; // PING
  const name = body.data?.name;
  const opt = body.data?.options?.[0]?.value;
  const e = name === 'boss' ? bossCommand(now, opt) : name === 'fury' ? furyCommand(now, opt) : name === 'venge' ? vengeCommand(now) : null;
  return { type: 4, data: { embeds: [e ?? embed('Comando desconhecido', '/', [], 'Use /boss, /fury ou /venge.')] } };
}

// ---- Signature -----------------------------------------------------------------------------

/** Discord signs every request (Ed25519). `publicKeyHex` is the app's public key from the developer portal. */
export function verifySignature(publicKeyHex: string, signatureHex: string, timestamp: string, rawBody: string): boolean {
  try {
    const key = createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(publicKeyHex, 'hex')]), format: 'der', type: 'spki' });
    return verify(null, Buffer.from(timestamp + rawBody), key, Buffer.from(signatureHex, 'hex'));
  } catch {
    return false;
  }
}

async function readBody(req: VercelRequest): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString('utf8');
}

export const config = { api: { bodyParser: false } };

/** The app's public key (Discord shows it to everyone; it can only check signatures). DISCORD_PUBLIC_KEY overrides it. */
const PUBLIC_KEY = '3a1be5c745df6d944d33e127beb00f253a166b24862380fd16e86368ea47f9b6';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');
  const publicKey = process.env.DISCORD_PUBLIC_KEY || PUBLIC_KEY;

  const raw = await readBody(req);
  const sig = String(req.headers['x-signature-ed25519'] ?? '');
  const ts = String(req.headers['x-signature-timestamp'] ?? '');
  if (!sig || !ts || !verifySignature(publicKey, sig, ts, raw)) return res.status(401).send('Invalid request signature');

  let body: Interaction;
  try { body = JSON.parse(raw); } catch { return res.status(400).send('Bad request'); }
  return res.status(200).json(respond(body));
}
