import type { RunResult } from '../core/combo';
import { zoneIndex } from '../core/tower';
import type { Texts } from '../locales/pl';
import type { SaveData } from '../meta/save';
import type { Entry } from '../services/leaderboard';
import { count, el } from './dom';
import { achievementText, missionText } from './missionsPanel';
import type { Finished } from './runKeeper';

function row(parent: HTMLElement, name: string, value: string, note = ''): void {
  const tr = el('tr', '', parent);
  el('th', '', tr).textContent = name;
  el('td', '', tr).textContent = value;
  if (note) el('td', 'note', tr).textContent = note;
}

function showZone(parent: HTMLElement, floor: number, t: Texts): void {
  parent.textContent = t.topZone;
  el('strong', '', parent).textContent = t.zones[zoneIndex(floor)] ?? '';
}

/** The screen after a fall. */
export class EndPanel {
  readonly veil: HTMLElement;
  readonly again: HTMLButtonElement;
  readonly toMenu: HTMLButtonElement;
  readonly share: HTMLButtonElement;
  private readonly label: HTMLElement;
  private readonly score: HTMLElement;
  private readonly record: HTMLElement;
  private readonly rows: HTMLElement;
  private readonly zone: HTMLElement;
  private readonly gains: HTMLElement;
  private last: { run: Finished; best: RunResult } | null = null;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil end', root);
    this.label = el('div', 'label', this.veil);
    this.score = el('div', 'total', this.veil);
    this.record = el('p', 'verdict', this.veil);
    this.rows = el('table', '', this.veil);
    this.zone = el('p', '', this.veil);
    this.gains = el('ul', 'gains', this.veil);
    this.again = el('button', 'again', this.veil);
    const box = el('div', 'pair', this.veil);
    this.share = el('button', '', box);
    this.toMenu = el('button', '', box);
    this.veil.hidden = true;
  }

  /** `best`: the records with this run already counted. */
  show(run: Finished, best: RunResult, t: Texts): void {
    this.last = { run, best };
    const n = count;
    const { result, before, counts } = run;
    // On the tower of the day or of a duel this is what the climb was about. The usual records stand in the table.
    const { plan, beforeHere, rewards } = run, daily = plan.mode === 'daily', duel = plan.mode === 'duel';
    const goal = duel ? plan.target : daily ? beforeHere!.score : before.score, missing = goal - result.score + (duel && result.score === goal ? 1 : 0);
    this.label.textContent = run.replay.perks ? `${t.score} ${t.boosted}` : t.score;
    this.score.textContent = n(result.score);
    this.record.classList.toggle('new', counts && missing < 0);
    this.record.textContent = !counts ? t.notSaved
      : missing < 0 ? (duel ? t.duelWon : daily ? t.dayRecord : t.newRecord) : missing > 0 ? `${duel ? t.toDuel : daily ? t.toDayRecord : t.toRecord} ${n(missing)}` : result.score > 0 ? t.recordTied : '';
    const note = (now: number, old: number) => (counts && now > old ? t.newRecord : `${t.record} ${n(Math.max(now * Number(counts), old))}`);
    this.rows.replaceChildren();
    row(this.rows, t.floor, n(result.floor), note(result.floor, before.floor));
    row(this.rows, t.bestCombo, n(result.combo), note(result.combo, before.combo));
    if (counts && (daily || duel)) row(this.rows, t.score, n(result.score), note(result.score, before.score));
    showZone(this.zone, best.floor, t);
    this.gains.replaceChildren();
    this.gains.hidden = !counts || !rewards.sparks;
    const gain = (text: string, sparks: number): void => { const li = el('li', '', this.gains); el('span', '', li).textContent = text; el('b', 'prize', li).textContent = `+${n(sparks)} ✦`; };
    const things = [...rewards.missions.map((m) => [`${t.missionDone}: ${missionText(m, t)}`, m.reward] as const),
      ...rewards.achievements.map((a) => [`${t.achievementDone}: ${achievementText(a, t)}`, a.reward] as const)];
    gain(t.sparks, rewards.sparks);
    // There is room for a few. The rest stands in the missions.
    for (const [text, sparks] of things.slice(0, 3)) gain(text, sparks);
    this.gains.firstElementChild!.className = 'sum';
    this.zone.hidden = things.length > 1;
    this.share.hidden = !counts || !!run.replay.perks || result.score === 0;
    this.share.textContent = t.shareRun;
    // Read aloud at once when the screen appears.
    this.veil.setAttribute('aria-label', [`${this.label.textContent} ${n(result.score)}`, this.record.textContent, `${t.floor} ${n(result.floor)}`, `${t.bestCombo} ${n(result.combo)}`].filter(Boolean).join('. '));
  }
  setTexts(t: Texts): void {
    this.label.textContent = t.score;
    this.again.textContent = t.again;
    this.toMenu.textContent = t.toMenu;
    if (this.last) this.show(this.last.run, this.last.best, t);
  }
}

/** Records, the best climbs, export and import of the save. */
export class RecordsPanel {
  readonly veil: HTMLElement;
  readonly exportSave: HTMLButtonElement;
  readonly importSave: HTMLButtonElement;
  readonly back: HTMLButtonElement;
  readonly gallery: HTMLButtonElement;
  /** One of the best climbs was chosen: the same tower again, against the own ghost. */
  onChase: (entry: Entry) => void = () => undefined;
  readonly file: HTMLInputElement;
  readonly message: HTMLElement;
  private readonly title: HTMLElement;
  private readonly rows: HTMLElement;
  private readonly zone: HTMLElement;
  private readonly runsTitle: HTMLElement;
  private readonly runs: HTMLElement;
  private readonly moveHint: HTMLElement;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil sheet records-panel', root);
    this.title = el('h2', '', this.veil);
    const list = el('div', 'scroll', this.veil);
    this.rows = el('table', '', list);
    this.zone = el('p', '', list);
    this.gallery = el('button', '', list);
    this.runsTitle = el('h3', '', list);
    this.runs = el('div', 'climbs', list);
    this.moveHint = el('p', 'hint', list);
    const box = el('div', 'pair', list);
    this.exportSave = el('button', '', box);
    this.importSave = el('button', '', box);
    this.message = el('p', 'message', list);
    this.message.setAttribute('role', 'status');
    this.back = el('button', '', this.veil);
    this.file = el('input', '', this.veil);
    this.file.type = 'file';
    this.file.hidden = true;
    this.veil.hidden = true;
  }
  setTexts(t: Texts): void {
    this.title.textContent = t.records;
    this.runsTitle.textContent = t.bestRuns;
    this.exportSave.textContent = t.exportSave;
    this.importSave.textContent = t.importSave;
    this.moveHint.textContent = t.moveHint;
    this.back.textContent = t.back;
  }
  fill(save: SaveData, runs: readonly Entry[], t: Texts): void {
    const { records: a, boosted: b } = save, both = b.score > 0;
    this.rows.replaceChildren();
    if (both) { const tr = el('tr', 'names', this.rows); el('th', '', tr); el('td', '', tr).textContent = t.clean; el('td', '', tr).textContent = t.boosted; }
    for (const [name, key] of [[t.score, 'score'], [t.floor, 'floor'], [t.bestCombo, 'combo']] as const) {
      const tr = el('tr', '', this.rows);
      el('th', '', tr).textContent = name;
      el('td', '', tr).textContent = count(a[key]);
      if (both) el('td', '', tr).textContent = count(b[key]);
    }
    showZone(this.zone, Math.max(a.floor, b.floor), t);
    this.runs.replaceChildren();
    el('p', 'hint', this.runs).textContent = runs.length ? t.chase : t.noRuns;
    runs.forEach((entry, i) => {
      const { result: r } = entry.replay, button = el('button', '', this.runs);
      el('span', '', button).textContent = `${i + 1}. ${count(r.score)}`;
      el('small', '', button).textContent = `${t.floor.toLowerCase()} ${count(r.floor)} · ${t.combo.toLowerCase()} ${count(r.combo)}`;
      button.addEventListener('click', () => this.onChase(entry));
    });
  }
}
