import Phaser from 'phaser';
import { TOWER } from '../../core/config';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import { bake } from '../art/bake';

const SPARKS = 90;
const LIFE = 40;
const RING_LIFE = 26;

/** Combo energy: brighter tower edges, and a burst of sparks at every threshold. Visual only. */
export class ComboFx {
  private readonly sparks: Phaser.GameObjects.Image[] = [];
  /** x, y, vx, vy, steps left: in tower units, from a fixed pool. */
  private readonly data = new Float64Array(SPARKS * 5);
  private readonly edges: Phaser.GameObjects.Rectangle[] = [];
  private tier = -1;
  private pulse = 0;
  private next = 0;
  private fountain = 0;
  private readonly ring: Phaser.GameObjects.Image;
  private ringLeft = 0;
  private ringX = 0;
  private ringY = 0;

  constructor(scene: Phaser.Scene, layout: Layout, height: number, private readonly calm: boolean) {
    const { tower, unit } = layout;
    for (const x of [tower.x, tower.x + tower.width])
      this.edges.push(scene.add.rectangle(x, height / 2, Math.max(2, unit * 0.08), height, 0x8f7bea));
    const size = unit * 0.5;
    bake(scene, 'spark', size, size, (c) => {
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.3, 'rgba(255,255,255,.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    });
    const wide = unit * 6;
    bake(scene, 'ring', wide, wide, (c) => {
      c.strokeStyle = '#ffffff';
      c.lineWidth = unit * 0.16;
      c.shadowColor = '#ffffff';
      c.shadowBlur = unit * 0.4;
      c.beginPath();
      c.arc(wide / 2, wide / 2, wide / 2 - unit * 0.5, 0, Math.PI * 2);
      c.stroke();
    });
    this.ring = scene.add.image(0, 0, 'ring').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < SPARKS; i++)
      this.sparks.push(scene.add.image(0, 0, 'spark').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  reset(): void {
    this.data.fill(0);
    this.pulse = 0;
    this.ringLeft = 0;
    this.fountain = 0;
  }

  burst(tier: number, x: number, y: number): void {
    this.pulse = 1;
    if (this.calm) return;
    this.ringLeft = RING_LIFE;
    this.ringX = x;
    this.ringY = y + 0.6;
    // The two highest thresholds also throw sparks from both walls for a while.
    this.fountain = tier >= 5 ? (tier - 4) * 45 : 0;
    for (let i = 0; i < 10 + tier * 5; i++) this.spark(x, y + 0.6, (i % 2 ? 1 : -1) * (3 + Math.random() * 9), 2 + Math.random() * 9);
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
    this.pulse = 1;
    if (this.calm) return;
    for (let i = 0; i < 14; i++) this.spark(x, y + 0.3 + Math.random(), Math.sign(vx) * Math.random() * 10, (Math.random() - 0.6) * 14);
  }
  private spark(x: number, y: number, vx: number, vy: number): void {
    const d = this.data, at = this.next * 5;
    this.next = (this.next + 1) % SPARKS;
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
  draw(tier: number, toX: (x: number) => number, toY: (y: number) => number): void {
    if (tier !== this.tier) {
      this.tier = tier;
      const color = tier ? TIER_COLORS[tier - 1]! : 0x8f7bea;
      for (const e of this.edges) e.setFillStyle(color);
      if (tier) for (const s of [this.ring, ...this.sparks]) s.setTint(color);
    }
    for (const e of this.edges) e.setAlpha(tier ? 0.72 : 0.6).setScale((tier ? 1.8 + Math.min(6, tier) * 0.3 : 1) + this.pulse * 3, 1);
    this.ring.setVisible(this.ringLeft > 0);
    if (this.ringLeft > 0) {
      const age = 1 - this.ringLeft / RING_LIFE;
      this.ring.setPosition(toX(this.ringX), toY(this.ringY)).setScale(0.3 + age * 1.5).setAlpha((1 - age) * 0.8);
    }
    for (let i = 0; i < SPARKS; i++) {
      const at = i * 5, left = this.data[at + 4]!;
      this.sparks[i]!.setVisible(left > 0);
      if (left > 0) this.sparks[i]!.setPosition(toX(this.data[at]!), toY(this.data[at + 1]!)).setAlpha(left / LIFE);
    }
  }
}
