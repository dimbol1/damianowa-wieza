import { PERKS } from '../core/perks';
import { HEROES } from '../core/powers';
import type { Entry, LeaderboardService } from '../services/leaderboard';
import { verifyReplay } from '../services/replay';
import { betterRecords, parseSave, type Levels, type SaveData, type TowerBest } from './save';

/** The first name of the game, kept for good: files exported before v0.7.0 carry it. */
const GAME = 'damianowa-wieza';
const MOST_RUNS = 10;

export async function exportBackup(save: SaveData, board: LeaderboardService): Promise<string> {
  return JSON.stringify({ game: GAME, version: 1, save, runs: await board.top(MOST_RUNS) });
}

/** A ghost from a file must really be able to climb like that. */
function checked<T extends TowerBest>(tower: T | null): T | null {
  if (tower?.replay && !verifyReplay(tower.replay)) tower.replay = null;
  return tower;
}
function joined<T extends TowerBest>(a: T | null, b: T | null, same: (a: T, b: T) => boolean, later: (a: T, b: T) => T): T | null {
  if (!a || !b) return a ?? b;
  if (!same(a, b)) return later(a, b);
  const replay = (a.replay?.result.score ?? -1) >= (b.replay?.result.score ?? -1) ? a.replay : b.replay;
  return { ...a, best: betterRecords(a.best, b.best), replay };
}

/** The settings of the file, and of everything gathered the better of both: nothing is lost and nothing counts twice. */
export function mergeSaves(file: SaveData, here: SaveData): SaveData {
  const higher = (a: Levels = {}, b: Levels = {}): Levels => {
    const out: Levels = {};
    for (const p of PERKS) { const level = Math.max(a[p] ?? 0, b[p] ?? 0); if (level) out[p] = level; }
    return out;
  };
  const each = (a: SaveData['heroPerks'], b: SaveData['heroPerks']): SaveData['heroPerks'] => {
    const out: SaveData['heroPerks'] = {};
    for (const h of HEROES) if (a[h] || b[h]) out[h] = higher(a[h], b[h]);
    return out;
  };
  // Everybody the file knows looks as in the file, the others as here.
  const dressed: SaveData['dressed'] = {};
  for (const h of HEROES) { const worn = (file.skins.includes(h) ? file : here).dressed[h]; if (worn) dressed[h] = worn; }
  // Bought on both sides at different prices: the lowest one counts.
  const earlyHeroes = HEROES.filter((h) => file.earlyHeroes.includes(h) || here.earlyHeroes.includes(h));
  return {
    ...file,
    records: betterRecords(file.records, here.records),
    boosted: betterRecords(file.boosted, here.boosted),
    total: Math.max(file.total, here.total),
    gathered: Math.max(file.gathered, here.gathered),
    missions: here.missions.next >= file.missions.next ? here.missions : file.missions,
    skins: [...new Set([...file.skins, ...here.skins])],
    outfits: [...new Set([...file.outfits, ...here.outfits])],
    dressed,
    trails: [...new Set([...file.trails, ...here.trails])],
    perks: higher(file.perks, here.perks),
    heroPerks: each(file.heroPerks, here.heroPerks),
    gifts: each(file.gifts, here.gifts),
    mastered: [...new Set([...file.mastered, ...here.mastered])],
    early: { trails: [...new Set([...file.early.trails, ...here.early.trails])], perks: higher(file.early.perks, here.early.perks) },
    earlyHeroes,
    midHeroes: HEROES.filter((h) => !earlyHeroes.includes(h) && (file.midHeroes.includes(h) || here.midHeroes.includes(h))),
    daily: joined(checked(file.daily), here.daily, (a, b) => a.day === b.day, (a, b) => (a.day > b.day ? a : b)),
    duel: joined(checked(file.duel), here.duel, (a, b) => a.seed === b.seed && a.perks === b.perks, (_, b) => b),
    tips: file.tips && here.tips,
    // The later day of both: what one of them was paid for, the other is not paid for again.
    ...(file.bonus || here.bonus ? { bonus: { day: Math.max(file.bonus?.day ?? 0, here.bonus?.day ?? 0), challenge: Math.max(file.bonus?.challenge ?? 0, here.bonus?.challenge ?? 0) } } : {}),
  };
}

/** Adds a backup to what is already here, so an old file never lowers a record. Returns null for a foreign file. */
export async function importBackup(text: string, current: SaveData, board: LeaderboardService): Promise<SaveData | null> {
  let raw: { game?: string; version?: number; save?: unknown; runs?: Entry[] } | null;
  try {
    raw = JSON.parse(text) as typeof raw;
  } catch {
    return null;
  }
  if (raw?.game !== GAME || raw.version !== 1) return null;
  const save = mergeSaves(parseSave(JSON.stringify(raw.save ?? null), current.lang), current);
  // The board plays every run again, so an edited file cannot put a false one there.
  if (Array.isArray(raw.runs)) for (const run of raw.runs.slice(0, MOST_RUNS)) await board.submit(run);
  return save;
}
