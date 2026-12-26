import { FixedStep } from '../core/fixedStep';

export type Phase = 'menu' | 'running' | 'paused' | 'countdown' | 'over';

/** Decides whether game time runs. Pausing is always immediate, resuming always counts 3-2-1. */
export class Session {
  phase: Phase = 'menu';
  count = 0;
  private readonly clock = new FixedStep();
  private countLeftMs = 0;
  /** While blocked (wrong orientation, lost graphics) nothing can resume. */
  blocked = false;
  onChange: () => void = () => undefined;

  /** The first climb starts at once, like the next ones. `count`: 3-2-1 first, for a start in the middle of the tower. */
  begin(count = false): void {
    if (count) { this.countIn(); return; }
    this.clock.reset();
    this.set('running');
  }
  pause(): void {
    if (this.phase !== 'running' && this.phase !== 'countdown') return;
    this.set('paused');
  }
  resume(): void {
    if (this.phase === 'paused' && !this.blocked) this.countIn();
  }
  end(): void { this.set('over'); }
  /** Straight into the next run: no 3-2-1 after a fall. */
  again(): void {
    if (this.phase !== 'over' || this.blocked) return;
    this.clock.reset();
    this.set('running');
  }
  leave(): void { this.set('menu'); }
  /** An interrupted run always comes back paused. */
  restore(): void { this.set('paused'); }

  /** Returns how many simulation steps to run in this frame. */
  frame(elapsedMs: number): number {
    if (this.phase === 'countdown') {
      this.countLeftMs -= Math.min(elapsedMs, 100);
      const count = Math.ceil(this.countLeftMs / 1000);
      if (count <= 0) { this.clock.reset(); this.set('running'); }
      else if (count !== this.count) { this.count = count; this.onChange(); }
      return 0;
    }
    if (this.phase !== 'running') return 0;
    const steps = this.clock.advance(elapsedMs);
    if (steps < 0) { this.pause(); return 0; }
    return steps;
  }
  get alpha(): number { return this.clock.alpha; }

  private countIn(): void {
    this.countLeftMs = 3000;
    this.count = 3;
    this.set('countdown');
  }
  private set(phase: Phase): void {
    this.phase = phase;
    this.onChange();
  }
}
