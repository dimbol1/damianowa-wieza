import { HEROES, type HeroId } from '../core/powers';

/** Looks of the climber and of his trail. They change nothing but the picture. The first of each belongs to everybody. */
const CLOTHES = ['night', 'fox', 'bones', 'cat', 'astro', 'gold'] as const;
/** The clothes of the night climber, and then the characters: they have abilities too (`core/powers.ts`). */
export const SKINS = [...CLOTHES, ...HEROES] as const;
export type Clothes = (typeof CLOTHES)[number];
export type Skin = (typeof SKINS)[number];
export const TRAILS = ['ribbon', 'beads', 'bolt', 'sunset', 'helix', 'stars'] as const;
export type TrailLook = (typeof TRAILS)[number];
export const isHero = (v: Skin): v is HeroId => (HEROES as readonly Skin[]).includes(v);
export const isClothes = (v: unknown): v is Clothes => CLOTHES.includes(v as Clothes);
export const isSkin = (v: unknown): v is Skin => SKINS.includes(v as Skin);
export const isTrail = (v: unknown): v is TrailLook => TRAILS.includes(v as TrailLook);

/** Skins of the characters, from the cheapest. The names here are written into saves, so they never change. */
export const OUTFITS = {
  paper: ['headliner', 'sakura', 'map', 'glass', 'holo'],
  golem: ['sandcastle', 'snowcap', 'rocky', 'hothead', 'geode'],
  owl: ['cuckoo', 'nightowl', 'captain', 'blacktie', 'crownjewel'],
  dragon: ['hotsauce', 'bumble', 'sirscales', 'fossil', 'starborn'],
} as const satisfies Record<HeroId, readonly string[]>;
export type Outfit = (typeof OUTFITS)[HeroId][number];
/** What a character wears. Who is not here looks as he always did. */
export type Dressed = Partial<Record<HeroId, Outfit>>;
/** Everything the climber can look like. Only pictures ask for it: who climbs and what he can do is `Skin`. */
export type Look = Skin | Outfit;
export const ALL_OUTFITS: readonly Outfit[] = HEROES.flatMap((h) => OUTFITS[h]);
export const isOutfit = (v: unknown): v is Outfit => ALL_OUTFITS.includes(v as Outfit);
/** The last and dearest look of its character: his mastered power shows more light in it. */
export const isBest = (look: Look): boolean => look === CLOTHES[CLOTHES.length - 1] || HEROES.some((h) => OUTFITS[h][OUTFITS[h].length - 1] === look);
/** Whose look it is. Null: the basic character. */
export const heroOfLook = (look: Look): HeroId | null => HEROES.find((h) => h === look || (OUTFITS[h] as readonly Look[]).includes(look)) ?? null;
