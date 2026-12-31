import { expect, it } from 'vitest';
import { STEP_HZ } from '../src/core/config';
import { comboTicks, livesOf, packPerks } from '../src/core/perks';
import { DRAGON, HEROES, MASTER, OWL, PAPER, TALENTS, talentOf, withHero } from '../src/core/powers';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { talentText } from '../src/view/shopPanel';
import { play } from './bot';

it('nobody has less of anything than the character before, and the dragon has the most', () => {
  let last = talentOf(0);
  for (const hero of HEROES) {
    const now = TALENTS[hero];
    for (const key of ['jump', 'run', 'combo'] as const) expect(now[key], `${hero} ${key}`).toBeGreaterThanOrEqual(last[key]);
    expect(now.jump).toBeGreaterThan(last.jump);
    last = now;
  }
  expect(DRAGON.fallTurn).toBeGreaterThan(PAPER.fallTurn);
  expect(DRAGON.airTurn).toBeGreaterThan(PAPER.airTurn);
  expect(DRAGON.jump).toBeGreaterThanOrEqual(OWL.jump);
});
it('bought levels are added to what a character has from the start, and only Second Chance gives lives', () => {
  for (const hero of HEROES) {
    expect(livesOf(withHero(packPerks({ rescue: 3 }), hero))).toBe(3);
    expect(comboTicks(withHero(packPerks({ combo: 1 }), hero)) - comboTicks(withHero(0, hero))).toBeCloseTo(0.4 * STEP_HZ, 5);
  }
  expect([livesOf(0), livesOf(MASTER), livesOf(withHero(0, 'owl') + MASTER), livesOf(withHero(0, 'golem') + MASTER), livesOf(withHero(0, 'dragon') + MASTER)]).toEqual([0, 0, 0, 0, 0]);
});
it('a new character climbs higher than the one before with as few abilities', () => {
  const middle = (hero: (typeof HEROES)[number] | null): number => {
    const floors = Array.from({ length: 11 }, (_, i) => play(i * 7919 + 13, { jitter: 2, lag: 4, reach: 4 }, 60 * 60 * 6, undefined, withHero(0, hero)).players[0]!.topFloor);
    return floors.sort((a, b) => a - b)[5]!;
  };
  const all = [null, HEROES[0], HEROES[1]].map(middle);
  expect(all).toEqual([...all].sort((a, b) => a - b));
}, 240000);
it('the shop tells it in numbers', () => {
  Object.assign(globalThis, { document: globalThis.document ?? { documentElement: { lang: 'pl' } } });
  for (const t of [pl, en]) for (const hero of HEROES) expect(talentText(hero, t)).not.toMatch(/[#@$]|NaN|życi|life/);
  for (const t of [pl, en]) for (const text of Object.values(t.masterText)) expect(text).not.toMatch(/życi|life/);
  expect(talentText('paper', pl)).toContain('42%');
});
