import { describe, expect, it } from 'vitest';
import { FixedStep } from '../src/core/fixedStep';
import { STEP_HZ, TOWER } from '../src/core/config';
import { Kind, moves } from '../src/core/elements';
import { GUST_WARN, HOLE_WARN, holeY, Hazard } from '../src/core/events';
import { Button } from '../src/core/input';
import { AIR } from '../src/core/movement';
import { HEROES, withHero, type HeroId } from '../src/core/powers';
import { createSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { importBackup, exportBackup } from '../src/meta/backup';
import { readChallenge } from '../src/meta/link';
import { freshSave, loadSave, parseSave, writeSave } from '../src/meta/save';
import { sparks } from '../src/meta/shop';
import { restoreRun } from '../src/meta/suspended';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { LINK_V097, OPEN_AT, OPEN_V097, RUNS_V097, SAVE_V097, SPARKS_V097 } from './saveV097';

const { Left, Right, Jump } = Button;
const press = (s: SimState, buttons: number): void => stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]);
/** One step in the middle of the tower and above every platform, rising or falling all the time. */
function flown(hero: HeroId | null, vx: number, vy: number, buttons: number, until: (p: PlayerState) => boolean): number {
  const s = createSim(5, [0], 0, withHero(0, hero)), p = s.players[0]!;
  p.vx = vx;
  for (let n = 1; n <= 200; n++) {
    Object.assign(p, { floor: AIR, x: TOWER.width / 2, y: 9.99, vy, cameraY: -5, cameraV: 0, buttons });
    press(s, buttons);
    if (until(p)) return n / STEP_HZ;
  }
  return Infinity;
}
const UP = 6, DOWN = -6;
/** From the top speed one way to the top speed the other way, s. */
const turn = (hero: HeroId | null, vy: number): number => flown(hero, 12, vy, Left, (p) => p.vx <= -12);
/** Only the braking half of it, and only the speeding up, s. */
const brake = (hero: HeroId | null, vy: number): number => flown(hero, 12, vy, Left, (p) => p.vx <= 0);
const speedUp = (hero: HeroId | null, vy: number): number => flown(hero, 0, vy, Left, (p) => p.vx <= -12);
/** The turn of v0.9.7: 0.4 s of braking and 1 s of speeding up. */
const OLD_TURN = 1.4;

describe('steering in the air', () => {
  it('turns quicker than before, and quickest while falling', () => {
    expect(turn(null, UP)).toBeLessThan(OLD_TURN - 0.2);
    expect(turn(null, DOWN)).toBeLessThan(turn(null, UP) - 0.1);
    // Still not nervous.
    expect(turn(null, DOWN)).toBeGreaterThan(0.8);
  });
  it('origami and the dragon turn back, and the dragon speeds up, the quickest of all, both on the way up and down', () => {
    for (const vy of [UP, DOWN]) for (const other of [null, ...HEROES]) {
      if (other !== 'paper' && other !== 'dragon') expect(brake('paper', vy), `${other}`).toBeLessThan(brake(other, vy) * 0.75);
      expect(brake('dragon', vy)).toBeLessThanOrEqual(brake(other, vy));
      if (other !== 'dragon') expect(speedUp('dragon', vy), `${other}`).toBeLessThan(speedUp(other, vy) * 0.75);
    }
  });
  it('a thumb let go keeps the momentum as before', () => {
    for (const vy of [UP, DOWN]) expect(flown(null, 12, vy, 0, (p) => p.vx <= 9)).toBeCloseTo(1, 1);
  });
  it('wind and a black hole move an idle climber as before, and still take a good part of the steering', () => {
    for (const hazard of [Hazard.Gust, Hazard.Hole]) {
      let seed = 1, floor = 1;
      const fits = (): boolean => { const f = platformAt(seed, floor); return f.hazard === hazard && f.kind !== Kind.Gap && !moves(f); };
      while (!fits()) if (++floor > 1400) { floor = 1; seed++; }
      const aim = platformAt(seed, floor).aim, against = aim > 0 ? Left : Right;
      const after = (buttons: number, blows: boolean, vy: number): number => {
        const s = createSim(seed, [0], floor), p = s.players[0]!;
        p.vx = 0;
        for (let i = 0; i < 15; i++) {
          Object.assign(p, { floor: AIR, x: TOWER.width / 2, y: hazard === Hazard.Hole ? holeY(floor) + 0.5 : floorY(floor) + 1, vy, buttons, topFloor: floor, boostFloor: floor + 50, hazardFloor: blows ? floor : AIR, hazardTicks: Math.max(GUST_WARN, HOLE_WARN) + i });
          press(s, buttons);
        }
        return p.vx * aim;
      };
      expect(after(0, false, DOWN) === 0).toBe(true);
      for (const vy of [UP, DOWN]) {
        expect(after(0, true, vy)).toBeGreaterThan(1.2);
        const calm = -after(against, false, vy), blown = -after(against, true, vy);
        expect(blown).toBeGreaterThan(0);
        expect(blown).toBeLessThan(calm * 0.7);
      }
    }
  });
});

describe('steering on a platform', () => {
  it.each([['plain', Kind.Plain, 20, 32], ['ice', Kind.Ice, 3, 11]] as const)('%s: step by step as before', (_, kind, braking, turning) => {
    const seed = 5;
    let floor = 1;
    while (platformAt(seed, floor).kind !== kind || moves(platformAt(seed, floor))) floor++;
    for (const [comboFloors, running] of [[0, 12], [200, 24]] as const) {
      const s = createSim(seed, [0], floor), p = s.players[0]!, plat = platformAt(seed, floor);
      for (let i = 0; i < 400; i++) {
        const buttons = [Right, Right, Left, 0, Left, Right, 0, Left][Math.floor(i / 23) % 8]!, dir = buttons === Right ? 1 : buttons === Left ? -1 : 0, vx = p.vx;
        Object.assign(p, { x: (plat.left + plat.right) / 2, cameraY: p.y - 6, scrollV: 0, comboFloors, comboJumps: comboFloors ? 9 : 0, comboTicks: comboFloors ? 180 : 0 });
        press(s, buttons);
        const next = dir === 0 ? Math.sign(vx) * Math.max(0, Math.abs(vx) - braking / 60) : Math.max(-12, Math.min(12, vx + (dir * (dir * vx < 0 ? turning : running)) / 60));
        expect(p.floor).toBe(floor);
        expect(p.vx).toBeCloseTo(next, 9);
      }
    }
  });
});

it('the same thumb gives the same climb on a screen of 60 and of 120 Hz', () => {
  const climb = (fps: number): SimState => {
    const s = createSim(7, [0]), clock = new FixedStep();
    while (s.tick < 1200) for (let n = clock.advance(1000 / fps); n > 0 && s.tick < 1200; n--) {
      const t = s.tick;
      press(s, (Math.floor(t / 37) % 2 ? Left : Right) | (t % 50 < 5 ? Jump : 0));
    }
    return s;
  };
  expect(climb(120)).toEqual(climb(60));
  expect(climb(60).players[0]!.topFloor).toBeGreaterThan(3);
});

it('a save of v0.9.7 keeps everything but the climbs that would now go otherwise', async () => {
  const data = new Map([['damianowa-wieza', SAVE_V097], ['damianowa-wieza-ranking', RUNS_V097], ['damianowa-wieza-run', OPEN_V097]]);
  const store = () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
  const old = JSON.parse(SAVE_V097) as Record<string, unknown> & { daily: { best: unknown }; duel: { best: unknown } }, once = loadSave(store, 'pl'), board = new LocalLeaderboard(store);
  writeSave(store, once);
  const copy = (await importBackup(await exportBackup(once, board), freshSave('en'), board))!;
  for (const s of [parseSave(SAVE_V097, 'pl'), once, loadSave(store, 'pl'), copy]) {
    expect(sparks(s)).toBe(SPARKS_V097);
    const { daily, duel, ...rest } = s, { daily: oldDaily, duel: oldDuel, ...oldRest } = old;
    expect(rest).toEqual({ ...oldRest, midHeroes: [] });
    // The best results of the day and of a challenge stay, only their ghosts are gone.
    expect([daily?.best, duel?.best]).toEqual([oldDaily.best, oldDuel.best]);
    expect([daily?.replay ?? null, duel?.replay ?? null]).toEqual([null, null]);
  }
  expect(await board.top(5)).toEqual([]);
  expect(restoreRun(store, OPEN_AT + 1000)).toBeNull();
  expect(readChallenge(LINK_V097)).toEqual({ ok: false, why: 'rules' });
});
