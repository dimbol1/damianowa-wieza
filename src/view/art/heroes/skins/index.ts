import { dragonSkins } from './dragon';
import { golemSkins } from './golem';
import { owlSkins } from './owl';
import { paperSkins } from './paper';
import type { Outfit } from '../../../../meta/looks';
import type { HeroArt } from '../kit';

/** Clothes of the characters, from the cheapest. Only drawings: names and prices are in `locales/names.ts` and `meta/shop.ts`. */
export const HERO_SKINS = { paper: paperSkins, golem: golemSkins, owl: owlSkins, dragon: dragonSkins } as const;
export const OUTFIT_ART: Readonly<Record<Outfit, HeroArt>> = { ...paperSkins, ...golemSkins, ...owlSkins, ...dragonSkins };
