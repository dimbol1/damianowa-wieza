import { ZONES } from '../core/config';
import { packPerks, PERK_LEVELS, PERKS, type Perk } from '../core/perks';
import { HEROES, heroOf, MASTER, RECALL, withHero, type HeroId } from '../core/powers';
import { reached } from './achievements';
import { ALL_OUTFITS, heroOfLook, isHero, OUTFITS, SKINS, TRAILS, type Look, type Outfit, type Skin, type TrailLook } from './looks';
import { bestOf, MASTERS, type Levels, type Master, type SaveData } from './save';

const SKIN_PRICE: Record<Exclude<Skin, HeroId>, number> = { night: 0, fox: 150, bones: 300, cat: 450, astro: 600, gold: 1000 };

/** What a trail or the next level of an ability asks for: sparks, points from all runs together, a zone reached and the longest combo. */
export interface Terms { price: number; points: number; zone: number; combo: number }
const t = (price: number, points: number, zone: number, combo = 0): Terms => ({ price, points, zone, combo });
export const TERMS: Readonly<Record<Perk, readonly Terms[]>> = {
  combo: [t(160, 8500, 1), t(750, 250000, 3), t(2200, 2100000, 5)],
  run: [t(200, 17000, 1), t(900, 380000, 3), t(2600, 3000000, 5)],
  jump: [t(300, 34000, 2), t(1200, 640000, 4), t(3300, 4250000, 6)],
  wall: [t(400, 68000, 2), t(1500, 1000000, 4), t(4000, 6800000, 6)],
  rescue: [t(600, 125000, 3), t(2100, 1700000, 5), t(5500, 12500000, 7)],
};
export const TRAIL_TERMS: Readonly<Record<TrailLook, Terms>> = {
  ribbon: t(0, 0, 0), beads: t(250, 20000, 1), bolt: t(600, 150000, 2), sunset: t(1100, 500000, 3), helix: t(1800, 1500000, 5), stars: t(3000, 4000000, 6),
};
/** The better a character, the harder to get. */
export const HERO_TERMS: Readonly<Record<HeroId, Terms>> = {
  paper: t(3000, 400000, 2, 100), golem: t(7000, 2500000, 3, 200), owl: t(15000, 9000000, 5, 400), dragon: t(30000, 30000000, 7, 1500),
};
/** Skins of the characters. The fourth of each asks for a combo and the fifth for a zone. */
export const OUTFIT_TERMS: Readonly<Record<Outfit, Terms>> = {
  headliner: t(300, 0, 0), sakura: t(450, 0, 0), map: t(700, 0, 0), glass: t(1000, 0, 0, 150), holo: t(1500, 0, 5),
  sandcastle: t(500, 0, 0), snowcap: t(800, 0, 0), rocky: t(1200, 0, 0), hothead: t(1800, 0, 0, 300), geode: t(2500, 0, 7),
  cuckoo: t(900, 0, 0), nightowl: t(1400, 0, 0), captain: t(2100, 0, 0), blacktie: t(3000, 0, 0, 600), crownjewel: t(4200, 0, 8),
  hotsauce: t(1500, 0, 0), bumble: t(2300, 0, 0), sirscales: t(3400, 0, 0), fossil: t(4800, 0, 0, 2000), starborn: t(7000, 0, 9),
};
/** Mastery makes the power of one character stronger, once. The better the character, the higher he must have climbed. */
export const MASTER_TERMS: Readonly<Record<Master, Terms>> = {
  night: t(2500, 0, 5), paper: t(3000, 0, 5), golem: t(3500, 0, 6), owl: t(4500, 0, 7), dragon: t(6000, 0, 8),
};
const skinTerms = (id: Skin): Terms => (isHero(id) ? HERO_TERMS[id] : t(SKIN_PRICE[id], 0, 0));
/** Prices before v0.5.1. Whatever was bought then keeps its price for good, so a new price never takes sparks away. */
const OLD_TRAIL: Record<TrailLook, number> = { ribbon: 0, beads: 100, bolt: 200, sunset: 300, helix: 400, stars: 600 };
/** Prices of the characters before v0.9.6, for whoever had them by then. */
export const OLD_HERO: Readonly<Record<HeroId, number>> = { paper: 1500, golem: 3500, owl: 7500, dragon: 15000 };
/** The same from v0.9.6 to v0.9.13. */
export const MID_HERO: Readonly<Record<HeroId, number>> = { paper: 2000, golem: 4500, owl: 10000, dragon: 20000 };
const OLD_PERK: Record<Perk, readonly number[]> = { combo: [80, 250, 600], run: [100, 300, 700], jump: [150, 400, 900], wall: [200, 500, 1100], rescue: [300, 700, 1500] };

/** Every character has abilities of his own. For all but the basic one they cost this share. */
export const HERO_SHARE = 0.8;
export const heroPrice = (price: number): number => Math.round(price * HERO_SHARE);
export const levelsOf = (save: SaveData, hero: HeroId | null | undefined): Levels => (hero ? save.heroPerks[hero] ?? {} : save.perks);
/** The character that climbs now. Null: the basic one, in any clothes. */
export const wornHero = (save: SaveData): HeroId | null => (isHero(save.skin) ? save.skin : null);
/** What the climber looks like now. Only for pictures. */
export const lookOf = (save: SaveData): Look => (isHero(save.skin) ? save.dressed[save.skin] ?? save.skin : save.skin);
/** The same for a climb with these abilities: when an old one is climbed again, whoever has them is seen. */
export function lookFor(save: SaveData, perks: number): Look {
  const hero = heroOf(perks);
  return hero ? save.dressed[hero] ?? hero : perks && isHero(save.skin) ? save.clothes : lookOf(save);
}
export const ownedHeroes = (save: SaveData): HeroId[] => HEROES.filter((h) => save.skins.includes(h));

/** What is missing is named in this order: zone, combo, points, sparks. */
export type Item = { kind: 'skin'; id: Skin } | { kind: 'outfit'; /** Of a character. His own name: as he always looked. */ id: Outfit | HeroId } | { kind: 'trail'; id: TrailLook } | { kind: 'perk'; id: Perk; /** For whom. Left out: the basic character. */ hero?: HeroId } | { kind: 'master'; id: Master };
/** `sparks`, `points`, `zone`: what is missing. `have`: nothing left to buy. */
export type Answer = 'ok' | 'have' | 'sparks' | 'points' | 'zone' | 'combo';

/** What a character that is owned has cost: the price of the time when he was bought. */
const heroPaid = (save: SaveData, id: HeroId): number => (save.earlyHeroes.includes(id) ? OLD_HERO[id] : save.midHeroes.includes(id) ? MID_HERO[id] : HERO_TERMS[id].price);
/** Never below 0, also when an imported save brings more things than sparks. */
export function sparks(save: SaveData): number {
  let sum = save.gathered;
  for (const a of reached(save)) sum += a.reward;
  for (const id of save.skins) sum -= isHero(id) ? heroPaid(save, id) : skinTerms(id).price;
  for (const id of save.mastered) sum -= MASTER_TERMS[id].price;
  for (const id of save.outfits) sum -= OUTFIT_TERMS[id].price;
  for (const id of save.trails) sum -= save.early.trails.includes(id) ? OLD_TRAIL[id] : TRAIL_TERMS[id].price;
  for (const p of PERKS) for (let l = 0; l < (save.perks[p] ?? 0); l++) sum -= l < (save.early.perks[p] ?? 0) ? OLD_PERK[p][l]! : TERMS[p][l]!.price;
  for (const h of HEROES) for (const p of PERKS) for (let l = save.gifts[h]?.[p] ?? 0; l < (save.heroPerks[h]?.[p] ?? 0); l++) sum -= heroPrice(TERMS[p][l]!.price);
  return Math.max(0, sum);
}

/** What buying it costs and asks for. Null: nothing left to buy. */
export function termsOf(save: SaveData, item: Item): Terms | null {
  if (item.kind === 'perk') {
    const next = !item.hero || save.skins.includes(item.hero) ? TERMS[item.id][levelsOf(save, item.hero)[item.id] ?? 0] : null;
    return next && item.hero ? { ...next, price: heroPrice(next.price) } : next ?? null;
  }
  if (item.kind === 'master') return save.mastered.includes(item.id) || (item.id !== SKINS[0] && !save.skins.includes(item.id)) ? null : MASTER_TERMS[item.id];
  // Nobody buys clothes for somebody who is not there.
  if (item.kind === 'outfit') return isHero(item.id as Look as Skin) || save.outfits.includes(item.id as Outfit) || !save.skins.includes(heroOfLook(item.id)!) ? null : OUTFIT_TERMS[item.id as Outfit];
  const owned = item.kind === 'skin' ? save.skins.includes(item.id) || item.id === SKINS[0] : save.trails.includes(item.id) || item.id === TRAILS[0];
  if (owned) return null;
  return item.kind === 'skin' ? skinTerms(item.id) : TRAIL_TERMS[item.id];
}
export function canBuy(save: SaveData, item: Item): Answer {
  const terms = termsOf(save, item);
  if (!terms) return 'have';
  if (bestOf(save).floor < ZONES[terms.zone]!) return 'zone';
  if (bestOf(save).combo < terms.combo) return 'combo';
  if (save.total < terms.points) return 'points';
  return sparks(save) < terms.price ? 'sparks' : 'ok';
}
/** The next thing worth saving for. `missing`: sparks, or points from all runs when only these are short. 0: it can be bought now. `share`: 0 to 1. */
export interface Goal { item: Item; missing: number; of: 'sparks' | 'points'; share: number }
const perksFor = (hero: HeroId | null): Item[] => PERKS.map((id): Item => ({ kind: 'perk', id, ...(hero ? { hero } : {}) }));
const looksFor = (hero: HeroId | null): Item[] => (hero ? OUTFITS[hero].map((id): Item => ({ kind: 'outfit', id })) : SKINS.filter((id) => !isHero(id)).map((id): Item => ({ kind: 'skin', id })));
const allFor = (hero: HeroId | null): Item[] => [...looksFor(hero), ...perksFor(hero), { kind: 'master', id: hero ?? SKINS[0] }];
/** Only abilities and skins of the character that is worn: with five of them there would always be something cheap for somebody who stays at home. */
const items = (save: SaveData): Item[] => [...HEROES.map((id): Item => ({ kind: 'skin', id })), ...allFor(wornHero(save)), ...TRAILS.map((id): Item => ({ kind: 'trail', id }))];
/** Is there really something new for the sparks in the purse? */
export const canAfford = (save: SaveData): boolean => items(save).some((item) => canBuy(save, item) === 'ok');
/**
 * The cheapest thing that needs nothing but more sparks. If there is none: the dearest that can be bought right away, then
 * the one with the fewest points missing. Abilities and skins of the others come when nothing else is left. Null: everything is bought, or waits for a higher zone or a longer combo.
 */
export function nextGoal(save: SaveData): Goal | null {
  const worn = wornHero(save);
  return goalOf(save, items(save)) ?? goalOf(save, [null, ...ownedHeroes(save)].filter((h) => h !== worn).flatMap(allFor));
}
function goalOf(save: SaveData, items: readonly Item[]): Goal | null {
  const have = sparks(save), all = items.map((item) => ({ item, answer: canBuy(save, item), terms: termsOf(save, item)! }));
  const pick = (answer: Answer, key: 'price' | 'points', way: 1 | -1) => all.filter((x) => x.answer === answer).sort((a, b) => way * (a.terms[key] - b.terms[key]))[0];
  const saving = pick('sparks', 'price', 1);
  if (saving) return { item: saving.item, missing: saving.terms.price - have, of: 'sparks', share: have / saving.terms.price };
  const now = pick('ok', 'price', -1);
  if (now) return { item: now.item, missing: 0, of: 'sparks', share: 1 };
  const later = pick('points', 'points', 1);
  return later ? { item: later.item, missing: later.terms.points - save.total, of: 'points', share: save.total / later.terms.points } : null;
}
/** Buys and puts it on at once. */
export function buy(save: SaveData, item: Item): Answer {
  const answer = canBuy(save, item);
  if (answer !== 'ok') return answer;
  if (item.kind === 'perk') {
    const levels = item.hero ? (save.heroPerks[item.hero] ??= {}) : save.perks;
    levels[item.id] = (levels[item.id] ?? 0) + 1;
    return answer;
  }
  if (item.kind === 'master') { save.mastered.push(item.id); return answer; }
  if (item.kind === 'skin') save.skins.push(item.id); else if (item.kind === 'outfit') save.outfits.push(item.id as Outfit); else save.trails.push(item.id);
  wear(save, item);
  return answer;
}
/** Puts on what is owned. A character comes in what he wore last, and a skin of a character brings him along. */
export function wear(save: SaveData, item: Item): void {
  if (item.kind === 'perk' || item.kind === 'master' || termsOf(save, item)) return;
  if (item.kind === 'trail') save.trail = item.id;
  else if (item.kind === 'skin') { save.skin = item.id; if (!isHero(item.id)) save.clothes = item.id; }
  else {
    const hero = heroOfLook(item.id)!;
    if (!save.skins.includes(hero)) return;
    if (item.id === hero) delete save.dressed[hero]; else save.dressed[hero] = item.id as Outfit;
    save.skin = hero;
  }
}

/** Is the character mastered? Null: the basic one. */
export const isMastered = (save: SaveData, hero: HeroId | null): boolean => save.mastered.includes(hero ?? SKINS[0]);
/** Abilities for the next usual climb: the bought ones together with those of the character, and his mastery. */
export const packedPerks = (save: SaveData): number => withHero(packPerks(levelsOf(save, wornHero(save))), wornHero(save)) + (isMastered(save, wornHero(save)) ? MASTER : 0) + (wornHero(save) === 'dragon' ? RECALL : 0);

/** For testing, from the diagnostics: `all`: everything is owned, `heroes`: every look, but no bought abilities, to feel a character alone. */
export type Trial = 'off' | 'all' | 'heroes';
export const nextTrial = (t: Trial): Trial => (t === 'off' ? 'all' : t === 'all' ? 'heroes' : 'off');
/** A copy of the save to try things on. It is never written, so the real one keeps its things, sparks and records. */
export function trialSave(save: SaveData, trial: Exclude<Trial, 'off'>): SaveData {
  const copy: SaveData = { ...save, skins: SKINS.slice(1), outfits: [...ALL_OUTFITS], dressed: { ...save.dressed }, trails: TRAILS.slice(1), perks: {}, heroPerks: {}, gifts: {}, mastered: [], early: { trails: [], perks: {} }, earlyHeroes: [], midHeroes: [] };
  if (trial === 'all') {
    const full = (): Levels => Object.fromEntries(PERKS.map((p) => [p, PERK_LEVELS]));
    copy.perks = full();
    copy.mastered = [...MASTERS];
    for (const h of HEROES) copy.heroPerks[h] = full();
  }
  // The purse shows what the player really has.
  copy.gathered = 1e6;
  copy.gathered += sparks(save) - sparks(copy);
  return copy;
}
