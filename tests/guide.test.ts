import { beforeAll, describe, expect, it } from 'vitest';
import { BOOST, HAZARD, ZONES } from '../src/core/config';
import { BEYOND, GLITCH, Kind } from '../src/core/elements';
import { Boost, BOOSTS_FROM, Hazard, ZONE_BOOST, ZONE_HAZARD } from '../src/core/events';
import { platformAt, zoneIndex } from '../src/core/tower';
import { en } from '../src/locales/en';
import { NAMES } from '../src/locales/names';
import { pl } from '../src/locales/pl';
import { boostFrom, boostWords, hazardWords, kindWords, notesOf, seenZone, zoneSummary } from '../src/view/zoneGuide';

beforeAll(() => { globalThis.document ??= { documentElement: { lang: 'pl' } } as Document; });
const all = ZONES.map((_, i) => i), sorted = (s: Iterable<number>): number[] => [...new Set(s)].sort((a, b) => a - b);

describe('the guide to the zones', () => {
  it('names the boost and the hazard of every zone', () => {
    for (const z of all) expect([notesOf(z).boost, notesOf(z).hazard]).toEqual([ZONE_BOOST[z], ZONE_HAZARD[z]]);
    expect([notesOf(BEYOND).boost, notesOf(BEYOND).hazard]).toEqual([Boost.None, Hazard.None]);
  });
  it('says exactly what lies in the tower', () => {
    for (const z of all) {
      const boosts = new Set<number>(), hazards = new Set<number>(), kinds = new Set<number>(), n = notesOf(z), from = ZONES[z]!, to = Math.min(ZONES[z + 1] ?? from + 1000, from + 1000);
      for (let seed = 1; seed <= 6; seed++) for (let f = from; f < to; f++) { const p = platformAt(seed, f); if (p.boost) { boosts.add(p.boost); if (z === 0) expect(f).toBeGreaterThanOrEqual(BOOSTS_FROM); } if (p.hazard) hazards.add(p.hazard); kinds.add(p.kind); }
      expect(sorted(boosts), `boosts ${z}`).toEqual(sorted([n.boost, ...n.lentBoosts].filter(Boolean)));
      expect(sorted(hazards), `hazards ${z}`).toEqual(sorted([n.hazard, ...n.lentHazards].filter(Boolean)));
      for (const k of n.kinds) expect(kinds.has(k), `kind ${k} in ${z}`).toBe(true);
      expect(boostFrom(z)).toBe(z ? 0 : BOOSTS_FROM);
    }
    // Every special platform is explained once, where it comes first.
    expect(sorted(all.flatMap((z) => notesOf(z).kinds))).toEqual([Kind.Crumble, Kind.Spring, Kind.Ice, Kind.Gap]);
    expect(notesOf(GLITCH).lentHazards).toEqual([]);
  });
  it('has words for everything in both languages, with the numbers of the rules', () => {
    for (const t of [pl, en]) {
      expect([t.zoneLayout.length, t.boostText.length, t.hazards.length, t.platformText.length]).toEqual([ZONES.length, NAMES.boosts.length, Object.keys(Hazard).length - 1, 4]);
      const words = [...t.boostText.map((_, i) => boostWords(i + 1, t)), ...t.hazards.map((_, i) => hazardWords(i + 1, t)), ...t.platformText.map((_, i) => kindWords(i + 1, t))];
      for (const { name, text } of words) expect(`${name} ${text}`).not.toMatch(/[$#]|undefined|NaN|^ | $/);
      // Nobody writes a number of the rules by hand.
      for (const text of [...t.boostText, ...t.hazards.map((h) => h[1]!), ...t.platformText.map((h) => h[1]!)]) expect(text).not.toMatch(/\d/);
      for (const z of all) expect(zoneSummary(z, t)).not.toMatch(/[$#]|undefined/);
    }
    expect(boostWords(Boost.Espresso, en).text).toContain(String(BOOST.espressoS));
    expect(boostWords(Boost.Nova, en).text).toBe('Jumps that count ×2 for the combo: 3.');
    expect(boostWords(Boost.Chimney, pl).text).toBe('Od razu wynosi wyżej: 4 piętra.');
    expect(hazardWords(Hazard.Bolt, en).text).toContain(`${HAZARD.boltKeeps * 100}%`);
  });
  it('keeps a zone secret until somebody was there: in a record or in this climb, not in a test', () => {
    expect(ZONES[8]).toBe(1500);
    expect([seenZone(0, 0, false), seenZone(0, 49, false), seenZone(0, 50, false), seenZone(130, 50, false), seenZone(130, 1500, false), seenZone(130, 2600, true)]).toEqual([0, 0, 1, 2, 8, 2]);
    for (const z of all) expect(seenZone(ZONES[z]!, 0, false)).toBe(zoneIndex(ZONES[z]!));
  });
});
