import { expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { withHero, type HeroId } from '../src/core/powers';
import { play } from './bot';

/**
 * Whole climbs of the average bot, recorded with the rules 18 of v0.9.14: character, abilities (none, or all but Second Chance),
 * tower, floor, checksum of the last state, at most five minutes. The rules 18 took the extra life from the characters: the climbs of Midnight
 * here are still those recorded with the rules 16.
 */
const RULES_18: readonly (readonly [HeroId | 'none', number, number, number, number])[] = [
  ['none', 0, 11, 291, 403772726],
  ['none', 0, 12, 215, 906570079],
  ['none', 0, 13, 563, 4174563900],
  ['paper', 0, 11, 610, 4111885383],
  ['paper', 0, 12, 420, 2796295081],
  ['paper', 0, 13, 362, 2005156876],
  ['golem', 0, 11, 960, 545853320],
  ['golem', 0, 12, 370, 1730100914],
  ['golem', 0, 13, 997, 880778335],
  ['owl', 0, 11, 639, 626443564],
  ['owl', 0, 12, 467, 2110990374],
  ['owl', 0, 13, 1535, 1429227601],
  ['dragon', 0, 11, 1545, 3942803984],
  ['dragon', 0, 12, 1468, 1335473874],
  ['dragon', 0, 13, 431, 357468416],
  ['none', 255, 11, 467, 569619157],
  ['none', 255, 12, 343, 2200627831],
  ['none', 255, 13, 784, 1880838404],
  ['paper', 255, 11, 718, 3019134153],
  ['paper', 255, 12, 1525, 3404494688],
  ['paper', 255, 13, 598, 1716593354],
  ['golem', 255, 11, 1575, 2010756971],
  ['golem', 255, 12, 609, 2871673006],
  ['golem', 255, 13, 964, 108890932],
  ['owl', 255, 11, 1483, 2974877651],
  ['owl', 255, 12, 96, 3761677068],
  ['owl', 255, 13, 370, 2603774456],
  ['dragon', 255, 11, 1690, 3273975228],
  ['dragon', 255, 12, 927, 3616330751],
  ['dragon', 255, 13, 1660, 710607725],
];

it('climbs of every character are the same step by step as recorded with the rules 18', () => {
  for (const [hero, perks, seed, floor, sum] of RULES_18) {
    const sim = play(seed, { jitter: 2, lag: 4, reach: 4 }, 60 * 60 * 5, undefined, withHero(perks, hero === 'none' ? null : hero));
    expect([sim.players[0]!.topFloor, checksum(sim)], `${hero} ${perks} ${seed}`).toEqual([floor, sum]);
  }
}, 240000);
