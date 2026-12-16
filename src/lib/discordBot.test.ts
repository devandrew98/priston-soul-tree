import { generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { BOSS_INFO, BOSS_SCHEDULE, FURY_LEVELS as BOT_FURY, VENGEFUL, bossCommand, furyCommand, occurrences, respond, vengeCommand, verifySignature } from '../../api/discord';
import { ALL_BOSSES, SCHEDULE } from './bosses';
import { FURY_LEVELS } from './fury';
import { VENGEFUL_SLOTS } from './vengeful';

const at = (iso: string) => new Date(iso);

describe('the bot uses the same schedules as the site', () => {
  it('bosses: names, locations and times', () => {
    for (const b of ALL_BOSSES) expect(BOSS_INFO[b.id]).toEqual({ name: b.name, location: b.location });
    expect(Object.keys(BOSS_INFO).sort()).toEqual(ALL_BOSSES.map((b) => b.id).sort());
    expect(BOSS_SCHEDULE).toEqual(SCHEDULE.map((s) => [s.hm, s.ids]));
  });
  it('fury levels', () => {
    expect(BOT_FURY).toEqual(FURY_LEVELS.map((l) => ({ id: l.id, name: l.name, hours: l.hours })));
  });
  it('vengeful', () => {
    expect(VENGEFUL).toEqual(VENGEFUL_SLOTS.map((s) => ({ utcMin: s.utcMin, map: s.map })));
  });
});

describe('occurrences', () => {
  it('gives the next times, still counting one that happened under 3 minutes ago', () => {
    const now = at('2026-12-16T10:31:00Z');
    expect(occurrences(10 * 60 + 30, now, 2).map((t) => new Date(t).toISOString())).toEqual(['2026-12-16T10:30:00.000Z', '2026-12-17T10:30:00.000Z']);
    expect(new Date(occurrences(10 * 60 + 30, at('2026-12-16T10:34:00Z'), 1)[0]).toISOString()).toBe('2026-12-17T10:30:00.000Z');
  });
  it('rolls over midnight', () => {
    expect(new Date(occurrences(30, at('2026-12-16T23:50:00Z'), 1)[0]).toISOString()).toBe('2026-12-17T00:30:00.000Z');
  });
});

describe('commands', () => {
  const now = at('2026-12-16T00:10:00Z');
  it('/boss lists the next three spawns with locations', () => {
    const e = bossCommand(now);
    expect(e.fields).toHaveLength(3);
    expect(e.fields![0].name).toContain('00:30 GMT');
    expect(e.fields![0].value).toContain('**Kelvezu** — Kelvezu Cave');
  });
  it('/boss <name> gives the next times of that boss only', () => {
    const e = bossCommand(now, 'deius');
    expect(e.title).toContain('Deius');
    expect(e.fields![0].name).toBe('Próximo');
    expect(e.fields![0].value).toContain('02:00 GMT');
  });
  it('marks Primal Golem as Hard at 10:30 and 22:30', () => {
    const e = bossCommand(at('2026-12-16T10:20:00Z'));
    expect(e.fields![0].value).toContain('Primal Golem (H)');
  });
  it('/fury shows one line per level, and a level shows its next spawns', () => {
    expect(furyCommand(now).fields).toHaveLength(3);
    const e = furyCommand(now, 'fury-104');
    expect(e.fields![0].value).toContain('02:00 GMT');
    expect(e.fields).toHaveLength(4);
  });
  it('/venge shows five maps in order', () => {
    const e = vengeCommand(at('2026-12-16T00:05:00Z'));
    expect(e.fields).toHaveLength(5);
    expect(e.fields![0].value).toContain('Sanctuary of Darkness (60)'); // 00:03 GMT, just spawned
  });
  it('unknown boss and unknown command answer politely', () => {
    expect(bossCommand(now, 'nope').title).toBe('Boss não encontrado');
    expect(respond({ type: 2, data: { name: 'x' } }).data!.embeds[0].title).toBe('Comando desconhecido');
  });
});

describe('respond', () => {
  it('answers Discord PING', () => {
    expect(respond({ type: 1 })).toEqual({ type: 1 });
  });
  it('replies to a slash command with an embed', () => {
    const r = respond({ type: 2, data: { name: 'venge' } }, at('2026-12-16T05:00:00Z'));
    expect(r.type).toBe(4);
    expect(r.data!.embeds[0].title).toContain('Vengeful');
  });
});

describe('verifySignature', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pubHex = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex');
  const body = '{"type":1}';
  const ts = '1700000000';
  const sig = sign(null, Buffer.from(ts + body), privateKey).toString('hex');

  it('accepts a good signature', () => expect(verifySignature(pubHex, sig, ts, body)).toBe(true));
  it('rejects a changed body, a changed time and garbage', () => {
    expect(verifySignature(pubHex, sig, ts, '{"type":2}')).toBe(false);
    expect(verifySignature(pubHex, sig, '1700000001', body)).toBe(false);
    expect(verifySignature(pubHex, 'zz', ts, body)).toBe(false);
    expect(verifySignature('abcd', sig, ts, body)).toBe(false);
  });
});
