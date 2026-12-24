import Phaser from 'phaser';
import { TOWER } from '../../core/config';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import { bake } from '../art/bake';

const SPARKS = 36;
const LIFE = 40;

/** Combo energy: brighter tower edges, and a burst of sparks at every threshold. Visual only. */
export class ComboFx {
  private readonly sparks: Phaser.GameObjects.Image[] = [];
  /** x, y, vx, vy, steps left: in tower units, from a fixed pool. */
  private readonly data = new Float64Array(SPARKS * 5);
  private readonly edges: Phaser.GameObjects.Rectangle[] = [];
  private tier = -1;
  private pulse = 0;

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
    for (let i = 0; i < SPARKS; i++)
      this.sparks.push(scene.add.image(0, 0, 'spark').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  reset(): void {
    this.data.fill(0);
    this.pulse = 0;
  }

  burst(tier: number, x: number, y: number): void {
    this.pulse = 1;
    if (this.calm) return;
    const count = Math.min(SPARKS, 10 + tier * 5);
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      this.data.set([x, y + 0.6, side * (3 + Math.random() * 9), 2 + Math.random() * 9, LIFE * (0.6 + Math.random() * 0.4)], i * 5);
    }
  }
  /** Once per simulation step. */
  step(): void {
    this.pulse = Math.max(0, this.pulse - 1 / 45);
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
      if (tier) for (const s of this.sparks) s.setTint(color);
    }
    for (const e of this.edges) e.setAlpha(0.6 + this.pulse * 0.3).setScale(1 + tier * 0.35 + this.pulse * 3, 1);
    for (let i = 0; i < SPARKS; i++) {
      const at = i * 5, left = this.data[at + 4]!;
      this.sparks[i]!.setVisible(left > 0);
      if (left > 0) this.sparks[i]!.setPosition(toX(this.data[at]!), toY(this.data[at + 1]!)).setAlpha(left / LIFE);
    }
  }
}
