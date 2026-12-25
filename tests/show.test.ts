import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { SKINS, type Skin } from '../src/meta/looks';
import { SHOWS, type ShowLook } from '../src/view/art/shows';
import { artOf } from '../src/view/art/heroes';
import { isPainted } from '../src/view/art/shows';
import { HEROES } from '../src/core/powers';
import { MOTES, ShowModel, type Body } from '../src/view/hero/showModel';

const paid = SKINS.filter((s) => s !== 'night');
const body = (): Body => ({ x: 5, y: 10, vx: 0, vy: 0, facing: 1, angle: 0, ground: 1, energy: 0 });
/** A wild climb: runs, jumps, flips and landings. */
function climb(look: ShowLook, calm: boolean, share: number, check: (m: ShowModel, b: Body) => void): void {
  const m = new ShowModel(look, calm, share), b = body(), rng = new Rng(3);
  m.reset(b);
  for (let i = 0; i < 1500; i++) {
    const air = i % 60 > 18;
    if (i % 60 === 19) { b.vy = 20 + rng.float() * 20; m.jumped(b); }
    if (i % 60 === 0) { b.vy = 0; m.landed(b); b.facing = -b.facing; }
    b.vx = b.facing * (air ? 9 : 5);
    if (air) b.vy -= 40 / 60;
    b.ground = air ? 0 : 1;
    b.angle = air ? b.angle + 0.2 : 0;
    b.energy = i / 1500;
    b.x += b.vx / 60;
    b.y += b.vy / 60;
    m.step(b);
    check(m, b);
  }
}
const channels = (c: number) => [c >> 16, (c >> 8) & 255, c & 255] as const;

describe('light around a skin', () => {
  it('every bought skin has its own show, and no two are the same', () => {
    expect(SHOWS.night).toBeNull();
    const kinds = paid.map((s) => { const l = SHOWS[s]!; return [l.tail?.frame, !!l.crown, l.wings?.frame ?? !!l.wings, !!l.breath, l.things?.length, !!l.jets, !!l.echo, l.orbit?.frame, l.motes.frame].join(); });
    expect(new Set(kinds).size).toBe(paid.length);
  });
  it('no light of a skin is cold blue: that colour belongs to the gates', () => {
    const cold = (c: number) => { const [r, g, b] = channels(c); return b > 170 && r < 110 && g > 120; };
    for (const s of paid) {
      const l = SHOWS[s]!, all = [parseInt(l.rim.slice(1), 16), l.aura, l.burst.emblem, ...[l.tail, l.crown, l.wings, l.orbit, l.motes, l.burst].flatMap((x) => [...(x?.colours ?? [])]), ...(l.jets ?? []), ...(l.echo ?? [])];
      for (const c of all) expect(cold(c), `${s} ${c.toString(16)}`).toBe(false);
    }
  });
  it.each(paid)('%s: makes nothing new during a climb and stays near the climber', (skin: Skin) => {
    for (const [calm, share] of [[false, 1], [false, 0.35], [true, 1]] as const) {
      let first: readonly unknown[] | null = null, count = 0;
      climb(SHOWS[skin]!, calm, share, (m, b) => {
        first ??= m.glows;
        count = m.glows.length;
        expect(m.glows).toBe(first);
        for (const g of m.glows) if (g.on) {
          if (![g.x, g.y, g.width, g.height, g.turn].every(Number.isFinite) || g.alpha < 0 || g.alpha > 1) throw new Error(`${skin} ${g.frame}`);
          if (g.held && Math.hypot(g.x - b.x, g.y - b.y - 0.625) > 2.7) throw new Error(`${skin}: ${g.frame} is too far away`);
        }
      });
      // Together with the sparks of a combo a weak phone must stay under 100 lights.
      expect(count).toBeLessThan(share < 1 ? 45 : 65);
    }
  });
  it('every painted picture that a character needs is there, and he has all parts of a body', () => {
    for (const id of HEROES) {
      const art = artOf(id)!, names = new Set(art.pieces.map((x) => x.name)), m = new ShowModel(SHOWS[id]!, false);
      for (const g of m.glows) if (isPainted(g.frame)) expect(names.has(g.frame), `${id} ${g.frame}`).toBe(true);
      for (const f of [art.show.motes.frame, art.show.burst.frame]) if (isPainted(f)) expect(names.has(f), `${id} ${f}`).toBe(true);
      expect(names.has('show-emblem')).toBe(true);
    }
    expect(artOf('fox')).toBeNull();
  });
  it('the wheels of the owl stop when the clock is not wound: not only the colour says so', () => {
    const m = new ShowModel(SHOWS.owl!, false), b = body(), wheel = () => m.glows.find((g) => g.frame === 'art-gear')!.turn;
    m.reset(b);
    const turned = (wound: boolean) => { b.wound = wound; for (let i = 0; i < 200; i++) m.step(b); const from = wheel(); m.step(b); return Math.abs(wheel() - from); };
    expect(turned(true)).toBeGreaterThan(0.03);
    expect(turned(false)).toBeLessThan(0.001);
  });
  it('a calm game has no small lights flying around, and nothing trembles', () => {
    for (const s of paid) {
      const m = new ShowModel(SHOWS[s]!, true), b = body();
      m.reset(b);
      m.landed(b);
      for (let i = 0; i < 400; i++) m.step(b);
      const before = m.glows.map((g) => [g.x, g.y, g.width, g.turn, g.on]);
      m.step(b);
      m.glows.forEach((g, i) => { [g.x, g.y, g.width, g.turn].forEach((v, k) => expect(Math.abs(v - (before[i]![k] as number)), s).toBeLessThan(0.004)); });
      expect(m.glows.every((g) => g.held)).toBe(true);
    }
    expect(MOTES).toBeLessThanOrEqual(30);
  });
});
