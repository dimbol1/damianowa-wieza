/** Looks of the climber and of his trail. They change nothing but the picture. The first of each belongs to everybody. */
export const SKINS = ['night', 'fox', 'bones', 'cat', 'astro', 'gold'] as const;
export type Skin = (typeof SKINS)[number];
export const TRAILS = ['ribbon', 'beads', 'bolt', 'sunset', 'helix', 'stars'] as const;
export type TrailLook = (typeof TRAILS)[number];
export const isSkin = (v: unknown): v is Skin => SKINS.includes(v as Skin);
export const isTrail = (v: unknown): v is TrailLook => TRAILS.includes(v as TrailLook);
