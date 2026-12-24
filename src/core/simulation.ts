import { CAMERA, TOWER } from './config';
import type { InputFrame } from './input';
import { stepPlayer } from './movement';
import { nextRandom } from './rng';

/** Only numbers, so the state is trivial to save, compare and send. */
export interface PlayerState {
  id: number;
  buttons: number;
  /** Middle of the feet. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The floor under the feet, or -1 in the air. */
  floor: number;
  topFloor: number;
  /** Steps left: late jump after leaving an edge, remembered early jump press, steering grace after a bounce. */
  coyote: number;
  buffer: number;
  wallTicks: number;
  /** Lower edge of this player's view. */
  cameraY: number;
  cameraV: number;
  /** 0 after falling below the lower edge. */
  alive: number;
}

export interface SimState {
  tick: number;
  seed: number;
  rng: number;
  players: PlayerState[];
}

function createPlayer(id: number): PlayerState {
  return {
    id, buttons: 0, x: TOWER.width / 2, y: 0, vx: 0, vy: 0, floor: 0, topFloor: 0,
    coyote: 0, buffer: 0, wallTicks: 0, cameraY: -CAMERA.rest, cameraV: 0, alive: 1,
  };
}

/** Every field, in a fixed order: used by the checksum and to check saved runs. */
export const PLAYER_KEYS = Object.keys(createPlayer(0)) as (keyof PlayerState)[];

export function createSim(seed: number, playerIds: readonly number[]): SimState {
  return { tick: 0, seed: seed >>> 0, rng: seed >>> 0, players: playerIds.map(createPlayer) };
}

/** Advances the state by exactly one fixed step, in place. */
export function stepSim(state: SimState, inputs: readonly InputFrame[]): void {
  for (const player of state.players) {
    let buttons = 0;
    for (const input of inputs) {
      if (input.playerId === player.id && input.tick === state.tick) buttons = input.buttons;
    }
    stepPlayer(player, buttons, state.seed);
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
