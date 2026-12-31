import { WALL_KICK, COMBO, STEP_HZ } from './config';
import { HERO, HEROES, heroOf, MASTER, masterLives, RECALL, talentOf } from './powers';

/**
 * Abilities bought in the game. A run without them follows exactly the rules of `RULES_VERSION`; what a run had is part of it,
 * so its replay gives the same result. A player keeps all levels in one number: two bits for each ability, in this order.
 */
export const PERKS = ['combo', 'run', 'jump', 'wall', 'rescue'] as const;
export type Perk = (typeof PERKS)[number];
export const PERK_LEVELS = 3;
/** All five on their highest level. */
export const PERKS_MOST = 1023;

/** What every level gives, level 0 first. */
export const PERK = {
  /** Seconds added to the combo bar. */
  combo: [0, 0.4, 0.8, 1.2],
  /** Added to the acceleration on a platform, j./s². */
  run: [0, 2, 4, 6],
  /** Added to the take-off speed, j./s. */
  jump: [0, 0.8, 1.6, 2.4],
  /** Floors of combo that light the walls for a kick. */
  wall: [COMBO.tiers[WALL_KICK.fromTier - 1]!, 6, 2, 0],
  /** Rescues in one climb. */
  rescue: [0, 1, 2, 3],
} as const;

/** Speed of the rope that pulls a falling player back into the view, j./s. */
export const RESCUE_SPEED = 32;

const DIVISOR = [1, 4, 16, 64, 256] as const;

export function perkLevel(perks: number, perk: Perk): number {
  return perks === 0 ? 0 : Math.floor(perks / DIVISOR[PERKS.indexOf(perk)]!) % 4;
}
export function packPerks(levels: Readonly<Partial<Record<Perk, number>>>): number {
  let sum = 0;
  PERKS.forEach((p, i) => { sum += Math.max(0, Math.min(PERK_LEVELS, Math.floor(levels[p] ?? 0))) * DIVISOR[i]!; });
  return sum;
}
/** Levels with or without a character and his mastery (`powers.ts`). */
export const isPerks = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < (heroOf(v as number) === 'dragon' ? 2 : 1) * RECALL && (v as number) % MASTER < HERO * (HEROES.length + 1);

/** Length of the full combo bar, steps. */
export const comboTicks = (perks: number): number => Math.floor((COMBO.timeS + PERK.combo[perkLevel(perks, 'combo')]! + talentOf(perks).combo) * STEP_HZ + 0.5);
/** How many falls the rope may undo in one climb. */
export const livesOf = (perks: number): number => PERK.rescue[perkLevel(perks, 'rescue')]! + talentOf(perks).lives + masterLives(perks);
/** Do the walls throw this player back now? */
export const wallsLit = (perks: number, comboFloors: number): boolean => comboFloors >= PERK.wall[perkLevel(perks, 'wall')]!;
