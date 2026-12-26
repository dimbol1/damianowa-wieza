import { RULES_VERSION } from '../core/config';
import type { TextStore } from '../meta/save';
import { verifyReplay, type Replay } from './replay';

export interface Entry { at: number; replay: Replay }

/** Only climbs without abilities. Asynchronous, because a later version will ask a server. */
export interface LeaderboardService {
  /** Checks the run by playing it again. Returns its place (from 1), 0 when it is too low, -1 when it is not true. */
  submit(entry: Entry): Promise<number>;
  top(count: number): Promise<Entry[]>;
}

/** The first name of the game, kept for good: under another key players would lose what they have. */
const KEY = 'damianowa-wieza-ranking';
const KEPT = 10;

export class LocalLeaderboard implements LeaderboardService {
  constructor(private readonly store: () => TextStore) {}

  async submit(entry: Entry): Promise<number> {
    if (!Number.isFinite(entry?.at) || entry.replay?.perks || !verifyReplay(entry.replay)) return -1;
    const { seed, ticks, inputs } = entry.replay;
    const list = this.read().filter(({ replay: r }) => r.seed !== seed || r.ticks !== ticks || r.inputs !== inputs);
    list.push(entry);
    list.sort((a, b) => b.replay.result.score - a.replay.result.score || a.at - b.at);
    list.length = Math.min(list.length, KEPT);
    try {
      this.store().setItem(KEY, JSON.stringify(list));
    } catch {
      return 0; // No room or no storage: the run is simply not kept.
    }
    return list.indexOf(entry) + 1;
  }

  async top(count: number): Promise<Entry[]> {
    return this.read().slice(0, count);
  }

  /** Runs from other versions of the rules cannot be compared, so they are left out. */
  private read(): Entry[] {
    try {
      const raw = JSON.parse(this.store().getItem(KEY) || '[]') as Entry[];
      return Array.isArray(raw) ? raw.filter((e) => e?.replay?.rules === RULES_VERSION && Number.isFinite(e.replay.result?.score)) : [];
    } catch {
      return [];
    }
  }
}
