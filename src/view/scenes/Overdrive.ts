import Phaser from 'phaser';
import { BODY, COMBO, TOWER, VIEW_HEIGHT } from '../../core/config';
import type { PlayerState } from '../../core/simulation';
import { bake } from '../art/bake';
import type { Layout } from '../layout';

const STREAKS = 26;
const FROM_TIER = 4;
const TOP_TIER = COMBO.tiers.length;

/** What only long combos show: light rushing past in the background, and an aura around the hero. */
export class Overdrive {
  private readonly streaks: Phaser.GameObjects.Image[] = [];
  /** x, height above the lower edge, speed: tower units. */
  private readonly data = new Float64Array(STREAKS * 3);
  private aura!: Phaser.GameObjects.Image;
  private halo!: Phaser.GameObjects.Image;
  /** Follows the threshold softly, so nothing appears or disappears at once. */
  private power = 0;
  private turn = 0;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, private readonly calm: boolean) {
    const u = layout.unit;
    bake(scene, 'streak', 0.14 * u, 4 * u, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 4 * u);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.8, 'rgba(255,255,255,.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, u, 4 * u);
    });
    for (let i = 0; i < STREAKS; i++) {
      this.streaks.push(scene.add.image(0, 0, 'streak').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
      this.data.set([((i * 0.618) % 1) * TOWER.width, ((i * 0.377) % 1) * VIEW_HEIGHT, 0.7 + ((i * 0.271) % 1) * 0.8], i * 3);
    }
  }
  /** Behind the hero, but in front of the platforms. Uses the pictures of the titles and sparks. */
  buildAura(scene: Phaser.Scene): void {
    this.aura = scene.add.image(0, 0, 'rays').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.halo = scene.add.image(0, 0, 'ring').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  }
  tint(color: number): void { for (const i of [this.aura, this.halo, ...this.streaks]) i.setTint(color); }
  reset(): void { this.power = 0; }

  /** Once per simulation step. `rise`: how far the camera climbed in it. */
  step(tier: number, rise: number): void {
    this.power += (tier - this.power) * 0.05;
    this.turn += 0.02;
    const rush = 0.12 + rise * 0.8;
    for (let i = 0; i < this.data.length; i += 3) {
      this.data[i + 1]! -= rush * this.data[i + 2]!;
      if (this.data[i + 1]! < -4) this.data[i + 1]! += VIEW_HEIGHT + 8;
    }
  }
  draw(p: PlayerState, x: number, y: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { play, unit } = this.layout;
    const share = Math.max(0, Math.min(1, (this.power - FROM_TIER + 1) / (TOP_TIER - FROM_TIER + 1)));
    const rushing = share > 0.02 && !this.calm;
    for (let i = 0; i < STREAKS; i++) {
      const s = this.streaks[i]!.setVisible(rushing);
      if (rushing) s.setPosition(toX(this.data[i * 3]!), play.y + play.height - this.data[i * 3 + 1]! * unit).setScale(1, 0.6 + share).setAlpha(0.1 + share * 0.4);
    }
    // From the last but one threshold the hero shines too, and the last one gives a crown of light.
    const glow = Math.max(0, Math.min(1, this.power - TOP_TIER + 2.3)), crown = Math.max(0, Math.min(1, (this.power - TOP_TIER + 0.6) * 2));
    const px = toX(x), py = toY(y + BODY.height / 2);
    this.aura.setVisible(glow > 0.02);
    if (glow > 0.02) this.aura.setPosition(px, py).setRotation(this.calm ? 0 : this.turn).setScale(0.32 + glow * 0.12).setAlpha(glow * 0.75);
    this.halo.setVisible(crown > 0.02);
    if (crown > 0.02) this.halo.setPosition(px, toY(y + BODY.height + 0.45)).setScale(0.26, 0.09).setRotation((p.vx / 12) * 0.2).setAlpha(crown);
  }
}
