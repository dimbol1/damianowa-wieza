import { STEP_HZ } from './config';

/**
 * Characters with abilities of their own. Like the abilities from the shop they belong to the run: the number in `perks`
 * holds the levels below `HERO` and the character above it. A run without them follows exactly the rules of `RULES_VERSION`.
 */
export const HEROES = ['paper', 'golem', 'owl', 'dragon'] as const;
export type HeroId = (typeof HEROES)[number];
export const HERO = 1024;
/** Added on top of the character: whoever climbs has mastered him. Without it a climb follows the rules from before there was mastery. */
export const MASTER = 8 * HERO;
/** Added for the dragon since v0.9.4: a press while he rises too fast for his wings waits until they can beat. Climbs from before play on without it. */
export const RECALL = 2 * MASTER;
export const recalls = (p: { perks: number }): boolean => p.perks >= RECALL;

export const heroOf = (perks: number): HeroId | null => (perks < HERO ? null : HEROES[Math.floor((perks % MASTER) / HERO) - 1] ?? null);
export const withHero = (perks: number, hero: HeroId | null): number => perks + HERO * (hero ? HEROES.indexOf(hero) + 1 : 0);
export const is = (p: { perks: number }, hero: HeroId): boolean => p.perks >= HERO && heroOf(p.perks) === hero;
export const isMaster = (perks: number): boolean => perks % RECALL >= MASTER;
/** Null: the basic one. */
export const masters = (p: { perks: number }, hero: HeroId | null): boolean => isMaster(p.perks) && heroOf(p.perks) === hero;

/**
 * What every character brings along from the first climb, on top of the levels bought for him: extra take-off speed, j./s, extra acceleration
 * on a platform, j./s², seconds of the combo bar and extra lives. None has less of anything than the one before, so a new one is never a step back.
 */
export interface Talent { jump: number; run: number; combo: number; lives: number }
const NONE: Talent = { jump: 0, run: 0, combo: 0, lives: 0 };
export const TALENTS: Readonly<Record<HeroId, Talent>> = {
  paper: { jump: 1.8, run: 5, combo: 0.4, lives: 1 },
  golem: { jump: 1.9, run: 5.5, combo: 0.5, lives: 1 },
  owl: { jump: 2, run: 6, combo: 0.6, lives: 1 },
  dragon: { jump: 2.4, run: 7, combo: 0.8, lives: 1 },
};
/** Mastery of these two also brings one more life. */
export const masterLives = (perks: number): number => (isMaster(perks) && ['golem', 'dragon'].includes(heroOf(perks) ?? '') ? 1 : 0);
export const talentOf = (perks: number): Talent => { const hero = heroOf(perks); return hero ? TALENTS[hero] : NONE; };

/** What the numbers of `PlayerState.power` mean: golem the stumbles in this combo, paper 1 after the lift of a master in this flight, owl 1 while the strike of the clock carries him, dragon beats of the wings in this flight. */
/** The basic one has no power of his own, only the one that mastery gives: he jumps as if the combo stood so many thresholds higher. */
export const NIGHT = { ahead: 1 } as const;

export const PAPER = {
  /** Falling with a held jump, j./s. */
  glide: 7,
  /** Mastered: opening the wings lifts once in a flight, upward speed, j./s. */
  masterLift: 23,
  /** Turning back in the air on the way up and while falling, j./s². */
  airTurn: 56,
  fallTurn: 64,
  /** Steps after leaving an edge in which a jump still works. */
  coyote: 0.25 * STEP_HZ,
} as const;

export const GOLEM = { wallKeep: 1, /** Stumbles that a combo survives. */ stumbles: 3, masterStumbles: 5 } as const;

export const OWL = {
  /** Slowest take-off, j./s: from a standstill 3 floors. */
  jump: 23.4,
  /** The clock strikes with every so many jumps of a combo, as often as its face has hours. */
  every: 12,
  /** Mastered: at the full and at the half hour. */
  masterEvery: 6,
  /** Take-off speed of that jump, j./s, however fast he runs. Never above `SPRING.most`. */
  strike: 41.2,
} as const;

export const DRAGON = {
  /** Upward speed after a beat of the wings, j./s. */
  beat: 20,
  masterBeat: 26,
  /** While he rises faster than this, the wings would be wasted. */
  below: 12,
  /** Speeding up in the air on the way up and while falling, j./s². */
  air: 27,
  fall: 31,
  /** Turning back in the air: even quicker than the crane. */
  airTurn: 58,
  fallTurn: 66,
  /** Slowest take-off, j./s, the same as of the owl, and walls take no speed. */
  jump: 23.4,
  wallKeep: 1,
  /** Two beats in a flight from this combo on. */
  twiceFrom: 40,
} as const;
