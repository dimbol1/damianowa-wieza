import { describe, expect, it } from 'vitest';
import { Boost } from '../src/core/events';
import { COMBO, ZONES } from '../src/core/config';
import { en } from '../src/locales/en';
import { NAMES } from '../src/locales/names';
import { pl } from '../src/locales/pl';
import { readChallenge } from '../src/meta/link';
import { aimOf } from '../src/meta/aim';
import { freshSave } from '../src/meta/save';
import { canAfford } from '../src/meta/shop';
import { floors } from '../src/view/dom';
import { LOGO } from '../src/view/art/logoArt';
import { stageOf, unitOf } from '../src/view/art/startArt';

const reached = (floor: number) => { const s = freshSave('en'); s.records = { score: floor * 10, floor, combo: 0 }; return s; };

describe('the start screen', () => {
  it('says only what is true: a question, the way to the next zone, or the record', () => {
    expect(aimOf(freshSave('en'))).toEqual({ kind: 'new' });
    expect(aimOf(reached(312))).toEqual({ kind: 'next', floors: 138 });
    expect(aimOf(reached(449))).toEqual({ kind: 'next', floors: 1 });
    expect(aimOf(reached(963))).toEqual({ kind: 'next', floors: 537 });
    expect(aimOf(reached(2600))).toEqual({ kind: 'best', floor: 2600, zone: 9 });
  });
  it('the dot on the shop needs enough sparks for something', () => {
    const save = freshSave('en');
    expect(canAfford(save)).toBe(false);
    save.gathered = 149;
    expect(canAfford(save)).toBe(false);
    save.gathered = 150;
    expect(canAfford(save)).toBe(true);
  });
  it('fits every phone: the logo is not too tall, and the climber has room above the buttons', () => {
    for (const [w, h, top, bottom] of [[320, 568, 0, 0], [360, 640, 0, 0], [390, 664, 0, 0], [402, 714, 0, 0], [402, 874, 62, 34], [430, 932, 59, 34], [768, 1024, 0, 0], [1280, 720, 0, 0]] as const) {
      const k = unitOf(w, h), s = stageOf(w / k, h / k, top / k, bottom / k), name = `${w}x${h}`;
      // The box has 26 units of free air on top and more below the letters.
      expect(LOGO.height - 66, name).toBeLessThanOrEqual(0.29 * (h / k));
      for (const step of s.steps) { expect(step.y - 100, name).toBeGreaterThan(s.logo[1] + 190); expect(step.y).toBeLessThanOrEqual(s.floor); }
      expect(s.play[1] + 58, name).toBeLessThan(h / k - bottom / k - 22 - 52);
      expect(s.logo[0]).toBeGreaterThanOrEqual(-0.01);
    }
  });
});

describe('names', () => {
  it('are the same in both languages, one for every zone, combo and boost', () => {
    for (const key of Object.keys(NAMES) as (keyof typeof NAMES)[]) { expect(pl[key]).toBe(NAMES[key]); expect(en[key]).toBe(NAMES[key]); }
    expect([NAMES.zones.length, NAMES.tiers.length, NAMES.boosts.length]).toEqual([ZONES.length, COMBO.tiers.length, Object.keys(Boost).length - 1]);
  });
  it('floors have the right word', () => {
    globalThis.document ??= { documentElement: { lang: 'pl' } } as Document;
    expect([1, 2, 5, 12, 22, 25, 112, 122, 138].map((n) => floors(n, pl.floors))).toEqual(['1 piętro', '2 piętra', '5 pięter', '12 pięter', '22 piętra', '25 pięter', '112 pięter', '122 piętra', '138 pięter']);
    expect([1, 2].map((n) => floors(n, en.floors))).toEqual(['1 floor', '2 floors']);
  });
  it('the old name is only where saves and links need it, and nobody smokes', () => {
    const read = { ...import.meta.glob(['../src/**/*.{ts,css}', '../index.html', '../README.md'], { query: '?raw', import: 'default', eager: true }) } as Record<string, string>;
    expect(Object.keys(read).length).toBeGreaterThan(80);
    const allowed = /'damianowa-wieza(-v1|-ranking|-run|-panel|-skrzynka)?'|dimbol1(\.github\.io)?\/damianowa-wieza/g;
    for (const [f, raw] of Object.entries(read)) {
      const text = raw.replace(allowed, '');
      expect(text, f).not.toMatch(/damianow|cigar|papieros|smoking|niedopa/i);
    }
  });
});

it('a challenge sent from v0.7.1 says that it comes from another version', () => {
  expect(readChallenge(new URL('https://dimbol1.github.io/damianowa-wieza/#wyzwanie=12-21i3v9-7mc-ufoh').hash)).toEqual({ ok: false, why: 'rules' });
});
