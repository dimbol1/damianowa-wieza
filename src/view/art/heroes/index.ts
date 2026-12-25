import { HEROES, type HeroId } from '../../../core/powers';
import type { Skin } from '../../../meta/looks';
import { dragon } from './dragon';
import { golem } from './golem';
import type { HeroArt } from './kit';
import { owl } from './owl';
import { paper } from './paper';

export const HERO_ART: Readonly<Record<HeroId, HeroArt>> = { paper, golem, owl, dragon };
export const artOf = (skin: Skin): HeroArt | null => ((HEROES as readonly Skin[]).includes(skin) ? HERO_ART[skin as HeroId] : null);
