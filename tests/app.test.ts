import { describe, expect, it } from 'vitest';
import { COMBO, ZONES } from '../src/core/config';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { loadSave, parseSave } from '../src/meta/save';
import { computeLayout } from '../src/view/layout';

const none = { top: 0, right: 0, bottom: 0, left: 0 };

describe('layout', () => {
  it.each([
    ['iPhone 16 Pro, installed', 402, 874, { top: 59, right: 0, bottom: 34, left: 0 }],
    ['iPhone 16 Pro, Safari bars', 402, 700, none],
    ['16:9', 360, 640, none],
    ['21:9', 360, 840, none],
    ['computer', 1440, 900, none],
  ] as const)('shows the same play area on %s', (_n, w, h, safe) => {
    const l = computeLayout(w, h, safe);
    expect(l.play.width / l.unit).toBeCloseTo(11.765, 2);
    expect(l.play.height / l.unit).toBeCloseTo(20.915, 2);
    expect(l.tower.width / l.unit).toBeCloseTo(10, 5);
    expect(l.play.y).toBeGreaterThanOrEqual(safe.top - 0.01);
    expect(l.play.y + l.play.height).toBeLessThanOrEqual(h - safe.bottom + 0.01);
    expect(l.play.x).toBeGreaterThanOrEqual(-0.01);
  });
});

describe('save', () => {
  it('survives damaged, foreign and unavailable data', () => {
    for (const bad of [null, '', '{', 'null', '[]', '{"version":9}', '{"version":1,"lang":"xx"}'])
      expect(parseSave(bad, 'pl')).toMatchObject({ version: 1, lang: 'pl', controls: 'slide', leftHanded: false, records: { score: 0, floor: 0, combo: 0 } });
    expect(loadSave(() => { throw new Error('blocked'); }, 'en').lang).toBe('en');
    expect(parseSave('{"version":1,"lang":"en"}', 'pl').lang).toBe('en');
    expect(parseSave('{"version":1,"records":{"score":120,"floor":-4,"combo":"x"}}', 'pl').records).toEqual({ score: 120, floor: 0, combo: 0 });
    const own = parseSave('{"version":1,"lang":"pl","controls":"buttons","leftHanded":true}', 'pl');
    expect([own.controls, own.leftHanded]).toEqual(['buttons', true]);
  });
});

it('both languages have every text', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(pl).sort());
  for (const v of [en, pl].flatMap((t) => [...Object.values(t), ...Object.values(t.levels)]).flat().filter((v) => v !== en.levels && v !== pl.levels) as string[]) expect(v.length).toBeGreaterThan(0);
  for (const t of [en, pl]) expect([t.zones.length, t.tiers.length]).toEqual([ZONES.length, COMBO.tiers.length]);
});
