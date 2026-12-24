import type Phaser from 'phaser';
import { AIR } from '../../core/movement';
import { createSim, stepSim, type SimState } from '../../core/simulation';
import { ReplayInput, type Replay } from '../../services/replay';
import type { GhostFrame } from '../art/heroPicture';

/** Pale enough never to be taken for the climber. */
const ALPHA = 0.5;
/** Tower units between two steps of the run. */
const STRIDE = 1.3;
const MIDDLE = 0.625;

/** The best climb on this tower, played again next to the present one by the same rules. Only a picture: it touches nothing. */
export class Ghost {
  private sim: SimState | null = null;
  private input: ReplayInput | null = null;
  private last = 0;
  private readonly image: Phaser.GameObjects.Image;
  private readonly old = { x: 0, y: 0 };
  private way = 0;
  private face = 1;
  private shown: GhostFrame = 'stand';

  constructor(scene: Phaser.Scene) {
    this.image = scene.add.image(0, 0, 'base', 'ghost-stand').setVisible(false);
  }

  /** `tick`: how far the present climb already is, when it goes on after an interruption. */
  follow(replay: Replay | null, tick: number): void {
    this.sim = replay && createSim(replay.seed, [0], 0, replay.perks ?? 0);
    this.input = replay && new ReplayInput(replay.inputs);
    this.last = replay?.ticks ?? 0;
    this.way = 0;
    this.face = 1;
    if (this.sim) { const p = this.sim.players[0]!; this.old.x = p.x; this.old.y = p.y; }
    this.step(tick);
  }
  /** The state of the ghost, for tests. */
  get state(): SimState | null { return this.sim; }

  /** After every step of the present climb, which is now at `tick`. */
  step(tick: number): void {
    const { sim, input } = this;
    if (!sim || !input) return;
    const p = sim.players[0]!;
    while (sim.tick < tick && sim.tick < this.last && p.alive) {
      this.old.x = p.x;
      this.old.y = p.y;
      stepSim(sim, [input.sample(sim.tick, 0)]);
      this.way += Math.abs(p.x - this.old.x);
    }
  }

  draw(k: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { sim, image } = this, p = sim?.players[0];
    // At the end of its run the ghost is gone.
    const on = !!sim && !!p && p.alive === 1 && sim.tick < this.last;
    if (!on) { image.setVisible(false); return; }
    const x = this.old.x + (p.x - this.old.x) * k, y = this.old.y + (p.y - this.old.y) * k;
    if (Math.abs(p.vx) > 0.3) this.face = p.vx > 0 ? 1 : -1;
    const frame: GhostFrame = p.floor === AIR ? (p.vy > 0 ? 'rise' : 'fall') : Math.abs(p.vx) < 0.5 ? 'stand' : Math.floor(this.way / STRIDE) % 2 ? 'run-1' : 'run-0';
    if (frame !== this.shown) { this.shown = frame; image.setFrame(`ghost-${frame}`); }
    image.setVisible(true).setPosition(toX(x), toY(y + MIDDLE)).setFlipX(this.face < 0).setAlpha(ALPHA);
  }
}
