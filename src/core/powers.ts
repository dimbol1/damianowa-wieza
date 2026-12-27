import { STEP_HZ } from './config';

/**
 * Characters with abilities of their own. Like the abilities from the shop they belong to the run: the number in `perks`
 * holds the levels below `HERO` and the character above it. A run without them follows exactly the rules of `RULES_VERSION`.
 */
export const HEROES = ['paper', 'golem', 'owl', 'dragon'] as const;
export type HeroId = (typeof HEROES)[number];
export const HERO = 1024;

export const heroOf = (perks: number): HeroId | null => (perks < HERO ? null : HEROES[Math.floor(perks / HERO) - 1] ?? null);
export const withHero = (perks: number, hero: HeroId | null): number => perks + HERO * (hero ? HEROES.indexOf(hero) + 1 : 0);
export const is = (p: { perks: number }, hero: HeroId): boolean => p.perks >= HERO && heroOf(p.perks) === hero;

/** What the numbers of `PlayerState.power` mean: golem 1 after a stumble in this combo, owl 1 while the strike of the clock carries him, dragon beats of the wings in this flight. */
export const PAPER = {
  /** Falling with a held jump, j./s. */
  glide: 7,
  /** Turning back in the air, j./s². */
  airTurn: 48,
  /** Steps after leaving an edge in which a jump still works. */
  coyote: 0.25 * STEP_HZ,
} as const;

export const GOLEM = { wallKeep: 1 } as const;

export const OWL = {
  /** Slowest take-off, j./s: from a standstill 2 floors. */
  jump: 19.2,
  /** The clock strikes with every so many jumps of a combo, as often as its face has hours. */
  every: 12,
  /** Take-off speed of that jump, j./s, however fast he runs. Never above `SPRING.most`. */
  strike: 41.2,
} as const;

export const DRAGON = {
  /** Upward speed after a beat of the wings, j./s. */
  beat: 20,
  /** While he rises faster than this, the wings would be wasted. */
  below: 12,
  /** Speeding up in the air, j./s². */
  air: 22,
  /** Two beats in a flight from this combo on. */
  twiceFrom: 50,
} as const;
