import { CAMERA } from './config';
import type { InputFrame } from './input';
import { stepPlayer } from './movement';
import { nextRandom } from './rng';
import { Kind, offsetAt } from './elements';
import { floorY, platformAt } from './tower';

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
  /** 1 after a kick off the wall, until the next landing. */
  kicked: number;
  /** Lower edge of this player's view. */
  cameraY: number;
  cameraV: number;
  /** Speed at which the camera climbs by itself. */
  scrollV: number;
  /** The last floor stood on: where the current jump is measured from. -1 after a rescue, until the next landing. */
  lastFloor: number;
  /** Running combo: floors, jumps and steps left on the bar. All 0 when there is none. */
  comboFloors: number;
  comboJumps: number;
  comboTicks: number;
  /** The longest counted combo and the points from all of them. */
  bestCombo: number;
  bonus: number;
  /** The platform that falls apart under this player, or -1, and steps since the first landing on it. */
  crackFloor: number;
  crackTicks: number;
  /** The boost at work (`Boost`, 0: none), its steps or jumps left, and the floor of the last one taken: those up to it are gone. */
  boost: number;
  boostLeft: number;
  boostFloor: number;
  /** The floor whose hazard is at work, or -1, and steps since it started. */
  hazardFloor: number;
  hazardTicks: number;
  /** 0 after falling below the lower edge. */
  alive: number;
  /** Levels of abilities (`perks.ts`), 0 for a clean run, and how often the rope has already helped. */
  perks: number;
  rescues: number;
  /** 1: the next fall is undone (`Boost.Undo`). */
  undo: number;
  /** Used by the ability of the character, see `powers.ts`. */
  power: number;
}

export interface SimState {
  tick: number;
  seed: number;
  rng: number;
  players: PlayerState[];
}

function createPlayer(id: number, seed = 0, wanted = 0, perks = 0): PlayerState {
  // Nobody can stand where a platform is missing.
  const floor = platformAt(seed, wanted).kind === Kind.Gap ? wanted - 1 : wanted;
  const start = platformAt(seed, floor), y = floorY(floor);
  return {
    id, buttons: 0, x: (start.left + start.right) / 2 + offsetAt(start, 0), y, vx: 0, vy: 0, floor, topFloor: floor,
    coyote: 0, buffer: 0, wallTicks: 0, kicked: 0, cameraY: y - CAMERA.rest, cameraV: 0, scrollV: 0,
    lastFloor: floor, comboFloors: 0, comboJumps: 0, comboTicks: 0, bestCombo: 0, bonus: 0,
    crackFloor: start.kind === Kind.Crumble ? floor : -1, crackTicks: 0,
    boost: 0, boostLeft: 0, boostFloor: -1, hazardFloor: -1, hazardTicks: 0, alive: 1, perks, rescues: 0, undo: 0, power: 0,
  };
}

/** Every field, in a fixed order: used by the checksum and to check saved runs. */
export const PLAYER_KEYS = Object.keys(createPlayer(0)) as (keyof PlayerState)[];

/** `startFloor` above 0 is for training and development only: such runs never count. */
export function createSim(seed: number, playerIds: readonly number[], startFloor = 0, perks = 0): SimState {
  const s = seed >>> 0;
  return { tick: 0, seed: s, rng: s, players: playerIds.map((id) => createPlayer(id, s, startFloor, perks)) };
}

/** Advances the state by exactly one fixed step, in place. */
export function stepSim(state: SimState, inputs: readonly InputFrame[]): void {
  for (const player of state.players) {
    let buttons = 0;
    for (const input of inputs) {
      if (input.playerId === player.id && input.tick === state.tick) buttons = input.buttons;
    }
    stepPlayer(player, buttons, state.seed, state.tick);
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
