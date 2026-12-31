import { MOVE, ZONES } from '../core/config';
import { PERK_LEVELS, PERKS } from '../core/perks';
import type { Texts } from '../locales/pl';
import { HEROES, TALENTS, type HeroId } from '../core/powers';
import { heroOfLook, isHero, isOutfit, OUTFITS, SKINS, TRAILS, type Look } from '../meta/looks';
import { bestOf, type SaveData } from '../meta/save';
import { canBuy, isMastered, levelsOf, lookOf, ownedHeroes, sparks, termsOf, wornHero, type Item, type Terms } from '../meta/shop';
import { drawDressed, drawHero, drawTrail, RUN_POSE } from './art/heroPicture';
import { arrowTabs } from './dialogs';
import { count, el } from './dom';

const TABS = ['hero', 'perk', 'skin', 'trail'] as const;
type Tab = (typeof TABS)[number];
/** Screen points. */
const PICTURE = { skin: { width: 156, height: 146 }, trail: { width: 132, height: 96 }, hero: { width: 150, height: 170 } } as const;

/** Where the middle of a character lies in the picture of his skin, and how big he is: hats and wings need room. */
const FRAMING: Readonly<Record<HeroId, readonly [x: number, y: number, size: number]>> = { paper: [88, 80, 39], golem: [80, 86, 39], owl: [80, 80, 37], dragon: [98, 84, 30] };

/** The basic character is called like the clothes everybody starts in. */
export const heroName = (hero: HeroId | null | undefined, t: Texts): string => (hero ? t.heroes[hero] : t.skins[SKINS[0]]);
/** What he brings along, compared with the basic one: run-up on a platform, height of a jump at full speed, seconds of the combo bar. */
export function talentText(hero: HeroId, t: Texts): string {
  const { jump, run, combo } = TALENTS[hero], full = MOVE.jumpBase + MOVE.maxSpeed * MOVE.jumpPerSpeed;
  return t.talentText.replace('#', String(Math.round((run / MOVE.acceleration) * 100))).replace('@', String(Math.round(((full + jump) ** 2 / full ** 2 - 1) * 100))).replace('$', count(combo));
}
const lookName = (look: Look, t: Texts): string => (isOutfit(look) ? t.outfits[look] : isHero(look) ? t.heroes[look] : t.skins[look]);
export const itemName = (item: Item, t: Texts): string => (item.kind === 'perk' ? t.forHero.replace('$', t.perkNames[item.id]).replace('#', heroName(item.hero, t)) 
  : item.kind === 'master' ? t.forHero.replace('$', t.masterNames[item.id]).replace('#', heroName(isHero(item.id) ? item.id : null, t))
  : item.kind === 'trail' ? t.trails[item.id]
  : item.kind === 'skin' && isHero(item.id) ? t.heroes[item.id]
  // A skin always says whose it is.
  : t.forHero.replace('$', lookName(item.id, t)).replace('#', heroName(heroOfLook(item.id), t)));

/** Abilities, skins and trails. It only shows the save and says what was pressed. */
export class ShopPanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  onBuy: (item: Item) => void = () => undefined;
  onWear: (item: Item) => void = () => undefined;
  private readonly title: HTMLElement;
  private readonly purse: HTMLElement;
  private readonly tabs = {} as Record<Tab, HTMLButtonElement>;
  /** What buying something has brought besides. */
  private readonly news: HTMLElement;
  private readonly list: HTMLElement;
  private tab: Tab = 'hero';
  /** Whose abilities and skins are shown, and who was worn then: whoever is put on is shown next. */
  private who: HeroId | null = null;
  private worn: HeroId | null = null;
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
      b.addEventListener('click', () => { this.tab = tab; this.tell(''); this.fill(this.save, this.texts); this.list.scrollTop = 0; });
    }
    arrowTabs(row);
    this.news = el('p', 'message', this.veil);
    this.news.setAttribute('role', 'status');
    this.tell('');
    this.list = el('div', 'scroll', this.veil);
    this.list.setAttribute('role', 'tabpanel');
    this.back = el('button', '', this.veil);
    this.back.addEventListener('click', () => { this.veil.hidden = true; });
    this.veil.hidden = true;
  }

  tell(text: string): void { this.news.textContent = text; this.news.style.display = text ? '' : 'none'; }

  open(save: SaveData, t: Texts): void { this.veil.hidden = false; this.tell(''); this.who = wornHero(save); this.fill(save, t); this.list.scrollTop = 0; }

  fill(save: SaveData, t: Texts): void {
    // The list is made anew. Whoever uses a keyboard stays on the same button.
    const active = this.list.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    const worn = wornHero(save);
    if (worn !== this.worn) this.who = this.worn = worn;
    if (this.who && !save.skins.includes(this.who)) this.who = worn;
    this.save = save;
    this.texts = t;
    this.title.textContent = t.shop;
    this.back.textContent = t.back;
    this.purse.textContent = `✦ ${count(sparks(save))}`;
    for (const tab of TABS) {
      this.tabs[tab].textContent = t.tabs[tab];
      this.tabs[tab].setAttribute('aria-selected', String(tab === this.tab));
      this.tabs[tab].tabIndex = tab === this.tab ? 0 : -1;
    }
    this.list.replaceChildren();
    if (this.tab === 'perk') this.fillPerks();
    else if (this.tab === 'hero') this.fillHeroes();
    else {
      if (this.tab === 'trail') el('p', 'hint', this.list).textContent = `${t.totalPoints}: ${count(save.total)}.`;
      this.fillLooks(this.tab);
    }
    if (active) (this.list.querySelector<HTMLElement>(`[data-key='${active}']:enabled`) ?? this.title).focus({ preventScroll: true });
  }

  /** One wide card for every character: the picture, what he can do, what he costs. */
  private fillHeroes(): void {
    const { save, texts: t, list } = this;
    el('p', 'hint', list).textContent = `${t.heroHint} ${t.totalPoints}: ${count(save.total)}.`;
    for (const id of [null, ...HEROES]) {
      // The basic character is shown in the clothes that are worn, and chosen in those everybody has.
      const mine = wornHero(save), worn = mine === id, item: Item = { kind: 'skin', id: id ?? save.clothes }, name = heroName(id, t), terms = termsOf(save, item);
      const card = el('div', worn ? 'card hero worn' : 'card hero', list), top = el('div', 'hero-top', card), side = el('div', '', top);
      this.picture(top, item);
      el('strong', '', side).textContent = name;
      if (!id) el('p', '', side).textContent = t.basicHero;
      const powers = el('ul', 'powers', side);
      if (id) { const li = el('li', '', powers); el('b', '', li).textContent = t.talent; li.append(`: ${talentText(id, t)}`); }
      if (id) for (const [power, text] of t.powers[id]) { const li = el('li', '', powers); el('b', '', li).textContent = power!; li.append(`: ${text}`); }
      if (isMastered(save, id)) { const li = el('li', '', powers); el('b', '', li).textContent = `★ ${t.masterNames[id ?? SKINS[0]]}`; li.append(`: ${t.masterText[id ?? SKINS[0]]}`); }
      if (terms) { const row = el('div', 'card-row', card); this.needs(el('div', '', row), terms); this.buyButton(row, item, terms.price); continue; }
      const b = el('button', '', card);
      b.dataset.key = item.id;
      b.textContent = worn ? `✓ ${t.chosen}` : t.choose;
      b.setAttribute('aria-label', `${b.textContent}: ${name}`);
      b.disabled = worn;
      b.addEventListener('click', () => this.onWear(item));
    }
  }

  private fillPerks(): void {
    const { save, texts: t, list } = this;
    this.whoFor(t.perkFor, t.perkEach);
    el('p', 'hint', list).textContent = `${this.who ? `${t.perkCheaper} ` : ''}${t.perkHint} ${t.totalPoints}: ${count(save.total)}.`;
    this.masterCard();
    for (const id of PERKS) {
      const level = levelsOf(save, this.who)[id] ?? 0, item: Item = { kind: 'perk', id, ...(this.who ? { hero: this.who } : {}) }, terms = termsOf(save, item);
      const card = el('div', 'card', list), top = el('div', 'card-row', card);
      el('strong', '', top).textContent = t.perkNames[id];
      const pips = el('span', 'pips', top);
      pips.setAttribute('aria-label', t.level.replace('$', String(level)));
      for (let i = 0; i < PERK_LEVELS; i++) el('i', i < level ? 'on' : '', pips);
      if (level) el('p', 'mine', card).textContent = `✓ ${t.perkText[id][level - 1]!}`;
      if (!terms) { el('small', '', card).textContent = t.maxLevel; continue; }
      const next = el('div', 'card-row', card), what = el('div', '', next);
      el('p', '', what).textContent = level ? `${t.level.replace('$', String(level + 1))}: ${t.perkText[id][level]!}` : t.perkText[id][level]!;
      this.needs(what, terms);
      this.buyButton(next, item, terms.price);
    }
  }
  /** The one step that makes the power of the character itself stronger. */
  private masterCard(): void {
    const { save, texts: t } = this, id = this.who ?? SKINS[0], item: Item = { kind: 'master', id }, terms = termsOf(save, item);
    const card = el('div', 'card master', this.list), top = el('div', 'card-row', card);
    el('strong', '', top).textContent = `★ ${t.masterNames[id]}`;
    el('small', '', top).textContent = t.mastery;
    if (!terms) { el('p', 'mine', card).textContent = `✓ ${t.masterText[id]}`; el('small', '', card).textContent = t.mastered; return; }
    const next = el('div', 'card-row', card), what = el('div', '', next);
    el('p', '', what).textContent = t.masterText[id];
    this.needs(what, terms);
    this.buyButton(next, item, terms.price);
  }
  /** Whose abilities or skins these are: one button for everybody who is owned. */
  private whoFor(title: string, each: string): void {
    const { save, texts: t } = this, box = el('div', 'who', this.list), row = el('div', '', box);
    el('strong', '', box).textContent = `${title}: ${heroName(this.who, t)}`;
    el('p', 'hint', box).textContent = each;
    box.append(row);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', title);
    const all = [null, ...ownedHeroes(save)];
    row.hidden = all.length < 2;
    for (const hero of all) {
      const b = el('button', '', row);
      b.dataset.key = `who-${hero ?? SKINS[0]}`;
      b.textContent = heroName(hero, t);
      b.setAttribute('aria-pressed', String(hero === this.who));
      b.addEventListener('click', () => { this.who = hero; this.fill(this.save, this.texts); });
    }
  }
  /** What else than sparks it takes, and whether it is there. */
  private needs(parent: HTMLElement, terms: Terms): void {
    const { save, texts: t } = this;
    if (terms.zone) this.need(parent, bestOf(save).floor >= ZONES[terms.zone]!, t.needZone.replace('$', t.zones[terms.zone]!));
    if (terms.combo) this.need(parent, bestOf(save).combo >= terms.combo, t.needCombo.replace('$', String(terms.combo)));
    if (terms.points) this.need(parent, save.total >= terms.points, t.needPoints.replace('$', count(terms.points)));
  }
  private need(parent: HTMLElement, met: boolean, text: string): void {
    el('small', met ? 'met' : 'unmet', parent).textContent = `${met ? '✓' : '✗'} ${text}`;
  }

  private fillLooks(kind: 'skin' | 'trail'): void {
    if (kind === 'skin') this.whoFor(this.texts.skinFor, this.texts.skinEach);
    const { save, texts: t } = this, grid = el('div', 'looks', this.list);
    const add = (item: Item, name: string, worn: boolean): void => {
      const card = el('div', worn ? 'card look worn' : 'card look', grid);
      this.picture(card, item);
      el('strong', '', card).textContent = name;
      const terms = termsOf(save, item);
      if (terms) { this.needs(card, terms); this.buyButton(card, item, terms.price); return; }
      const b = el('button', '', card);
      b.textContent = worn ? `✓ ${t.worn}` : t.wear;
      b.setAttribute('aria-label', `${b.textContent}: ${name}`);
      b.disabled = worn;
      b.dataset.key = item.id;
      b.addEventListener('click', () => this.onWear(item));
    };
    if (kind === 'trail') for (const id of TRAILS) add({ kind, id }, t.trails[id], save.trail === id);
    else if (!this.who) for (const id of SKINS) { if (!isHero(id)) add({ kind, id }, t.skins[id], save.skin === id); }
    else for (const id of [this.who, ...OUTFITS[this.who]]) add({ kind: 'outfit', id }, lookName(id, t), lookOf(save) === id);
  }

  private buyButton(parent: HTMLElement, item: Item, price: number): void {
    const b = el('button', 'buy', parent);
    b.textContent = `${this.texts.buy} ${count(price)} ✦`;
    b.dataset.key = item.kind === 'master' ? 'master' : item.id;
    const { texts: t } = this, name = itemName(item, t);
    b.setAttribute('aria-label', `${t.buy}: ${name}, ${t.sparks}: ${count(price)}`);
    b.disabled = canBuy(this.save, item) !== 'ok';
    b.addEventListener('click', () => this.onBuy(item));
  }

  /** The climber with all his lights, or the trail behind him. */
  private picture(parent: HTMLElement, item: Item): void {
    const canvas = el('canvas', '', parent);
    canvas.setAttribute('aria-hidden', 'true');
    const dpr = Math.min(3, window.devicePixelRatio || 1), hero = item.kind === 'skin' && isHero(item.id) ? item.id : null, { width: w, height: h } = PICTURE[item.kind === 'trail' ? 'trail' : hero ? 'hero' : 'skin'];
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const c = canvas.getContext('2d');
    if (!c) return;
    const at = (x: number, y: number, draw: () => void): void => { c.save(); c.translate(x * dpr, y * dpr); draw(); c.restore(); };
    // A character is shown in what he wears when he is chosen.
    if (hero) at(86, 96, () => drawDressed(c, 40 * dpr, this.save.dressed[hero] ?? hero));
    else if (item.kind === 'outfit') { const [x, y, size] = FRAMING[heroOfLook(item.id)!]; at(x, y, () => drawDressed(c, size * dpr, item.id)); }
    else if (item.kind === 'skin') {
      at(86, 82, () => drawDressed(c, 40 * dpr, item.id));
    } else if (item.kind === 'trail') {
      at(91, 38, () => drawTrail(c, 34 * dpr, item.id, 2.5));
      at(100, 54, () => drawHero(c, 34 * dpr, RUN_POSE, lookOf(this.save)));
    }
    if (item.kind === 'trail') return;
    // Rays reach further than the picture, so they fade at its edges instead of being cut.
    c.globalCompositeOperation = 'destination-in';
    for (const [x, y] of [[canvas.width, 0], [0, canvas.height]] as const) {
      const g = c.createLinearGradient(0, 0, x, y), edge = (12 * dpr) / (x + y);
      for (const [stop, alpha] of [[0, 0], [edge, 1], [1 - edge, 1], [1, 0]] as const) g.addColorStop(stop, `rgba(0,0,0,${alpha})`);
      c.fillStyle = g;
      c.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
}
