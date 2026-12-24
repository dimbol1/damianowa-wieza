import type { Texts } from '../locales/pl';
import type { LinkAnswer } from '../meta/link';
import { count, el } from './dom';

/** What came with the address: a challenge, or why it cannot be played. */
export class DuelPanel {
  readonly veil: HTMLElement;
  readonly accept: HTMLButtonElement;
  readonly later: HTMLButtonElement;
  private readonly title: HTMLElement;
  private readonly body: HTMLElement;
  private readonly score: HTMLElement;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil duel', root);
    this.title = el('h2', '', this.veil);
    this.body = el('p', '', this.veil);
    this.score = el('div', 'total', this.veil);
    this.accept = el('button', 'again', this.veil);
    this.later = el('button', 'quiet', this.veil);
    this.veil.hidden = true;
  }
  show(answer: LinkAnswer, t: Texts): void {
    this.title.textContent = t.duelTitle;
    this.body.textContent = answer.ok ? t.duelBody : answer.why === 'rules' ? t.duelRules : t.duelDamaged;
    this.score.textContent = answer.ok ? count(answer.challenge.target) : '';
    this.score.hidden = this.accept.hidden = !answer.ok;
    this.accept.textContent = t.duelAccept;
    this.later.textContent = answer.ok ? t.duelLater : t.close;
  }
}
