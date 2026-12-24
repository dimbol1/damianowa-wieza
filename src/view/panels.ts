import type { RunResult } from '../core/combo';
import { zoneIndex } from '../core/tower';
import type { Texts } from '../locales/pl';
import type { Entry } from '../services/leaderboard';
import { el } from './dom';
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
  private readonly label: HTMLElement;
  private readonly score: HTMLElement;
  private readonly record: HTMLElement;
  private readonly rows: HTMLElement;
  private readonly zone: HTMLElement;
  private last: { run: Finished; best: RunResult } | null = null;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil end', root);
    this.label = el('div', 'label', this.veil);
    this.score = el('div', 'total', this.veil);
    this.record = el('p', 'verdict', this.veil);
    this.rows = el('table', '', this.veil);
    this.zone = el('p', '', this.veil);
    this.again = el('button', 'again', this.veil);
    this.toMenu = el('button', 'quiet', this.veil);
    this.veil.hidden = true;
  }

  /** `best`: the records with this run already counted. */
  show(run: Finished, best: RunResult, t: Texts): void {
    this.last = { run, best };
    const n = (v: number) => v.toLocaleString(document.documentElement.lang);
    const { result, before, counts } = run;
    const missing = before.score - result.score;
    this.score.textContent = n(result.score);
    this.record.classList.toggle('new', counts && missing < 0);
    this.record.textContent = !counts ? t.notSaved
      : missing < 0 ? t.newRecord : missing > 0 ? `${t.toRecord} ${n(missing)}` : result.score > 0 ? t.recordTied : '';
    const note = (now: number, old: number) => (counts && now > old ? t.newRecord : `${t.record} ${n(Math.max(now * Number(counts), old))}`);
    this.rows.replaceChildren();
    row(this.rows, t.floor, n(result.floor), note(result.floor, before.floor));
    row(this.rows, t.bestCombo, n(result.combo), note(result.combo, before.combo));
    showZone(this.zone, best.floor, t);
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
  readonly file: HTMLInputElement;
  readonly message: HTMLElement;
  private readonly title: HTMLElement;
  private readonly rows: HTMLElement;
  private readonly zone: HTMLElement;
  private readonly runsTitle: HTMLElement;
  private readonly runs: HTMLElement;

  constructor(root: HTMLElement) {
    this.veil = el('div', 'veil records-panel', root);
    this.title = el('h2', '', this.veil);
    this.rows = el('table', '', this.veil);
    this.zone = el('p', '', this.veil);
    this.runsTitle = el('h3', '', this.veil);
    this.runs = el('ol', '', this.veil);
    const box = el('div', 'pair', this.veil);
    this.exportSave = el('button', '', box);
    this.importSave = el('button', '', box);
    this.message = el('p', 'message', this.veil);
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
    this.back.textContent = t.back;
  }
  fill(best: RunResult, runs: readonly Entry[], t: Texts): void {
    const n = (v: number) => v.toLocaleString(document.documentElement.lang);
    this.rows.replaceChildren();
    row(this.rows, t.score, n(best.score));
    row(this.rows, t.floor, n(best.floor));
    row(this.rows, t.bestCombo, n(best.combo));
    showZone(this.zone, best.floor, t);
    this.runs.replaceChildren();
    if (!runs.length) el('p', '', this.runs).textContent = t.noRuns;
    for (const { replay: { result: r } } of runs)
      el('li', '', this.runs).textContent = `${n(r.score)} · ${t.floor.toLowerCase()} ${n(r.floor)} · ${t.combo.toLowerCase()} ${n(r.combo)}`;
  }
}
