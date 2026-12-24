import { describe, expect, it } from 'vitest';
import { BODY, CAMERA, MOVE, STEP_HZ, TOWER, VIEW_HEIGHT } from '../src/core/config';
import { Button } from '../src/core/input';
import { AIR, jumpSpeed } from '../src/core/movement';
import { createSim, loadSim, saveSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt, REST_EVERY } from '../src/core/tower';

const { Left, Right, Jump } = Button;
const SEED = 11;

function start(change: Partial<PlayerState> = {}): { sim: SimState; p: PlayerState; step: (buttons?: number, n?: number) => void } {
  const sim = createSim(SEED, [0]);
  const p = sim.players[0]!;
  Object.assign(p, change);
  return { sim, p, step: (buttons = 0, n = 1) => { for (let i = 0; i < n; i++) stepSim(sim, [{ tick: sim.tick, playerId: 0, buttons }]); } };
}
/** Highest point of a jump at this speed, on an otherwise empty path upwards. */
function apex(vx: number): number {
  const { p, step } = start({ vx, x: vx > 0 ? 1 : 5 });
  step(Jump);
  let top = 0;
  while (p.vy > 0) { step(); top = Math.max(top, p.y); }
  return top;
}

describe('running', () => {
  it('builds up speed gradually and never exceeds the limit', () => {
    const { p, step } = start({ x: 1 });
    step(Right, 30);
    expect(p.vx).toBeCloseTo(6, 5);
    p.vx = 11.9;
    p.x = 1;
    step(Right, 5);
    expect(p.vx).toBe(MOVE.maxSpeed);
  });
  it('brakes on the ground, brakes harder against the direction, keeps momentum in the air', () => {
    const coast = start({ vx: 6, x: 2 }), turn = start({ vx: 6, x: 2 }), air = start({ vx: 6, x: 2, y: 9, floor: AIR });
    for (const s of [coast, air]) s.step(0, 10);
    turn.step(Left, 10);
    expect(coast.p.vx).toBeCloseTo(6 - MOVE.groundBrake / 6, 5);
    expect(turn.p.vx).toBeLessThan(coast.p.vx);
    expect(air.p.vx).toBeGreaterThan(5);
    coast.step(0, 60);
    expect(coast.p.vx).toBe(0);
  });
});

describe('jumping', () => {
  it('height matches v²/2g exactly enough at any speed', () => {
    for (const vx of [0, 4, 8]) {
      const v = jumpSpeed(vx - (vx ? MOVE.groundBrake / STEP_HZ : 0));
      expect(Math.abs(apex(vx) - (v * v) / (2 * MOVE.gravity))).toBeLessThan(0.003);
    }
  });
  it('gives 1 floor from a standstill, 5 at 90% of the top speed, never 6', () => {
    const floors = (share: number) => Math.floor(jumpSpeed(MOVE.maxSpeed * share) ** 2 / (2 * MOVE.gravity) / TOWER.floorGap);
    expect([0, 0.3, 0.55, 0.75, 0.9, 1].map(floors)).toEqual([1, 2, 3, 4, 5, 5]);
    expect(floors(0.85)).toBe(4);
  });
  it('one press is one jump, also when held', () => {
    const { p, step } = start();
    step(Jump, 120);
    expect(p.floor).not.toBe(AIR);
    expect(p.vy).toBe(0);
  });
  it('remembers a press 100 ms before landing, but not longer', () => {
    const landing = start();
    landing.step(Jump);
    let t = 1;
    while (landing.p.floor === AIR) { landing.step(); t++; }
    for (const [early, jumps] of [[5, true], [9, false]] as const) {
      const s = start();
      s.step(Jump);
      s.step(0, t - 1 - early);
      s.step(Jump, early + 2);
      expect(s.p.vy > 0, `${early} steps early`).toBe(jumps);
    }
  });
  it('still jumps 80 ms after leaving an edge, but not later', () => {
    const floor = [1, 2, 3, 4, 5, 6].find((f) => platformAt(SEED, f).right < TOWER.width - 1.5)!;
    for (const [late, jumps] of [[4, true], [7, false]] as const) {
      const { p, step } = start({ floor, y: floorY(floor), x: platformAt(SEED, floor).right + BODY.half - 0.02, vx: 3 });
      step(Right);
      expect(p.floor).toBe(AIR);
      step(Right, late - 1);
      step(Right | Jump);
      expect(p.vy > 0, `${late} steps late`).toBe(jumps);
    }
  });
});

describe('walls and platforms', () => {
  it('a wall keeps 90% of the speed and turns the player around', () => {
    const { p, step } = start({ x: TOWER.width - BODY.half - 0.05, vx: 10 });
    step(Right);
    expect(p.vx).toBeCloseTo(-(10 + MOVE.acceleration / STEP_HZ) * 0.9, 5);
    const after = p.vx;
    step(Right, 5); // the thumb has not turned yet
    expect(p.vx).toBe(after);
    step(Left, 5);
    expect(p.vx).toBeLessThan(after);
  });
  it('leaning on a wall does not jitter', () => {
    const { p, step } = start({ x: BODY.half });
    step(Left, 60);
    expect([p.x, Math.abs(p.vx)]).toEqual([BODY.half, 0]);
  });
  it('platforms let the player through from below and catch from above', () => {
    const plat = platformAt(SEED, 1);
    const { p, step } = start({ x: (plat.left + plat.right) / 2 });
    step(Jump);
    let above = false;
    for (let i = 0; i < 60 && p.floor === AIR; i++) { step(); above ||= p.y > floorY(1); }
    expect(above).toBe(true);
    expect([p.floor, p.y, p.topFloor]).toEqual([1, floorY(1), 1]);
  });
  it('the fastest fall cannot pass through a floor', () => {
    const { p, step } = start({ y: 25, floor: AIR, vy: -MOVE.maxFall, x: 0.4 });
    step(0, 120);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.floor).toBeGreaterThanOrEqual(0);
  });
});

describe('camera and falling', () => {
  it('never moves down, and falling below its lower edge ends the run', () => {
    const { p, step } = start({ y: 60, cameraY: 60, floor: AIR, x: 5 });
    p.y = 58;
    p.vy = -20;
    step(0, 10);
    expect(p.cameraY).toBeGreaterThanOrEqual(60);
    expect(p.alive).toBe(0);
    const y = p.y;
    step(Jump, 10);
    expect(p.y).toBe(y);
  });
  it('the highest jump can always fall back onto its own floor', () => {
    const { p, step } = start({ vx: 12, x: 1, floor: REST_EVERY, y: floorY(REST_EVERY), cameraY: floorY(REST_EVERY) - CAMERA.rest });
    step(Jump | Right);
    while (p.vy > 0) step(Right);
    const top = p.y;
    // Worst case: hang at the top until the camera has caught up completely.
    for (let i = 0; i < 90; i++) { Object.assign(p, { y: top, vy: 0, floor: AIR }); step(); }
    expect(p.cameraY).toBeLessThan(floorY(REST_EVERY) - 1);
  });
});

/** Tries simple plans (run, jump, steer to the middle) and returns the state after the first that lands higher. */
function climbOne(sim: SimState): SimState | null {
  const from = sim.players[0]!.floor;
  const next = platformAt(sim.seed, from + 1);
  const middle = (next.left + next.right) / 2;
  for (const wait of [0, 8, 16, 24, 32, 45, 60, 80])
    for (const run of [Left, Right, 0]) {
      const s = loadSim(saveSim(sim));
      const p = s.players[0]!;
      for (let i = 0; i < wait + 120 && p.alive; i++) {
        const ahead = p.x + p.vx * 0.15;
        const steer = ahead < middle - 0.3 ? Right : ahead > middle + 0.3 ? Left : 0;
        stepSim(s, [{ tick: s.tick, playerId: 0, buttons: i < wait ? run : i === wait ? run | Jump : steer }]);
        expect(p.y + BODY.height, 'always on screen').toBeLessThan(p.cameraY + VIEW_HEIGHT);
        if (i > wait && p.floor > from) return s;
        if (i > wait + 1 && p.floor !== AIR) break;
      }
    }
  return null;
}

describe('test tower', () => {
  it('is the same for the same seed, different for another, and inside the walls', () => {
    const list = (seed: number) => Array.from({ length: 300 }, (_, f) => platformAt(seed, f));
    expect(list(5)).toEqual(list(5));
    expect(list(5)).not.toEqual(list(6));
    for (const p of list(5)) {
      expect(p.left).toBeGreaterThanOrEqual(0);
      expect(p.right).toBeLessThanOrEqual(TOWER.width);
      expect(p.right - p.left).toBeGreaterThanOrEqual(3.5);
    }
  });
  it.each([1, 2, 3, 4, 5])('can be climbed for 150 floors (seed %i)', (seed) => {
    let sim: SimState = createSim(seed, [0]);
    while (sim.players[0]!.floor < 150) {
      const next = climbOne(sim);
      expect(next, `stuck on floor ${sim.players[0]!.floor}`).not.toBeNull();
      sim = next!;
    }
  });
  it('a full-speed chain of five-floor jumps stays on screen', () => {
    const { p, step } = start({ x: 1 });
    // Landing is forced, so only the camera is tested here, at the fastest possible climb.
    for (let n = 1; n <= 8; n++) {
      Object.assign(p, { vx: 12, x: 1, floor: (n - 1) * 5, y: floorY((n - 1) * 5), vy: 0 });
      step(0);
      Object.assign(p, { vx: 12, floor: (n - 1) * 5, y: floorY((n - 1) * 5), vy: 0 });
      step(Jump | Right);
      while (p.vy > 0 || p.y > floorY(n * 5) + 0.3) {
        step(p.vx > 0 ? Right : Left);
        if (p.floor !== AIR) break;
        expect(p.y + BODY.height).toBeLessThan(p.cameraY + VIEW_HEIGHT);
      }
      expect(p.alive).toBe(1);
    }
  });
});
