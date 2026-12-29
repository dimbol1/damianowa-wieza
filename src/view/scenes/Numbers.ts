import Phaser from 'phaser';
import { comboTicks } from '../../core/perks';
import { Boost, boostTicks } from '../../core/events';
import { BOOST, COMBO, POINTS_PER_FLOOR } from '../../core/config';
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
/** The boost at work: its picture right of the bar, and under it a line that gets shorter, or a dot for every use. */
const ICON = { size: 34, off: 26, line: 30, name: 100 } as const;
const POP_FRAMES = 13, BONUS_FRAMES = 78, OVER_FRAMES = 100;
const INK = 0xf4ecff, AMBER = 0xffc46b, CORAL = 0xff8a9c;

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
  return [...glyphDrawings(f.score), ...glyphDrawings(f.text), word('word-floor', texts.floor, dpr), word('word-combo', texts.combo, dpr), word('word-over', texts.comboOver, dpr),
    ...texts.boosts.map((name, i) => word(`word-boost-${i + 1}`, name, dpr)),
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
  /** Stands where the combo was, when a fall has ended it. */
  private readonly overWord: Image;
  private overLeft = 0;
  private readonly back: Image;
  private readonly fill: Image;
  private readonly icon: Image;
  private readonly iconName: Image;
  private readonly iconBack: Image;
  private readonly uses: Image[] = [];
  /** The fall that can be undone: it waits under the boost at work. */
  private readonly undo: Image;
  private readonly undoName: Image;
  private undoNameLeft = 0;
  private shownBoost = 0;
  private nameLeft = 0;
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
    this.overWord = image('word-over').setTint(CORAL);
    this.icon = image('boost-1');
    this.iconName = image('word-boost-1').setTint(INK);
    this.undo = image('boost-8');
    this.undoName = image('word-boost-8').setTint(INK);
    this.iconBack = image('solid').setAlpha(0.85);
    for (let i = 0; i < BOOST.chargeJumps; i++) this.uses.push(image('white').setTint(AMBER));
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
    this.pop = this.bonusLeft = this.undoNameLeft = this.nameLeft = this.shownBoost = this.overLeft = 0;
  }
  hide(): void {
    for (const g of [this.score, this.floor, this.combo, this.worth, this.bonus]) g.hide();
    for (const i of [this.back, this.fill, this.floorWord, this.comboWord, this.overWord]) i.setVisible(false);
    this.undo.setVisible(false);
    this.undoName.setVisible(false);
    this.hideBoost();
  }
  private hideBoost(): void {
    for (const i of [this.icon, this.iconName, this.iconBack, ...this.uses]) i.setVisible(false);
  }
  /** Somebody has just taken it: its name is written for a moment. */
  showBoost(): void { this.shownBoost = 0; this.nameLeft = ICON.name; }
  showOver(): void { this.overLeft = OVER_FRAMES; }
  showUndo(): void { this.undoNameLeft = ICON.name; }
  private drawUndo(p: PlayerState): void {
    const { dpr } = this, x = this.middle + (BAR.width / 2 + ICON.off) * dpr, y = this.top + (p.boost ? 82 : 20) * dpr, size = ICON.size * dpr;
    if (this.undoNameLeft > 0) this.undoNameLeft--;
    this.undo.setVisible(p.undo > 0);
    this.undoName.setVisible(p.undo > 0 && this.undoNameLeft > 0);
    if (p.undo === 0) return;
    this.undo.setPosition(x, y).setDisplaySize(size, size);
    this.undoName.setPosition(x, y + 27 * dpr).setScale(0.8).setAlpha(Math.min(1, this.undoNameLeft / 15));
  }
  private drawBoost(p: PlayerState): void {
    if (!p.boost) {
      if (this.shownBoost) { this.shownBoost = 0; this.hideBoost(); }
      if (this.nameLeft > 0) this.nameLeft = 0;
      return;
    }
    const { dpr, uses } = this, x = this.middle + (BAR.width / 2 + ICON.off) * dpr, y = this.top + 20 * dpr, lineY = y + 21 * dpr, wide = ICON.line * dpr;
    if (p.boost !== this.shownBoost) {
      this.shownBoost = p.boost;
      this.icon.setFrame(`boost-${p.boost}`).setDisplaySize(ICON.size * dpr, ICON.size * dpr).setPosition(x, y).setVisible(true);
      this.iconName.setFrame(`word-boost-${p.boost}`).setPosition(x, y + 37 * dpr).setScale(0.8);
      this.iconBack.setPosition(x, lineY).setDisplaySize(wide + 3 * dpr, 7 * dpr).setVisible(true);
    }
    const charge = p.boost === Boost.Charge || p.boost === Boost.Nova, part = p.boostLeft / boostTicks(p.boost), step = wide / uses.length;
    for (let i = 0; i < uses.length; i++) {
      const u = uses[i]!.setVisible(charge ? i < p.boostLeft : i === 0);
      if (charge) u.setPosition(x + (i - (uses.length - 1) / 2) * step, lineY).setDisplaySize(step - 3 * dpr, 4 * dpr);
      else if (i === 0) u.setPosition(x - (wide * (1 - part)) / 2, lineY).setDisplaySize(Math.max(1, wide * part), 4 * dpr);
    }
    if (this.nameLeft > 0) this.nameLeft--;
    this.iconName.setVisible(this.nameLeft > 0).setAlpha(Math.min(1, this.nameLeft / 15));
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

    this.drawBoost(p);
    this.drawUndo(p);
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
    if (on) this.overLeft = 0;
    this.overWord.setVisible(this.overLeft > 0);
    if (this.overLeft > 0) this.overWord.setPosition(middle, top + 17 * dpr).setAlpha(Math.min(1, --this.overLeft / 25));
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
