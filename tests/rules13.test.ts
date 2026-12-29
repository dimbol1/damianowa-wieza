import { expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { withHero, type HeroId } from '../src/core/powers';
import { play } from './bot';

/**
 * Whole climbs of the average bot, recorded with the rules 13 of v0.8.2: character, abilities, tower, floor, checksum of the
 * last state. The rules 14 changed only the owl, so nobody else may differ, not even in one step.
 */
const RULES_13: readonly (readonly [HeroId | 'none', number, number, number, number])[] = [
  ['none', 0, 11, 503, 2014805659],
  ['none', 0, 12, 61, 3154004823],
  ['none', 0, 13, 540, 1206100567],
  ['paper', 0, 11, 512, 2097098620],
  ['paper', 0, 12, 403, 4107781000],
  ['paper', 0, 13, 328, 206446631],
  ['golem', 0, 11, 643, 617413992],
  ['golem', 0, 12, 268, 2412638217],
  ['golem', 0, 13, 357, 1994043109],
  ['dragon', 0, 11, 488, 1104829253],
  ['dragon', 0, 12, 229, 1801699964],
  ['dragon', 0, 13, 254, 2825546942],
];
/**
 * The same with all abilities but Second Chance, recorded with the rules 14 of v0.9.1. The rules 15 changed only what happens
 * at a rescue, and none of these climbs meets one (CTRL+Z lies above floor 1500).
 */
const RULES_14: typeof RULES_13 = [
  ['none', 255, 11, 992, 3854078116],
  ['none', 255, 12, 596, 635529848],
  ['none', 255, 13, 179, 1678977],
  ['paper', 255, 11, 419, 2230807249],
  ['paper', 255, 12, 558, 2846103614],
  ['paper', 255, 13, 710, 3299350963],
  ['golem', 255, 11, 164, 4059474904],
  ['golem', 255, 12, 65, 2659585325],
  ['golem', 255, 13, 735, 2595113597],
  ['owl', 255, 11, 1486, 2475831458],
  ['owl', 255, 12, 775, 3430624639],
  ['owl', 255, 13, 113, 2297049908],
  ['dragon', 255, 11, 592, 141610975],
  ['dragon', 255, 12, 53, 851734774],
  ['dragon', 255, 13, 984, 519767091],
];

it('a climb without the owl is the same step by step as with the rules 13, and one without a rescue as with the rules 14', () => {
  for (const [hero, perks, seed, floor, sum] of [...RULES_13, ...RULES_14]) {
    const sim = play(seed, { jitter: 2, lag: 4, reach: 4 }, 60 * 60 * 60, undefined, withHero(perks, hero === 'none' ? null : hero));
    expect([sim.players[0]!.topFloor, checksum(sim)], `${hero} ${perks} ${seed}`).toEqual([floor, sum]);
  }
}, 240000);
