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
  ['none', 1023, 11, 1390, 1113592442],
  ['none', 1023, 12, 1042, 2773914620],
  ['none', 1023, 13, 913, 3638565570],
  ['paper', 0, 11, 512, 2097098620],
  ['paper', 0, 12, 403, 4107781000],
  ['paper', 0, 13, 328, 206446631],
  ['paper', 1023, 11, 959, 329050510],
  ['paper', 1023, 12, 844, 2578262643],
  ['paper', 1023, 13, 1046, 2969065464],
  ['golem', 0, 11, 643, 617413992],
  ['golem', 0, 12, 268, 2412638217],
  ['golem', 0, 13, 357, 1994043109],
  ['golem', 1023, 11, 2003, 784181799],
  ['golem', 1023, 12, 690, 2591014421],
  ['golem', 1023, 13, 1114, 1635128030],
  ['dragon', 0, 11, 488, 1104829253],
  ['dragon', 0, 12, 229, 1801699964],
  ['dragon', 0, 13, 254, 2825546942],
  ['dragon', 1023, 11, 3244, 2982816680],
  ['dragon', 1023, 12, 618, 1777713391],
  ['dragon', 1023, 13, 1753, 297375701],
];

it('a climb without the owl is the same step by step as with the rules 13', () => {
  for (const [hero, perks, seed, floor, sum] of RULES_13) {
    const sim = play(seed, { jitter: 2, lag: 4, reach: 4 }, 60 * 60 * 60, undefined, withHero(perks, hero === 'none' ? null : hero));
    expect([sim.players[0]!.topFloor, checksum(sim)], `${hero} ${perks} ${seed}`).toEqual([floor, sum]);
  }
}, 120000);
