import { Rng } from '../../core/rng';
import type { Describe } from '../scenery/store';
import * as aurora from './auroraArt';
import * as beyond from './beyondArt';
import * as cloud from './cloudArt';
import { torn } from './glitchArt';
import * as infinity from './infinityArt';
import * as nebula from './nebulaArt';
import * as orbit from './orbitArt';
import type { Ctx } from './paint';
import * as roof from './roofArt';
import * as storm from './stormArt';
import * as street from './streetArt';

/** One picture of the scenery. Heights are in tower units. */
export interface SceneryArt {
  readonly height: number;
  /** It reaches from the lower edge of the view to the top of any screen: `height` is what it has to spare for sinking. */
  readonly sky?: boolean;
  /** It stands on the lower edge of the view. Behind the bar of gestures it is mirrored. */
  readonly stands?: boolean;
  /** Only for things that pass by: others are as wide as the screen. */
  readonly width?: number;
  /** Share of the full resolution. Single things are what people look at, so they are sharp; wide pictures would take too much memory. */
  readonly detail: number;
  readonly draw: (c: Ctx, w: number, h: number, u: number, rng: Rng, /** Only these rows are needed now. */ from?: number, to?: number) => void;
}

/** Pictures drawn into their own textures. Lights (drones, beams) come from the atlas of lights. */
export const SCENERY_ARTS: Readonly<Record<string, SceneryArt>> = {
  'street-sky': { height: 6, sky: true, stands: true, detail: 0.6, draw: street.drawStreetSky },
  'street-blocks': { height: 24, detail: 0.75, draw: street.drawBlocks },
  'street-ground': { height: 17, stands: true, detail: 0.75, draw: street.drawGround },
  'street-signs': { height: 24, detail: 0.75, draw: street.drawSigns },
  'street-garlands': { height: 24, detail: 0.75, draw: street.drawGarlands },
  'street-train': { height: 3.4, width: 26, detail: 0.75, draw: street.drawTrain },
  'street-koi': { height: 5, width: 10, detail: 0.75, draw: street.drawKoi },
  'roofs-airship': { height: 5.6, width: 11, detail: 0.75, draw: roof.drawAirship },
  rain: { height: 12, detail: 0.75, draw: street.drawRain },
  'roofs-sky': { height: 6, sky: true, stands: true, detail: 0.75, draw: roof.drawRoofSky },
  'roofs-lit': { height: 6, sky: true, stands: true, detail: 0.75, draw: roof.drawRoofLit },
  'roofs-tops': { height: 22, stands: true, detail: 0.75, draw: roof.drawTops },
  'roofs-masts': { height: 26, detail: 0.75, draw: roof.drawMasts },

  'cloud-moon': { height: 9, width: 9, detail: 0.95, draw: cloud.drawMoon },
  'cloud-spires': { height: 15, stands: true, detail: 0.7, draw: cloud.drawSpires },
  'cloud-lanterns': { height: 24, detail: 0.6, draw: cloud.drawLanterns },
  'cloud-balloons': { height: 9, width: 9, detail: 0.95, draw: cloud.drawBalloons },
  'cloud-manta': { height: 7, width: 11, detail: 0.95, draw: cloud.drawManta },
  'storm-rods': { height: 26, detail: 0.65, draw: storm.drawRods },
  'storm-rocks': { height: 24, detail: 0.6, draw: storm.drawRocks },
  'storm-galleon': { height: 9.4, width: 14, detail: 0.95, draw: storm.drawGalleon },
  'storm-serpent': { height: 6.4, width: 17.4, detail: 0.95, draw: storm.drawSerpent },
  'aurora-peaks': { height: 13, stands: true, detail: 0.7, draw: aurora.drawPeaks },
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

  // Things of the zones below, cut into rows.
  'glitch-blocks': { height: 24, detail: 0.5, draw: torn(street.drawBlocks, 1, 1.3) },
  'glitch-moon': { height: 9, width: 12, detail: 0.7, draw: torn(cloud.drawMoon, 8, 1.6, 9) },
  'glitch-dial': { height: 13, width: 16, detail: 0.55, draw: torn(beyond.drawDial, 3, 1.4, 13) },
  'glitch-galleon': { height: 9.4, width: 17, detail: 0.7, draw: torn(storm.drawGalleon, 12, 1.5, 14) },
  'glitch-whale': { height: 8, width: 17, detail: 0.7, draw: torn(aurora.drawWhale, 5, 1.5, 14) },
  'glitch-station': { height: 8, width: 17, detail: 0.7, draw: torn(orbit.drawStation, 9, 1.5, 14) },
  'glitch-ringed': { height: 8, width: 15, detail: 0.7, draw: torn(nebula.drawRinged, 2, 1.5, 12) },

  'infinity-rose': { height: 13, width: 13, detail: 0.7, draw: infinity.drawRose },
  'infinity-sign': { height: 7, width: 13, detail: 0.8, draw: infinity.drawSign },
  'infinity-shards': { height: 24, detail: 0.6, draw: infinity.drawShards },
  'infinity-jewel': { height: 8, width: 8, detail: 0.9, draw: infinity.drawJewel },
};

/** What a picture needs to know about the screen: its width and the strip behind the bar of gestures in pixels, `tall`: the view in tower units. */
export interface Stage { width: number; unit: number; tall: number; foot: number }

/** Height of a picture on the screen, pixels. */
export const artHeight = (art: SceneryArt, { unit, tall, foot }: Stage): number => (art.height + (art.sky ? tall : 0)) * unit + (art.stands ? foot : 0);

export const describeFor = (stage: Stage): Describe => (key) => {
  const art = SCENERY_ARTS[key]!, s = art.detail, u = stage.unit * s, w = Math.round(art.width ? art.width * u : stage.width * s);
  const foot = art.stands ? Math.round(stage.foot * s) : 0, h = Math.round(artHeight(art, stage) * s) - foot;
  return { width: w, height: h + foot, draw: (c, from, to) => {
    c.save();
    art.draw(c, w, h, u, new Rng(2024), foot ? undefined : from, foot ? undefined : to);
    c.restore();
    if (!foot) return;
    c.setTransform(1, 0, 0, -1, 0, 2 * h);
    c.drawImage(c.canvas, 0, h - foot, w, foot, 0, h - foot, w, foot);
  } };
};
