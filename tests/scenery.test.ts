import { describe, expect, it } from 'vitest';
import { COMBO, ZONES } from '../src/core/config';
import { comboTier } from '../src/core/combo';
import { SCENERY_ARTS } from '../src/view/art/sceneryArt';
import { Director, MAX_LAYERS, beatAt, sceneryZone } from '../src/view/scenery/director';
import { FlashGuard, MAX_FLASHES, SIGN_FLICKER } from '../src/view/scenery/flash';
import { floorY } from '../src/core/tower';
import { HALFWAY } from '../src/view/art/platformArt';
import { PIECE } from '../src/view/art/trackArt';
import { TRACKS } from '../src/view/art/trackColours';
import { ZONE_SPECS } from '../src/view/scenery/zones';
import { play } from './bot';

const channels = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];

describe('zones as data', () => {
  it('every layer has a drawing, every zone starts with a beat', () => {
    for (const z of ZONE_SPECS) {
      expect(z.beats[0]!.from).toBe(0);
      for (const b of z.beats) {
        expect(b.layers.length).toBe(MAX_LAYERS);
        for (const l of b.layers) if (l && !['drones', 'beams', 'fireworks'].includes(l.mode)) expect(SCENERY_ARTS[l.art], l.art).toBeDefined();
      }
    }
  });
  it('changes exactly at the borders of zones, and stays on the roofs above 119 for now', () => {
    expect([0, 49, 50, 119, 120, 5000].map(sceneryZone)).toEqual([0, 0, 1, 1, 1, 1]);
  });
  it('something new happens at least every 16 floors', () => {
    let last = 0, before = '';
    for (let f = 0; f < 600; f++) {
      const zone = sceneryZone(f), now = `${zone}/${beatAt(zone, f - ZONES[zone]!)}`;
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

describe('director', () => {
  it('never shows more than 4 layers and never jumps, on any way up', () => {
    for (const steps of [3, 11, 40]) {
      const d = new Director();
      let old = { fades: d.slots.map((s) => s.fade), layers: d.slots.map((s) => s.layer), main: d.main };
      for (let t = 0; t < 260 * steps; t++) {
        const floor = Math.floor(t / steps);
        d.step(floor, comboTier(floor));
        expect(d.active).toBeLessThanOrEqual(MAX_LAYERS);
        d.slots.forEach((s, i) => {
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
    for (let t = 0; t < 120 * 60; t++) { d.step(Math.floor(t / 60), 0); expect(d.active).toBeLessThanOrEqual(2); seen.add(d.slots.map((s) => s.layer?.art).join()); }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });
  it('the big moment comes once in a zone and later comes back', () => {
    const d = new Director(), at: number[] = [];
    for (let t = 0; t < 200 * 20; t++) { const f = Math.floor(t / 20); d.step(f, 0); if (d.climaxNow) at.push(f); }
    expect(at[0]).toBe(0);
    expect(at.filter((f) => f >= 50 && f < 120).length).toBe(1);
    expect(at.length).toBeGreaterThanOrEqual(3);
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

const mostInSecond = (times: number[], second: number) => Math.max(0, ...times.map((t) => times.filter((v) => v >= t && v < t + second).length));

describe('flashes', () => {
  it('at most 3 in any second, whatever happens', () => {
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
  it('the sign flickers at most 3 times in a second', () => {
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
