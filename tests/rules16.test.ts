import { expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { withHero, type HeroId } from '../src/core/powers';
import { play } from './bot';

/**
 * Whole climbs of the average bot, recorded with the rules 16 of v0.9.8: character, abilities (none, or all but Second Chance),
 * tower, floor, checksum of the last state. The rules 16 changed only the steering in the air: with the numbers of v0.9.7 put
 * back, 300 climbs of all characters were the same as in v0.9.7 in every step.
 */
const RULES_16: readonly (readonly [HeroId | 'none', number, number, number, number])[] = [
  ['none', 0, 11, 291, 403772726],
  ['none', 0, 12, 215, 906570079],
  ['none', 0, 13, 563, 4174563900],
  ['paper', 0, 11, 212, 1106179956],
  ['paper', 0, 12, 263, 417134093],
  ['paper', 0, 13, 342, 915607180],
  ['golem', 0, 11, 545, 2974854149],
  ['golem', 0, 12, 582, 4039626168],
  ['golem', 0, 13, 321, 27327083],
  ['owl', 0, 11, 784, 2964456614],
  ['owl', 0, 12, 686, 3478599271],
  ['owl', 0, 13, 783, 2430670769],
  ['dragon', 0, 11, 328, 148144427],
  ['dragon', 0, 12, 411, 3578992887],
  ['dragon', 0, 13, 285, 1692647803],
  ['none', 255, 11, 467, 569619157],
  ['none', 255, 12, 343, 2200627831],
  ['none', 255, 13, 784, 1880838404],
  ['paper', 255, 11, 270, 631750453],
  ['paper', 255, 12, 213, 1238286084],
  ['paper', 255, 13, 1222, 2982768438],
  ['golem', 255, 11, 258, 1603411938],
  ['golem', 255, 12, 110, 2930949645],
  ['golem', 255, 13, 58, 1914862139],
  ['owl', 255, 11, 1110, 163613828],
  ['owl', 255, 12, 258, 1753112798],
  ['owl', 255, 13, 704, 3926195487],
  ['dragon', 255, 11, 1639, 3160790439],
  ['dragon', 255, 12, 1422, 269650173],
  ['dragon', 255, 13, 1529, 4106786871],
];

it('climbs of every character are the same step by step as recorded with the rules 16', () => {
  for (const [hero, perks, seed, floor, sum] of RULES_16) {
    const sim = play(seed, { jitter: 2, lag: 4, reach: 4 }, 60 * 60 * 60, undefined, withHero(perks, hero === 'none' ? null : hero));
    expect([sim.players[0]!.topFloor, checksum(sim)], `${hero} ${perks} ${seed}`).toEqual([floor, sum]);
  }
}, 240000);
