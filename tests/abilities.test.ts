import { describe, expect, it } from 'vitest';
import { PERK_LEVELS, packPerks, PERKS, PERKS_MOST, type Perk } from '../src/core/perks';
import { HEROES, withHero, type HeroId } from '../src/core/powers';
import { exportBackup, importBackup, mergeSaves } from '../src/meta/backup';
import { SKINS } from '../src/meta/looks';
import { freshSave, parseSave, type Levels, type SaveData } from '../src/meta/save';
import { buy, canAfford, canBuy, hasAbilities, HERO_TERMS, heroPrice, levelsOf, nextGoal, packedPerks, sparks, TERMS, termsOf, trialSave } from '../src/meta/shop';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { itemName } from '../src/view/shopPanel';

const memory = () => { const data = new Map<string, string>(); return () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }); };
const OLD: Record<Perk, readonly number[]> = { combo: [80, 250, 600], run: [100, 300, 700], jump: [150, 400, 900], wall: [200, 500, 1100], rescue: [300, 700, 1500] };
const GATHERED = 90000;

/** A save as v0.8.2 wrote it, and the sparks that version showed for it: counted here on its own, not with the shop. */
function before(heroes: readonly HeroId[], perks: Levels, early: Levels): { text: string; sparks: number } {
  const { heroPerks: _h, gifts: _g, ...old } = freshSave('pl');
  let left = GATHERED;
  for (const h of heroes) left -= HERO_TERMS[h].price;
  for (const p of PERKS) for (let l = 0; l < (perks[p] ?? 0); l++) left -= l < (early[p] ?? 0) ? OLD[p][l]! : TERMS[p][l]!.price;
  return { text: JSON.stringify({ ...old, gathered: GATHERED, skins: heroes, perks, early: { trails: [], perks: early }, boost: true }), sparks: left };
}
const unpack = (n: number): Levels => { const out: Levels = {}; PERKS.forEach((p, i) => { const l = Math.floor(n / 4 ** i) % 4; if (l) out[p] = l; }); return out; };
/** Everything a player could own: every step costs what it should. */
const rich = (skins: readonly HeroId[] = []): SaveData => ({ ...freshSave('pl'), gathered: 500000, total: 1e9, records: { score: 1, floor: 5000, combo: 900 }, skins: [...skins] });

describe('abilities from before v0.9.0', () => {
  it('every set of characters with every set of levels keeps its sparks and levels: read once, twice, and from a copy', () => {
    for (let set = 0; set < 16; set++) {
      const heroes = HEROES.filter((_, i) => set & (1 << i));
      for (let n = 0; n <= PERKS_MOST; n++) {
        const perks = unpack(n), early = n % 3 === 0 ? perks : {}, old = before(heroes, perks, early), once = parseSave(old.text, 'pl'), twice = parseSave(JSON.stringify(once), 'pl');
        const fine = [once, twice, mergeSaves(once, freshSave('pl')), mergeSaves(parseSave(old.text, 'pl'), twice), mergeSaves(twice, parseSave(old.text, 'pl'))].every((s) =>
          sparks(s) === old.sparks && packPerks(s.perks) === n && HEROES.every((h) => packPerks(levelsOf(s, h)) === (heroes.includes(h) ? n : 0)));
        if (!fine) throw new Error(`${heroes.join('+')} with ${JSON.stringify(perks)}`);
      }
    }
  }, 60000);
  it('the same through a real file of a backup, in both directions', async () => {
    const board = new LocalLeaderboard(memory()), old = before(['paper', 'dragon'], { jump: 2, run: 3 }, { run: 1 }), file = `{"game":"damianowa-wieza","version":1,"save":${old.text},"runs":[]}`;
    const moved = (await importBackup(file, freshSave('pl'), board))!;
    expect(sparks(moved)).toBe(old.sparks);
    expect(moved).toMatchObject({ heroPerks: { paper: { jump: 2, run: 3 }, dragon: { jump: 2, run: 3 } }, gifts: { paper: { jump: 2, run: 3 }, dragon: { jump: 2, run: 3 } } });
    const again = (await importBackup(await exportBackup(moved, board), freshSave('pl'), board))!;
    expect([again.heroPerks, again.gifts, sparks(again)]).toEqual([moved.heroPerks, moved.gifts, old.sparks]);
  });
  it('they move once: later purchases cost sparks, and an old file on top changes nothing', async () => {
    const old = before(['paper'], { jump: 1 }, {}), save = parseSave(old.text, 'pl'), board = new LocalLeaderboard(memory());
    Object.assign(save, { total: 1e9, records: { score: 1, floor: 5000, combo: 900 } });
    let left = sparks(save);
    const pay = (item: Parameters<typeof buy>[1], price: number) => { expect(buy(save, item)).toBe('ok'); left -= price; expect(sparks(save)).toBe(left); };
    pay({ kind: 'perk', id: 'jump', hero: 'paper' }, 1200 * 0.8);
    pay({ kind: 'perk', id: 'jump' }, 1200);
    pay({ kind: 'skin', id: 'golem' }, HERO_TERMS.golem.price);
    // Bought after the change: he starts from nothing, whatever the others have.
    expect(levelsOf(save, 'golem')).toEqual({});
    pay({ kind: 'perk', id: 'combo', hero: 'golem' }, 128);
    const read = parseSave(JSON.stringify(save), 'pl');
    expect(read).toEqual(save);
    const file = `{"game":"damianowa-wieza","version":1,"save":${old.text},"runs":[]}`, both = (await importBackup(file, save, board))!;
    expect([both.perks, both.heroPerks, both.gifts, sparks(both)]).toEqual([{ jump: 2 }, { paper: { jump: 2 }, golem: { combo: 1 } }, { paper: { jump: 1 } }, left]);
  });
  it('damaged lists are cut to what is owned and to what exists', () => {
    const base = { ...freshSave('pl'), skins: ['paper'], perks: { jump: 2 } };
    expect(parseSave(JSON.stringify({ ...base, heroPerks: { paper: { jump: 9, fly: 2 }, owl: { run: 1 } }, gifts: { paper: { jump: 1, run: 3 }, owl: { run: 1 } } }), 'pl')).toMatchObject({ heroPerks: { paper: { jump: 3 } }, gifts: { paper: { jump: 1 } } });
    for (const bad of [null, 7, 'x', []]) expect(parseSave(JSON.stringify({ ...base, heroPerks: bad, gifts: bad }), 'pl')).toMatchObject({ perks: { jump: 2 }, heroPerks: {}, gifts: {} });
  });
});

describe('abilities of every character', () => {
  it('the basic one pays 25 710 for all of them, everybody else 80%, with the same terms', () => {
    const save = rich(['owl']), all = (hero?: HeroId) => { const had = sparks(save); for (const id of PERKS) for (let l = 0; l < PERK_LEVELS; l++) expect(buy(save, { kind: 'perk', id, ...(hero ? { hero } : {}) })).toBe('ok'); return had - sparks(save); };
    for (const id of PERKS) expect(termsOf(save, { kind: 'perk', id, hero: 'owl' })).toEqual({ ...TERMS[id][0]!, price: heroPrice(TERMS[id][0]!.price) });
    expect([all(), all('owl')]).toEqual([25710, 20568]);
    expect(canBuy(save, { kind: 'perk', id: 'jump', hero: 'owl' })).toBe('have');
    // Nobody can buy for a character he does not have.
    expect(buy(save, { kind: 'perk', id: 'jump', hero: 'dragon' })).toBe('have');
    expect(save.heroPerks.dragon).toBeUndefined();
  });
  it('a climb gets those of the character that climbs, whatever the clothes of the basic one', () => {
    const save = rich(['owl', 'paper']);
    buy(save, { kind: 'perk', id: 'jump' });
    buy(save, { kind: 'perk', id: 'run', hero: 'owl' });
    const packed = (skin: SaveData['skin']) => { save.skin = skin; return [packedPerks(save), hasAbilities(save)]; };
    expect(packed('night')).toEqual([packPerks({ jump: 1 }), true]);
    expect(packed('fox')).toEqual([packPerks({ jump: 1 }), true]);
    expect(packed('owl')).toEqual([withHero(packPerks({ run: 1 }), 'owl'), true]);
    expect(packed('paper')).toEqual([withHero(0, 'paper'), true]);
    save.perks = {};
    expect(packed('night')).toEqual([0, false]);
  });
  it('the next purchase and the dot look at the character that is worn, at the others only when nothing else is left', () => {
    const save = rich(['paper']), full = Object.fromEntries(PERKS.map((p) => [p, 3]));
    Object.assign(save, trialSave(save, 'all'), { skin: 'paper', gathered: 1e6 });
    expect(nextGoal(save)).toBeNull();
    save.heroPerks.paper = { ...full, rescue: 2 };
    expect(nextGoal(save)).toMatchObject({ item: { kind: 'perk', id: 'rescue', hero: 'paper' }, missing: 0 });
    expect(canAfford(save)).toBe(true);
    save.skin = SKINS[0];
    expect(nextGoal(save)).toMatchObject({ item: { kind: 'perk', id: 'rescue', hero: 'paper' } });
    expect(canAfford(save)).toBe(false);
    save.perks = { ...full, jump: 1 };
    expect(nextGoal(save)!.item).toEqual({ kind: 'perk', id: 'jump' });
    for (const [t, base] of [[pl, 'Midnight'], [en, 'Midnight']] as const) expect([itemName({ kind: 'perk', id: 'jump' }, t), itemName({ kind: 'perk', id: 'jump', hero: 'dragon' }, t)]).toEqual([`Moon Boots (${base})`, 'Moon Boots (Wawel)']);
  });
  it('a test with everything unlocked gives all of them, with the characters alone none', () => {
    const save = rich(['paper']), all = trialSave(save, 'all'), heroes = trialSave(save, 'heroes');
    for (const h of HEROES) expect([packPerks(levelsOf(all, h)), packPerks(levelsOf(heroes, h))]).toEqual([PERKS_MOST, 0]);
    expect([sparks(all), sparks(heroes)]).toEqual([sparks(save), sparks(save)]);
  });
});
