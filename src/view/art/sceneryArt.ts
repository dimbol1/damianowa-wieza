import { TOWER, VIEW_HEIGHT } from '../../core/config';
import type { Rng } from '../../core/rng';
import type { Ctx } from './paint';
import * as roof from './roofArt';
import * as street from './streetArt';

/** One picture of the scenery. Heights are in tower units. */
export interface SceneryArt {
  readonly height: number;
  /** Only for things that pass by: others are as wide as the screen. */
  readonly width?: number;
  /** Share of the full resolution: things far away are soft anyway. */
  readonly detail: number;
  readonly draw: (c: Ctx, w: number, h: number, u: number, rng: Rng) => void;
}

/** Pictures drawn into their own textures. Lights (drones, beams) come from the atlas of lights. */
export const SCENERY_ARTS: Readonly<Record<string, SceneryArt>> = {
  'street-sky': { height: VIEW_HEIGHT + 6, detail: 0.6, draw: street.drawStreetSky },
  'street-blocks': { height: 24, detail: 0.75, draw: street.drawBlocks },
  'street-ground': { height: 17, detail: 0.75, draw: street.drawGround },
  'street-signs': { height: 24, detail: 0.75, draw: street.drawSigns },
  'street-garlands': { height: 24, detail: 0.75, draw: street.drawGarlands },
  'street-train': { height: 3.4, width: 26, detail: 0.75, draw: street.drawTrain },
  'street-koi': { height: 5, width: 10, detail: 0.75, draw: street.drawKoi },
  'roofs-airship': { height: 5.6, width: 11, detail: 0.75, draw: roof.drawAirship },
  rain: { height: 12, detail: 0.75, draw: street.drawRain },
  'roofs-sky': { height: VIEW_HEIGHT + 6, detail: 0.75, draw: roof.drawRoofSky },
  'roofs-lit': { height: VIEW_HEIGHT + 6, detail: 0.75, draw: roof.drawRoofLit },
  'roofs-tops': { height: 22, detail: 0.75, draw: roof.drawTops },
  'roofs-masts': { height: 26, detail: 0.75, draw: roof.drawMasts },
};

export const WALL_HEIGHT = 4 * TOWER.floorGap;
/** The frame of the tower in every described zone. */
export const WALL_ARTS: readonly ((c: Ctx, w: number, h: number, u: number) => void)[] = [street.drawStreetWall, roof.drawRoofWall];
