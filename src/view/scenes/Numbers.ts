import Phaser from 'phaser';
import { comboTicks } from '../../core/perks';
import { COMBO, POINTS_PER_FLOOR } from '../../core/config';
import type { PlayerState } from '../../core/simulation';
import type { Texts } from '../../locales/pl';
import type { ViewSize } from '../app';
import type { Drawing } from '../art/atlas';
import { TIER_TEXT } from '../palette';
import { glyphDrawings, Glyphs, type GlyphFont } from './Glyphs';

type Image = Phaser.GameObjects.Image;

const fonts = (dpr: number): Record<'score' | 'text', GlyphFont> => ({
  score: { key: 'num-', css: '400 $px "Tilt Neon"', size: 34 * dpr, color: '#ffffff', glow: 0, shade: 5 * dpr },
  text: { key: 'txt-', css: '600 $px "Barlow SC"', size: 21 * dpr, color: '#ffffff', glow: 0, shade: 4 * dpr },
});
/** Screen points. */
const BAR = { width: 132, height: 8 } as const;
const POP_FRAMES = 13, BONUS_FRAMES = 78;
const INK = 0xf4ecff, AMBER = 0xffc46b;

const wide = new Map<string, number>();
function word(name: string, text: string, dpr: number): Drawing {
  const size = Math.round(21 * dpr), css = `600 ${size}px "Barlow SC", sans-serif`, probe = document.createElement('canvas').getContext('2d')!;
  probe.font = css;
  const width = Math.ceil(probe.measureText(text).width), pad = 6 * dpr;
  wide.set(name, width);
  return { name, width: width + 2 * pad, height: size * 1.3 + 2 * pad, draw: (c) => {
    c.font = css;
    c.textBaseline = 'middle';
    c.shadowColor = '#0b0a1f';
    c.shadowBlur = 4 * dpr;
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 2; i++) c.fillText(text, pad, size * 0.65 + pad);
  } };
}

/** For the atlas of solid things. */
export function numberDrawings(dpr: number, texts: Texts): Drawing[] {
  const f = fonts(dpr);
  return [...glyphDrawings(f.score), ...glyphDrawings(f.text), word('word-floor', texts.floor, dpr), word('word-combo', texts.combo, dpr),
    { name: 'white', width: 8, height: 8, inset: 2, draw: (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 8, 8); } }];
}

/**
 * Score, floor and the combo bar, drawn like everything else in the game. In the page they cost a new layout and a new layer
 * of the browser at every landing, on top of the picture.
 */
export class Numbers {
  private readonly score: Glyphs;
  private readonly floor: Glyphs;
  private readonly combo: Glyphs;
  private readonly worth: Glyphs;
  private readonly bonus: Glyphs;
  private readonly floorWord: Image;
  private readonly comboWord: Image;
  private readonly back: Image;
  private readonly fill: Image;
  private readonly dpr: number;
  private readonly left: number;
  private readonly top: number;
  private readonly middle: number;
  private shownScore = -1;
  private shownFloor = -1;
  private shownCombo = -1;
  private scoreLength = 1;
  private floorLength = 1;
  private comboLength = 1;
  private pop = 0;
  private bonusLeft = 0;
  private bonusLength = 1;

  constructor(scene: Phaser.Scene, view: ViewSize) {
    const dpr = (this.dpr = view.dpr), f = fonts(dpr);
    this.left = view.safe.left + 16 * dpr;
    this.top = view.safe.top + 8 * dpr;
    this.middle = view.width / 2;
    const image = (frame: string): Image => scene.add.image(0, 0, 'base', frame).setVisible(false);
    this.back = image('solid').setAlpha(0.85);
    this.fill = image('white').setOrigin(0, 0.5);
    this.floorWord = image('word-floor').setOrigin(0, 0.5).setTint(INK);
    this.comboWord = image('word-combo').setOrigin(0, 0.5);
    this.score = new Glyphs(scene, f.score, 9);
    this.floor = new Glyphs(scene, f.text, 5);
    this.combo = new Glyphs(scene, f.text, 5);
    this.worth = new Glyphs(scene, f.text, 9);
    this.bonus = new Glyphs(scene, f.text, 8);
    this.bonus.tint(AMBER);
    this.score.tint(INK);
    this.floor.tint(INK);
  }
  reset(): void {
    this.shownScore = this.shownFloor = this.shownCombo = -1;
    this.pop = this.bonusLeft = 0;
  }
  hide(): void {
    for (const g of [this.score, this.floor, this.combo, this.worth, this.bonus]) g.hide();
    for (const i of [this.back, this.fill, this.floorWord, this.comboWord]) i.setVisible(false);
  }
  showBonus(points: number): void {
    const text = `+${points}`;
    this.bonus.set(text);
    this.bonusLength = text.length;
    this.bonusLeft = BONUS_FRAMES;
  }

  draw(p: PlayerState, tier: number): void {
    const { dpr, left, top, middle } = this, pad = 6 * dpr;
    const score = p.topFloor * POINTS_PER_FLOOR + p.bonus;
    if (score !== this.shownScore) { const text = String((this.shownScore = score)); this.scoreLength = text.length; this.score.set(text); }
    if (p.topFloor !== this.shownFloor) { const text = String((this.shownFloor = p.topFloor)); this.floorLength = text.length; this.floor.set(text); }
    const from = (font: number, length: number, x: number, scale = 1): number => x + (length * font * 0.56 * scale) / 2;
    this.score.place(from(34 * dpr, this.scoreLength, left), top + 18 * dpr);
    const word = 0.81, afterFloor = left + (wide.get('word-floor')! + 6 * dpr) * word;
    this.floorWord.setVisible(true).setScale(word).setAlpha(0.88).setPosition(left - pad * word, top + 47 * dpr);
    this.floor.place(from(21 * dpr, this.floorLength, afterFloor, word), top + 47 * dpr, word, 0.88);

    if (this.bonusLeft > 0) {
      const k = 1 - --this.bonusLeft / BONUS_FRAMES;
      this.bonus.place(from(21 * dpr, this.bonusLength, left), top + 72 * dpr, 1, Math.min(1, k * 10, (1 - k) * 3));
    } else this.bonus.hide();

    const on = p.comboFloors > 0;
    if (p.comboFloors !== this.shownCombo) {
      this.shownCombo = p.comboFloors;
      this.pop = on ? POP_FRAMES : 0;
      const color = tier ? TIER_TEXT[tier - 1]! : INK, text = String(p.comboFloors);
      this.comboLength = text.length;
      this.combo.set(text);
      // What the combo is worth when it ends: a reason to keep it alive.
      this.worth.set(p.comboJumps >= COMBO.minJumps ? `+${p.comboFloors * p.comboFloors}` : '');
      for (const g of [this.combo, this.worth]) g.tint(color);
      this.comboWord.setTint(color);
      this.fill.setTint(color);
    }
    this.back.setVisible(on);
    this.fill.setVisible(on);
    this.comboWord.setVisible(on);
    if (!on) { this.combo.hide(); this.worth.hide(); return; }
    if (this.pop > 0) this.pop--;
    const size = 1 + 0.35 * (this.pop / POP_FRAMES) ** 2, y = top + 17 * dpr, step = 21 * dpr * 0.56;
    const whole = (wide.get('word-combo')! + 6 * dpr + this.comboLength * step) * size, start = middle - whole / 2;
    this.comboWord.setScale(size).setPosition(start - pad * size, y);
    this.combo.place(start + (wide.get('word-combo')! + 6 * dpr + (this.comboLength * step) / 2) * size, y, size);
    const w = BAR.width * dpr, h = BAR.height * dpr, barY = top + 38 * dpr;
    this.back.setPosition(middle, barY).setDisplaySize(w + 3 * dpr, h + 3 * dpr);
    this.fill.setPosition(middle - w / 2, barY).setDisplaySize(Math.max(1, (w * p.comboTicks) / comboTicks(p.perks)), h);
    this.worth.place(middle, top + 57 * dpr, 0.86);
  }
}
