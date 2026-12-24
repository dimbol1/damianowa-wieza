import { VIEW_HEIGHT } from '../../core/config';
import { Rng } from '../../core/rng';
import type { Describe } from '../scenery/store';
import * as aurora from './auroraArt';
import * as beyond from './beyondArt';
import * as cloud from './cloudArt';
import * as nebula from './nebulaArt';
import * as orbit from './orbitArt';
import type { Ctx } from './paint';
import * as roof from './roofArt';
import * as storm from './stormArt';
import * as street from './streetArt';

/** One picture of the scenery. Heights are in tower units. */
export interface SceneryArt {
  readonly height: number;
  /** Only for things that pass by: others are as wide as the screen. */
  readonly width?: number;
  /** Share of the full resolution. Single things are what people look at, so they are sharp; wide pictures would take too much memory. */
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

  'cloud-moon': { height: 9, width: 9, detail: 0.95, draw: cloud.drawMoon },
  'cloud-spires': { height: 15, detail: 0.7, draw: cloud.drawSpires },
  'cloud-lanterns': { height: 24, detail: 0.6, draw: cloud.drawLanterns },
  'cloud-balloons': { height: 9, width: 9, detail: 0.95, draw: cloud.drawBalloons },
  'cloud-manta': { height: 7, width: 11, detail: 0.95, draw: cloud.drawManta },
  'storm-rods': { height: 26, detail: 0.65, draw: storm.drawRods },
  'storm-rocks': { height: 24, detail: 0.6, draw: storm.drawRocks },
  'storm-galleon': { height: 9.4, width: 14, detail: 0.95, draw: storm.drawGalleon },
  'storm-serpent': { height: 6.4, width: 17.4, detail: 0.95, draw: storm.drawSerpent },
  'aurora-peaks': { height: 13, detail: 0.7, draw: aurora.drawPeaks },
  'aurora-ice': { height: 24, detail: 0.6, draw: aurora.drawIce },
  'aurora-whale': { height: 8, width: 14, detail: 0.95, draw: aurora.drawWhale },
  'aurora-stag': { height: 9.6, width: 11.4, detail: 0.95, draw: aurora.drawStag },
  'orbit-moon': { height: 5, width: 5, detail: 0.95, draw: orbit.drawSmallMoon },
  'orbit-station': { height: 8, width: 14, detail: 0.95, draw: orbit.drawStation },
  'orbit-wings': { height: 26, detail: 0.6, draw: orbit.drawWings },
  'orbit-shuttle': { height: 4.4, width: 12, detail: 0.95, draw: orbit.drawShuttle },
  'nebula-ringed': { height: 8, width: 12, detail: 0.95, draw: nebula.drawRinged },
  'nebula-rocks': { height: 26, detail: 0.6, draw: nebula.drawAsteroids },
  'nebula-jelly': { height: 10.4, width: 8, detail: 0.95, draw: nebula.drawJelly },
  'nebula-comet': { height: 6, width: 22, detail: 0.6, draw: nebula.drawComet },
  'time-city': { height: 11.5, detail: 0.7, draw: beyond.drawInverted },
  'time-dial': { height: 13, width: 13, detail: 0.65, draw: beyond.drawDial },
  'time-stairs': { height: 24, detail: 0.6, draw: beyond.drawStairs },
  'time-cube': { height: 8, width: 8, detail: 0.95, draw: beyond.drawTesseract },
};

/** Sizes and drawings for a screen `width` pixels wide with `u` pixels in a tower unit. */
export const describeFor = (width: number, u: number): Describe => (key) => {
  const art = SCENERY_ARTS[key]!, s = art.detail, w = (art.width ? art.width * u : width) * s, h = art.height * u * s;
  return { width: w, height: h, draw: (c) => art.draw(c, Math.round(w), Math.round(h), u * s, new Rng(2024)) };
};
