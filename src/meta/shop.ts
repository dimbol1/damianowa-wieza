import { ZONES } from '../core/config';
import { packPerks, PERKS, type Perk } from '../core/perks';
import { reached } from './achievements';
import { SKINS, TRAILS, type Skin, type TrailLook } from './looks';
import { bestOf, type SaveData } from './save';

const SKIN_PRICE: Record<Skin, number> = { night: 0, fox: 150, bones: 300, cat: 450, astro: 600, gold: 1000 };
const TRAIL_PRICE: Record<TrailLook, number> = { ribbon: 0, beads: 100, bolt: 200, sunset: 300, helix: 400, stars: 600 };

/** What the next level of an ability asks for: sparks, points from all runs together, and a zone reached. */
export interface Terms { price: number; points: number; zone: number }
const t = (price: number, points: number, zone: number): Terms => ({ price, points, zone });
export const TERMS: Readonly<Record<Perk, readonly Terms[]>> = {
  combo: [t(80, 3000, 1), t(250, 40000, 2), t(600, 250000, 4)],
  run: [t(100, 5000, 1), t(300, 60000, 3), t(700, 350000, 5)],
  jump: [t(150, 10000, 2), t(400, 100000, 3), t(900, 500000, 5)],
  wall: [t(200, 20000, 2), t(500, 150000, 4), t(1100, 800000, 6)],
  rescue: [t(300, 40000, 3), t(700, 250000, 5), t(1500, 1500000, 7)],
};

export type Item = { kind: 'skin'; id: Skin } | { kind: 'trail'; id: TrailLook } | { kind: 'perk'; id: Perk };
/** `sparks`, `points`, `zone`: what is missing. `have`: nothing left to buy. */
export type Answer = 'ok' | 'have' | 'sparks' | 'points' | 'zone';

/** Never below 0, also when an imported save brings more things than sparks. */
export function sparks(save: SaveData): number {
  let sum = save.gathered;
  for (const a of reached(bestOf(save))) sum += a.reward;
  for (const id of save.skins) sum -= SKIN_PRICE[id];
  for (const id of save.trails) sum -= TRAIL_PRICE[id];
  for (const p of PERKS) for (let l = 0; l < (save.perks[p] ?? 0); l++) sum -= TERMS[p][l]!.price;
  return Math.max(0, sum);
}

/** What buying it costs and asks for. Null: nothing left to buy. */
export function termsOf(save: SaveData, item: Item): Terms | null {
  if (item.kind === 'perk') return TERMS[item.id][save.perks[item.id] ?? 0] ?? null;
  const owned = item.kind === 'skin' ? save.skins.includes(item.id) || item.id === SKINS[0] : save.trails.includes(item.id) || item.id === TRAILS[0];
  return owned ? null : { price: item.kind === 'skin' ? SKIN_PRICE[item.id] : TRAIL_PRICE[item.id], points: 0, zone: 0 };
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
