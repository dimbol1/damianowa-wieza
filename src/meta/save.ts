import type { RunResult } from '../core/combo';

export type Lang = 'pl' | 'en';
/** Scheme A: sliding thumb. Scheme B: direction buttons. */
export type Controls = 'slide' | 'buttons';
export interface SaveData {
  version: 1;
  lang: Lang;
  controls: Controls;
  leftHanded: boolean;
  /** Three separate records, not one best run. */
  records: RunResult;
}
export interface TextStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = 'damianowa-wieza';

const count = (v: unknown): number => (Number.isSafeInteger(v) && (v as number) > 0 ? (v as number) : 0);

/** The higher of both, field by field. Anything that is not a sensible number is ignored. */
export function betterRecords(a: RunResult, b: Partial<RunResult> | null | undefined): RunResult {
  return { score: Math.max(a.score, count(b?.score)), floor: Math.max(a.floor, count(b?.floor)), combo: Math.max(a.combo, count(b?.combo)) };
}

export function parseSave(text: string | null, fallbackLang: Lang): SaveData {
  const clean: SaveData = { version: 1, lang: fallbackLang, controls: 'slide', leftHanded: false, records: { score: 0, floor: 0, combo: 0 } };
  if (!text) return clean;
  try {
    const raw = JSON.parse(text) as Partial<SaveData> | null;
    if (!raw || raw.version !== 1) return clean;
    if (raw.lang === 'pl' || raw.lang === 'en') clean.lang = raw.lang;
    if (raw.controls === 'buttons') clean.controls = 'buttons';
    if (raw.leftHanded === true) clean.leftHanded = true;
    clean.records = betterRecords(clean.records, raw.records);
  } catch {
    // Damaged data: start clean rather than crash.
  }
  return clean;
}

/** Storage may be missing or throw (private mode, embedded frame). */
export function loadSave(store: () => TextStore, fallbackLang: Lang): SaveData {
  try {
    return parseSave(store().getItem(KEY), fallbackLang);
  } catch {
    return parseSave(null, fallbackLang);
  }
}

export function writeSave(store: () => TextStore, data: SaveData): boolean {
  try {
    store().setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
