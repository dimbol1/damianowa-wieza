import { describe, expect, it } from 'vitest';
import { COMBO, ZONES } from '../src/core/config';
import { comboTier } from '../src/core/combo';
import { SCENERY_ARTS } from '../src/view/art/sceneryArt';
import { Director, MAX_LAYERS, PART, beatAt, swell } from '../src/view/scenery/director';
import { FlashGuard, MAX_FLASHES, SIGN_FLICKER } from '../src/view/scenery/flash';
import { Kind } from '../src/core/elements';
import { floorY, platformAt, zoneIndex } from '../src/core/tower';
import { hasDeepWidth, pieceOf, PIECES, ROW_COUNT, slipOf } from '../src/view/art/deepPlatforms';
import { HALFWAY } from '../src/view/art/platformArt';
import { PIECE } from '../src/view/art/trackArt';
import { TRACKS } from '../src/view/art/trackColours';
import { SKIES } from '../src/view/sky/shaders';
import { ZONE_SPECS, zoneArts } from '../src/view/scenery/zones';
import { play } from './bot';

const channels = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];

describe('zones as data', () => {
  it('every layer has a drawing, every zone starts with a beat', () => {
    for (const z of ZONE_SPECS) {
      expect(z.beats[0]!.from).toBe(0);
      for (const b of z.beats) {
        expect(b.layers.length).toBe(MAX_LAYERS);
        for (const l of b.layers) {
          if (l?.mode === 'sky') { expect(SKIES[l.art], l.art).toBeDefined(); expect(b.sky, z.id).toBeDefined(); }
          else if (l && !['drones', 'beams', 'fireworks', 'meteors'].includes(l.mode)) expect(SCENERY_ARTS[l.art], l.art).toBeDefined();
        }
      }
    }
  });
  it('all ten zones are described, each with its own song, colours and pictures', () => {
    expect(ZONE_SPECS.length).toBe(ZONES.length);
    expect(new Set(ZONE_SPECS.map((z) => z.song)).size).toBe(ZONES.length);
    expect(new Set(ZONE_SPECS.map((z) => z.palette.main)).size).toBe(ZONES.length);
    // Only the rain falls in more than one zone.
    const seen = new Map<string, number>();
    ZONE_SPECS.forEach((_, i) => zoneArts(i).forEach((a) => seen.set(a, (seen.get(a) ?? 0) + 1)));
    expect([...seen].filter(([, n]) => n > 1).map(([a]) => a)).toEqual(['rain']);
    for (const z of ZONE_SPECS) expect(z.climax.floor).toBeLessThan((ZONES[ZONE_SPECS.indexOf(z) + 1] ?? Infinity) - ZONES[ZONE_SPECS.indexOf(z)]!);
  });
  it('no main or second colour of a zone is the cold blue of the gates', () => {
    const cold = (c: number) => { const [r, g, b] = channels(c); return b! > 170 && r! < 110 && g! > 120; };
    for (const z of ZONE_SPECS) {
      for (const p of [z.palette, ...z.beats.map((b) => b.palette ?? {})]) for (const c of [p.main, p.accent]) if (c !== undefined) expect(cold(c), z.id).toBe(false);
      if (z.endless) for (let i = 0; i < 400; i++) { const { palette } = z.endless(i); for (const c of [palette.main, palette.accent]) expect(cold(c), `part ${i}`).toBe(false); }
    }
  });
  it.each([[900, 24], [2500, 60]])('from floor %i on nothing looks the same twice in a row', (from, parts) => {
    const d = new Director(), seen = new Set<string>();
    d.reset(from);
    for (let part = 0; part < parts; part++) {
      for (let i = 0; i < 300; i++) d.step(from + part * PART, 0);
      seen.add(`${d.main} ${d.accent} ${d.sky.map((v) => v.toFixed(1)).join()}`);
    }
    expect(seen.size).toBeGreaterThan(parts - 5);
  });
  it('something new happens at least every 16 floors', () => {
    let last = 0, before = '';
    for (let f = 0; f < 1600; f++) {
      const zone = zoneIndex(f), now = `${zone}/${beatAt(zone, f - ZONES[zone]!)}`;
      if (now !== before) { expect(f - last).toBeLessThanOrEqual(16); last = f; before = now; }
    }
  });
});

describe('track', () => {
  it('every zone has its own look, and borders of zones fit the pieces of the pillars', () => {
    expect(TRACKS.length).toBe(ZONES.length);
    expect(new Set(TRACKS.map((t) => t.a)).size).toBe(ZONES.length);
    for (const z of ZONES) expect(floorY(z) % PIECE).toBe(0);
    HALFWAY.forEach((f, i) => { expect(f).toBeGreaterThan(ZONES[i]!); expect(f).toBeLessThan(ZONES[i + 1] ?? Infinity); });
  });
  it('no tube is cold blue: that light belongs to the gates', () => {
    for (const t of TRACKS) for (const c of [t.a, t.b]) {
      const [r, , b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(b! > 180 && r! < 110, c).toBe(false);
    }
  });
});

describe('platforms of the two highest zones', () => {
  it('every plain platform there has a picture of its own width', () => {
    for (let seed = 1; seed <= 6; seed++) for (let f = 1500; f < 6000; f++) {
      const p = platformAt(seed, f), width = p.right - p.left;
      if (p.kind !== Kind.Plain) continue;
      expect(hasDeepWidth(width), `floor ${f}: ${width}`).toBe(true);
      if (f < 2500) { expect(width).not.toBe(3.5); expect(pieceOf(f, width)).toBeLessThan(PIECES); }
    }
  });
  it('the old platforms repeat together with the layout: four of them, three times', () => {
    for (let step = 0; step < 4; step++) {
      const all = [0, 4, 8].map((by) => pieceOf(1526 + step + by, 3));
      expect(new Set(all).size).toBe(1);
      expect(pieceOf(1538 + step, 3)).not.toBe(all[0]);
    }
  });
  it('torn rows slide and never jump, and stay near their place', () => {
    for (let row = 0; row < ROW_COUNT; row++) for (const floor of [1501, 1777, 2499]) {
      let last = slipOf(row, floor, 0, 0);
      for (let age = 1; age < 1500; age++) {
        const now = slipOf(row, floor, age, 0);
        expect(Math.abs(now - last)).toBeLessThan(0.06);
        expect(Math.abs(now)).toBeLessThan(0.5);
        last = now;
      }
    }
  });
  it('the big moment of a moving picture grows softly', () => {
    for (let c = 1; c > 0; c -= 1 / 150) expect(Math.abs(swell(c) - swell(c - 1 / 150))).toBeLessThan(0.08);
  });
});

describe('director', () => {
  it('never shows more than 4 layers and never jumps, on any way up', () => {
    for (const steps of [3, 11, 40]) {
      const d = new Director();
      let old = { fades: d.slots.map((s) => s.fade), layers: d.slots.map((s) => s.layer), main: d.main };
      for (let t = 0; t < (steps === 40 ? 260 : 1100) * steps; t++) {
        const floor = Math.floor(t / steps);
        d.step(floor, comboTier(floor));
        expect(d.active).toBeLessThanOrEqual(MAX_LAYERS);
        d.slots.forEach((s, i) => {
          // An empty place has nothing to fade.
          if (!old.layers[i]) return;
          expect(Math.abs(s.fade - old.fades[i]!)).toBeLessThan(0.03);
          // A picture is only replaced in the dark.
          if (s.layer !== old.layers[i]) expect(Math.min(s.fade, old.fades[i]!)).toBeLessThan(0.03);
        });
        channels(d.main).forEach((v, i) => expect(Math.abs(v - channels(old.main)[i]!)).toBeLessThanOrEqual(3));
        old = { fades: d.slots.map((s) => s.fade), layers: d.slots.map((s) => s.layer), main: d.main };
      }
    }
  });
  it('the passage from the street to the roofs takes 3 to 5 seconds', () => {
    const d = new Director();
    for (let i = 0; i < 400; i++) d.step(49, 0);
    let steps = 0;
    const done = () => d.zone === 1 && d.main === ZONE_SPECS[1]!.palette.main && d.slots.every((s, i) => s.layer === ZONE_SPECS[1]!.beats[0]!.layers[i] && s.fade === 1);
    while (!done() && steps < 999) { d.step(50, 0); steps++; }
    expect(steps / 60).toBeGreaterThanOrEqual(3);
    expect(steps / 60).toBeLessThanOrEqual(5);
  });
  it('a fall never turns the world back', () => {
    const d = new Director();
    for (let i = 0; i < 300; i++) d.step(55, 0);
    for (let i = 0; i < 300; i++) d.step(45, 0);
    expect(d.zone).toBe(1);
  });
  it('slow phones get fewer layers, but still every zone and beat', () => {
    const d = new Director(2);
    d.reset(0);
    expect(d.active).toBe(2);
    const seen = new Set<string>();
    for (let t = 0; t < 1000 * 30; t++) { d.step(Math.floor(t / 30), 0); expect(d.active).toBeLessThanOrEqual(2); seen.add(d.slots.map((s) => s.layer?.art).join()); }
    expect(seen.size).toBeGreaterThanOrEqual(25);
  });
  it('every zone has its big moment', () => {
    const d = new Director(), at: number[] = [];
    for (let t = 0; t < 2700 * 20; t++) { const f = Math.floor(t / 20); d.step(f, 0); if (d.climaxNow) at.push(f); }
    expect(at[0]).toBe(0);
    expect(at.filter((f) => f >= 50 && f < 120).length).toBe(1);
    ZONES.forEach((from, i) => expect(at.some((f) => f >= from && f < (ZONES[i + 1] ?? Infinity)), `zone ${i}`).toBe(true));
  });
  it('energy and music grow with every threshold', () => {
    let energy = -1, loud = -1;
    for (let tier = 0; tier <= COMBO.tiers.length; tier++) {
      const d = new Director();
      for (let i = 0; i < 600; i++) d.step(0, tier);
      const sum = Object.values(d.mix).reduce((a, b) => a + b, 0);
      expect(d.energy).toBeGreaterThan(energy);
      expect(sum).toBeGreaterThanOrEqual(loud);
      energy = d.energy;
      loud = sum;
    }
    expect(loud).toBeGreaterThan(4);
  });
});

describe('pace of the background', () => {
  const run = (d: Director, floor: number, tier: number, steps: number): number[] => Array.from({ length: steps }, () => { d.step(floor, tier); return d.pace; });
  it('only the clouds and the storm keep it in the longest combo, and the light still follows', () => {
    expect(ZONE_SPECS.filter((z) => z.steady).map((z) => z.id)).toEqual(['clouds', 'storm']);
    ZONES.forEach((from, i) => {
      const d = new Director();
      d.reset(from);
      const pace = run(d, from, COMBO.tiers.length, 600);
      if (ZONE_SPECS[i]!.steady) expect(new Set(pace)).toEqual(new Set([1])); else expect(pace[599]).toBeCloseTo(2.6, 3);
      expect(d.energy).toBeGreaterThan(0.99);
    });
  });
  it('a gate changes it softly, into a steady zone and out of it', () => {
    const d = new Director();
    d.reset(ZONES[1]);
    let last = run(d, ZONES[1], 8, 600)[599]!;
    for (const [floor, to] of [[ZONES[2], 1], [ZONES[3], 1], [ZONES[4], 2.6]] as const) {
      for (const now of run(d, floor, 8, 200)) { expect(Math.abs(now - last)).toBeLessThan(0.02); last = now; }
      expect(last).toBeCloseTo(to, 3);
    }
  });
});

const mostInSecond = (times: number[], second: number) => Math.max(0, ...times.map((t) => times.filter((v) => v >= t && v < t + second).length));

describe('flashes', () => {
  it('at most 2 in any second, whatever happens', () => {
    const g = new FlashGuard(), at: number[] = [];
    for (let t = 0; t < 2000; t++) { g.step(); if ((t * 7919) % 5 < 2 && g.allow()) at.push(t); }
    expect(at.length).toBeGreaterThan(50);
    expect(mostInSecond(at, 60)).toBeLessThanOrEqual(MAX_FLASHES);
  });
  it('a restart does not open a way around the limit, and turned off means none', () => {
    const g = new FlashGuard();
    for (let i = 0; i < 9; i++) g.allow();
    expect(g.allow()).toBe(false);
    g.enabled = false;
    for (let i = 0; i < 200; i++) g.step();
    expect(g.allow()).toBe(false);
  });
  it('the sign flickers at most 2 times in a second', () => {
    const on = Object.values(SIGN_FLICKER).flatMap((keys) => keys.filter(([, v], i) => i > 0 && v > keys[i - 1]![1]).map(([t]) => t));
    expect(mostInSecond(on, 1000)).toBeLessThanOrEqual(MAX_FLASHES);
  });
});

it('watching the scenery does not change a run', () => {
  const plain = play(77, { jitter: 1, lag: 2, reach: 5 }, 3000);
  const d = new Director(), g = new FlashGuard();
  const watched = play(77, { jitter: 1, lag: 2, reach: 5 }, 3000, () => { d.step(60, 3); g.step(); g.allow(); });
  expect(watched).toEqual(plain);
});
