import { describe, expect, it } from 'vitest';
import { COMBO, TOWER, VIEW_HEIGHT, VIEW_WIDTH, ZONES } from '../src/core/config';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { loadSave, parseSave } from '../src/meta/save';
import { computeLayout, LABEL_EVERY, labelsFor, slotsFor } from '../src/view/layout';
import { padLayout } from '../src/view/padLayout';

const none = { top: 0, right: 0, bottom: 0, left: 0 };

describe('layout', () => {
  const HANG = 2.1;
  it.each([
    ['iPhone 16 Pro, Safari', 402, 714, none],
    ['iPhone 16 Pro, from the icon', 402, 874, { top: 62, right: 0, bottom: 34, left: 0 }],
    ['iPhone SE', 375, 667, none],
    ['20:9', 360, 800, none],
    ['21:9', 360, 840, none],
    ['tablet', 768, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
    ['computer', 1440, 900, none],
  ] as const)('fills the screen on %s', (_n, w, h, safe) => {
    const l = computeLayout(w, h, safe), { play, tower, unit } = l;
    // From the very top down to the bar of gestures, and never less of the tower than anywhere else below the notch.
    expect([play.y, play.height, l.foot, l.top]).toEqual([0, h - safe.bottom, safe.bottom, safe.top]);
    expect((play.height - l.top) / unit).toBeGreaterThanOrEqual(VIEW_HEIGHT - 1e-9);
    expect(play.width / unit).toBeCloseTo(VIEW_WIDTH, 5);
    expect(tower.width / unit).toBeCloseTo(TOWER.width, 5);
    expect(tower.x + tower.width / 2).toBeCloseTo(w / 2, 5);
    if (w < 500) expect(tower.width / w).toBeGreaterThan(0.92);
    // Thumbs: the pads lie inside the view, above the bar.
    const pads = padLayout({ dpr: 1, layout: l }, false);
    expect(pads.jump.y + pads.radius).toBeLessThan(h - safe.bottom);
    expect(pads.left.x - pads.radius).toBeGreaterThan(0);
    expect(pads.jump.x + pads.radius).toBeLessThan(w);
    // Wherever the camera is, the next floor comes only when nothing of it is in the view yet.
    const slots = slotsFor(l.tall), labels = labelsFor(slots);
    for (let first = 0; first < 20; first++) {
      const camera = (first + 1) * TOWER.floorGap - 1e-6, next = (first + slots) * TOWER.floorGap;
      expect(next - HANG).toBeGreaterThanOrEqual(camera + l.tall);
      const numbers = (Math.max(1, Math.ceil(first / LABEL_EVERY)) + labels) * LABEL_EVERY;
      expect(numbers).toBeGreaterThanOrEqual(first + slots);
    }
  });
  it('platforms and the climber are as big as in the narrow tower', () => {
    // v0.6.5: 402 x 714 gave 34.14 points for a tower unit.
    expect(Math.abs(computeLayout(402, 714, none).unit / 34.14 - 1)).toBeLessThan(0.02);
    expect(Math.abs(computeLayout(402, 874, { top: 62, right: 0, bottom: 34, left: 0 }).unit / 34.17 - 1)).toBeLessThan(0.02);
  });
});

describe('save', () => {
  it('survives damaged, foreign and unavailable data', () => {
    for (const bad of [null, '', '{', 'null', '[]', '{"version":9}', '{"version":1,"lang":"xx"}'])
      expect(parseSave(bad, 'pl')).toMatchObject({ version: 2, lang: 'pl', controls: 'slide', leftHanded: false, records: { score: 0, floor: 0, combo: 0 } });
    expect(loadSave(() => { throw new Error('blocked'); }, 'en').lang).toBe('en');
    expect(parseSave('{"version":1,"lang":"en"}', 'pl').lang).toBe('en');
    expect(parseSave('{"version":1,"records":{"score":120,"floor":-4,"combo":"x"}}', 'pl').records).toEqual({ score: 120, floor: 0, combo: 0 });
    const own = parseSave('{"version":1,"lang":"pl","controls":"buttons","leftHanded":true}', 'pl');
    expect([own.controls, own.leftHanded]).toEqual(['buttons', true]);
  });
});

it('both languages have every text', () => {
  /** Every text with the way to it. */
  const texts = (v: unknown, way = ''): [string, string][] => (typeof v === 'string' ? [[way, v]] : Object.entries(v as object).flatMap(([k, x]) => texts(x, `${way}.${k}`)));
  const [a, b] = [pl, en].map((t) => texts(t).sort(([x], [y]) => (x < y ? -1 : 1))) as [[string, string][], [string, string][]];
  expect(b.map(([way]) => way)).toEqual(a.map(([way]) => way));
  for (const [way, text] of [...a, ...b]) expect(text.length, way).toBeGreaterThan(way.startsWith('.tip.') ? 5 : 1);
  // What is filled in later has its place in both.
  a.forEach(([way, text], i) => expect(b[i]![1].includes('$'), way).toBe(text.includes('$')));
  for (const t of [en, pl]) expect([t.zones.length, t.tiers.length]).toEqual([ZONES.length, COMBO.tiers.length]);
});
