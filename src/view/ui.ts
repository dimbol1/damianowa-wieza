import type { Texts } from '../locales/pl';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}

/** Menus and overlays in plain DOM: crisp, accessible, and alive even when WebGL is not. */
export class Ui {
  readonly menu: HTMLElement;
  readonly hud: HTMLElement;
  readonly start: HTMLButtonElement;
  readonly lang: HTMLButtonElement;
  readonly version: HTMLButtonElement;
  readonly pause: HTMLButtonElement;
  /** TEMPORARY: one-tap comparison of the two schemes during a run. */
  readonly quickSwitch: HTMLButtonElement;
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
  private readonly rotateTitle: HTMLElement;
  private readonly rotateBody: HTMLElement;
  private readonly errorBody: HTMLElement;

  constructor(root: HTMLElement) {
    this.menu = el('div', 'menu', root);
    this.start = el('button', 'start', this.menu);
    this.lang = el('button', 'lang', this.menu);
    this.addOptions(this.menu);
    this.version = el('button', 'version', this.menu);
    this.hud = el('div', 'hud', root);
    this.pause = el('button', 'pause', this.hud);
    this.quickSwitch = el('button', 'quick', this.hud);
    this.count = el('div', 'count', root);
    this.count.setAttribute('role', 'status');
    this.pauseVeil = el('div', 'veil', root);
    this.pauseTitle = el('h2', '', this.pauseVeil);
    this.resume = el('button', '', this.pauseVeil);
    this.addOptions(this.pauseVeil);
    this.toMenu = el('button', '', this.pauseVeil);
    this.errorVeil = el('div', 'veil', root);
    this.errorBody = el('p', '', this.errorVeil);
    this.reload = el('button', '', this.errorVeil);
    this.rotateVeil = el('div', 'veil', root);
    this.rotateTitle = el('h2', '', this.rotateVeil);
    this.rotateBody = el('p', '', this.rotateVeil);
    this.diag = el('pre', 'diag', root);
    for (const n of [this.hud, this.count, this.pauseVeil, this.errorVeil, this.rotateVeil, this.diag]) n.hidden = true;
    this.reload.addEventListener('click', () => location.reload());
  }

  setTexts(t: Texts, version: string): void {
    this.start.textContent = t.tapToStart;
    this.lang.textContent = t.language;
    this.version.textContent = version;
    this.pause.setAttribute('aria-label', t.pause);
    this.pauseTitle.textContent = t.pause;
    this.resume.textContent = t.resume;
    this.toMenu.textContent = t.toMenu;
    this.rotateTitle.textContent = t.rotateTitle;
    this.rotateBody.textContent = t.rotateBody;
    this.reload.textContent = t.reload;
  }

  private addOptions(parent: HTMLElement): void {
    const box = el('div', 'options', parent);
    this.controls.push(el('button', '', box));
    this.hand.push(el('button', '', box));
  }

  setOptions(t: Texts, buttons: boolean, leftHanded: boolean): void {
    for (const b of this.controls) b.textContent = buttons ? t.controlsButtons : t.controlsSlide;
    for (const b of this.hand) b.textContent = leftHanded ? t.jumpLeft : t.jumpRight;
    this.quickSwitch.textContent = buttons ? 'B' : 'A';
    this.quickSwitch.setAttribute('aria-label', t.switchControls);
  }

  showError(text: string | null): void {
    this.errorVeil.hidden = text === null;
    if (text !== null) this.errorBody.textContent = text;
  }
}
