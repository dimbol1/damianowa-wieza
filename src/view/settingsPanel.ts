import type { Settings } from '../meta/save';
import type { Texts } from '../locales/pl';
import { hasSession } from './audio/audioSession';
import { el } from './dom';

const SWITCHES = ['music', 'effects', 'silent', 'fast', 'battery', 'contrast', 'shake', 'flashes', 'calm', 'ghost', 'tips'] as const;
export type Switch = (typeof SWITCHES)[number];
const CHOICES = ['auto', 'high', 'medium', 'low'] as const;

/** Sound, movement and picture quality. Opened from the start screen and from the pause. */
export class SettingsPanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  /** Room for more buttons, for example those also shown elsewhere. */
  readonly list: HTMLElement;
  /** Not every browser lets a page decide about the silent mode. */
  private readonly canSilent = hasSession();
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
    this.switches.silent.hidden = !this.canSilent;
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
    this.hint.textContent = `${t.qualityHint} ${this.canSilent ? t.soundHint : t.soundHintOld}`;
    this.back.textContent = t.back;
    const fill = (b: HTMLElement, name: string, value: string, note = ''): void => {
      b.replaceChildren();
      const words = el('span', '', b);
      words.textContent = name;
      if (note) el('small', '', words).textContent = note;
      el('b', '', b).textContent = value;
    };
    for (const key of SWITCHES) {
      const note = key === 'silent' ? t.silentNote : key === 'fast' ? (on.battery ? t.fastSaved : t.fastNote) : '';
      fill(this.switches[key], t[key], on[key] ? t.on : t.off, note);
      this.switches[key].setAttribute('aria-checked', String(on[key]));
    }
    fill(this.quality, t.quality, choice === level ? t.levels[choice] : `${t.levels[choice]} (${t.levels[level]})`);
  }
}
