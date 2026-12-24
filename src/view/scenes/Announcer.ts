import Phaser from 'phaser';
import { ZONES } from '../../core/config';
import type { Texts } from '../../locales/pl';
import { bake } from '../art/bake';
import { COMBO_TITLE, drawComboTitle, drawRays, drawZonePlate, ZONE_PLATE } from '../art/titleArt';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import { bakeGlyphs, Glyphs, type GlyphFont } from './Glyphs';

const ECHOES = 4;
const ZONE_STEPS = 170;
const BONUS_STEPS = 75;
const COLD = 0x7fe9ff;

/**
 * Two kinds of news that must never be mistaken for each other.
 * Combo: huge warm letters in the middle, behind the platforms. Zone: a cold, see-through plate sliding in from the side, low.
 */
export class Announcer {
  private readonly title: Phaser.GameObjects.Image;
  private readonly echoes: Phaser.GameObjects.Image[] = [];
  private readonly rays: Phaser.GameObjects.Image;
  private readonly bonus: Glyphs;
  private plate!: Phaser.GameObjects.Image;
  private readonly sweep: Phaser.GameObjects.Rectangle;
  private tier = 0;
  private t = 0;
  private steps = 0;
  private zoneT = ZONE_STEPS;
  private bonusT = BONUS_STEPS;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, texts: Texts, private readonly calm: boolean) {
    const { unit: u, tower, play } = layout;
    texts.tiers.forEach((text, i) =>
      bake(scene, `combo-${i + 1}`, COMBO_TITLE.width * u, COMBO_TITLE.height * u, (c) => drawComboTitle(c, u, i + 1, text)));
    for (let i = 1; i < ZONES.length; i++)
      bake(scene, `zone-${i}`, ZONE_PLATE.width * u, ZONE_PLATE.height * u, (c) => drawZonePlate(c, u, `${texts.zone} ${i + 1}`, texts.zones[i]!));
    bake(scene, 'rays', 12 * u, 12 * u, (c) => drawRays(c, 12 * u));
    const font: GlyphFont = { key: 'big-', css: '400 $px "Tilt Neon"', size: 1.7 * u, color: '#ffffff', glow: 0.3 * u };
    bakeGlyphs(scene, font);

    const x = play.x + play.width / 2, y = play.y + 6 * u;
    this.rays = scene.add.image(x, y, 'rays').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < ECHOES; i++) this.echoes.push(scene.add.image(x, y, 'combo-1').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    this.title = scene.add.image(x, y, 'combo-1').setVisible(false);
    this.bonus = new Glyphs(scene, font, 9);
    this.sweep = scene.add.rectangle(tower.x, 0, tower.width, 0.12 * u, COLD).setOrigin(0, 0.5).setVisible(false);
  }
  /** Call after the platforms: the name of a zone stays readable, and they show through it. */
  buildFront(scene: Phaser.Scene): void {
    const { play, unit } = this.layout;
    this.plate = scene.add.image(0, play.y + play.height - 5 * unit, 'zone-1').setOrigin(0, 0.5).setVisible(false);
  }

  reset(): void {
    this.t = this.steps = 0;
    this.zoneT = ZONE_STEPS;
    this.bonusT = BONUS_STEPS;
  }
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
  zone(index: number): void {
    this.zoneT = 0;
    this.plate.setTexture(`zone-${index}`);
  }
  /** Once per simulation step. */
  step(): void {
    if (this.t < this.steps) this.t++;
    if (this.zoneT < ZONE_STEPS) this.zoneT++;
    if (this.bonusT < BONUS_STEPS) this.bonusT++;
  }

  draw(): void {
    this.drawCombo();
    this.drawZone();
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

  private drawZone(): void {
    const { play, unit: u, tower } = this.layout, t = this.zoneT, on = t < ZONE_STEPS;
    this.plate.setVisible(on);
    const passing = on && !this.calm && t < 48;
    this.sweep.setVisible(passing);
    if (!on) return;
    const come = Math.min(1, t / 16), go = Math.max(0, (t - ZONE_STEPS + 16) / 16);
    const slide = this.calm ? 0 : (1 - come) * (1 - come) + go * go;
    this.plate.setX(tower.x - slide * ZONE_PLATE.width * u * 1.1).setAlpha(this.calm ? Math.min(come, 1 - go) : 1);
    // The gate goes by: one line of cold light down the whole tower.
    if (passing) this.sweep.setY(play.y + (play.height * t) / 48).setAlpha(0.55 * (1 - t / 48));
  }
}
