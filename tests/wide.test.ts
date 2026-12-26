import { expect, it } from 'vitest';
import { RULES_VERSION, TOWER, ZONES } from '../src/core/config';
import { moves, offsetAt } from '../src/core/elements';
import { createSim } from '../src/core/simulation';
import { platformAt, zoneIndex } from '../src/core/tower';
import { challengeLink, readChallenge } from '../src/meta/link';
import { climbPlan } from '../src/meta/plans';
import { freshSave, parseSave } from '../src/meta/save';
import { restoreRun, storeRun } from '../src/meta/suspended';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { verifyReplay, type Replay } from '../src/services/replay';
import { GOLDEN } from './golden';

it('no platform leaves the walls at any moment of its movement', () => {
  let moving = 0;
  for (let seed = 1; seed <= 12; seed++) for (let floor = 0; floor < 1400; floor++) {
    const p = platformAt(seed, floor);
    if (moves(p)) moving++;
    for (let t = 0; t < (moves(p) ? p.period : 1); t++) {
      const at = offsetAt(p, t);
      if (p.left + at < -1e-9 || p.right + at > TOWER.width + 1e-9) throw new Error(`${seed}/${floor} leaves the tower at step ${t}`);
    }
  }
  expect(moving).toBeGreaterThan(1000);
});

it('every zone uses the tower from wall to wall, and both sides the same', () => {
  const left = ZONES.map(() => Infinity), right = ZONES.map(() => -Infinity), sum = ZONES.map(() => 0), count = ZONES.map(() => 0);
  for (let seed = 1; seed <= 60; seed++) for (let floor = 1; floor < 1400; floor++) {
    const p = platformAt(seed, floor), zone = zoneIndex(floor);
    if (p.right - p.left >= 7) continue;
    left[zone] = Math.min(left[zone]!, p.left + p.lo);
    right[zone] = Math.max(right[zone]!, p.right + p.hi);
    sum[zone]! += (p.left + p.right) / 2;
    count[zone]!++;
  }
  ZONES.forEach((_, z) => {
    expect(left[z]).toBeLessThanOrEqual(0.5);
    expect(right[z]).toBeGreaterThanOrEqual(TOWER.width - 0.5);
    expect(Math.abs(sum[z]! / count[z]! - TOWER.width / 2)).toBeLessThan(0.25);
  });
});

it('runs recorded in the narrow tower are put aside quietly, and the progress stays', async () => {
  const { seed, ticks, inputs } = GOLDEN[0], old: Replay = { rules: RULES_VERSION - 1, seed, ticks, inputs, result: { score: 9000, floor: 300, combo: 40 } };
  expect(verifyReplay(old)).toBe(false);
  // The ghosts of the day and of a challenge, with their best results kept.
  const best = { score: 9000, floor: 300, combo: 40 }, save = { ...freshSave('pl'), records: best, gathered: 777 };
  const read = parseSave(JSON.stringify({ ...save, daily: { day: 20000, seed, best, replay: old }, duel: { seed, target: 5, best, replay: old } }), 'pl');
  expect([read.records, read.gathered]).toEqual([best, 777]);
  expect([read.daily?.replay ?? null, read.duel?.replay ?? null]).toEqual([null, null]);
  const data = new Map<string, string>(), store = () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
  // A run interrupted before the update.
  storeRun(store, { sim: createSim(5, [0]), plan: climbPlan(0), inputs: '' }, 1000);
  expect(restoreRun(store, 2000)).not.toBeNull();
  for (const [key, text] of data) data.set(key, text.replace(`"rules":${RULES_VERSION}`, `"rules":${RULES_VERSION - 1}`));
  expect(restoreRun(store, 2000)).toBeNull();
  const link = new URL(challengeLink('https://example.org/', { seed: 5, target: 9 })).hash;
  expect(readChallenge(link)).toMatchObject({ ok: true });
  // The list of climbs.
  data.clear();
  const board = new LocalLeaderboard(store);
  const { sum: _sum, floor: _floor, ...good } = GOLDEN[0];
  for (const at of [1, 2]) expect(await board.submit({ at, replay: { ...old, ...good } })).toBe(-1);
  expect(await board.top(5)).toEqual([]);
});
