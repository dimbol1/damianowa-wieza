import { ZONES } from '../core/config';
import type { Texts } from '../locales/pl';
import { drawBoost, drawHazard, drawKind } from './art/guideArt';
import type { Ctx } from './art/paint';
import { el } from './dom';
import { boostFrom, boostWords, hazardWords, kindWords, notesOf, type Words } from './zoneGuide';

/** Screen points. */
const ICON = 54, SMALL = 30;

/** What lies on the way in every zone that was seen: boosts, hazards and new platforms. Opened from the start screen and from the pause. */
export class GuidePanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  private readonly title: HTMLElement;
  private readonly list: HTMLElement;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil sheet guide-panel', root);
    this.title = el('h2', '', this.veil);
    this.list = el('div', 'scroll', this.veil);
    this.back = el('button', '', this.veil);
    this.back.addEventListener('click', () => { this.veil.hidden = true; this.list.replaceChildren(); });
    this.veil.hidden = true;
  }

  /** `highest`: the last zone that is no secret. `now`: where the climber is, null outside a climb. */
  open(highest: number, now: number | null, t: Texts): void {
    const { list } = this;
    this.title.textContent = t.guide;
    this.back.textContent = t.back;
    this.veil.hidden = false;
    list.replaceChildren();
    el('p', 'hint', list).textContent = t.guideHint;
    const cards = ZONES.map((from, zone) => {
      const card = el('div', zone === now ? 'card zone now' : 'card zone', list), head = el('div', 'card-row', card), seen = zone <= highest;
      el('strong', '', head).textContent = seen ? t.zones[zone]! : '???';
      el('small', '', head).textContent = seen ? (zone ? t.fromFloor.replace('$', String(from)) : t.fromStart) : '';
      if (!seen) { card.classList.add('secret'); el('p', '', card).textContent = t.zoneHidden.replace('$', String(from)); return card; }
      if (zone === now) el('b', 'here', card).textContent = t.youAreHere;
      this.fill(card, zone, t);
      return card;
    });
    list.scrollTop = now === null ? 0 : cards[now]!.offsetTop - list.offsetTop;
  }

  private fill(card: HTMLElement, zone: number, t: Texts): void {
    const n = notesOf(zone), from = boostFrom(zone);
    el('p', '', card).textContent = t.zoneLayout[zone]!;
    if (n.boost) this.note(card, 'boost', `${t.boostWord}${from ? `, ${t.fromFloor.replace('$', String(from))}` : ''}`, boostWords(n.boost, t), (c, px) => drawBoost(c, px, n.boost));
    if (n.hazard) this.note(card, 'hazard', t.hazardWord, hazardWords(n.hazard, t), (c, px) => drawHazard(c, px, n.hazard, zone));
    for (const kind of n.kinds) this.note(card, 'kind', t.platformWord, kindWords(kind, t), (c, px) => drawKind(c, px, kind, zone));
    if (!n.lentBoosts.length) return;
    // They are explained in the zones they come from.
    el('p', '', card).textContent = n.lentHazards.length ? t.lentBoth : t.lentBoosts;
    const row = el('div', 'lent', card);
    for (const b of n.lentBoosts) this.small(row, boostWords(b, t).name, (c, px) => drawBoost(c, px, b));
    for (const h of n.lentHazards) this.small(row, hazardWords(h, t).name, (c, px) => drawHazard(c, px, h, zone));
  }
  private note(card: HTMLElement, cls: string, what: string, { name, text }: Words, draw: (c: Ctx, px: number) => void): void {
    const row = el('div', `note ${cls}`, card);
    this.picture(row, ICON, draw);
    const words = el('div', '', row);
    el('small', '', words).textContent = what;
    el('b', '', words).textContent = name;
    el('p', '', words).textContent = text;
  }
  private small(row: HTMLElement, name: string, draw: (c: Ctx, px: number) => void): void {
    const box = el('span', '', row);
    this.picture(box, SMALL, draw);
    box.append(name);
  }
  private picture(parent: HTMLElement, size: number, draw: (c: Ctx, px: number) => void): void {
    const canvas = el('canvas', '', parent), px = Math.round(size * Math.min(3, window.devicePixelRatio || 1)), c = canvas.getContext('2d');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = canvas.height = px;
    canvas.style.width = canvas.style.height = `${size}px`;
    if (c) draw(c, px);
  }
}
