import { expect, it } from 'vitest';
import { HEROES, type HeroId } from '../src/core/powers';
import { exportBackup, importBackup, mergeSaves } from '../src/meta/backup';
import { freshSave, parseSave, type SaveData } from '../src/meta/save';
import { buy, canBuy, HERO_TERMS, MID_HERO, OLD_HERO, sparks, trialSave } from '../src/meta/shop';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { SAVES_V0913 } from './saveV0913';

const board = () => { const data = new Map<string, string>(); return new LocalLeaderboard(() => ({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) })); };
const again = (s: SaveData): SaveData => parseSave(JSON.stringify(s), 'pl');
const file = (save: string): string => `{"game":"damianowa-wieza","version":1,"save":${save},"runs":[]}`;

it.each(SAVES_V0913)('the purse stays as it was: %s', async (_name, purse, text) => {
  const save = parseSave(text, 'pl'), old = JSON.parse(text) as Partial<SaveData>;
  const saves = [save, again(save), again(again(save)), mergeSaves(save, save), mergeSaves(save, freshSave('pl')), mergeSaves(parseSave(text, 'pl'), again(save)),
    (await importBackup(file(text), freshSave('pl'), board()))!, (await importBackup(file(text), save, board()))!, (await importBackup(await exportBackup(save, board()), freshSave('pl'), board()))!];
  for (const s of saves) {
    expect(sparks(s)).toBe(purse);
    expect(s.skins).toEqual(old.skins);
    // Every character has exactly one price.
    expect([...s.earlyHeroes, ...s.midHeroes].sort()).toEqual(HEROES.filter((h) => old.skins!.includes(h)).sort());
  }
  for (const kind of ['all', 'heroes'] as const) expect(sparks(trialSave(save, kind))).toBe(purse);
});
it('whoever is bought now costs the new price, also after reading it again and from a copy', async () => {
  for (const hero of HEROES) {
    const save: SaveData = { ...freshSave('pl'), gathered: 200000, total: 1e9, records: { score: 1, floor: 5000, combo: 5000 } }, terms = HERO_TERMS[hero];
    const free = sparks(save) + 150;
    expect(buy(save, { kind: 'skin', id: hero })).toBe('ok');
    for (const s of [save, again(save), (await importBackup(await exportBackup(save, board()), freshSave('pl'), board()))!]) expect([sparks(s), s.earlyHeroes, s.midHeroes]).toEqual([free - terms.price, [], []]);
    expect(OLD_HERO[hero]).toBeLessThan(MID_HERO[hero]);
    expect(MID_HERO[hero]).toBeLessThan(terms.price);
  }
});
it('the lowest price counts when both sides of a copy have the character, and a damaged list gives nothing', () => {
  const owner = (lists: Partial<Pick<SaveData, 'earlyHeroes' | 'midHeroes'>>): SaveData => ({ ...freshSave('pl'), skins: ['owl'], ...lists });
  const early = owner({ earlyHeroes: ['owl'] }), mid = owner({ midHeroes: ['owl'] }), now = owner({});
  for (const [a, b, want] of [[early, mid, [['owl'], []]], [mid, now, [[], ['owl']]], [early, now, [['owl'], []]], [now, now, [[], []]]] as [SaveData, SaveData, HeroId[][]][])
    for (const s of [mergeSaves(a, b), mergeSaves(b, a)]) expect([s.earlyHeroes, s.midHeroes]).toEqual(want);
  for (const bad of [null, 7, 'owl', ['paper', 3]]) expect(parseSave(JSON.stringify({ ...now, midHeroes: bad }), 'pl').midHeroes).toEqual([]);
  expect(again(owner({ earlyHeroes: ['owl'], midHeroes: ['owl'] })).midHeroes).toEqual([]);
});
it('a character stays although the player falls short of what he asks for now', () => {
  const save = parseSave(JSON.stringify({ ...freshSave('pl'), midHeroes: undefined, skins: [...HEROES], skin: 'dragon', records: { score: 1, floor: 10, combo: 5 } }), 'pl');
  expect([save.skins, save.skin, save.midHeroes, canBuy(save, { kind: 'skin', id: 'dragon' })]).toEqual([[...HEROES], 'dragon', [...HEROES], 'have']);
});
