import Phaser from 'phaser';
import { Rng } from '../../core/rng';
import { bake } from '../art/bake';
import { drawCity, STREET_UNITS } from '../art/cityArt';
import { drawSign, SIGN, type SignPart } from '../art/signArt';
import { BaseScene } from './BaseScene';

/** [time ms, brightness]. Never more than 3 flashes in any second. */
const NAME_ON = [[0, 0], [350, 1], [480, 0.15], [850, 1]] as const;
const TOWER_ON = [[0, 0], [1100, 1], [1230, 0.2], [1700, 1]] as const;
const RAIN = 36;

function levelAt(keys: readonly (readonly [number, number])[], t: number): number {
  let v = 0;
  for (const [at, level] of keys) if (t >= at) v = level;
  return v;
}

export class StartScene extends BaseScene {
  private lit: Partial<Record<SignPart, Phaser.GameObjects.Image[]>> = {};
  private rain: Phaser.GameObjects.Image[] = [];
  private shownAt = 0;

  constructor() { super('start'); }

  override create(): void {
    this.shownAt = performance.now();
    super.create();
  }

  protected build(): void {
    const { layout: l, width, height } = this.app.view;
    const u = l.unit;
    const sw = SIGN.width * u, sh = SIGN.height * u;
    bake(this, 'city', width, height, (c) => drawCity(c, width, height, l, new Rng(2024)));
    for (const part of ['off', 'name', 'tower', 'frame'] as const) bake(this, `sign-${part}`, sw, sh, (c) => drawSign(c, u, part));
    bake(this, 'drop', Math.max(1, u * 0.05), u * 1.1, (c) => {
      const g = c.createLinearGradient(0, 0, 0, u * 1.1);
      g.addColorStop(0, 'rgba(190,180,255,0)');
      g.addColorStop(1, 'rgba(210,200,255,1)');
      c.fillStyle = g;
      c.fillRect(0, 0, u, u * 1.1);
    });

    this.add.image(0, 0, 'city').setOrigin(0);
    const signY = l.play.y + 7.4 * u;
    const street = l.play.y + l.play.height - STREET_UNITS * u;
    this.add.image(width / 2, signY, 'sign-off');
    this.lit = {};
    for (const part of ['name', 'tower', 'frame'] as const) {
      const sign = this.add.image(width / 2, signY, `sign-${part}`);
      const mirror = this.add.image(width / 2, street + sh * 0.36, `sign-${part}`)
        .setFlipY(true).setScale(1, 0.8).setBlendMode(Phaser.BlendModes.ADD);
      this.lit[part] = [sign, mirror];
    }
    const rng = new Rng(7);
    this.rain = [];
    for (let i = 0; i < RAIN; i++)
      this.rain.push(this.add.image(rng.float() * width, rng.float() * height, 'drop').setAlpha(0.1 + rng.float() * 0.22).setRotation(0.08));
    this.light();
  }

  override update(_time: number, delta: number): void {
    this.light();
    if (this.app.reducedMotion) return;
    const { height, width, layout } = this.app.view;
    const fall = layout.unit * 0.022 * Math.min(delta, 50);
    for (let i = 0; i < this.rain.length; i++) {
      const d = this.rain[i]!;
      d.y += fall * (0.8 + (i % 5) * 0.1);
      d.x -= fall * 0.08;
      if (d.y > height + d.height) { d.y = -d.height; d.x = (d.x + width * 0.37) % width; }
      if (d.x < 0) d.x += width;
    }
  }

  private light(): void {
    const t = performance.now() - this.shownAt;
    const fade = Math.min(1, t / 900);
    const calm = this.app.reducedMotion;
    this.setLit('name', calm ? fade : levelAt(NAME_ON, t));
    this.setLit('tower', calm ? fade : levelAt(TOWER_ON, t));
    this.setLit('frame', calm ? fade : Math.min(1, Math.max(0, (t - 1900) / 600)));
  }
  private setLit(part: SignPart, level: number): void {
    const pair = this.lit[part];
    pair?.[0]?.setAlpha(level);
    pair?.[1]?.setAlpha(level * 0.2);
  }
}
