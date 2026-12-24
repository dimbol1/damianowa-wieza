import type { InputFrame } from './input';
import { nextRandom } from './rng';

export interface PlayerState {
  id: number;
  buttons: number;
  /** Number of jump presses; stage 1 replaces it with real movement. */
  jumpPresses: number;
}

export interface SimState {
  tick: number;
  seed: number;
  rng: number;
  players: PlayerState[];
}

const JUMP = 4;

export function createSim(seed: number, playerIds: readonly number[]): SimState {
  return {
    tick: 0,
    seed: seed >>> 0,
    rng: seed >>> 0,
    players: playerIds.map((id) => ({ id, buttons: 0, jumpPresses: 0 })),
  };
}

/** Advances the state by exactly one fixed step, in place. */
export function stepSim(state: SimState, inputs: readonly InputFrame[]): void {
  for (const player of state.players) {
    let buttons = 0;
    for (const input of inputs) {
      if (input.playerId === player.id && input.tick === state.tick) buttons = input.buttons;
    }
    if ((buttons & JUMP) !== 0 && (player.buttons & JUMP) === 0) player.jumpPresses++;
    player.buttons = buttons;
  }
  state.rng = nextRandom(state.rng).state;
  state.tick++;
}

export function saveSim(state: SimState): string {
  return JSON.stringify(state);
}

export function loadSim(text: string): SimState {
  return JSON.parse(text) as SimState;
}
