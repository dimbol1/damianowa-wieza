import { createSim, type SimState } from '../core/simulation';

export interface MatchService {
  /** Prepares a match and returns its starting state. */
  start(): SimState;
  /** The same tower from the ground, straight after a fall. */
  restart(previous: SimState): SimState;
}

export class LocalMatchService implements MatchService {
  constructor(private readonly makeSeed: () => number) {}
  start(): SimState {
    return createSim(this.makeSeed(), [0]);
  }
  restart(previous: SimState): SimState {
    return createSim(previous.seed, previous.players.map((p) => p.id));
  }
}
