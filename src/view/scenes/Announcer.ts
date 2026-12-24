import Phaser from 'phaser';
import type { Texts } from '../../locales/pl';
import { bake } from '../art/bake';
import { COMBO_TITLE, drawComboTitle, drawRays } from '../art/titleArt';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import { bakeGlyphs, Glyphs, type GlyphFont } from './Glyphs';

const ECHOES = 4;
const BONUS_STEPS = 75;

/** Combo news: huge warm letters in the middle, behind the platforms. Names of zones are cold and live in ZoneGate. */
export class Announcer {
  private readonly title: Phaser.GameObjects.Image;
  private readonly echoes: Phaser.GameObjects.Image[] = [];
  private readonly rays: Phaser.GameObjects.Image;
  private readonly bonus: Glyphs;
  private tier = 0;
  private t = 0;
  private steps = 0;
  private bonusT = BONUS_STEPS;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, texts: Texts, private readonly calm: boolean) {
    const { unit: u, play } = layout;
    texts.tiers.forEach((text, i) =>
      bake(scene, `combo-${i + 1}`, COMBO_TITLE.width * u, COMBO_TITLE.height * u, (c) => drawComboTitle(c, u, i + 1, text)));
    bake(scene, 'rays', 12 * u, 12 * u, (c) => drawRays(c, 12 * u));
    const font: GlyphFont = { key: 'big-', css: '400 $px "Tilt Neon"', size: 1.7 * u, color: '#ffffff', glow: 0.3 * u };
    bakeGlyphs(scene, font);

    const x = play.x + play.width / 2, y = play.y + 6 * u;
    this.rays = scene.add.image(x, y, 'rays').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < ECHOES; i++) this.echoes.push(scene.add.image(x, y, 'combo-1').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    this.title = scene.add.image(x, y, 'combo-1').setVisible(false);
    this.bonus = new Glyphs(scene, font, 9);
  }

  reset(): void {
    this.t = this.steps = 0;
    this.bonusT = BONUS_STEPS;
  }
  get titleOn(): boolean { return this.t < this.steps; }
  combo(tier: number): void {
    this.tier = tier;
    this.t = 0;
    this.steps = 60 + tier * 12;
    this.bonusT = BONUS_STEPS;
    this.title.setTexture(`combo-${tier}`);
    for (const e of this.echoes) e.setTexture(`combo-${tier}`);
    this.rays.setTint(TIER_COLORS[tier - 1]!);
  }
  /** The points of a finished combo take the place of its title. */
  points(points: number, tier: number): void {
    this.steps = 0;
    this.bonusT = 0;
    this.bonus.set(`+${points}`);
    this.bonus.tint(TIER_COLORS[tier - 1]!);
  }
  /** Once per simulation step. */
  step(): void {
    if (this.t < this.steps) this.t++;
    if (this.bonusT < BONUS_STEPS) this.bonusT++;
  }

  draw(): void {
    this.drawCombo();
    const { play, unit } = this.layout;
    if (this.bonusT >= BONUS_STEPS) { this.bonus.hide(); return; }
    const k = this.bonusT / BONUS_STEPS, pop = this.calm ? 1 : 1 + 0.5 * Math.max(0, 1 - k * 6);
    this.bonus.place(play.x + play.width / 2, play.y + (6 - (this.calm ? 0 : k * 1.2)) * unit, pop, Math.min(1, (1 - k) * 3));
  }

  private drawCombo(): void {
    const { t, steps, tier, calm } = this, on = t < steps;
    this.title.setVisible(on);
    this.rays.setVisible(on && tier >= 3);
    for (let i = 0; i < ECHOES; i++) this.echoes[i]!.setVisible(false);
    if (!on) return;
    const fade = Math.min(1, (steps - t) / 18), arrive = Math.min(1, t / 9);
    // The letters slam in from the front, harder with every threshold.
    const slam = calm ? 1 : 1 + (1 - arrive) * (1 - arrive) * (0.5 + tier * 0.35);
    // After the entrance they step back, so the edges to land on are again the brightest.
    const calmDown = 1 - 0.45 * Math.min(1, Math.max(0, (t - 26) / 14));
    const beat = !calm && tier >= 5 ? 1 + 0.05 * Math.sin(t * 0.32) : 1;
    const shiver = !calm && tier >= 4 && t < 34 ? (1 - t / 34) * (tier - 3) * 0.022 : 0;
    this.title.setScale(slam * beat).setRotation(Math.sin(t * 1.7) * shiver).setAlpha(arrive * fade * calmDown);
    if (tier >= 3) this.rays.setRotation(calm ? 0 : t * 0.012).setScale(0.75 + tier * 0.12).setAlpha(arrive * fade * calmDown * (0.1 + tier * 0.06));
    if (calm) return;
    for (let i = 0; i < Math.min(ECHOES, tier - 1); i++) {
      const age = (t - 9 - i * 7) / 26;
      if (age > 0 && age < 1) this.echoes[i]!.setVisible(true).setScale(1 + age * 0.8).setAlpha((1 - age) * 0.4);
    }
  }
}
