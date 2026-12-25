import { HEROES, type HeroId } from '../core/powers';

/** Looks of the climber and of his trail. They change nothing but the picture. The first of each belongs to everybody. */
const CLOTHES = ['night', 'fox', 'bones', 'cat', 'astro', 'gold'] as const;
/** The clothes of the night climber, and then the characters: they have abilities too (`core/powers.ts`). */
export const SKINS = [...CLOTHES, ...HEROES] as const;
export type Skin = (typeof SKINS)[number];
export const TRAILS = ['ribbon', 'beads', 'bolt', 'sunset', 'helix', 'stars'] as const;
export type TrailLook = (typeof TRAILS)[number];
export const isHero = (v: Skin): v is HeroId => (HEROES as readonly Skin[]).includes(v);
export const isSkin = (v: unknown): v is Skin => SKINS.includes(v as Skin);
export const isTrail = (v: unknown): v is TrailLook => TRAILS.includes(v as TrailLook);
