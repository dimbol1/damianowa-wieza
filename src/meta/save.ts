import type { RunResult } from '../core/combo';
import { RULES_VERSION } from '../core/config';
import { isPerks, PERK_LEVELS, PERKS, type Perk } from '../core/perks';
import { HEROES, type HeroId } from '../core/powers';
import { isInputLog, MAX_TICKS, type Replay } from '../services/replay';
import { daySeed } from './day';
import { freshMissions, parseMissions, type MissionState } from './missions';
import { heroOfLook, isClothes, isHero, isOutfit, isSkin, isTrail, SKINS, TRAILS, type Clothes, type Dressed, type Outfit, type Skin, type TrailLook } from './looks';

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
  /** High contrast of the platforms. */
  contrast: boolean | null;
  /** The best climb on the same tower runs along. */
  ghost: boolean;
  quality: 'auto' | 'low' | 'medium' | 'high';
  /** What the automatic choice came to last time. */
  measured: 'low' | 'medium' | 'high' | null;
  /** Fewer frames and at most the medium picture. Left out: off. */
  battery?: boolean;
  /** As many pictures as the screen shows, up to 120 a second. Otherwise 60. Left out: `FULL_RATE`. */
  fast?: boolean;
  /** Sound also while the phone is silent. Left out: off. */
  silent?: boolean;
}
/** What a player gets who has never chosen between 60 and 120 frames. */
export const FULL_RATE = true;
export const DEFAULT_SETTINGS: Settings = { music: true, effects: true, shake: true, flashes: null, calm: null, contrast: null, ghost: true, quality: 'auto', measured: null };
const LEVELS: readonly unknown[] = ['low', 'medium', 'high'];

/** The best climbs on one tower: of a day, or of an accepted challenge. The replay is the one with the most points, for the ghost. */
export interface TowerBest { best: RunResult; replay: Replay | null }
export interface DayBest extends TowerBest { day: number }
/** `perks`: one of the own climbs, climbed again with what it had. Left out: none, as in every challenge from somebody else. */
export interface DuelBest extends TowerBest { seed: number; target: number; perks?: number }

/** Levels of abilities. What is not there is level 0. */
export type Levels = Partial<Record<Perk, number>>;
/** Everybody who can be mastered. */
export const MASTERS = [SKINS[0], ...HEROES] as const;
export type Master = (typeof MASTERS)[number];
export interface Early { trails: TrailLook[]; perks: Levels }

export interface SaveData {
  version: 2;
  lang: Lang;
  controls: Controls;
  leftHanded: boolean;
  /** Three separate records, not one best run. Only climbs without abilities. The game shows the better of both: `bestOf`. */
  records: RunResult;
  /** The same for climbs with abilities. */
  boosted: RunResult;
  settings: Settings;
  /** Points from all runs together. */
  total: number;
  /** Sparks from runs and missions. Those from achievements follow from the records, the sums and what is owned, those spent from what is owned. */
  gathered: number;
  missions: MissionState;
  skins: Skin[];
  trails: TrailLook[];
  /** Who climbs: a character, or the basic one in these clothes. Abilities follow from this alone. */
  skin: Skin;
  /** What the basic character wore last, also while somebody else climbs. */
  clothes: Clothes;
  /** Skins of the characters that are owned, and which of them each one wears. */
  outfits: Outfit[];
  dressed: Dressed;
  trail: TrailLook;
  /** Levels of abilities of the basic character, whatever he wears. */
  perks: Levels;
  /** The same for every character that is owned. */
  heroPerks: Partial<Record<HeroId, Levels>>;
  /** What each of them got for nothing when abilities stopped being common to all (v0.9.0): it never costs any sparks. */
  gifts: Partial<Record<HeroId, Levels>>;
  /** Who is mastered: the characters, and the basic one under the name of his first clothes. */
  mastered: Master[];
  /** What was bought before the prices went up in v0.5.1: it counts at the old ones. */
  early: Early;
  /** Characters bought before their prices went up in v0.9.6: they count at the old ones. */
  earlyHeroes: HeroId[];
  /** The same for those bought from v0.9.6 to v0.9.13. Nobody is in both lists. */
  midHeroes: HeroId[];
  daily: DayBest | null;
  duel: DuelBest | null;
  /** Hints during the climb: on until they are finished or skipped. */
  tips: boolean;
  /** The last days (see `day.ts`) that brought a bonus: for the first climb, and for the tower of the day. Left out: none yet. */
  bonus?: Paid;
}
export interface Paid { day: number; challenge: number }
export interface TextStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The first name of the game, kept for good: under another key players would lose what they have. */
const KEY = 'damianowa-wieza';
/** Has anybody played here before? */
export function hasSave(store: () => TextStore): boolean { try { return !!store().getItem(KEY); } catch { return false; } }
/** The last save of the first version stays here untouched, in case anything goes wrong. */
export const OLD_KEY = 'damianowa-wieza-v1';

const count = (v: unknown): number => (Number.isSafeInteger(v) && (v as number) > 0 ? (v as number) : 0);
export const noRecords = (): RunResult => ({ score: 0, floor: 0, combo: 0 });

/** The higher of both, field by field. Anything that is not a sensible number is ignored. */
export function betterRecords(a: RunResult, b: Partial<RunResult> | null | undefined): RunResult {
  return { score: Math.max(a.score, count(b?.score)), floor: Math.max(a.floor, count(b?.floor)), combo: Math.max(a.combo, count(b?.combo)) };
}
/** With or without abilities. */
export const bestOf = (save: SaveData): RunResult => betterRecords(save.records, save.boosted);

/** What was done on the tower of this duel, with the same abilities. */
export const duelOn = (save: SaveData, seed: number | null, perks: number): DuelBest | null => (save.duel?.seed === seed && (save.duel.perks ?? 0) === perks ? save.duel : null);

function parseSettings(raw: Partial<Settings> | null | undefined): Settings {
  const s = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return s;
  for (const key of ['music', 'effects', 'shake', 'flashes', 'calm', 'contrast', 'ghost', 'battery', 'fast', 'silent'] as const) if (typeof raw[key] === 'boolean') s[key] = raw[key];
  if (LEVELS.includes(raw.quality)) s.quality = raw.quality!;
  if (LEVELS.includes(raw.measured)) s.measured = raw.measured!;
  return s;
}

/** Known abilities up to their highest level, or up to those of `most`. */
function parseLevels(raw: unknown, most?: Levels): Levels {
  const out: Levels = {}, from = (raw && typeof raw === 'object' ? raw : {}) as Levels;
  for (const p of PERKS) { const level = Math.min(most ? most[p] ?? 0 : PERK_LEVELS, count(from[p])); if (level) out[p] = level; }
  return out;
}
/** Everybody only in what is his and what is owned. */
export function parseDressed(raw: unknown, owned: readonly Outfit[]): Dressed {
  const out: Dressed = {}, from = (raw && typeof raw === 'object' ? raw : {}) as Dressed;
  for (const h of HEROES) { const o = from[h]; if (o && owned.includes(o) && heroOfLook(o) === h) out[h] = o; }
  return out;
}
/** Only the shape. Whether it is true is checked where it comes from outside. */
function parseTower(raw: Partial<TowerBest> | null | undefined, seed: number, perks = 0): TowerBest {
  const r = raw?.replay;
  const fine = !!r && r.rules === RULES_VERSION && isInputLog(r.inputs) && Number.isInteger(r.ticks) && r.ticks >= 0 && r.ticks <= MAX_TICKS && r.seed === seed && (r.perks ?? 0) === perks;
  return { best: betterRecords(noRecords(), raw?.best), replay: fine ? { rules: r.rules, seed: r.seed, ticks: r.ticks, inputs: r.inputs, result: betterRecords(noRecords(), r.result), ...(perks ? { perks } : {}) } : null };
}

export function freshSave(lang: Lang): SaveData {
  return {
    version: 2, lang, controls: 'slide', leftHanded: false, records: noRecords(), boosted: noRecords(), settings: { ...DEFAULT_SETTINGS },
    total: 0, gathered: 0, missions: freshMissions(), skins: [], trails: [], skin: SKINS[0], clothes: SKINS[0], outfits: [], dressed: {}, trail: TRAILS[0], perks: {}, heroPerks: {}, gifts: {}, mastered: [], early: { trails: [], perks: {} }, earlyHeroes: [], midHeroes: [], daily: null, duel: null, tips: true,
  };
}

/** Everything from the beginning, but on this phone as it was set. The hints of the first climb come back. */
export const startOver = (old: SaveData): SaveData => ({ ...freshSave(old.lang), controls: old.controls, leftHanded: old.leftHanded, settings: { ...old.settings } });

export function parseSave(text: string | null, fallbackLang: Lang): SaveData {
  const clean = freshSave(fallbackLang);
  if (!text) return clean;
  try {
    const raw = JSON.parse(text) as (Partial<Omit<SaveData, 'version'>> & { version?: number }) | null;
    if (!raw || (raw.version !== 1 && raw.version !== 2)) return clean;
    if (raw.lang === 'pl' || raw.lang === 'en') clean.lang = raw.lang;
    if (raw.controls === 'buttons') clean.controls = 'buttons';
    if (raw.leftHanded === true) clean.leftHanded = true;
    clean.records = betterRecords(clean.records, raw.records);
    clean.settings = parseSettings(raw.settings);
    if (raw.version === 1) {
      // The first version did not add up points: the best run is all that is known. Who has climbed before needs no hints.
      clean.total = clean.records.score;
      clean.tips = clean.records.floor === 0;
      clean.missions = freshMissions(clean.records.floor);
      return clean;
    }
    clean.boosted = betterRecords(clean.boosted, raw.boosted);
    clean.total = count(raw.total);
    clean.gathered = count(raw.gathered);
    clean.missions = parseMissions(raw.missions);
    if (Array.isArray(raw.skins)) clean.skins = [...new Set(raw.skins.filter((s) => isSkin(s) && s !== SKINS[0]))];
    if (Array.isArray(raw.trails)) clean.trails = [...new Set(raw.trails.filter((s) => isTrail(s) && s !== TRAILS[0]))];
    if (isSkin(raw.skin) && clean.skins.includes(raw.skin)) clean.skin = raw.skin;
    // Saves from before v0.9.1 know neither skins of the characters nor the last clothes: everybody looks as he did.
    clean.clothes = !isHero(clean.skin) ? clean.skin : isClothes(raw.clothes) && clean.skins.includes(raw.clothes) ? raw.clothes : SKINS[0];
    if (Array.isArray(raw.outfits)) clean.outfits = [...new Set(raw.outfits.filter((o) => isOutfit(o) && clean.skins.includes(heroOfLook(o)!)))];
    clean.dressed = parseDressed(raw.dressed, clean.outfits);
    if (isTrail(raw.trail) && clean.trails.includes(raw.trail)) clean.trail = raw.trail;
    clean.perks = parseLevels(raw.perks);
    // A save without the list is older than the new prices, so everything in it was bought at the old ones.
    const early = raw.early ?? { trails: clean.trails, perks: clean.perks };
    clean.early.trails = clean.trails.filter((s) => Array.isArray(early.trails) && early.trails.includes(s));
    clean.early.perks = parseLevels(early.perks, clean.perks);
    // The same for the characters: without the list, all of them were bought at the old prices.
    const { earlyHeroes, midHeroes } = raw;
    clean.earlyHeroes = HEROES.filter((h) => clean.skins.includes(h) && (earlyHeroes === undefined || (Array.isArray(earlyHeroes) && earlyHeroes.includes(h))));
    // A save without the second list is from v0.9.13 or before: whoever is not in the first one was bought at the prices of v0.9.6.
    clean.midHeroes = HEROES.filter((h) => clean.skins.includes(h) && !clean.earlyHeroes.includes(h) && (midHeroes === undefined || (Array.isArray(midHeroes) && midHeroes.includes(h))));
    // A save without this list is from the time when everybody shared the abilities: whoever is owned keeps them. Every save
    // written since then has the list, even an empty one, so this happens once.
    for (const h of HEROES) if (clean.skins.includes(h)) {
      const shared = raw.heroPerks === undefined, levels = shared ? { ...clean.perks } : parseLevels(raw.heroPerks?.[h]), gift = shared ? { ...clean.perks } : parseLevels(raw.gifts?.[h], levels);
      if (Object.keys(levels).length) clean.heroPerks[h] = levels;
      if (Object.keys(gift).length) clean.gifts[h] = gift;
    }
    const { mastered } = raw;
    if (Array.isArray(mastered)) clean.mastered = MASTERS.filter((m) => mastered.includes(m) && (m === SKINS[0] || clean.skins.includes(m)));
    clean.tips = raw.tips !== false;
    if (raw.bonus && typeof raw.bonus === 'object') clean.bonus = { day: count(raw.bonus.day), challenge: count(raw.bonus.challenge) };
    const { daily, duel } = raw;
    if (daily && Number.isSafeInteger(daily.day)) clean.daily = { day: daily.day, ...parseTower(daily, daySeed(daily.day)) };
    if (duel && Number.isSafeInteger(duel.seed) && duel.seed >= 0 && duel.seed <= 0xffffffff) {
      const perks = isPerks(duel.perks) ? duel.perks : 0;
      clean.duel = { seed: duel.seed, target: count(duel.target), ...(perks ? { perks } : {}), ...parseTower(duel, duel.seed, perks) };
    }
  } catch {
    // Damaged data: what could be read is kept, the rest starts clean.
  }
  return clean;
}

/** Storage may be missing or throw (private mode, embedded frame). */
export function loadSave(store: () => TextStore, fallbackLang: Lang): SaveData {
  try {
    const text = store().getItem(KEY);
    if (text && (JSON.parse(text) as { version?: number } | null)?.version === 1) store().setItem(OLD_KEY, text);
    return parseSave(text, fallbackLang);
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
