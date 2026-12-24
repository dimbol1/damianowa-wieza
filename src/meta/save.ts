export type Lang = 'pl' | 'en';
export interface SaveData {
  version: 1;
  lang: Lang;
}
export interface TextStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = 'damianowa-wieza';

export function parseSave(text: string | null, fallbackLang: Lang): SaveData {
  const clean: SaveData = { version: 1, lang: fallbackLang };
  if (!text) return clean;
  try {
    const raw = JSON.parse(text) as Partial<SaveData> | null;
    if (!raw || raw.version !== 1) return clean;
    if (raw.lang === 'pl' || raw.lang === 'en') clean.lang = raw.lang;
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
