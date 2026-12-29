import type { HeroId } from '../../../core/powers';
import { isHero, isOutfit, type Look, type Skin } from '../../../meta/looks';
import { dragon } from './dragon';
import { golem } from './golem';
import type { HeroArt } from './kit';
import { owl } from './owl';
import { paper } from './paper';
import { OUTFIT_ART } from './skins';

export const HERO_ART: Readonly<Record<HeroId, HeroArt>> = { paper, golem, owl, dragon };
export const artOf = (look: Look): HeroArt | null => (isOutfit(look) ? OUTFIT_ART[look] : isHero(look as Skin) ? HERO_ART[look as HeroId] : null);
