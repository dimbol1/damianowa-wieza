import type { Settings } from '../meta/save';
import type { Texts } from '../locales/pl';
import { el } from './dom';

const SWITCHES = ['music', 'effects', 'contrast', 'shake', 'flashes', 'calm', 'ghost', 'tips', 'battery'] as const;
export type Switch = (typeof SWITCHES)[number];
const CHOICES = ['auto', 'high', 'medium', 'low'] as const;

/** Sound, movement and picture quality. Opened from the start screen and from the pause. */
export class SettingsPanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  /** Room for more buttons, for example those also shown elsewhere. */
  readonly list: HTMLElement;
  onSwitch: (key: Switch) => void = () => undefined;
  onQuality: (choice: Settings['quality']) => void = () => undefined;
  private readonly title: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly switches = {} as Record<Switch, HTMLButtonElement>;
  private readonly quality: HTMLButtonElement;
  private choice: Settings['quality'] = 'auto';

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil settings-panel', root);
    this.title = el('h2', '', this.veil);
    const list = (this.list = el('div', 'switches scroll', this.veil));
    for (const key of SWITCHES) {
      const b = (this.switches[key] = el('button', 'switch', list));
      b.setAttribute('role', 'switch');
      b.addEventListener('click', () => this.onSwitch(key));
    }
    this.quality = el('button', 'switch', list);
    this.quality.addEventListener('click', () => this.onQuality(CHOICES[(CHOICES.indexOf(this.choice) + 1) % CHOICES.length]!));
    this.hint = el('p', 'hint', this.veil);
    this.back = el('button', '', this.veil);
    this.back.addEventListener('click', () => { this.veil.hidden = true; });
    this.veil.hidden = true;
  }

  /** `level`: what the choice means right now: found by itself, or lowered to save the battery. */
  show(on: Readonly<Record<Switch, boolean>>, choice: Settings['quality'], level: Settings['quality'], t: Texts): void {
    this.choice = choice;
    this.title.textContent = t.settings;
    this.hint.textContent = t.qualityHint;
    this.back.textContent = t.back;
    const fill = (b: HTMLElement, name: string, value: string): void => {
      b.replaceChildren();
      el('span', '', b).textContent = name;
      el('b', '', b).textContent = value;
    };
    for (const key of SWITCHES) {
      fill(this.switches[key], t[key], on[key] ? t.on : t.off);
      this.switches[key].setAttribute('aria-checked', String(on[key]));
    }
    fill(this.quality, t.quality, choice === level ? t.levels[choice] : `${t.levels[choice]} (${t.levels[level]})`);
  }
}
