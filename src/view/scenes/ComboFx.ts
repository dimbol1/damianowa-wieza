import Phaser from 'phaser';
import { TOWER } from '../../core/config';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import type { FlashGuard } from '../scenery/flash';

const SPARKS = 90;
const LIFE = 40;
const RING_LIFE = 26;

/** Combo energy: brighter tower edges, and a burst of sparks at every threshold. Visual only. */
export class ComboFx {
  private readonly sparks: Phaser.GameObjects.Image[] = [];
  /** x, y, vx, vy, steps left: in tower units, from a fixed pool. */
  private readonly data = new Float64Array(SPARKS * 5);
  private readonly edges: Phaser.GameObjects.Image[] = [];
  private tier = -1;
  private pulse = 0;
  private next = 0;
  /** Sparks this phone can afford. */
  private readonly count: number;
  private readonly thick: number;
  private readonly height: number;
  /** Colour of the walls without a combo: the main colour of the zone. */
  private calmColor = 0x8f7bea;
  private fountain = 0;
  private readonly ring: Phaser.GameObjects.Image;
  private ringLeft = 0;
  private ringX = 0;
  private ringY = 0;
  /** The wave of a mastered power in the best skin reaches further. */
  private ringWide = 3;

  constructor(scene: Phaser.Scene, layout: Layout, height: number, private readonly calm: boolean, private readonly flash: FlashGuard, particles: number) {
    const { tower, unit } = layout;
    this.count = Math.round(SPARKS * particles);
    this.thick = Math.max(2, unit * 0.08);
    // The walls are pictures of light too, so everything here is drawn in one go.
    for (const x of [tower.x, tower.x + tower.width]) this.edges.push(scene.add.image(x, height / 2, 'light', 'edge').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(this.thick, height));
    this.height = height;
    this.ring = scene.add.image(0, 0, 'light', 'ring').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < this.count; i++)
      this.sparks.push(scene.add.image(0, 0, 'light', 'spark').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  reset(): void {
    this.data.fill(0);
    this.pulse = 0;
    this.ringLeft = 0;
    this.fountain = 0;
  }

  get walls(): readonly Phaser.GameObjects.Image[] { return this.edges; }

  /** Returns whether the flash was allowed. */
  burst(tier: number, x: number, y: number): boolean {
    const flash = this.flash.allow();
    if (flash) this.pulse = 1;
    if (this.calm) return flash;
    this.ringLeft = RING_LIFE;
    this.ringWide = 3;
    this.ringX = x;
    this.ringY = y + 0.6;
    // The two highest thresholds also throw sparks from both walls for a while.
    this.fountain = tier >= 5 ? (tier - 4) * 45 : 0;
    for (let i = 0; i < 10 + tier * 5; i++) this.spark(x, y + 0.6, (i % 2 ? 1 : -1) * (3 + Math.random() * 9), 2 + Math.random() * 9);
    return flash;
  }
  /** Sparks from under the feet at every combo jump, more of them in a longer combo. */
  takeOff(tier: number, x: number, y: number, vx: number): void {
    if (this.calm) return;
    for (let i = 0; i < 3 + tier * 2; i++) this.spark(x, y + 0.1, -vx * Math.random() * 0.5 + (Math.random() - 0.5) * 5, Math.random() * 5);
  }
  /** Sparks behind the feet while a combo speeds up the run. */
  runUp(tier: number, tick: number, x: number, y: number, vx: number): void {
    if (this.calm || tick % (tier >= 5 ? 2 : 4) !== 0) return;
    this.spark(x - Math.sign(vx) * 0.3, y + 0.08, -vx * 0.35 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 3.5);
  }
  /** Sparks from the wall, away from it. */
  kick(x: number, y: number, vx: number): void {
    if (this.flash.allow()) this.pulse = 0.7;
    if (this.calm) return;
    for (let i = 0; i < 14; i++) this.spark(x, y + 0.3 + Math.random(), Math.sign(vx) * Math.random() * 10, (Math.random() - 0.6) * 14);
  }
  /** The rope has caught a falling player. */
  rescue(x: number, y: number): void {
    if (this.calm) return;
    this.ringLeft = RING_LIFE;
    this.ringWide = 3;
    this.ringX = x;
    this.ringY = y + 1;
    for (let i = 0; i < 26; i++) this.spark(x + (Math.random() - 0.5) * 0.4, y + Math.random(), (Math.random() - 0.5) * 5, 8 + Math.random() * 22);
  }
  /** A mastered power at work: sparks all around, and in the best skin of the character also a wide wave of light. */
  master(x: number, y: number, best: boolean): void {
    if (this.calm) return;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; this.spark(x, y + 0.6, Math.cos(a) * 8, 4 + Math.sin(a) * 8); }
    if (!best) return;
    this.ringLeft = RING_LIFE;
    this.ringWide = 5.5;
    this.ringX = x;
    this.ringY = y + 0.6;
  }
  /** A press noted for the wings: sparks up from both shoulders. No beat left: a few fall down. */
  wings(x: number, y: number, ready: boolean): void {
    if (this.calm) return;
    for (let i = 0; i < (ready ? 6 : 4); i++) { const side = i % 2 ? 1 : -1; this.spark(x + side * 0.35, y + 0.9, side * (1.5 + i * 0.6), ready ? 5 + i : -2 - i); }
  }
  private spark(x: number, y: number, vx: number, vy: number): void {
    if (!this.count) return;
    const d = this.data, at = this.next * 5;
    this.next = (this.next + 1) % this.count;
    d[at] = x; d[at + 1] = y; d[at + 2] = vx; d[at + 3] = vy;
    d[at + 4] = LIFE * (0.6 + Math.random() * 0.4);
  }
  /** Once per simulation step. */
  step(): void {
    this.pulse = Math.max(0, this.pulse - 1 / 45);
    if (this.ringLeft > 0) this.ringLeft--;
    if (this.fountain > 0 && --this.fountain % 3 === 0)
      for (const side of [0, 1])
        this.spark(side * TOWER.width, this.ringY + Math.random() * 8 - 2, (side ? -1 : 1) * (4 + Math.random() * 7), 4 + Math.random() * 7);
    const d = this.data;
    for (let i = 0; i < d.length; i += 5) {
      if (d[i + 4]! <= 0) continue;
      d[i + 4]!--;
      d[i]! += d[i + 2]! / 60;
      d[i + 1]! += d[i + 3]! / 60;
      d[i + 3]! -= 20 / 60;
      if (d[i]! < 0 || d[i]! > TOWER.width) d[i + 2]! *= -0.6;
    }
  }
  /** `lit`: the walls throw a jump back now. */
  draw(tier: number, lit: boolean, calmColor: number, toX: (x: number) => number, toY: (y: number) => number): void {
    if (tier !== this.tier || (!tier && calmColor !== this.calmColor)) {
      this.tier = tier;
      this.calmColor = calmColor;
      const color = tier ? TIER_COLORS[tier - 1]! : calmColor;
      for (const e of this.edges) e.setTint(color);
      if (tier) for (const s of [this.ring, ...this.sparks]) s.setTint(color);
    }
    // Lit walls can be kicked off, so they must look different from dark ones at a glance.
    const wide = this.thick * ((lit ? 5 + Math.min(6, tier) * 0.7 : 2.2) + this.pulse * 7);
    for (const e of this.edges) e.setDisplaySize(wide, this.height).setAlpha(lit ? 0.95 : 0.55);
    this.ring.setVisible(this.ringLeft > 0);
    if (this.ringLeft > 0) {
      const age = 1 - this.ringLeft / RING_LIFE;
      this.ring.setPosition(toX(this.ringX), toY(this.ringY)).setScale(0.6 + age * this.ringWide).setAlpha((1 - age) * 0.8);
    }
    for (let i = 0; i < this.count; i++) {
      const at = i * 5, left = this.data[at + 4]!;
      this.sparks[i]!.setVisible(left > 0);
      if (left > 0) this.sparks[i]!.setPosition(toX(this.data[at]!), toY(this.data[at + 1]!)).setAlpha(left / LIFE);
    }
  }
}
