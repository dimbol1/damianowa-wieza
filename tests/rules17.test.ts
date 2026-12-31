import { expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { withHero, type HeroId } from '../src/core/powers';
import { play } from './bot';

/**
 * Whole climbs of the average bot, recorded with the rules 17 of v0.9.9: character, abilities (none, or all but Second Chance),
 * tower, floor, checksum of the last state, at most five minutes. The rules 17 changed the characters and the first rescue: the climbs of Midnight
 * here are still those recorded with the rules 16.
 */
const RULES_17: readonly (readonly [HeroId | 'none', number, number, number, number])[] = [
  ['none', 0, 11, 291, 403772726],
  ['none', 0, 12, 215, 906570079],
  ['none', 0, 13, 563, 4174563900],
  ['paper', 0, 11, 661, 3984583949],
  ['paper', 0, 12, 641, 1086611340],
  ['paper', 0, 13, 524, 103745715],
  ['golem', 0, 11, 1362, 545192254],
  ['golem', 0, 12, 438, 2294048151],
  ['golem', 0, 13, 1319, 3770984739],
  ['owl', 0, 11, 1441, 2536485076],
  ['owl', 0, 12, 606, 222157315],
  ['owl', 0, 13, 1535, 1429227601],
  ['dragon', 0, 11, 1545, 3942803984],
  ['dragon', 0, 12, 1468, 1335473874],
  ['dragon', 0, 13, 1455, 1729704651],
  ['none', 255, 11, 467, 569619157],
  ['none', 255, 12, 343, 2200627831],
  ['none', 255, 13, 784, 1880838404],
  ['paper', 255, 11, 1185, 705837733],
  ['paper', 255, 12, 1525, 3404494688],
  ['paper', 255, 13, 921, 2289542113],
  ['golem', 255, 11, 1575, 2010756971],
  ['golem', 255, 12, 1612, 391181668],
  ['golem', 255, 13, 974, 4170362014],
  ['owl', 255, 11, 1615, 1029102658],
  ['owl', 255, 12, 506, 3507179465],
  ['owl', 255, 13, 370, 704068551],
  ['dragon', 255, 11, 1690, 3273975228],
  ['dragon', 255, 12, 1568, 1609807814],
  ['dragon', 255, 13, 1660, 710607725],
];

it('climbs of every character are the same step by step as recorded with the rules 17', () => {
  for (const [hero, perks, seed, floor, sum] of RULES_17) {
    const sim = play(seed, { jitter: 2, lag: 4, reach: 4 }, 60 * 60 * 5, undefined, withHero(perks, hero === 'none' ? null : hero));
    expect([sim.players[0]!.topFloor, checksum(sim)], `${hero} ${perks} ${seed}`).toEqual([floor, sum]);
  }
}, 240000);
