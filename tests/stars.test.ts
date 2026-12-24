import { expect, it } from 'vitest';
import { mixed } from '../src/view/palette';
import { LEVELS, QUALITY } from '../src/view/quality';
import { HIGH_ZONES } from '../src/view/scenery/highZones';
import { placeStars, starsSeen } from '../src/view/sky/stars';

const at = (sky: string, x: number, y: number, params: readonly number[], rise = 0) => starsSeen(sky, x, y, { params, rise });

it('every level of quality has sharp stars, a better one never fewer', () => {
  const counts = LEVELS.map((l) => QUALITY[l].stars);
  expect(counts[0]).toBeGreaterThanOrEqual(30);
  expect([...counts].sort((a, b) => a - b)).toEqual(counts);
});
it('stars fill the screen and are all different', () => {
  const d = placeStars(76), quarters = [0, 0, 0, 0], seen = new Set<string>();
  for (let i = 0; i < 76; i++) {
    const [x, y, size] = [d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!];
    for (const v of [x, y, size]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
    quarters[(x > 0.5 ? 1 : 0) + (y > 0.5 ? 2 : 0)]!++;
    seen.add(`${x.toFixed(3)} ${y.toFixed(3)}`);
  }
  expect(seen.size).toBe(76);
  for (const q of quarters) expect(q).toBeGreaterThan(11);
});
it('no star shines through clouds, the planet or the black hole', () => {
  // High above the sea of clouds yes, inside the sea or in the fog no.
  expect(at('sky-clouds', 0, 0.8, [0.2, 0, 0.5, 0.2])).toBeGreaterThan(0.8);
  expect(at('sky-clouds', 0, -0.3, [0.2, 0, 0.5, 0.2])).toBe(0);
  expect(at('sky-clouds', 0, 0.8, [0, 1, 0.3, 0.6])).toBe(0);
  expect(at('sky-orbit', 0, 0.8, [0, 0.5, 1, 0])).toBe(1);
  expect(at('sky-orbit', 0, -0.6, [0, 0.5, 1, 0])).toBe(0);
  expect(at('sky-beyond', 0, 0.24, [6, 0.26, 0.5, 0.8])).toBe(0);
  expect(at('sky-beyond', 0.4, -0.6, [6, 0.26, 0.5, 0.8])).toBe(1);
  expect(at('sky-storm', 0, 0.8, [0, 0, 0, 0])).toBe(0);
});
it('things made of light are weaker than the edges to land on', () => {
  for (const z of HIGH_ZONES) for (const b of z.beats) for (const l of b.layers) if (l?.mode === 'cross' && l.glow) expect(l.alpha, l.art).toBeLessThanOrEqual(0.8);
});
it('mixes colours by parts', () => {
  expect(mixed(0x000000, 0xffffff, 0.5)).toBe(0x808080);
  expect(mixed(0x123456, 0xabcdef, 0)).toBe(0x123456);
  expect(mixed(0x123456, 0xabcdef, 1)).toBe(0xabcdef);
});
