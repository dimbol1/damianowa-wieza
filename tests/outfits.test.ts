import { describe, expect, it } from 'vitest';
import { net } from './added';
import { packPerks } from '../src/core/perks';
import { HEROES, heroOf, RECALL, withHero, type HeroId } from '../src/core/powers';
import { exportBackup, importBackup, mergeSaves } from '../src/meta/backup';
import { ALL_OUTFITS, heroOfLook, isSkin, OUTFITS, SKINS, type Look, type Outfit } from '../src/meta/looks';
import { freshSave, parseSave, type SaveData } from '../src/meta/save';
import { buy, canAfford, canBuy, HERO_TERMS, lookOf, nextGoal, OUTFIT_TERMS, packedPerks, sparks, termsOf, trialSave, wear, wornHero, type Item } from '../src/meta/shop';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { HERO_SKINS, OUTFIT_ART } from '../src/view/art/heroes/skins';
import { artOf } from '../src/view/art/heroes';
import { showOf } from '../src/view/art/shows';
import { ShowModel } from '../src/view/hero/showModel';
import { itemName } from '../src/view/shopPanel';
import { SAVE_V061 } from './saveV061';

const memory = () => { const data = new Map<string, string>(); return () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }); };
const rich = (skins: SaveData['skins'] = [...HEROES]): SaveData => ({ ...freshSave('pl'), gathered: 500000, total: 1e9, records: { score: 1, floor: 5000, combo: 1500 }, skins: [...skins] });
const again = (s: SaveData): SaveData => parseSave(JSON.stringify(s), 'pl');
const of = (id: Outfit | HeroId): Item => ({ kind: 'outfit', id });
/** As v0.9.0 wrote it. */
const older = (s: SaveData): string => { const { clothes: _c, outfits: _o, dressed: _d, ...old } = s; return JSON.stringify(old); };

describe('skins of the characters in the save', () => {
  it('every one has a picture, a price and a name, and belongs to one character', () => {
    expect(new Set(ALL_OUTFITS).size).toBe(20);
    for (const h of HEROES) {
      expect(Object.keys(HERO_SKINS[h])).toEqual([...OUTFITS[h]]);
      const prices = OUTFITS[h].map((o) => OUTFIT_TERMS[o].price);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
      expect(OUTFITS[h].every((o) => heroOfLook(o) === h && !isSkin(o) && artOf(o) === OUTFIT_ART[o] && showOf(o) === OUTFIT_ART[o].show)).toBe(true);
      expect(prices[4]).toBeLessThan(HERO_TERMS[h].price + 1);
    }
    for (const t of [pl, en]) for (const o of ALL_OUTFITS) expect(t.outfits[o]).toBeTruthy();
  });
  it('powers and abilities are the same in every skin, and in none', () => {
    for (const h of HEROES) {
      const save = { ...rich(), outfits: [...ALL_OUTFITS], skin: h, heroPerks: { [h]: { jump: 2, wall: 1 } } } as SaveData;
      const plain = [packedPerks(save), wornHero(save)];
      expect(plain).toEqual([withHero(packPerks({ jump: 2, wall: 1 }), h) + (h === 'dragon' ? RECALL : 0), h]);
      for (const o of [...OUTFITS[h], h]) {
        wear(save, of(o));
        expect(lookOf(save)).toBe(o);
        for (const s of [save, again(save)]) expect([packedPerks(s), wornHero(s), heroOf(packedPerks(s))]).toEqual([...plain, h]);
      }
    }
  });
  it('a save from before v0.9.1 looks the same and has the same sparks and abilities: read once, twice and from a copy', async () => {
    const board = new LocalLeaderboard(memory());
    for (const skin of ['night', 'fox', ...HEROES] as const) {
      const was: SaveData = { ...rich(['fox', ...HEROES]), skin, perks: { run: 1 }, heroPerks: { paper: { jump: 2 }, dragon: { combo: 3 } }, gifts: { paper: { jump: 1 } } };
      const once = parseSave(older(was), 'pl'), file = `{"game":"damianowa-wieza","version":1,"save":${older(was)},"runs":[]}`;
      for (const s of [once, again(once), (await importBackup(file, freshSave('pl'), board))!, (await importBackup(await exportBackup(once, board), once, board))!]) {
        expect([lookOf(s), sparks(s), packedPerks(s), s.heroPerks, s.gifts, s.outfits, s.dressed]).toEqual([skin, sparks(was), packedPerks(was), was.heroPerks, was.gifts, [], {}]);
        expect(s.clothes).toBe(skin === 'fox' ? 'fox' : 'night');
      }
    }
    const v061 = parseSave(SAVE_V061, 'pl');
    expect(lookOf(v061)).toBe((JSON.parse(SAVE_V061) as { skin: Look }).skin);
  });
  it('abilities still move to the characters once, and buying a skin does not start it again', () => {
    const { heroPerks: _h, gifts: _g, ...old } = JSON.parse(older({ ...rich(['paper']), perks: { jump: 1 } })) as SaveData, save = parseSave(JSON.stringify(old), 'pl');
    expect([save.heroPerks, save.gifts]).toEqual([{ paper: { jump: 1 } }, { paper: { jump: 1 } }]);
    const left = net(save);
    expect(buy(save, of('holo'))).toBe('ok');
    expect([net(save), net(again(save)), again(save).heroPerks]).toEqual([left - 1500, left - 1500, { paper: { jump: 1 } }]);
  });
  it('everybody comes back in what he wore last, also the basic character', () => {
    const save = rich(['fox', 'paper', 'owl']);
    wear(save, { kind: 'skin', id: 'fox' });
    expect(buy(save, of('holo'))).toBe('ok');
    expect(lookOf(save)).toBe('holo');
    wear(save, { kind: 'skin', id: 'owl' });
    expect(lookOf(save)).toBe('owl');
    const read = again(save);
    expect(read).toEqual(save);
    wear(read, { kind: 'skin', id: 'paper' });
    expect(lookOf(read)).toBe('holo');
    wear(read, { kind: 'skin', id: read.clothes });
    expect([lookOf(read), wornHero(read)]).toEqual(['fox', null]);
    wear(read, of('paper'));
    expect([lookOf(read), read.dressed]).toEqual(['paper', {}]);
  });
  it('nobody buys, wears or keeps a skin of a character he does not have', () => {
    const save = rich(['paper']);
    expect([canBuy(save, of('geode')), buy(save, of('geode')), termsOf(save, of('geode'))]).toEqual(['have', 'have', null]);
    for (const o of ['geode', 'golem', 'holo'] as const) wear(save, of(o));
    expect([lookOf(save), save.outfits, save.dressed]).toEqual(['night', [], {}]);
    const odd = parseSave(JSON.stringify({ ...save, skin: 'paper', clothes: 'gold', outfits: ['holo', 'holo', 'geode', 'unicorn', 7], dressed: { paper: 'geode', golem: 'geode', cat: 'holo' } }), 'pl');
    expect([odd.outfits, odd.dressed, odd.clothes, lookOf(odd)]).toEqual([['holo'], {}, 'night', 'paper']);
    for (const bad of [null, 5, 'x', [], {}]) expect(parseSave(JSON.stringify({ ...save, outfits: bad, dressed: bad }), 'pl')).toMatchObject({ outfits: [], dressed: {} });
  });
  it('what the dearest ask for', () => {
    const save = { ...rich(), records: { score: 1, floor: 449, combo: 149 } };
    expect([canBuy(save, of('map')), canBuy(save, of('glass')), canBuy(save, of('holo'))]).toEqual(['ok', 'combo', 'zone']);
    save.records = { score: 1, floor: 450, combo: 150 };
    expect([canBuy(save, of('glass')), canBuy(save, of('holo')), canBuy({ ...save, gathered: 0 }, of('map'))]).toEqual(['ok', 'ok', 'sparks']);
  });
  it('the fourth skin asks for a longer combo than its character, the others for none', () => {
    for (const h of HEROES) {
      const combos = OUTFITS[h].map((o) => OUTFIT_TERMS[o].combo);
      expect(combos[3]).toBeGreaterThan(HERO_TERMS[h].combo);
      expect(combos.filter((_, i) => i !== 3)).toEqual([0, 0, 0, 0]);
    }
  });
  it('a skin bought at a shorter combo stays, can be worn and costs nothing more', () => {
    for (const h of HEROES) {
      const id = OUTFITS[h][3]!, save: SaveData = { ...rich([h]), records: { score: 1, floor: 5000, combo: HERO_TERMS[h].combo } };
      expect(buy(save, of(id))).toBe('combo');
      save.outfits = [id];
      const read = again(save);
      expect([read.outfits, sparks(read), canBuy(read, of(id))]).toEqual([[id], sparks(save), 'have']);
      wear(read, of(id));
      expect([lookOf(read), lookOf(again(read))]).toEqual([id, id]);
    }
  });
  it('a backup joins the skins of both sides and pays for each once', () => {
    const a = rich(['paper']), b = rich(['paper', 'owl']);
    buy(a, of('holo')); buy(a, of('map')); buy(b, of('holo')); buy(b, of('captain'));
    const both = mergeSaves(a, b);
    expect([...both.outfits].sort()).toEqual(['captain', 'holo', 'map']);
    // The file decides for those it knows, the others stay as they are here.
    expect([both.dressed, lookOf(both)]).toEqual([{ paper: 'map', owl: 'captain' }, 'map']);
    expect(net(both)).toBe(net(rich(['paper', 'owl'])) - 1500 - 700 - 2100);
    expect(again(both)).toEqual(both);
    expect(sparks(mergeSaves(both, both))).toBe(sparks(both));
  });
  it('the next purchase and the dot look at the character that is worn, and say whose skin it is', () => {
    const save: SaveData = { ...freshSave('pl'), skins: ['paper', 'golem'], skin: 'paper', gathered: 9800, records: { score: 0, floor: 60, combo: 5 } };
    expect(sparks(save)).toBeLessThan(300);
    const goal = nextGoal(save)!;
    expect(goal.item).toEqual(of('headliner'));
    expect([itemName(goal.item, pl), itemName({ kind: 'skin', id: 'fox' }, en), itemName({ kind: 'skin', id: 'owl' }, pl)]).toEqual(['Headliner (Origami)', 'Neon Fox (Midnight)', 'Tick-Tock Owl']);
    save.gathered += 300 - sparks(save);
    expect(canAfford(save)).toBe(true);
    save.skin = 'golem';
    expect(canAfford(save)).toBe(false);
  });
  it('in the test mode everything is there and the real save stays as it was', () => {
    const save = rich(['paper']), was = JSON.stringify(save);
    for (const kind of ['all', 'heroes'] as const) {
      const trial = trialSave(save, kind);
      expect(sparks(trial)).toBe(sparks(save));
      for (const o of ALL_OUTFITS) { wear(trial, of(o)); expect(lookOf(trial)).toBe(o); }
    }
    expect(JSON.stringify(save)).toBe(was);
    expect(SKINS.length).toBe(10);
  });
  it('a weak phone shows one big light and all the small ones', () => {
    for (const o of ALL_OUTFITS) {
      const look = showOf(o)!, all = look.fx ?? [], big = all.filter((f) => f.width >= 1.65).length, count = (share: number): number => new ShowModel({ ...look, motes: { ...look.motes } }, true, share).glows.length;
      expect(count(1) - count(0.35), o).toBe(Math.max(0, big - 1));
      expect(count(0.5)).toBe(count(1));
    }
  });
});
