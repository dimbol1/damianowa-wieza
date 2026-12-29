import { ZONES } from '../core/config';
import type { Texts } from '../locales/pl';
import { el } from './dom';
import { zoneSummary } from './zoneGuide';

/** Sideways way of a finger that turns the page, screen points. */
const SWIPE = 45;

/** The zones seen so far, one on the whole screen at a time. The picture behind it is drawn by the start scene. */
export class GalleryPanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  /** Called with every zone that should be shown: -1 for one still hidden. */
  onShow: (zone: number) => void = () => undefined;
  private readonly name: HTMLElement;
  private readonly from: HTMLElement;
  private readonly news: HTMLElement;
  private readonly cover: HTMLElement;
  private readonly coverText: HTMLElement;
  private readonly previous: HTMLButtonElement;
  private readonly next: HTMLButtonElement;
  private readonly dots: HTMLElement[];
  private zone = 0;
  private highest = 0;
  private texts!: Texts;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'gallery', root);
    this.cover = el('div', 'cover', this.veil);
    el('b', '', this.cover).textContent = '?';
    this.coverText = el('p', '', this.cover);
    const head = el('div', 'head', this.veil);
    this.name = el('h2', '', head);
    this.from = el('p', '', head);
    this.news = el('p', 'news', head);
    const foot = el('div', 'foot', this.veil), row = el('div', 'dots', foot);
    this.dots = ZONES.map(() => el('i', '', row));
    const box = el('div', 'pair', foot);
    this.previous = el('button', 'turn', box);
    this.back = el('button', '', box);
    this.next = el('button', 'turn', box);
    this.previous.textContent = '‹';
    this.next.textContent = '›';
    this.previous.addEventListener('click', () => this.show(this.zone - 1));
    this.next.addEventListener('click', () => this.show(this.zone + 1));
    let start = 0;
    this.veil.addEventListener('touchstart', (e) => { start = e.changedTouches[0]!.clientX; }, { passive: true });
    this.veil.addEventListener('touchend', (e) => { const way = e.changedTouches[0]!.clientX - start; if (Math.abs(way) > SWIPE) this.show(this.zone + (way < 0 ? 1 : -1)); });
    this.veil.hidden = true;
  }
  setTexts(t: Texts): void {
    this.texts = t;
    this.back.textContent = t.back;
    this.previous.setAttribute('aria-label', t.previousZone);
    this.next.setAttribute('aria-label', t.nextZone);
    if (!this.veil.hidden) this.fill();
  }
  /** `highest`: the last zone the player has reached. */
  open(highest: number): void {
    this.highest = highest;
    this.veil.hidden = false;
    this.show(highest);
  }
  show(zone: number): void {
    if (zone < 0 || zone >= ZONES.length) return;
    this.zone = zone;
    this.fill();
    this.onShow(zone <= this.highest ? zone : -1);
  }

  private fill(): void {
    const { zone, texts: t } = this, seen = zone <= this.highest;
    this.name.textContent = t.zones[zone]!;
    this.from.textContent = zone ? t.fromFloor.replace('$', String(ZONES[zone])) : t.fromStart;
    this.news.textContent = seen ? zoneSummary(zone, t) : '';
    this.cover.hidden = seen;
    this.coverText.textContent = t.zoneHidden.replace('$', String(ZONES[zone]));
    this.previous.disabled = zone === 0;
    this.next.disabled = zone === ZONES.length - 1;
    this.dots.forEach((d, i) => { d.className = `${i <= this.highest ? 'seen' : ''} ${i === zone ? 'now' : ''}`; });
  }
}
