import { ACHIEVEMENTS, GROUPS, isReached, standing, type Achievement } from '../meta/achievements';
import { missionAt, type Mission } from '../meta/missions';
import type { SaveData } from '../meta/save';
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
    el('h3', '', this.list).textContent = `${t.achievements}: ${ACHIEVEMENTS.filter((a) => isReached(a, save)).length} / ${ACHIEVEMENTS.length}`;
    GROUPS.forEach((kinds, i) => {
      el('h4', '', this.list).textContent = t.achievementGroups[i]!;
      const grid = el('ul', 'medals', this.list);
      for (const a of ACHIEVEMENTS.filter((x) => kinds.includes(x.kind))) {
        const got = isReached(a, save), item = el('li', got ? 'got' : '', grid);
        // A mark and not only a colour says that it is done.
        el('i', '', item).textContent = got ? '✓' : '';
        const text = el('span', '', item);
        text.textContent = achievementText(a, t);
        // Things that are gathered one by one: how many there are.
        if (!got && i === GROUPS.length - 1 && a.at > 1) el('small', '', text).textContent = `${count(standing(a.kind, save))} / ${count(a.at)}`;
        el('b', 'prize', item).textContent = `+${count(a.reward)}`;
      }
    });
  }
}
