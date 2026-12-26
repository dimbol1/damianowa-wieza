import Phaser from 'phaser';
import { COMBO } from '../../core/config';
import { bent, TRAIL_STYLES, type TrailStyle } from '../art/skins';
import type { TrailLook } from '../../meta/looks';
import { TIER_COLORS } from '../palette';

/** Positions remembered: the longest trail. */
const LENGTH = 30;
/** Pieces shown without a combo. */
const CALM_LENGTH = 12;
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
  /** Steps so far: the pattern of a trail stays where it was drawn. */
  private count = 0;
  private readonly style: TrailStyle;
  private readonly ribbons: Image[][] = [[], []];
  private readonly scarf: Image[] = [];
  /** x, y, old x, old y of every knot. */
  private readonly knots = new Float64Array(SCARF * 4);
  private tier = -1;
  private energy = 0;

  constructor(scene: Phaser.Scene, private readonly unit: number, private readonly calm: boolean, look: TrailLook, private readonly atlas = '') {
    this.style = TRAIL_STYLES[look];
    for (const ribbon of this.ribbons)
      for (let i = 0; i < LENGTH - 1; i++) ribbon.push(scene.add.image(0, 0, `${atlas}light`, this.style.frame).setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  /** Separately, because the scarf lies in front of the lights. */
  buildScarf(scene: Phaser.Scene): void {
    for (let i = 0; i < SCARF - 1; i++) this.scarf.push(scene.add.image(0, 0, `${this.atlas}base`, 'scarf'));
  }

  reset(x: number, y: number): void {
    for (let i = 0; i < LENGTH; i++) this.path.set([x, y, x, y - 1], i * 4);
    for (let i = 0; i < SCARF; i++) this.knots.set([x, y - i * SCARF_STEP, x, y - i * SCARF_STEP], i * 4);
    this.energy = 0;
  }

  /** Once per simulation step: neck, and the two points that draw light, in tower units. */
  step(nx: number, ny: number, lx: number, ly: number, fx: number, fy: number, back: number, tier: number, age: number): void {
    this.head = (this.head + 1) % LENGTH;
    this.count++;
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
      const { colours } = this.style;
      for (const r of this.ribbons) r.forEach((image, i) => image.setTint(tier ? TIER_COLORS[tier - 1]! : colours[Math.min(colours.length - 1, Math.floor((i / CALM_LENGTH) * colours.length))]!));
    }
    const { unit: u, energy, path, style } = this, twin = style.twin;
    // Speed is what a high jump is made of, so it also makes the trail.
    const strength = Math.min(1, 0.3 + speed), shown = Math.min(LENGTH - 1, Math.round(CALM_LENGTH + energy * (LENGTH - 1 - CALM_LENGTH)));
    this.ribbons.forEach((ribbon, r) => {
      // The second one follows the feet, or winds around the first when the trail is a braid.
      const on = r === 0 || twin || (tier >= 3 && !this.calm), of = twin ? 0 : r, side = twin && r ? -1 : 1, joined = style.frame === 'ribbon';
      for (let i = 0; i < ribbon.length; i++) {
        const image = ribbon[i]!, a = ((this.head - i + LENGTH) % LENGTH) * 4 + of * 2, b = ((this.head - i - 1 + LENGTH) % LENGTH) * 4 + of * 2;
        let x0 = path[a]! + (i ? 0 : sx), y0 = path[a + 1]! + (i ? 0 : sy), dx = path[b]! - x0, dy = path[b + 1]! - y0, long = Math.sqrt(dx * dx + dy * dy);
        const visible = on && i < shown && long > 0.01 && (joined || (this.count - i) % style.every === 0), moving = Math.min(1, long / SHORT);
        image.setVisible(visible);
        if (!visible) continue;
        if (style.bend !== 'none') {
          // Sideways from the real path. Both ends move, so the pieces stay joined.
          const here = i ? style.swing * side * moving : 0, from = bent(style.bend, this.count - i) * here, to = bent(style.bend, this.count - i - 1) * style.swing * side * moving, nx = -dy / long, ny = dx / long;
          x0 += nx * from; y0 += ny * from;
          dx += nx * (to - from); dy += ny * (to - from);
          long = Math.sqrt(dx * dx + dy * dy);
        }
        const fade = 1 - i / shown, wide = (r && !twin ? 0.26 : 0.46) * style.wide * (0.35 + 0.65 * fade) * (1 + energy * (joined ? 1.3 : 0.6));
        if (!joined) {
          image.setPosition(toX(x0), toY(y0)).setRotation(style.frame === 'star' ? (this.count - i) * 0.5 : 0).setDisplaySize(wide * u, wide * u).setAlpha(fade * strength * moving);
          continue;
        }
        image.setPosition(toX(x0 + dx / 2), toY(y0 + dy / 2)).setRotation(-Math.atan2(dy, dx))
          .setDisplaySize(long * u, wide * u).setAlpha(fade * strength * (r && !twin ? 0.6 : 0.85) * moving);
      }
    });
    for (let i = 0; i < this.scarf.length; i++) {
      const at = i * 4, k = this.knots, x0 = k[at]!, y0 = k[at + 1]!, dx = k[at + 4]! - x0, dy = k[at + 5]! - y0;
      this.scarf[i]!.setPosition(toX(x0 + dx / 2 + sx), toY(y0 + dy / 2 + sy)).setRotation(-Math.atan2(dy, dx)).setScale(0.72, 0.95 - i * 0.05);
    }
  }
}
