import { createSim, type SimState } from '../core/simulation';

export interface MatchService {
  /** Prepares a match on a new tower, or on the one with this seed, and returns its starting state. */
  start(startFloor?: number, perks?: number, seed?: number | null): SimState;
}

export class LocalMatchService implements MatchService {
  constructor(private readonly makeSeed: () => number) {}
  start(startFloor = 0, perks = 0, seed: number | null = null): SimState {
    return createSim(seed ?? this.makeSeed(), [0], startFloor, perks);
  }
}
