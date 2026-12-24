import type { Texts } from '../locales/pl';
import { el } from './dom';
import { GalleryPanel } from './galleryPanel';
import { Hud } from './hud';
import { EndPanel, RecordsPanel } from './panels';
import { SettingsPanel } from './settingsPanel';

/** Menus and overlays in plain DOM: crisp, accessible, and alive even when WebGL is not. */
export class Ui {
  readonly menu: HTMLElement;
  readonly hud: HTMLElement;
  readonly start: HTMLButtonElement;
  readonly lang: HTMLButtonElement;
  readonly version: HTMLButtonElement;
  readonly records: HTMLButtonElement;
  /** Visible only together with the diagnostics. */
  readonly devStart: HTMLButtonElement;
  /** For one measurement on the phone, Stage 4: where the numbers are drawn. */
  readonly devNumbers: HTMLButtonElement;
  readonly gallery: HTMLButtonElement;
  readonly galleryPanel: GalleryPanel;
  readonly numbers: Hud;
  readonly end: EndPanel;
  readonly recordsPanel: RecordsPanel;
  readonly settingsPanel: SettingsPanel;
  /** Shown both on the start screen and in the pause menu. */
  readonly settings: HTMLButtonElement[] = [];
  readonly pause: HTMLButtonElement;
  /** Shown both on the start screen and in the pause menu. */
  readonly controls: HTMLButtonElement[] = [];
  readonly hand: HTMLButtonElement[] = [];
  readonly resume: HTMLButtonElement;
  readonly toMenu: HTMLButtonElement;
  readonly reload: HTMLButtonElement;
  readonly pauseVeil: HTMLElement;
  readonly rotateVeil: HTMLElement;
  readonly errorVeil: HTMLElement;
  readonly count: HTMLElement;
  readonly diag: HTMLPreElement;
  private readonly pauseTitle: HTMLElement;
  private readonly pauseHint: HTMLElement;
  private readonly rotateTitle: HTMLElement;
  private readonly rotateBody: HTMLElement;
  private readonly errorBody: HTMLElement;

  constructor(root: HTMLElement) {
    this.menu = el('div', 'menu', root);
    this.start = el('button', 'start', this.menu);
    this.lang = el('button', 'lang', this.menu);
    this.records = el('button', 'records', this.menu);
    this.gallery = el('button', 'zones', this.menu);
    this.devStart = el('button', 'dev', this.menu);
    this.devNumbers = el('button', 'dev second', this.menu);
    this.addOptions(this.menu, false);
    this.version = el('button', 'version', this.menu);
    this.hud = el('div', 'hud', root);
    this.numbers = new Hud(this.hud);
    this.pause = el('button', 'pause', this.hud);
    this.count = el('div', 'count', root);
    this.count.setAttribute('role', 'status');
    this.pauseVeil = el('div', 'veil', root);
    this.pauseTitle = el('h2', '', this.pauseVeil);
    this.pauseHint = el('p', '', this.pauseVeil);
    this.resume = el('button', '', this.pauseVeil);
    this.addOptions(this.pauseVeil, true);
    this.toMenu = el('button', '', this.pauseVeil);
    this.end = new EndPanel(root);
    this.recordsPanel = new RecordsPanel(root);
    this.settingsPanel = new SettingsPanel(root);
    this.galleryPanel = new GalleryPanel(root);
    this.controls.push(el('button', '', this.settingsPanel.list));
    this.hand.push(el('button', '', this.settingsPanel.list));
    this.errorVeil = el('div', 'veil', root);
    this.errorBody = el('p', '', this.errorVeil);
    this.reload = el('button', '', this.errorVeil);
    this.rotateVeil = el('div', 'veil', root);
    this.rotateTitle = el('h2', '', this.rotateVeil);
    this.rotateBody = el('p', '', this.rotateVeil);
    this.diag = el('pre', 'diag', root);
    for (const n of [this.devStart, this.devNumbers, this.hud, this.count, this.pauseVeil, this.errorVeil, this.rotateVeil, this.diag]) n.hidden = true;
    this.reload.addEventListener('click', () => location.reload());
  }

  setTexts(t: Texts, version: string): void {
    this.start.textContent = t.tapToStart;
    this.lang.textContent = t.language;
    this.version.textContent = version;
    this.records.textContent = t.records;
    this.devStart.textContent = t.devStart;
    this.gallery.textContent = t.gallery;
    this.galleryPanel.setTexts(t);
    for (const b of this.settings) b.textContent = t.settings;
    this.numbers.setTexts(t);
    this.end.setTexts(t);
    this.recordsPanel.setTexts(t);
    this.pause.setAttribute('aria-label', t.pause);
    this.pauseTitle.textContent = t.pause;
    this.pauseHint.textContent = t.kickHint;
    this.resume.textContent = t.resume;
    this.toMenu.textContent = t.toMenu;
    this.rotateTitle.textContent = t.rotateTitle;
    this.rotateBody.textContent = t.rotateBody;
    this.reload.textContent = t.reload;
  }

  /** The start screen has room for one row only. */
  private addOptions(parent: HTMLElement, all: boolean): void {
    const box = el('div', 'options', parent);
    this.controls.push(el('button', '', box));
    if (all) this.hand.push(el('button', '', box));
    this.settings.push(el('button', '', box));
  }

  setOptions(t: Texts, buttons: boolean, leftHanded: boolean): void {
    for (const b of this.controls) b.textContent = buttons ? t.controlsButtons : t.controlsSlide;
    for (const b of this.hand) b.textContent = leftHanded ? t.jumpLeft : t.jumpRight;
  }

  showError(text: string | null): void {
    this.errorVeil.hidden = text === null;
    if (text !== null) this.errorBody.textContent = text;
  }
}
