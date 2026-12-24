import Phaser from 'phaser';
import { COMBO } from '../../core/config';
import { TIER_COLORS } from '../palette';

/** Positions remembered: the longest trail. */
const LENGTH = 30;
const CALM = 0xff5470;
const SCARF = 8;
const SCARF_STEP = 0.13;
/** Shorter pieces are only a trembling of the body, not a movement. */
const SHORT = 0.12;
const TOP = COMBO.tiers.length;

type Image = Phaser.GameObjects.Image;

/**
 * The scarf and the light it leaves. The trail is a ribbon through the real path of the neck, so a flip draws a loop.
 * From the third threshold the feet draw a second one, and both wind around each other.
 */
export class Trail {
  /** neck x, neck y, feet x, feet y: tower units, a ring buffer. */
  private readonly path = new Float64Array(LENGTH * 4);
  private head = 0;
  private readonly ribbons: Image[][] = [[], []];
  private readonly scarf: Image[] = [];
  /** x, y, old x, old y of every knot. */
  private readonly knots = new Float64Array(SCARF * 4);
  private tier = -1;
  private energy = 0;

  constructor(scene: Phaser.Scene, private readonly unit: number, private readonly calm: boolean) {
    for (const ribbon of this.ribbons)
      for (let i = 0; i < LENGTH - 1; i++) ribbon.push(scene.add.image(0, 0, 'light', 'ribbon').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  /** Separately, because the scarf lies in front of the lights. */
  buildScarf(scene: Phaser.Scene): void {
    for (let i = 0; i < SCARF - 1; i++) this.scarf.push(scene.add.image(0, 0, 'base', 'scarf'));
  }

  reset(x: number, y: number): void {
    for (let i = 0; i < LENGTH; i++) this.path.set([x, y, x, y - 1], i * 4);
    for (let i = 0; i < SCARF; i++) this.knots.set([x, y - i * SCARF_STEP, x, y - i * SCARF_STEP], i * 4);
    this.energy = 0;
  }

  /** Once per simulation step: neck, and the two points that draw light, in tower units. */
  step(nx: number, ny: number, lx: number, ly: number, fx: number, fy: number, back: number, tier: number, age: number): void {
    this.head = (this.head + 1) % LENGTH;
    this.path.set([lx, ly, fx, fy], this.head * 4);
    this.energy += (tier / TOP - this.energy) * 0.08;

    const k = this.knots;
    k[0] = nx; k[1] = ny;
    for (let i = 1; i < SCARF; i++) {
      const at = i * 4, vx = (k[at]! - k[at + 2]!) * 0.86, vy = (k[at + 1]! - k[at + 3]!) * 0.86;
      k[at + 2] = k[at]!; k[at + 3] = k[at + 1]!;
      // Night wind keeps it alive even when the climber stands.
      k[at]! += vx - back * 0.0035 + Math.sin(age * 0.09 + i * 0.8) * 0.0022;
      k[at + 1]! += vy - 0.0042 + (this.calm ? 0 : Math.sin(age * 0.13 - i * 0.9) * 0.0026);
    }
    for (let pass = 0; pass < 3; pass++)
      for (let i = 1; i < SCARF; i++) {
        const at = i * 4, dx = k[at]! - k[at - 4]!, dy = k[at + 1]! - k[at - 3]!, d = Math.max(1e-4, Math.sqrt(dx * dx + dy * dy));
        k[at] = k[at - 4]! + (dx / d) * SCARF_STEP;
        k[at + 1] = k[at - 3]! + (dy / d) * SCARF_STEP;
      }
  }

  /** `sx`, `sy`: how far the drawn climber is from its last step, in tower units. */
  draw(tier: number, speed: number, sx: number, sy: number, toX: (x: number) => number, toY: (y: number) => number): void {
    if (tier !== this.tier) {
      this.tier = tier;
      const color = tier ? TIER_COLORS[tier - 1]! : CALM;
      for (const r of this.ribbons) for (const i of r) i.setTint(color);
    }
    const { unit: u, energy, path } = this;
    // Speed is what a high jump is made of, so it also makes the trail.
    const strength = Math.min(1, 0.3 + speed), shown = Math.min(LENGTH - 1, Math.round(12 + energy * (LENGTH - 13)));
    this.ribbons.forEach((ribbon, r) => {
      const on = r === 0 || (tier >= 3 && !this.calm);
      for (let i = 0; i < ribbon.length; i++) {
        const image = ribbon[i]!, a = ((this.head - i + LENGTH) % LENGTH) * 4 + r * 2, b = ((this.head - i - 1 + LENGTH) % LENGTH) * 4 + r * 2;
        const x0 = path[a]! + (i ? 0 : sx), y0 = path[a + 1]! + (i ? 0 : sy), dx = path[b]! - x0, dy = path[b + 1]! - y0, long = Math.sqrt(dx * dx + dy * dy);
        const visible = on && i < shown && long > 0.01;
        image.setVisible(visible);
        if (!visible) continue;
        const fade = 1 - i / shown, wide = (r ? 0.26 : 0.46) * (0.35 + 0.65 * fade) * (1 + energy * 1.3);
        image.setPosition(toX(x0 + dx / 2), toY(y0 + dy / 2)).setRotation(-Math.atan2(dy, dx))
          .setDisplaySize(long * u, wide * u).setAlpha(fade * strength * (r ? 0.6 : 0.85) * Math.min(1, long / SHORT));
      }
    });
    for (let i = 0; i < this.scarf.length; i++) {
      const at = i * 4, k = this.knots, x0 = k[at]!, y0 = k[at + 1]!, dx = k[at + 4]! - x0, dy = k[at + 5]! - y0;
      this.scarf[i]!.setPosition(toX(x0 + dx / 2 + sx), toY(y0 + dy / 2 + sy)).setRotation(-Math.atan2(dy, dx)).setScale(0.72, 0.95 - i * 0.05);
    }
  }
}
