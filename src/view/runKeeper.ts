import type { RunResult } from '../core/combo';
import type { InputFrame } from '../core/input';
import type { SimState } from '../core/simulation';
import { betterRecords, writeSave, type SaveData, type TextStore } from '../meta/save';
import { clearRun, restoreRun, storeRun } from '../meta/suspended';
import type { LeaderboardService } from '../services/leaderboard';
import type { MatchService } from '../services/match';
import { InputLog, makeReplay } from '../services/replay';

export interface Finished {
  result: RunResult;
  /** Records from before this run. */
  before: RunResult;
  /** False for a run from a chosen floor. */
  counts: boolean;
}

/** The current run: its state, its input log, and what happens to them when it is interrupted or over. */
export class RunKeeper {
  sim: SimState | null = null;
  /** For diagnostics: did the last replay give the same result? */
  lastCheck = '-';
  private startFloor = 0;
  private log = new InputLog();
  private open = false;

  constructor(
    private readonly match: MatchService,
    private readonly board: LeaderboardService,
    private readonly store: () => TextStore,
    private readonly save: () => SaveData,
  ) {}

  begin(startFloor = 0): void {
    this.startFloor = startFloor;
    this.sim = this.match.start(startFloor);
    this.log = new InputLog();
    this.open = true;
    clearRun(this.store);
  }
  /** A new tower with the same start. */
  again(): void { this.begin(this.startFloor); }

  record(frame: InputFrame): void { this.log.add(frame); }

  /** Phones may drop the page at any time. */
  keep(now: number): void {
    if (this.open && this.sim) storeRun(this.store, { sim: this.sim, startFloor: this.startFloor, inputs: this.log.toString() }, now);
  }
  restore(now: number): boolean {
    const run = restoreRun(this.store, now);
    if (!run) return false;
    this.sim = run.sim;
    this.startFloor = run.startFloor;
    this.log = new InputLog(run.inputs);
    this.open = true;
    return true;
  }

  /** Ends the run after a fall or on leaving it, and saves what it achieved. */
  finish(now: number): Finished | null {
    if (!this.open || !this.sim) return null;
    this.open = false;
    clearRun(this.store);
    const save = this.save(), before = save.records;
    const replay = makeReplay(this.sim, this.log), { result } = replay;
    const counts = this.startFloor === 0;
    if (counts && result.score > 0) {
      save.records = betterRecords(before, result);
      writeSave(this.store, save);
      void this.board.submit({ at: now, replay }).then((place) => { this.lastCheck = place < 0 ? 'ERROR' : 'ok'; });
    }
    return { result, before, counts };
  }
}
