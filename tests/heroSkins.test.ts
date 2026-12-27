import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/core/powers';
import { HERO_ART } from '../src/view/art/heroes';
import { HERO_SKINS } from '../src/view/art/heroes/skins';
import { isPainted } from '../src/view/art/shows';
import { ShowModel, type Body } from '../src/view/hero/showModel';

const all = HEROES.flatMap((hero) => Object.entries(HERO_SKINS[hero]).map(([id, art]) => ({ hero, id, art })));
const cold = (c: number): boolean => (c & 255) > 170 && c >> 16 < 110 && ((c >> 8) & 255) > 120;

/** The two dearest of everybody shine and move, the last one most of all. */
describe('skins of the characters', () => {
  it('five for everybody', () => { for (const hero of HEROES) expect(Object.keys(HERO_SKINS[hero]).length).toBe(5); });
  it('the fourth has a show of its own, the fifth also changes its colours and leaves them behind', () => {
    for (const hero of HEROES) {
      const [, , , wow, premium] = Object.values(HERO_SKINS[hero]).map((a) => a.show);
      expect(wow!.fx && wow!.ring).toBeTruthy();
      expect(premium!.fx && premium!.ring && premium!.rimCycle && premium!.fountain && premium!.echo).toBeTruthy();
    }
  });
  it.each(all)('$hero, $id: what tells about his power stays as it was', ({ hero, art }) => {
    const now = art.show, was = HERO_ART[hero].show;
    expect(now.wings).toEqual(was.wings);
    expect(now.things).toEqual(was.things);
    if (hero === 'golem') expect(now.orbit).toEqual(was.orbit);
  });
  it.each(all)('$hero, $id: has all his pictures, no cold blue light, and stays near', ({ art }) => {
    const l = art.show, names = new Set(art.pieces.map((p) => p.name)), model = new ShowModel(l, false);
    for (const f of [...model.glows.map((g) => g.frame), l.motes.frame, l.burst.frame]) {
      if (isPainted(f)) expect(names.has(f), f).toBe(true);
      // The flame is baked only for those who leave flames behind.
      if (f === 'show-flame') expect(l.motes.frame).toBe('show-flame');
    }
    if (l.breath || l.fountain?.frame === 'show-flame') expect(l.motes.frame).toBe('show-flame');
    for (const c of [parseInt(l.rim.slice(1), 16), l.aura, l.burst.emblem, ...[l.tail, l.crown, l.orbit, l.motes, l.burst, l.breath, l.rimCycle, l.foil, l.fountain, ...(l.fx ?? [])].flatMap((x) => [...(x?.colours ?? [])]), ...(l.ring ?? []), ...(l.echo ?? [])]) expect(cold(c), c.toString(16)).toBe(false);
    expect(model.glows.length).toBeLessThan(65);
    expect(new ShowModel(l, false, 0.35).glows.length).toBeLessThan(45);
    for (const f of [l.ring && 'show-ring', ...(l.fx ?? []).map((x) => x.frame)]) if (f?.startsWith('show-') && f !== 'show-flame') expect(names.has(f as 'show-ring'), f).toBe(true);
    const b: Body = { x: 5, y: 10, vx: 0, vy: 0, facing: 1, angle: 0, ground: 1, energy: 0 };
    model.reset(b);
    for (let i = 0; i < 900; i++) {
      const air = i % 60 > 18;
      if (i % 60 === 19) { b.vy = 24; model.jumped(b); }
      if (i % 60 === 0) { b.vy = 0; b.facing = -b.facing; model.landed(b); }
      b.vx = b.facing * (air ? 9 : 5); if (air) b.vy -= 40 / 60;
      b.ground = air ? 0 : 1; b.energy = i / 900; b.x += b.vx / 60; b.y += b.vy / 60;
      model.step(b);
      for (const g of model.glows) if (g.on && g.held) expect(Math.hypot(g.x - b.x, g.y - b.y - 0.625)).toBeLessThan(2.7);
    }
  });
});
