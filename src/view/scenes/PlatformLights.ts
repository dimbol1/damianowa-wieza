import Phaser from 'phaser';
import { bake } from '../art/bake';

const WAVE_SPEED = 0.55;
const WAVE_WIDTH = 2.6;
const WAVE_STEPS = 55;

/** Platforms used in a combo stay lit, and every threshold sends a wave of light through the whole tower. */
export class PlatformLights {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly floors: Int32Array;
  private readonly lit: Float64Array;
  private waveT = WAVE_STEPS;
  private waveY = 0;
  private color = 0xffffff;
  private foreign = false;

  constructor(scene: Phaser.Scene, slots: number, private readonly unit: number, private readonly calm: boolean) {
    const w = 4 * unit, h = 2.4 * unit;
    bake(scene, 'lit', w, h, (c) => {
      // A soft bar: bright in the middle line, gone at every side.
      c.scale(w / 100, h / 100);
      const g = c.createRadialGradient(50, 50, 0, 50, 50, 50);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(0.45, 'rgba(255,255,255,.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 100, 100);
    });
    this.floors = new Int32Array(slots).fill(-1);
    this.lit = new Float64Array(slots);
    for (let i = 0; i < slots; i++) this.images.push(scene.add.image(0, 0, 'lit').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  reset(): void {
    this.floors.fill(-1);
    this.lit.fill(0);
    this.waveT = WAVE_STEPS;
  }
  land(floor: number): void {
    const i = floor % this.images.length;
    if (this.floors[i] === floor) this.lit[i] = 1;
  }
  /** `color`: light of a wave that does not come from the combo, for as long as it runs. */
  wave(y: number, color?: number): void {
    if (this.calm) return;
    this.foreign = color !== undefined;
    this.paint(color ?? this.color);
    this.waveT = 0;
    this.waveY = y;
  }
  tint(color: number): void {
    this.color = color;
    if (!this.foreign) this.paint(color);
  }
  private paint(color: number): void { for (const i of this.images) i.setTint(color); }
  /** Once per simulation step. The path goes out quickly when the combo is over. */
  step(combo: boolean): void {
    if (this.waveT < WAVE_STEPS) this.waveT++;
    else if (this.foreign) { this.foreign = false; this.paint(this.color); }
    for (let i = 0; i < this.lit.length; i++) {
      const v = this.lit[i]!;
      this.lit[i] = combo ? Math.max(Math.min(v, 0.55), v - 0.03) : Math.max(0, v - 0.05);
    }
  }
  draw(floor: number, y: number, left: number, right: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const i = floor % this.images.length, image = this.images[i]!;
    if (this.floors[i] !== floor) { this.floors[i] = floor; this.lit[i] = 0; }
    let light = this.lit[i]!;
    if (this.waveT < WAVE_STEPS) {
      const off = Math.abs(Math.abs(y - this.waveY) - this.waveT * WAVE_SPEED);
      light = Math.max(light, 1 - off / WAVE_WIDTH);
    }
    image.setVisible(light > 0);
    if (light > 0) image.setPosition(toX((left + right) / 2), toY(y - 0.2)).setDisplaySize((right - left + 1.6) * this.unit, 2.4 * this.unit).setAlpha(light * 0.75);
  }
}
