import { TOWER } from '../src/core/config';
import { canBeat, stepPlayer, AIR } from '../src/core/movement';
import { is } from '../src/core/powers';
import { Button } from '../src/core/input';
import { Rng } from '../src/core/rng';
import { createSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { shiftNow } from '../src/core/events';
import { offsetAt } from '../src/core/elements';
import { platformAt } from '../src/core/tower';

const { Left, Right, Jump } = Button;

/** A plan for one jump: run this way for some steps, jump, then steer to a floor. */
interface Plan { run: number; wait: number; target: number; /** Dragon: beats the wings once he rises slower than this. Origami: glides. */ beat?: number }
export interface Skill {
  /** Steps of random error in the moment of the jump. */
  jitter: number;
  /** Steps before the steering reacts. */
  lag: number;
  /** Highest jump the player tries, in floors. */
  reach: number;
  /** Origami holds the jump to glide. Left out: no, as in the climbs measured before. */
  glide?: boolean;
}

const clone = (p: PlayerState): PlayerState => ({ ...p });

/** Where a platform is a little later: players aim at the place it will reach. */
function edges(p: PlayerState, seed: number, floor: number, tick: number, later = 0): { left: number; right: number } {
  const f = platformAt(seed, floor), moved = offsetAt(f, tick + later) + shiftNow(p, seed, floor, f, later);
  return { left: f.left + moved, right: f.right + moved };
}

function steer(p: PlayerState, seed: number, target: number, tick: number): number {
  const { left, right } = edges(p, seed, target, tick, 15);
  const half = (right - left) / 2, middle = left + half;
  // Where the current momentum will take the player shortly.
  const off = p.x + p.vx * 0.25 - middle;
  if (Math.abs(off) < half * 0.5) return p.vx > 0 ? Right : p.vx < 0 ? Left : 0;
  return off > 0 ? Left : Right;
}

/** When the dragon beats his wings: not at all, on the way up, at the top, on the way down. Without them he is measured as somebody else. */
const BEATS = [-Infinity, 8, 0, -8], WING_REACH = 3;
/** When the crane spreads his wings: not at all, at the top, when he falls. He holds the jump until he lands. */
const GLIDES = [-Infinity, -1, -7];
const flap = (p: PlayerState, beat: number): number => (is(p, 'paper') ? (p.vy < beat ? Jump : 0) : p.vy < beat && (p.buttons & Jump) === 0 && canBeat(p) ? Jump : 0);

const WAITS = [0, 2, 5, 9, 14, 20, 28, 38];

/** Tries plans in a private copy of the player, using the real rules. */
function choose(p: PlayerState, seed: number, tick: number, usual: number, glide = false): Plan {
  const wings = is(p, 'dragon'), reach = wings ? usual + WING_REACH : usual;
  let best: Plan = { run: p.x > TOWER.width / 2 ? Left : Right, wait: 0, target: p.floor + 1 }, bestValue = -1e9;
  for (const run of [Left, Right])
    for (const wait of WAITS)
      for (let up = 1; up <= reach; up++) for (const beat of wings ? BEATS : glide && is(p, 'paper') ? GLIDES : [-Infinity]) {
        const c = clone(p), target = p.floor + up;
        c.buttons = 0;
        let t = 0, left = 0;
        for (; t < wait + 110 && c.alive; t++) {
          const b = t < wait ? run : t === wait ? run | Jump : steer(c, seed, target, tick + t) | flap(c, beat);
          stepPlayer(c, b, seed, tick + t);
          if (t < wait && c.floor === AIR) { left = 1; break; }
          if (t > wait && c.floor !== AIR) break;
        }
        if (left || !c.alive || c.floor === AIR) continue;
        const gain = c.floor - p.floor;
        // Fast climbing, still some speed on landing, and not at the very edge.
        const plat = edges(c, seed, c.floor, tick + t);
        const edge = Math.min(c.x - plat.left, plat.right - c.x);
        const value = (gain >= 2 ? 3 + gain : gain) / (t + 25) * 60 + Math.abs(c.vx) * 0.12 + Math.min(edge, 0.8);
        if (gain > 0 && value > bestValue) { bestValue = value; best = { run, wait, target: c.floor, beat }; }
      }
  return best;
}

/** Plays one run and returns its last state. `startFloor`: only to measure the zones that a run from the bottom rarely sees. */
export function play(seed: number, skill: Skill, maxTicks: number, onInput?: (buttons: number) => void, perks = 0, startFloor = 0): SimState {
  const sim = createSim(seed, [0], startFloor, perks), p = sim.players[0]!, rng = new Rng(seed ^ 0x5bd1e995);
  let plan: Plan | null = null, age = 0, jumped = false;
  const lagged: number[] = new Array(skill.lag).fill(0) as number[];
  while (p.alive && sim.tick < maxTicks) {
    if (p.floor !== AIR && (!plan || jumped)) {
      plan = choose(p, sim.seed, sim.tick, skill.reach, skill.glide);
      plan.wait = Math.max(0, plan.wait + rng.int(2 * skill.jitter + 1) - skill.jitter);
      age = 0;
      jumped = false;
    }
    let buttons = 0;
    if (plan && !jumped) {
      buttons = age === plan.wait ? plan.run | Jump : plan.run;
      jumped = age === plan.wait;
      age++;
      if (p.floor === AIR) jumped = true;
    } else if (plan) {
      lagged.push(steer(p, sim.seed, plan.target, sim.tick) | flap(p, plan.beat ?? -Infinity));
      buttons = lagged.shift() ?? 0;
    }
    stepSim(sim, [{ tick: sim.tick, playerId: 0, buttons }]);
    onInput?.(buttons);
  }
  return sim;
}
