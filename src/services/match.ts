import { createSim, type SimState } from '../core/simulation';

export interface MatchService {
  /** Prepares a match on a new tower and returns its starting state. */
  start(startFloor?: number): SimState;
}

export class LocalMatchService implements MatchService {
  constructor(private readonly makeSeed: () => number) {}
  start(startFloor = 0): SimState {
    return createSim(this.makeSeed(), [0], startFloor);
  }
}
