import { resultOf, type RunResult } from '../core/combo';
import { RULES_VERSION, STEP_HZ } from '../core/config';
import { isPerks } from '../core/perks';
import type { InputFrame, InputSource } from '../core/input';
import { createSim, stepSim, type SimState } from '../core/simulation';

/** Everything needed to play a run again and get the same result on any device. */
export interface Replay {
  rules: number;
  seed: number;
  ticks: number;
  /** Changes of the buttons: steps since the last change in base 36, then the buttons (0-7). "k2,1b6" */
  inputs: string;
  result: RunResult;
  /** Abilities of the climber. Left out when there were none. */
  perks?: number;
}

/** Two hours. Longer logs are damaged or made up, and would freeze the game while checking. */
export const MAX_TICKS = 2 * 60 * 60 * STEP_HZ;
const LOG = /^([0-9a-z]{1,6}[0-7](,[0-9a-z]{1,6}[0-7])*)?$/;

export const isInputLog = (text: unknown): text is string => typeof text === 'string' && LOG.test(text);

function eachChange(inputs: string, use: (tick: number, buttons: number) => void): void {
  if (!inputs) return;
  let tick = 0;
  for (const part of inputs.split(',')) {
    tick += parseInt(part.slice(0, -1), 36);
    use(tick, Number(part.slice(-1)));
  }
}

/** Notes only changes, so a long run stays small. Can continue an interrupted log. */
export class InputLog {
  private readonly parts: string[] = [];
  private lastTick = 0;
  private buttons = 0;

  constructor(inputs = '') {
    if (!inputs) return;
    this.parts.push(inputs);
    eachChange(inputs, (tick, buttons) => { this.lastTick = tick; this.buttons = buttons; });
  }
  add(frame: InputFrame): void {
    if (frame.buttons === this.buttons) return;
    this.parts.push((frame.tick - this.lastTick).toString(36) + frame.buttons);
    this.lastTick = frame.tick;
    this.buttons = frame.buttons;
  }
  toString(): string { return this.parts.join(','); }
}

/** Plays a log back. Ticks must be asked for in order. */
export class ReplayInput implements InputSource {
  private readonly ticks: number[] = [];
  private readonly held: number[] = [];
  private next = 0;
  private buttons = 0;

  constructor(inputs: string) {
    eachChange(inputs, (tick, buttons) => { this.ticks.push(tick); this.held.push(buttons); });
  }
  sample(tick: number, playerId: number): InputFrame {
    while (this.next < this.ticks.length && this.ticks[this.next]! <= tick) this.buttons = this.held[this.next++]!;
    return { tick, playerId, buttons: this.buttons };
  }
}

export function makeReplay(sim: SimState, log: InputLog): Replay {
  const p = sim.players[0]!, replay: Replay = { rules: RULES_VERSION, seed: sim.seed, ticks: sim.tick, inputs: log.toString(), result: resultOf(p) };
  if (p.perks > 0) replay.perks = p.perks;
  return replay;
}

/** Runs the whole game again without drawing it. */
export function playReplay(replay: Replay): SimState {
  const sim = createSim(replay.seed, [0], 0, replay.perks ?? 0);
  const input = new ReplayInput(replay.inputs);
  while (sim.tick < replay.ticks && sim.players[0]!.alive) stepSim(sim, [input.sample(sim.tick, 0)]);
  return sim;
}

/** True when the replay is complete and really gives the result it claims. */
export function verifyReplay(value: unknown): value is Replay {
  const r = value as Partial<Replay> | null | undefined;
  if (!r || r.rules !== RULES_VERSION || !isInputLog(r.inputs) || !r.result) return false;
  if (!Number.isInteger(r.seed) || !Number.isInteger(r.ticks) || r.ticks! < 0 || r.ticks! > MAX_TICKS || (r.perks !== undefined && !isPerks(r.perks))) return false;
  const sim = playReplay(r as Replay);
  const real = resultOf(sim.players[0]!);
  return sim.tick === r.ticks && real.score === r.result.score && real.floor === r.result.floor && real.combo === r.result.combo;
}
