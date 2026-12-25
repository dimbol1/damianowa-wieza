import { ZONES } from '../core/config';
import { packPerks, PERKS, type Perk } from '../core/perks';
import { reached } from './achievements';
import { SKINS, TRAILS, type Skin, type TrailLook } from './looks';
import { bestOf, type SaveData } from './save';

const SKIN_PRICE: Record<Skin, number> = { night: 0, fox: 150, bones: 300, cat: 450, astro: 600, gold: 1000 };

/** What a trail or the next level of an ability asks for: sparks, points from all runs together, and a zone reached. */
export interface Terms { price: number; points: number; zone: number }
const t = (price: number, points: number, zone: number): Terms => ({ price, points, zone });
export const TERMS: Readonly<Record<Perk, readonly Terms[]>> = {
  combo: [t(160, 10000, 1), t(750, 300000, 3), t(2200, 2500000, 5)],
  run: [t(200, 20000, 1), t(900, 450000, 3), t(2600, 3500000, 5)],
  jump: [t(300, 40000, 2), t(1200, 750000, 4), t(3300, 5000000, 6)],
  wall: [t(400, 80000, 2), t(1500, 1200000, 4), t(4000, 8000000, 6)],
  rescue: [t(600, 150000, 3), t(2100, 2000000, 5), t(5500, 15000000, 7)],
};
export const TRAIL_TERMS: Readonly<Record<TrailLook, Terms>> = {
  ribbon: t(0, 0, 0), beads: t(250, 20000, 1), bolt: t(600, 150000, 2), sunset: t(1100, 500000, 3), helix: t(1800, 1500000, 5), stars: t(3000, 4000000, 6),
};
/** Prices before v0.5.1. Whatever was bought then keeps its price for good, so a new price never takes sparks away. */
const OLD_TRAIL: Record<TrailLook, number> = { ribbon: 0, beads: 100, bolt: 200, sunset: 300, helix: 400, stars: 600 };
const OLD_PERK: Record<Perk, readonly number[]> = { combo: [80, 250, 600], run: [100, 300, 700], jump: [150, 400, 900], wall: [200, 500, 1100], rescue: [300, 700, 1500] };

export type Item = { kind: 'skin'; id: Skin } | { kind: 'trail'; id: TrailLook } | { kind: 'perk'; id: Perk };
/** `sparks`, `points`, `zone`: what is missing. `have`: nothing left to buy. */
export type Answer = 'ok' | 'have' | 'sparks' | 'points' | 'zone';

/** Never below 0, also when an imported save brings more things than sparks. */
export function sparks(save: SaveData): number {
  let sum = save.gathered;
  for (const a of reached(bestOf(save))) sum += a.reward;
  for (const id of save.skins) sum -= SKIN_PRICE[id];
  for (const id of save.trails) sum -= save.early.trails.includes(id) ? OLD_TRAIL[id] : TRAIL_TERMS[id].price;
  for (const p of PERKS) for (let l = 0; l < (save.perks[p] ?? 0); l++) sum -= l < (save.early.perks[p] ?? 0) ? OLD_PERK[p][l]! : TERMS[p][l]!.price;
  return Math.max(0, sum);
}

/** What buying it costs and asks for. Null: nothing left to buy. */
export function termsOf(save: SaveData, item: Item): Terms | null {
  if (item.kind === 'perk') return TERMS[item.id][save.perks[item.id] ?? 0] ?? null;
  const owned = item.kind === 'skin' ? save.skins.includes(item.id) || item.id === SKINS[0] : save.trails.includes(item.id) || item.id === TRAILS[0];
  if (owned) return null;
  return item.kind === 'skin' ? t(SKIN_PRICE[item.id], 0, 0) : TRAIL_TERMS[item.id];
}
export function canBuy(save: SaveData, item: Item): Answer {
  const terms = termsOf(save, item);
  if (!terms) return 'have';
  if (bestOf(save).floor < ZONES[terms.zone]!) return 'zone';
  if (save.total < terms.points) return 'points';
  return sparks(save) < terms.price ? 'sparks' : 'ok';
}
/** Buys and puts it on at once. */
export function buy(save: SaveData, item: Item): Answer {
  const answer = canBuy(save, item);
  if (answer !== 'ok') return answer;
  if (item.kind === 'perk') { save.perks[item.id] = (save.perks[item.id] ?? 0) + 1; save.boost = true; return answer; }
  if (item.kind === 'skin') { save.skins.push(item.id); save.skin = item.id; } else { save.trails.push(item.id); save.trail = item.id; }
  return answer;
}

export const perkCount = (save: SaveData): number => PERKS.filter((p) => (save.perks[p] ?? 0) > 0).length;
/** Abilities for the next usual climb. */
export const packedPerks = (save: SaveData): number => (save.boost ? packPerks(save.perks) : 0);
