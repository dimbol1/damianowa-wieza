import { ZONES } from '../core/config';
import { PERK_LEVELS, PERKS } from '../core/perks';
import type { Texts } from '../locales/pl';
import { SKINS, TRAILS } from '../meta/looks';
import { bestOf, type SaveData } from '../meta/save';
import { canBuy, perkCount, sparks, termsOf, type Item } from '../meta/shop';
import { drawHero, drawTrail, RUN_POSE } from './art/heroPicture';
import { count, el } from './dom';

const TABS = ['perk', 'skin', 'trail'] as const;
type Tab = (typeof TABS)[number];
/** Screen points. */
const PICTURE = { width: 132, height: 96 } as const;

/** Abilities, skins and trails. It only shows the save and says what was pressed. */
export class ShopPanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  onBuy: (item: Item) => void = () => undefined;
  onWear: (item: Item) => void = () => undefined;
  onBoost: () => void = () => undefined;
  private readonly title: HTMLElement;
  private readonly purse: HTMLElement;
  private readonly tabs = {} as Record<Tab, HTMLButtonElement>;
  private readonly list: HTMLElement;
  private tab: Tab = 'perk';
  private save!: SaveData;
  private texts!: Texts;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil sheet', root);
    const head = el('div', 'sheet-head', this.veil);
    this.title = el('h2', '', head);
    this.purse = el('b', 'purse', head);
    const row = el('div', 'tabs', this.veil);
    row.setAttribute('role', 'tablist');
    for (const tab of TABS) {
      const b = (this.tabs[tab] = el('button', '', row));
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => { this.tab = tab; this.fill(this.save, this.texts); this.list.scrollTop = 0; });
    }
    this.list = el('div', 'scroll', this.veil);
    this.back = el('button', '', this.veil);
    this.back.addEventListener('click', () => { this.veil.hidden = true; });
    this.veil.hidden = true;
  }

  open(save: SaveData, t: Texts): void { this.veil.hidden = false; this.fill(save, t); this.list.scrollTop = 0; }

  fill(save: SaveData, t: Texts): void {
    this.save = save;
    this.texts = t;
    this.title.textContent = t.shop;
    this.back.textContent = t.back;
    this.purse.textContent = `✦ ${count(sparks(save))}`;
    for (const tab of TABS) {
      this.tabs[tab].textContent = t.tabs[tab];
      this.tabs[tab].setAttribute('aria-selected', String(tab === this.tab));
    }
    this.list.replaceChildren();
    if (this.tab === 'perk') this.fillPerks();
    else this.fillLooks(this.tab);
  }

  private fillPerks(): void {
    const { save, texts: t, list } = this;
    if (perkCount(save)) {
      const b = el('button', 'switch', list);
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', String(save.boost));
      b.textContent = save.boost ? t.boostOn : t.boostOff;
      b.addEventListener('click', () => this.onBoost());
    }
    el('p', 'hint', list).textContent = `${t.boostHint} ${t.totalPoints}: ${count(save.total)}.`;
    const best = bestOf(save);
    for (const id of PERKS) {
      const level = save.perks[id] ?? 0, item: Item = { kind: 'perk', id }, terms = termsOf(save, item);
      const card = el('div', 'card', list), top = el('div', 'card-row', card);
      el('strong', '', top).textContent = t.perkNames[id];
      const pips = el('span', 'pips', top);
      pips.setAttribute('aria-label', t.level.replace('$', String(level)));
      for (let i = 0; i < PERK_LEVELS; i++) el('i', i < level ? 'on' : '', pips);
      if (level) el('p', 'mine', card).textContent = `✓ ${t.perkText[id][level - 1]!}`;
      if (!terms) { el('small', '', card).textContent = t.maxLevel; continue; }
      const next = el('div', 'card-row', card), what = el('div', '', next);
      el('p', '', what).textContent = level ? `${t.level.replace('$', String(level + 1))}: ${t.perkText[id][level]!}` : t.perkText[id][level]!;
      const needs: [boolean, string][] = [
        [best.floor >= ZONES[terms.zone]!, t.needZone.replace('$', t.zones[terms.zone]!)],
        [save.total >= terms.points, t.needPoints.replace('$', count(terms.points))],
      ];
      for (const [met, text] of needs) el('small', met ? 'met' : 'unmet', what).textContent = `${met ? '✓' : '✗'} ${text}`;
      this.buyButton(next, item, terms.price);
    }
  }

  private fillLooks(kind: 'skin' | 'trail'): void {
    const { save, texts: t } = this, grid = el('div', 'looks', this.list);
    const add = (item: Item, name: string, worn: boolean): void => {
      const card = el('div', worn ? 'card look worn' : 'card look', grid);
      this.picture(card, item);
      el('strong', '', card).textContent = name;
      const terms = termsOf(save, item);
      if (terms) { this.buyButton(card, item, terms.price); return; }
      const b = el('button', '', card);
      b.textContent = worn ? `✓ ${t.worn}` : t.wear;
      b.disabled = worn;
      b.addEventListener('click', () => this.onWear(item));
    };
    if (kind === 'skin') for (const id of SKINS) add({ kind, id }, t.skins[id], save.skin === id);
    else for (const id of TRAILS) add({ kind, id }, t.trails[id], save.trail === id);
  }

  private buyButton(parent: HTMLElement, item: Item, price: number): void {
    const b = el('button', 'buy', parent);
    b.textContent = `${this.texts.buy} ${count(price)} ✦`;
    b.disabled = canBuy(this.save, item) !== 'ok';
    b.addEventListener('click', () => this.onBuy(item));
  }

  /** The climber close up, and small in the corner: as he is seen during a climb. */
  private picture(parent: HTMLElement, item: Item): void {
    const canvas = el('canvas', '', parent), dpr = Math.min(3, window.devicePixelRatio || 1), { width: w, height: h } = PICTURE;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const c = canvas.getContext('2d');
    if (!c) return;
    const at = (x: number, y: number, draw: () => void): void => { c.save(); c.translate(x * dpr, y * dpr); draw(); c.restore(); };
    if (item.kind === 'skin') {
      at(52, 57, () => drawHero(c, 44 * dpr, RUN_POSE, item.id));
      at(110, 65, () => drawHero(c, 27 * dpr, RUN_POSE, item.id));
    } else if (item.kind === 'trail') {
      at(91, 38, () => drawTrail(c, 34 * dpr, item.id, 2.5));
      at(100, 54, () => drawHero(c, 34 * dpr, RUN_POSE, this.save.skin));
    }
  }
}
