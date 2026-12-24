import type { RunResult } from '../core/combo';

export type Lang = 'pl' | 'en';
/** Scheme A: sliding thumb. Scheme B: direction buttons. */
export type Controls = 'slide' | 'buttons';
export interface Settings {
  music: boolean;
  effects: boolean;
  shake: boolean;
  /** null: as the phone is set. */
  flashes: boolean | null;
  calm: boolean | null;
  quality: 'auto' | 'low' | 'medium' | 'high';
  /** What the automatic choice came to last time. */
  measured: 'low' | 'medium' | 'high' | null;
}
export const DEFAULT_SETTINGS: Settings = { music: true, effects: true, shake: true, flashes: null, calm: null, quality: 'auto', measured: null };
const LEVELS: readonly unknown[] = ['low', 'medium', 'high'];

export interface SaveData {
  version: 1;
  lang: Lang;
  controls: Controls;
  leftHanded: boolean;
  /** Three separate records, not one best run. */
  records: RunResult;
  settings: Settings;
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

function parseSettings(raw: Partial<Settings> | null | undefined): Settings {
  const s = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return s;
  for (const key of ['music', 'effects', 'shake', 'flashes', 'calm'] as const) if (typeof raw[key] === 'boolean') s[key] = raw[key];
  if (LEVELS.includes(raw.quality)) s.quality = raw.quality!;
  if (LEVELS.includes(raw.measured)) s.measured = raw.measured!;
  return s;
}

export function parseSave(text: string | null, fallbackLang: Lang): SaveData {
  const clean: SaveData = { version: 1, lang: fallbackLang, controls: 'slide', leftHanded: false, records: { score: 0, floor: 0, combo: 0 }, settings: { ...DEFAULT_SETTINGS } };
  if (!text) return clean;
  try {
    const raw = JSON.parse(text) as Partial<SaveData> | null;
    if (!raw || raw.version !== 1) return clean;
    if (raw.lang === 'pl' || raw.lang === 'en') clean.lang = raw.lang;
    if (raw.controls === 'buttons') clean.controls = 'buttons';
    if (raw.leftHanded === true) clean.leftHanded = true;
    clean.records = betterRecords(clean.records, raw.records);
    clean.settings = parseSettings(raw.settings);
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
