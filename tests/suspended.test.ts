import { expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { RULES_VERSION } from '../src/core/config';
import { createSim, stepSim } from '../src/core/simulation';
import { climbPlan, trainingPlan } from '../src/meta/plans';
import { clearRun, restoreRun, storeRun } from '../src/meta/suspended';

function memory() {
  const data = new Map<string, string>();
  const s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  return { store: () => s, data };
}

it('restores an interrupted run exactly, until it is old or cleared', () => {
  const { store } = memory();
  const sim = createSim(5, [0]);
  for (let i = 0; i < 100; i++) stepSim(sim, [{ tick: i, playerId: 0, buttons: i % 2 ? 4 : 0 }]);
  storeRun(store, { sim, plan: climbPlan(0), inputs: '14,10' }, 1000);
  expect(checksum(restoreRun(store, 2000)!.sim)).toBe(checksum(sim));
  expect(restoreRun(store, 1000 + 3_600_000)).toBeNull();
  storeRun(store, { sim, plan: climbPlan(0), inputs: 'damaged!' }, 1000);
  expect(restoreRun(store, 2000)).toBeNull();
  clearRun(store);
  expect(restoreRun(store, 2000)).toBeNull();
});
it('ignores damaged data and missing storage', () => {
  const { store, data } = memory();
  for (const bad of ['{', '[]', '{"rules":1,"at":1,"sim":{}}', '{"rules":99,"at":1,"sim":{"tick":1}}']) {
    data.set('damianowa-wieza-run', bad);
    expect(restoreRun(store, 2)).toBeNull();
  }
  expect(restoreRun(() => { throw new Error('blocked'); }, 0)).toBeNull();
});
it('a run interrupted in v0.4.1 goes on: it knew no abilities and no plans', () => {
  const { store, data } = memory(), sim = createSim(5, [0], 120);
  const players = sim.players.map((p) => { const old: Record<string, number> = { ...p }; delete old.perks; delete old.rescues; return old; });
  data.set('damianowa-wieza-run', JSON.stringify({ rules: RULES_VERSION, at: 1000, sim: { ...sim, players }, startFloor: 120, inputs: '' }));
  expect(restoreRun(store, 2000)).toEqual({ sim, plan: trainingPlan(120), inputs: '' });
});
