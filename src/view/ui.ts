import type { Texts } from '../locales/pl';
import { el } from './dom';
import { Dialogs } from './dialogs';
import { DuelPanel } from './duelPanel';
import { GalleryPanel } from './galleryPanel';
import { GuidePanel } from './guidePanel';
import { icon, type Icon } from './icons';
import { MissionsPanel } from './missionsPanel';
import { EndPanel, RecordsPanel } from './panels';
import { SettingsPanel } from './settingsPanel';
import { ShopPanel } from './shopPanel';

/** Menus and overlays in plain DOM: crisp, accessible, and alive even when WebGL is not. */
export class Ui {
  readonly menu: HTMLElement;
  readonly hud: HTMLElement;
  readonly start: HTMLButtonElement;
  readonly lang: HTMLButtonElement;
  readonly version: HTMLButtonElement;
  readonly records: HTMLButtonElement;
  readonly missions: HTMLButtonElement;
  readonly shop: HTMLButtonElement;
  /** Sparks the player has. Leads to the shop too. */
  readonly purse: HTMLElement;
  readonly daily: HTMLButtonElement;
  /** Where the player stands and what waits above. */
  readonly aim: HTMLElement;
  readonly dailyName: HTMLElement;
  readonly dailyNote: HTMLElement;
  /** Labels of the four small buttons, in the order of the row. */
  private readonly labels: HTMLElement[] = [];
  /** Installed and still empty: leads to the import of the save. */
  readonly move: HTMLButtonElement;
  /** Visible only together with the diagnostics. */
  readonly devStart: HTMLButtonElement;
  readonly devUnlock: HTMLButtonElement;
  /** While the diagnostics are open, a new version waits for this button. */
  readonly update: HTMLButtonElement;
  readonly gallery: HTMLButtonElement;
  readonly galleryPanel: GalleryPanel;
  /** What lies in every zone: on the start screen and in the pause menu. */
  readonly guide: HTMLButtonElement;
  readonly pauseGuide: HTMLButtonElement;
  readonly guidePanel: GuidePanel;
  readonly end: EndPanel;
  readonly recordsPanel: RecordsPanel;
  readonly settingsPanel: SettingsPanel;
  readonly missionsPanel: MissionsPanel;
  readonly shopPanel: ShopPanel;
  readonly duelPanel: DuelPanel;
  /** Shown both on the start screen and in the pause menu. */
  readonly settings: HTMLButtonElement[] = [];
  readonly pause: HTMLButtonElement;
  /** In the pause menu and in the settings. */
  readonly controls: HTMLButtonElement[] = [];
  readonly hand: HTMLButtonElement[] = [];
  readonly resume: HTMLButtonElement;
  readonly skipTips: HTMLButtonElement;
  readonly toMenu: HTMLButtonElement;
  readonly reload: HTMLButtonElement;
  readonly pauseVeil: HTMLElement;
  readonly rotateVeil: HTMLElement;
  readonly errorVeil: HTMLElement;
  readonly count: HTMLElement;
  /** Everything that covers the whole screen, the topmost last. */
  readonly panels: readonly HTMLElement[];
  readonly diag: HTMLPreElement;
  private readonly pauseTitle: HTMLElement;
  private readonly pauseHint: HTMLElement;
  private readonly rotateTitle: HTMLElement;
  private readonly rotateBody: HTMLElement;
  private readonly errorBody: HTMLElement;

  /** `onPanels`: something was opened or closed. */
  constructor(root: HTMLElement, onPanels: () => void) {
    this.menu = el('div', 'menu', root);
    this.purse = el('div', 'purse', this.menu);
    this.purse.setAttribute('role', 'img');
    this.devStart = el('button', 'dev', this.menu);
    this.devUnlock = el('button', 'dev unlock', this.menu);
    this.update = el('button', 'dev update', this.menu);
    this.update.hidden = true;
    const stack = el('div', 'stack', this.menu);
    this.guide = el('button', 'guide', this.menu);
    this.move = el('button', 'move', stack);
    this.move.hidden = true;
    this.aim = el('p', 'aim', stack);
    // The big button in the middle, two small ones on each side, the challenge of the day below. Start comes first for the keyboard.
    const row = el('div', 'row', stack);
    this.start = el('button', 'start', row);
    const small = (name: Icon): HTMLButtonElement => {
      const b = el('button', `tile ${name}`, row), face = el('span', 'face', b);
      face.append(icon(name));
      this.labels.push(el('span', 'name', b));
      return b;
    };
    this.missions = small('missions');
    this.shop = small('shop');
    this.records = small('records');
    this.settings.push(small('settings'));
    this.daily = el('button', 'daily', stack);
    this.daily.append(icon('daily'));
    const words = el('span', 'words', this.daily);
    this.dailyName = el('b', '', words);
    this.dailyNote = el('small', '', words);
    this.daily.append(icon('next'));
    this.version = el('button', 'version', this.menu);
    this.hud = el('div', 'hud', root);
    this.pause = el('button', 'pause', this.hud);
    this.count = el('div', 'count', root);
    this.count.setAttribute('role', 'status');
    this.pauseVeil = el('div', 'veil', root);
    this.pauseTitle = el('h2', '', this.pauseVeil);
    this.pauseHint = el('p', '', this.pauseVeil);
    this.resume = el('button', '', this.pauseVeil);
    this.skipTips = el('button', '', this.pauseVeil);
    const options = el('div', 'options', this.pauseVeil);
    this.pauseGuide = el('button', '', options);
    this.controls.push(el('button', '', options));
    this.hand.push(el('button', '', options));
    this.settings.push(el('button', '', options));
    this.toMenu = el('button', '', this.pauseVeil);
    this.end = new EndPanel(root);
    // Panels opened from the menu cover it.
    this.diag = el('pre', 'diag', root);
    this.missionsPanel = new MissionsPanel(root);
    this.shopPanel = new ShopPanel(root);
    this.recordsPanel = new RecordsPanel(root);
    this.gallery = this.recordsPanel.gallery;
    this.settingsPanel = new SettingsPanel(root);
    this.galleryPanel = new GalleryPanel(root);
    this.guidePanel = new GuidePanel(root);
    this.controls.push(el('button', '', this.settingsPanel.list));
    this.hand.push(el('button', '', this.settingsPanel.list));
    this.lang = el('button', '', this.settingsPanel.list);
    this.duelPanel = new DuelPanel(root);
    this.errorVeil = el('div', 'veil', root);
    this.errorBody = el('p', '', this.errorVeil);
    this.reload = el('button', '', this.errorVeil);
    this.rotateVeil = el('div', 'veil', root);
    this.rotateTitle = el('h2', '', this.rotateVeil);
    this.rotateBody = el('p', '', this.rotateVeil);
    for (const n of [this.devStart, this.devUnlock, this.hud, this.count, this.pauseVeil, this.errorVeil, this.rotateVeil, this.diag]) n.hidden = true;
    this.panels = [this.pauseVeil, this.end.veil, this.missionsPanel.veil, this.shopPanel.veil, this.recordsPanel.veil, this.settingsPanel.veil, this.galleryPanel.veil, this.guidePanel.veil, this.duelPanel.veil, this.errorVeil, this.rotateVeil];
    new Dialogs(this.panels, [this.menu, this.hud], onPanels);
  }

  setTexts(t: Texts, version: string): void {
    this.start.textContent = t.start;
    this.move.textContent = t.moveSave;
    [t.missions, t.shop, t.records, t.settings].forEach((name, i) => { this.labels[i]!.textContent = name; });
    this.guide.textContent = t.guideShort;
    this.pauseGuide.textContent = t.guide;
    this.skipTips.textContent = t.skipTips;
    this.lang.textContent = `${t.languageName}: ${t.language}`;
    this.version.textContent = version;
    this.devStart.textContent = t.devStart;
    this.update.textContent = t.devUpdate;
    this.gallery.textContent = t.gallery;
    this.galleryPanel.setTexts(t);
    for (const b of this.settings) if (!b.classList.contains('tile')) b.textContent = t.settings;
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

  setOptions(t: Texts, buttons: boolean, leftHanded: boolean): void {
    for (const b of this.controls) b.textContent = buttons ? t.controlsButtons : t.controlsSlide;
    for (const b of this.hand) b.textContent = leftHanded ? t.jumpLeft : t.jumpRight;
  }

  /** Escape: the topmost panel with a way back closes. False when there is none. */
  closeTop(): boolean {
    const { missionsPanel, shopPanel, recordsPanel, settingsPanel, galleryPanel, guidePanel, duelPanel } = this;
    const top = ([[duelPanel.veil, duelPanel.later], [guidePanel.veil, guidePanel.back], [galleryPanel.veil, galleryPanel.back], [settingsPanel.veil, settingsPanel.back], [recordsPanel.veil, recordsPanel.back], [shopPanel.veil, shopPanel.back], [missionsPanel.veil, missionsPanel.back]] as const).find(([veil]) => !veil.hidden);
    top?.[1].click();
    return !!top;
  }
  /** Is anything open over the start screen? */
  get covered(): boolean { return this.panels.some((p) => !p.hidden); }

  showError(text: string | null): void {
    this.errorVeil.hidden = text === null;
    if (text !== null) this.errorBody.textContent = text;
  }
}
