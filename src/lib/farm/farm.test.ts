import { describe, expect, it } from 'vitest';
import {
  activeElapsed, aggregateMap, finishFarm, formatCompact, formatDuration, formatStopwatch, goalProgress, groupByMap,
  parseFarmData, pauseFarm, resumeFarm, sessionStats, startFarm, type FarmData, type FarmGoal, type FarmSession, type FarmSetup,
} from './farm';

const setup: FarmSetup = {
  characterName: 'Ana', characterClass: 'Fighter', characterLevel: '120', mapName: 'Land Of Neuren', partyMode: 'solo',
  toggles: {}, notes: '', expStart: 10, expStartTotal: 0, goldStart: 1_000,
};
const empty: FarmData = { sessions: [], goals: [], active: null };

function session(over: Partial<FarmSession> = {}): FarmSession {
  return {
    ...setup, id: 's', startedAt: 1_000, endedAt: 1_000 + 7_200_000, durationMs: 7_200_000,
    expFinal: 14, expFinalTotal: 0, goldFinal: 5_000, totalDrops: 10,
    drops: [{ id: 'd', name: 'Ring', quantity: 2, rarity: 'rare', estimatedValue: 500 }], ...over,
  };
}

describe('sessionStats', () => {
  it('computes gains and hourly rates', () => {
    const st = sessionStats(session());
    expect(st.expGained).toBe(4);
    expect(st.expPerHour).toBe(2);
    expect(st.goldGained).toBe(4_000);
    expect(st.goldPerHour).toBe(2_000);
    expect(st.dropsPerHour).toBe(5);
    expect(st.estimatedValue).toBe(1_000);
    expect(st.valuePerHour).toBe(500);
    expect(st.rarityCounts.rare).toBe(2);
  });
  it('never divides by zero for an instant session', () => {
    expect(Number.isFinite(sessionStats(session({ durationMs: 0 })).goldPerHour)).toBe(true);
  });
});

describe('aggregateMap / groupByMap', () => {
  it('averages over the total time and picks best and worst', () => {
    const a = session({ id: 'a', goldFinal: 3_000 });
    const b = session({ id: 'b', goldFinal: 9_000, drops: [{ id: 'x', name: 'Big', quantity: 1, rarity: 'epic', estimatedValue: 9_000 }] });
    const agg = aggregateMap([a, b])!;
    expect(agg.sessionCount).toBe(2);
    expect(agg.best?.id).toBe('b');
    expect(agg.worst?.id).toBe('a');
    expect(agg.avgGoldPerHour).toBe((2_000 + 8_000) / 4);
  });
  it('has no best/worst with a single session, and nothing for none', () => {
    expect(aggregateMap([session()])!.best).toBeNull();
    expect(aggregateMap([])).toBeNull();
  });
  it('groups by map name', () => {
    const g = groupByMap([session({ id: '1' }), session({ id: '2', mapName: 'Oasis' }), session({ id: '3' })]);
    expect(g.get('Land Of Neuren')).toHaveLength(2);
    expect(g.get('Oasis')).toHaveLength(1);
  });
});

describe('active farm', () => {
  it('stops counting while paused and resumes without the pause', () => {
    let d = startFarm(empty, setup, 0);
    d = pauseFarm(d, 60_000);
    expect(activeElapsed(d.active!, 999_999)).toBe(60_000);
    d = resumeFarm(d, 100_000);
    expect(d.active!.pausedMs).toBe(40_000);
    expect(activeElapsed(d.active!, 160_000)).toBe(120_000);
  });
  it('finishing saves the session and clears the active farm', () => {
    let d = startFarm(empty, setup, 0);
    d = pauseFarm(d, 1_800_000);
    d = resumeFarm(d, 2_400_000);
    const { data, session: s } = finishFarm(d, { expFinal: 12, expFinalTotal: 0, goldFinal: 2_000, totalDrops: 3, drops: [] }, 3_600_000);
    expect(data.active).toBeNull();
    expect(data.sessions).toHaveLength(1);
    expect(s!.durationMs).toBe(3_000_000);
    expect(s!.endedAt).toBe(3_600_000);
  });
  it('finishing with no active farm changes nothing', () => {
    expect(finishFarm(empty, { expFinal: 0, expFinalTotal: 0, goldFinal: 0, totalDrops: 0, drops: [] }).session).toBeNull();
  });
});

describe('goalProgress', () => {
  const goal: FarmGoal = { id: 'g', type: 'gold', target: 10_000, label: '', mapFilter: null, characterFilter: null, createdAt: 500 };
  it('counts only sessions after the goal was created, but paces with all of them', () => {
    const old = session({ id: 'old', startedAt: 100 });
    const recent = session({ id: 'new', startedAt: 1_000 });
    const p = goalProgress(goal, [old, recent]);
    expect(p.current).toBe(4_000);
    expect(p.pct).toBe(40);
    expect(p.ratePerHour).toBe(2_000);
    expect(p.remainingHours).toBe(3);
    expect(p.done).toBe(false);
  });
  it('time goals count hours and finish at the target', () => {
    const p = goalProgress({ ...goal, type: 'time', target: 2 }, [session()]);
    expect(p.current).toBe(2);
    expect(p.done).toBe(true);
    expect(p.remainingHours).toBe(0);
  });
  it('respects the map filter and has no estimate without data', () => {
    const p = goalProgress({ ...goal, mapFilter: 'Oasis' }, [session()]);
    expect(p.current).toBe(0);
    expect(p.remainingHours).toBeNull();
  });
});

describe('parseFarmData', () => {
  it('gives the empty state for missing or broken data', () => {
    expect(parseFarmData(null)).toEqual(empty);
    expect(parseFarmData('not json')).toEqual(empty);
    expect(parseFarmData('42')).toEqual(empty);
  });
  it('keeps valid records and drops the malformed ones', () => {
    const d = parseFarmData(JSON.stringify({ sessions: [session(), { nope: 1 }], goals: 'x', active: null }));
    expect(d.sessions).toHaveLength(1);
    expect(d.goals).toEqual([]);
  });
});

describe('formatting', () => {
  it('formats durations and the stopwatch', () => {
    expect(formatDuration(90_000)).toBe('1m 30s');
    expect(formatDuration(3_900_000)).toBe('1h 05m');
    expect(formatStopwatch(3_725_000)).toBe('01:02:05');
  });
  it('formats compact gold', () => {
    expect(formatCompact(1_500_000)).toBe('1.5kk');
    expect(formatCompact(2_000)).toBe('2k');
    expect(formatCompact(-1_200)).toBe('-1.2k');
    expect(formatCompact(950)).toBe('950');
  });
});
