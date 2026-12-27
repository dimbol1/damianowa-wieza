import { dragonSkins } from './dragon';
import { golemSkins } from './golem';
import { owlSkins } from './owl';
import { paperSkins } from './paper';

/** Clothes of the characters, from the cheapest. Only drawings: names and prices are not here, and the game does not use them yet (stage 8D, part B). */
export const HERO_SKINS = { paper: paperSkins, golem: golemSkins, owl: owlSkins, dragon: dragonSkins } as const;
