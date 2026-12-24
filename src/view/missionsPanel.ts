import { ACHIEVEMENTS, isReached, type Achievement } from '../meta/achievements';
import { missionAt, type Mission } from '../meta/missions';
import { bestOf, type SaveData } from '../meta/save';
import { sparks } from '../meta/shop';
import type { Texts } from '../locales/pl';
import { count, el } from './dom';

export const missionText = (m: Mission, t: Texts): string => t.missionText[m.kind].replace('$', count(m.target));
export const achievementText = (a: Achievement, t: Texts): string => t.achievementText[a.kind].replace('$', a.kind === 'zone' ? t.zones[a.at]! : count(a.at));

/** Three missions with their progress, and all achievements. */
export class MissionsPanel {
  readonly veil: HTMLElement;
  readonly back: HTMLButtonElement;
  private readonly title: HTMLElement;
  private readonly purse: HTMLElement;
  private readonly list: HTMLElement;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil sheet', root);
    const head = el('div', 'sheet-head', this.veil);
    this.title = el('h2', '', head);
    this.purse = el('b', 'purse', head);
    this.list = el('div', 'scroll', this.veil);
    this.back = el('button', '', this.veil);
    this.back.addEventListener('click', () => { this.veil.hidden = true; });
    this.veil.hidden = true;
  }

  open(save: SaveData, t: Texts): void { this.veil.hidden = false; this.fill(save, t); this.list.scrollTop = 0; }

  fill(save: SaveData, t: Texts): void {
    this.title.textContent = t.missions;
    this.back.textContent = t.back;
    this.purse.textContent = `✦ ${count(sparks(save))}`;
    this.list.replaceChildren();
    for (const { id, have } of save.missions.active) {
      const m = missionAt(id), card = el('div', 'card', this.list), row = el('div', 'card-row', card);
      el('span', '', row).textContent = missionText(m, t);
      el('b', 'prize', row).textContent = `+${m.reward} ✦`;
      const bar = el('div', 'bar', card);
      el('i', '', bar).style.width = `${Math.min(100, (have * 100) / m.target)}%`;
      el('small', '', card).textContent = `${count(have)} / ${count(m.target)}`;
    }
    el('p', 'hint', this.list).textContent = t.missionsHint;
    const best = bestOf(save);
    el('h3', '', this.list).textContent = `${t.achievements}: ${ACHIEVEMENTS.filter((a) => isReached(a, best)).length} / ${ACHIEVEMENTS.length}`;
    const grid = el('ul', 'medals', this.list);
    for (const a of ACHIEVEMENTS) {
      const got = isReached(a, best), item = el('li', got ? 'got' : '', grid);
      // A mark and not only a colour says that it is done.
      el('i', '', item).textContent = got ? '✓' : '';
      el('span', '', item).textContent = achievementText(a, t);
      el('b', 'prize', item).textContent = `+${a.reward}`;
    }
  }
}
