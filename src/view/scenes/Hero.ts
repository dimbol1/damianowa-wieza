import Phaser from 'phaser';
import { MOVE } from '../../core/config';
import { AIR } from '../../core/movement';
import type { PlayerState } from '../../core/simulation';
import { bake } from '../art/bake';
import { drawHero, HERO } from '../art/gameArt';
import { TIER_COLORS } from '../palette';

const CALM_TRAIL = 0xff5470;

const GHOSTS = 7;
const FEET = 1 - 0.4 / HERO.height;

/** TEMPORARY hero from simple shapes: squash, stretch, lean and a short trail. */
export class Hero {
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private readonly body: Phaser.GameObjects.Image;
  private readonly visor: Phaser.GameObjects.Image;
  /** Past positions in tower units, one per step: a ring buffer. */
  private readonly past = new Float64Array(GHOSTS * 2);
  private head = 0;
  /** Vertical stretch around 1 and its speed: a small spring, visual only. */
  private stretch = 1;
  private stretchV = 0;
  private facing = 1;
  private tier = -1;

  constructor(scene: Phaser.Scene, unit: number, private readonly calm: boolean) {
    for (const part of ['ghost', 'body', 'visor'] as const)
      bake(scene, `hero-${part}`, HERO.width * unit, HERO.height * unit, (c) => drawHero(c, unit, part));
    for (let i = 0; i < GHOSTS; i++)
      this.ghosts.push(scene.add.image(0, 0, 'hero-ghost').setOrigin(0.5, FEET).setBlendMode(Phaser.BlendModes.ADD));
    this.body = scene.add.image(0, 0, 'hero-body').setOrigin(0.5, FEET);
    this.visor = scene.add.image(0, 0, 'hero-visor').setOrigin(0.5, FEET);
  }

  reset(p: PlayerState): void {
    for (let i = 0; i < GHOSTS; i++) { this.past[i * 2] = p.x; this.past[i * 2 + 1] = p.y; }
    this.stretch = 1;
    this.stretchV = 0;
  }
  jumped(): void { this.stretchV = 5; }
  landed(fall: number): void { this.stretchV = -Math.min(7, 2 + fall * 0.2); }
  bounced(): void { this.stretchV = 3.5; }

  /** Once per simulation step. */
  step(p: PlayerState): void {
    this.head = (this.head + 1) % GHOSTS;
    this.past[this.head * 2] = p.x;
    this.past[this.head * 2 + 1] = p.y;
    this.stretchV += ((1 - this.stretch) * 320 - this.stretchV * 20) / 60;
    this.stretch = Math.max(0.6, Math.min(1.4, this.stretch + this.stretchV / 60));
    if (p.vx > 0.3) this.facing = 1;
    else if (p.vx < -0.3) this.facing = -1;
  }

  /** x, y: interpolated feet in tower units; toX, toY convert to the screen. */
  draw(p: PlayerState, tier: number, x: number, y: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const speed = Math.abs(p.vx) / MOVE.maxSpeed;
    const rising = p.floor === AIR ? Math.min(0.14, Math.abs(p.vy) * 0.005) : 0;
    const sy = this.calm ? 1 : this.stretch + rising;
    const sx = 1 / sy;
    const lean = this.calm ? 0 : (p.vx / MOVE.maxSpeed) * 0.22;
    const px = toX(x), py = toY(y);
    this.body.setPosition(px, py).setScale(sx, sy).setRotation(lean);
    this.visor.setPosition(px, py).setScale(sx * this.facing, sy).setRotation(lean);
    if (tier !== this.tier) {
      this.tier = tier;
      for (const g of this.ghosts) g.setTint(tier ? TIER_COLORS[tier - 1]! : CALM_TRAIL);
    }
    // Faster means a brighter trail: speed is what a high jump is made of.
    const strength = Math.min(1, speed * 1.1 + Math.abs(p.vy) * 0.008 + tier * 0.12);
    for (let i = 0; i < GHOSTS; i++) {
      const at = ((this.head - i + GHOSTS) % GHOSTS) * 2;
      const fade = 1 - i / GHOSTS;
      const size = 0.55 + 0.4 * fade;
      this.ghosts[i]!.setPosition(toX(this.past[at]!), toY(this.past[at + 1]! + (1 - size) * 0.6))
        .setScale(size).setAlpha((0.42 + tier * 0.05) * fade * strength);
    }
  }
}
