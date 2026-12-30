import { describe, expect, it } from 'vitest';
import { BODY, CAMERA, MOVE, STEP_HZ, TOWER, VIEW_HEIGHT } from '../src/core/config';
import { Button } from '../src/core/input';
import { AIR, jumpSpeed } from '../src/core/movement';
import { createSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';

const { Left, Right, Jump } = Button;
const SEED = 11;
/** A full-width floor. */
const REST_EVERY = 25;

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
    const coast = start({ vx: 6, x: 2 }), turn = start({ vx: 6, x: 2 }), air = start({ vx: 6, x: 2, y: 10, floor: AIR });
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
  it('gives 1 floor from a standstill, 5 at the top speed, never 6', () => {
    const floors = (share: number) => Math.floor(jumpSpeed(MOVE.maxSpeed * share) ** 2 / (2 * MOVE.gravity) / TOWER.floorGap);
    expect([0, 0.35, 0.6, 0.8, 0.99, 1].map(floors)).toEqual([1, 2, 3, 4, 5, 5]);
    expect(floors(0.95)).toBe(4);
  });
  it('one press is one jump, also when held', () => {
    const { p, step } = start();
    step(Jump, 120);
    expect(p.floor).not.toBe(AIR);
    expect(p.vy).toBe(0);
  });
  it('remembers a press 130 ms before landing, but not longer', () => {
    const landing = start();
    landing.step(Jump);
    let t = 1;
    while (landing.p.floor === AIR) { landing.step(); t++; }
    for (const [early, jumps] of [[7, true], [11, false]] as const) {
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

describe('climbing', () => {
  it('a longer combo lifts a running player higher, but not a standing one', () => {
    const floors = (vx: number, tier: number) => Math.floor(jumpSpeed(vx, tier) ** 2 / (2 * MOVE.gravity) / TOWER.floorGap);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => floors(MOVE.maxSpeed, t))).toEqual([5, 5, 5, 6, 6, 7, 7, 8, 9]);
    expect(jumpSpeed(0, 8)).toBe(jumpSpeed(0));
  });
  it('a longer combo shortens the run-up on a platform, but changes nothing in the air', () => {
    const speedAfter = (change: Partial<PlayerState>) => {
      const { p, step } = start({ x: 1, comboJumps: 5, comboTicks: 180, ...change });
      step(Right, 15);
      return p.vx;
    };
    const ground = [0, 10, 20, 35, 50, 75, 100, 150, 200].map((comboFloors) => speedAfter({ comboFloors }));
    expect(ground[0]).toBeCloseTo(3, 5);
    expect(ground[8]).toBeCloseTo(6, 5);
    for (let i = 1; i < ground.length; i++) expect(ground[i]).toBeGreaterThan(ground[i - 1]!);
    const air = { floor: AIR, y: 11.1 } as const;
    expect(speedAfter({ ...air, comboFloors: 200 })).toBe(speedAfter({ ...air, comboFloors: 0 }));
  });
  describe('kick off the wall', () => {
    const atWall = { x: TOWER.width - BODY.half - 0.05, y: 21, vx: 10, vy: -3, floor: AIR, cameraY: 10, lastFloor: 5 };
    const lit = { ...atWall, comboFloors: 12, comboJumps: 3, comboTicks: 100 };
    it('works once per flight, just before or just after the bounce', () => {
      for (const wait of [0, 1, 7]) {
        const { p, step } = start(lit);
        step(0, wait);
        step(Jump, 2);
        expect(p.vy, `pressed after ${wait}`).toBeGreaterThan(18);
        expect(p.vx).toBeLessThan(-9.5);
        Object.assign(p, { ...atWall, buffer: 0 });
        step(0);
        step(Jump, 2);
        expect(p.vy).toBeLessThan(0);
      }
    });
    it('needs a combo of 10 floors and a wall', () => {
      for (const change of [{ ...lit, comboFloors: 9 }, { ...lit, x: 5 }]) {
        const { p, step } = start(change);
        step(0);
        step(Jump, 3);
        expect(p.vy).toBeLessThan(0);
      }
    });
  });
  it('the highest combo jump with a kick stays on screen', () => {
    for (const kickAt of [0, 6, 15, 30, 45]) {
      const { p, step } = start({ vx: 12, x: 5, floor: REST_EVERY, y: floorY(REST_EVERY), cameraY: floorY(REST_EVERY) - CAMERA.rest, comboFloors: 300, comboJumps: 20, comboTicks: 180, lastFloor: REST_EVERY });
      step(Jump);
      for (let i = 0; i < 90 && p.floor === AIR; i++) {
        if (i === kickAt) p.wallTicks = 5;
        step(i === kickAt ? Jump : 0);
        expect(p.y + BODY.height, `kick at ${kickAt}, step ${i}`).toBeLessThan(p.cameraY + VIEW_HEIGHT);
      }
      expect([p.kicked, p.alive]).toEqual([p.floor === AIR ? 1 : 0, 1]);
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
