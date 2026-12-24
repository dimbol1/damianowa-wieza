import { createSim, type SimState } from '../core/simulation';

export interface MatchService {
  /** Prepares a match and returns its starting state. */
  start(): SimState;
}

export class LocalMatchService implements MatchService {
  constructor(private readonly makeSeed: () => number) {}
  start(): SimState {
    return createSim(this.makeSeed(), [0]);
  }
}
