import Phaser from 'phaser';
import { BODY, MOVE } from '../../core/config';
import { AIR } from '../../core/movement';
import type { PlayerState } from '../../core/simulation';
import { bake } from '../art/bake';
import { drawHero, HERO } from '../art/gameArt';
import { TIER_COLORS } from '../palette';
import { Spin } from './Spin';

const CALM_TRAIL = 0xff5470;

const GHOSTS = 9;
/** The picture turns around the middle of the body, not around the feet. */
const MIDDLE = BODY.height / 2;
const PIVOT = 1 - (0.4 + MIDDLE) / HERO.height;
/** Running faster than this ends a flight with a roll on the ground. */
const ROLL_SPEED = 7;

/** TEMPORARY hero from simple shapes: squash, stretch, lean and a short trail. */
export class Hero {
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private readonly body: Phaser.GameObjects.Image;
  private readonly visor: Phaser.GameObjects.Image;
  /** Past positions in tower units and angles, one per step: a ring buffer. */
  private readonly past = new Float64Array(GHOSTS * 3);
  private head = 0;
  /** Vertical stretch around 1 and its speed: a small spring, visual only. */
  private stretch = 1;
  private stretchV = 0;
  private facing = 1;
  private readonly spin = new Spin();
  private tier = -1;

  constructor(scene: Phaser.Scene, unit: number, private readonly calm: boolean) {
    for (const part of ['ghost', 'body', 'visor'] as const)
      bake(scene, `hero-${part}`, HERO.width * unit, HERO.height * unit, (c) => drawHero(c, unit, part));
    for (let i = 0; i < GHOSTS; i++)
      this.ghosts.push(scene.add.image(0, 0, 'hero-ghost').setOrigin(0.5, PIVOT).setBlendMode(Phaser.BlendModes.ADD));
    this.body = scene.add.image(0, 0, 'hero-body').setOrigin(0.5, PIVOT);
    this.visor = scene.add.image(0, 0, 'hero-visor').setOrigin(0.5, PIVOT);
  }

  reset(p: PlayerState): void {
    for (let i = 0; i < GHOSTS; i++) { this.past[i * 3] = p.x; this.past[i * 3 + 1] = p.y; this.past[i * 3 + 2] = 0; }
    this.spin.reset();
    this.stretch = 1;
    this.stretchV = 0;
  }
  /** The higher the jump, the more flips. They end just after the top, where a landing is likely. */
  jumped(p: PlayerState, tier: number): void {
    this.stretchV = 5;
    const speed = Math.abs(p.vx);
    if (this.calm || speed < 2.5) return;
    const flips = (speed > 10 ? 2 : 1) + (tier >= 7 ? 3 : tier >= 5 ? 2 : tier >= 2 ? 1 : 0);
    this.spin.start(Math.sign(p.vx) * flips, (p.vy / MOVE.gravity) * 1.15, 1);
  }
  /** A backflip away from the wall. */
  kicked(p: PlayerState): void {
    this.stretchV = 6;
    if (!this.calm) this.spin.start(-Math.sign(p.vx) * 2, (p.vy / MOVE.gravity) * 1.2, 1);
  }
  landed(fall: number, p: PlayerState): void {
    this.stretchV = -Math.min(7, 2 + fall * 0.2);
    if (this.calm) return;
    if (Math.abs(p.vx) > ROLL_SPEED && !this.spin.active) this.spin.start(Math.sign(p.vx), 0.34, 1);
    else this.spin.settle();
  }
  bounced(): void { this.stretchV = 3.5; }

  /** Once per simulation step. */
  step(p: PlayerState): void {
    this.spin.step();
    this.head = (this.head + 1) % GHOSTS;
    this.past[this.head * 3] = p.x;
    this.past[this.head * 3 + 1] = p.y;
    this.past[this.head * 3 + 2] = this.spin.angle;
    this.stretchV += ((1 - this.stretch) * 320 - this.stretchV * 20) / 60;
    this.stretch = Math.max(0.6, Math.min(1.4, this.stretch + this.stretchV / 60));
    if (p.vx > 0.3) this.facing = 1;
    else if (p.vx < -0.3) this.facing = -1;
  }

  /** x, y: interpolated feet in tower units; toX, toY convert to the screen. */
  draw(p: PlayerState, tier: number, x: number, y: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const speed = Math.abs(p.vx) / MOVE.maxSpeed;
    // Curled up while turning, so a flip reads as a flip and not as a spinning stick.
    const { angle, tuck } = this.spin;
    const rising = p.floor === AIR && !this.spin.active ? Math.min(0.14, Math.abs(p.vy) * 0.005) : 0;
    const sy = this.calm ? 1 : this.stretch + rising;
    const sx = (1 / sy) * (1 + tuck * 0.12), high = sy * (1 - tuck * 0.24);
    const lean = this.calm ? 0 : (p.vx / MOVE.maxSpeed) * 0.22 * (1 - tuck) + angle;
    const px = toX(x), py = toY(y + MIDDLE * high);
    this.body.setPosition(px, py).setScale(sx, high).setRotation(lean);
    this.visor.setPosition(px, py).setScale(sx * this.facing, high).setRotation(lean);
    if (tier !== this.tier) {
      this.tier = tier;
      for (const g of this.ghosts) g.setTint(tier ? TIER_COLORS[tier - 1]! : CALM_TRAIL);
    }
    // Faster means a brighter trail: speed is what a high jump is made of.
    const strength = Math.min(1, speed * 1.1 + Math.abs(p.vy) * 0.008 + tier * 0.12);
    for (let i = 0; i < GHOSTS; i++) {
      const at = ((this.head - i + GHOSTS) % GHOSTS) * 3;
      const fade = 1 - i / GHOSTS;
      const size = 0.55 + 0.4 * fade;
      this.ghosts[i]!.setPosition(toX(this.past[at]!), toY(this.past[at + 1]! + MIDDLE))
        .setRotation(this.past[at + 2]!).setScale(size + tier * 0.03, size * 0.9).setAlpha((0.42 + tier * 0.05) * fade * strength);
    }
  }
}
