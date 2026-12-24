import type { Entry, LeaderboardService } from '../services/leaderboard';
import { betterRecords, parseSave, type SaveData } from './save';

const GAME = 'damianowa-wieza';
const MOST_RUNS = 10;

export async function exportBackup(save: SaveData, board: LeaderboardService): Promise<string> {
  return JSON.stringify({ game: GAME, version: 1, save, runs: await board.top(MOST_RUNS) });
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
  const save = parseSave(JSON.stringify(raw.save ?? null), current.lang);
  save.records = betterRecords(save.records, current.records);
  // The board plays every run again, so an edited file cannot put a false one there.
  if (Array.isArray(raw.runs)) for (const run of raw.runs.slice(0, MOST_RUNS)) await board.submit(run);
  return save;
}
