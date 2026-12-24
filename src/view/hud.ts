import { COMBO_TICKS } from '../core/combo';
import { COMBO, POINTS_PER_FLOOR } from '../core/config';
import type { PlayerState } from '../core/simulation';
import type { Texts } from '../locales/pl';
import { el } from './dom';

/** Score, floor and the combo bar. Touches the page only when something has changed. */
export class Hud {
  private readonly score: HTMLElement;
  private readonly floor: HTMLElement;
  private readonly combo: HTMLElement;
  private readonly comboText: HTMLElement;
  private readonly worth: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly bonus: HTMLElement;
  private readonly tier: HTMLElement;
  private shownScore = -1;
  private shownFloor = -1;
  private shownCombo = -1;
  private texts!: Texts;

  constructor(root: HTMLElement) {
    const numbers = el('div', 'numbers', root);
    this.score = el('div', 'score', numbers);
    this.floor = el('div', 'floor', numbers);
    this.bonus = el('div', 'bonus', numbers);
    this.combo = el('div', 'combo', root);
    this.comboText = el('div', '', this.combo);
    this.fill = el('i', '', el('div', 'bar', this.combo));
    this.worth = el('div', 'worth', this.combo);
    this.tier = el('div', 'tier', root);
    this.reset();
  }
  setTexts(t: Texts): void {
    this.texts = t;
    this.shownFloor = this.shownCombo = -1;
  }
  reset(): void {
    this.shownScore = this.shownFloor = this.shownCombo = -1;
    this.combo.hidden = true;
    this.tier.className = 'tier';
    this.bonus.className = 'bonus';
  }

  draw(p: PlayerState, tier: number): void {
    const score = p.topFloor * POINTS_PER_FLOOR + p.bonus;
    if (score !== this.shownScore) this.score.textContent = String((this.shownScore = score));
    if (p.topFloor !== this.shownFloor) this.floor.textContent = `${this.texts.floor} ${(this.shownFloor = p.topFloor)}`;
    if (p.comboFloors !== this.shownCombo) {
      this.shownCombo = p.comboFloors;
      this.combo.hidden = p.comboFloors === 0;
      this.combo.dataset.tier = String(tier);
      this.comboText.textContent = `${this.texts.combo} ${p.comboFloors}`;
      // What the combo is worth when it ends: a reason to keep it alive.
      this.worth.textContent = p.comboJumps >= COMBO.minJumps ? `+${p.comboFloors * p.comboFloors}` : '';
      if (p.comboFloors > 0) this.comboText.className = this.comboText.className === 'pop-a' ? 'pop-b' : 'pop-a';
    }
    if (p.comboFloors > 0) this.fill.style.transform = `scaleX(${(p.comboTicks / COMBO_TICKS).toFixed(3)})`;
  }
  /** A small bonus shows next to the score, one from a real combo across the screen. */
  showBonus(points: number, tier: number): void {
    if (tier === 0) { this.flash(this.bonus, 'bonus', `+${points}`); return; }
    this.tier.dataset.tier = String(tier);
    this.flash(this.tier, 'tier', `+${points}`);
  }
  showTier(tier: number): void {
    this.tier.dataset.tier = String(tier);
    this.flash(this.tier, 'tier', this.texts.tiers[tier - 1] ?? '');
  }

  /** Two copies of one animation: switching between them restarts it without forcing a layout. */
  private flash(node: HTMLElement, cls: string, text: string): void {
    node.textContent = text;
    node.className = `${cls} ${node.classList.contains('show-a') ? 'show-b' : 'show-a'}`;
  }
}
