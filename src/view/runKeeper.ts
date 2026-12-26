import type { RunResult } from '../core/combo';
import type { InputFrame } from '../core/input';
import { createSim, stepSim, type SimState } from '../core/simulation';
import { climbPlan, type Plan } from '../meta/plans';
import { dayOf } from '../meta/day';
import { noRewards, settleRun, type Rewards } from '../meta/progress';
import { noRecords, writeSave, type SaveData, type TextStore } from '../meta/save';
import { RunStats } from '../meta/stats';
import { clearRun, restoreRun, storeRun } from '../meta/suspended';
import type { LeaderboardService } from '../services/leaderboard';
import type { MatchService } from '../services/match';
import { InputLog, makeReplay, ReplayInput, type Replay } from '../services/replay';

export interface Finished {
  result: RunResult;
  /** Records from before this run: of climbs with or without abilities, like this one. */
  before: RunResult;
  /** The same on the tower of the day or of the duel. */
  beforeHere: RunResult | null;
  /** False for a run from a chosen floor. */
  counts: boolean;
  plan: Plan;
  replay: Replay;
  rewards: Rewards;
}

/** The current run: its state, its input log, and what happens to them when it is interrupted or over. */
export class RunKeeper {
  sim: SimState | null = null;
  /** For diagnostics: did the last replay give the same result? */
  lastCheck = '-';
  plan: Plan = climbPlan(0);
  private log = new InputLog();
  private stats!: RunStats;
  private open = false;

  constructor(
    private readonly match: MatchService,
    private readonly board: LeaderboardService,
    private readonly store: () => TextStore,
    private readonly save: () => SaveData,
  ) {}
  get startFloor(): number { return this.plan.startFloor; }

  begin(plan: Plan): void {
    this.plan = plan;
    this.sim = this.match.start(plan.startFloor, plan.perks, plan.seed);
    this.stats = new RunStats(this.sim.seed, this.sim.players[0]!);
    this.log = new InputLog();
    this.open = true;
    clearRun(this.store);
  }

  /** One step of the rules, noted for the replay and for the missions. */
  step(frame: InputFrame): void {
    this.log.add(frame);
    stepSim(this.sim!, [frame]);
    this.stats.step(this.sim!.players[0]!);
  }

  /** Phones may drop the page at any time. */
  keep(now: number): void {
    if (this.open && this.sim) storeRun(this.store, { sim: this.sim, plan: this.plan, inputs: this.log.toString() }, now);
  }
  restore(now: number): boolean {
    const run = restoreRun(this.store, now);
    if (!run) return false;
    this.sim = run.sim;
    this.plan = run.plan;
    this.log = new InputLog(run.inputs);
    // What the missions count is not kept: the replay gives it again.
    const again = createSim(run.sim.seed, [0], run.plan.startFloor, run.plan.perks), input = new ReplayInput(run.inputs), p = again.players[0]!;
    this.stats = new RunStats(again.seed, p);
    while (again.tick < run.sim.tick && p.alive) { stepSim(again, [input.sample(again.tick, 0)]); this.stats.step(p); }
    this.open = true;
    return true;
  }

  /** Ends the run after a fall or on leaving it, and saves what it achieved. */
  finish(now: number): Finished | null {
    if (!this.open || !this.sim) return null;
    this.open = false;
    clearRun(this.store);
    const save = this.save(), { plan } = this, replay = makeReplay(this.sim, this.log), { result } = replay;
    const before = replay.perks ? save.boosted : save.records;
    const beforeHere = plan.mode === 'daily' ? (save.daily?.day === plan.day ? save.daily.best : noRecords())
      : plan.mode === 'duel' ? (save.duel?.seed === replay.seed ? save.duel.best : noRecords()) : null;
    const counts = plan.mode !== 'training';
    let rewards = noRewards();
    if (counts && result.score > 0) {
      rewards = settleRun(save, plan, replay, this.stats, this.sim.players[0]!.alive ? 0 : dayOf(now));
      writeSave(this.store, save);
      if (!replay.perks) void this.board.submit({ at: now, replay }).then((place) => { this.lastCheck = place < 0 ? 'ERROR' : 'ok'; });
      else this.lastCheck = '-';
    }
    return { result, before, beforeHere, counts, plan, replay, rewards };
  }
}
