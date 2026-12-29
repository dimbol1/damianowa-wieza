import type { Song } from '../audio/score';
import { HIGH_ZONES } from './highZones';

/** Zones are data. A new zone needs an entry here and the drawings it names (`art/sceneryArt.ts`), nothing else. */

export interface Palette { main: number; accent: number; night: number }
/** Loudness of every layer of the music, 0-1. */
export interface Mix { pad: number; beat: number; bass: number; arp: number; lead: number }

export type LayerMode =
  /** One tall picture that slowly sinks. */
  | 'still'
  /** Repeats upwards without end. */
  | 'tile'
  /** Repeats and also falls by itself: rain. */
  | 'fall'
  /** Few small lights flying across. */
  | 'drones'
  /** Two slow searchlights. */
  | 'beams'
  /** One big thing passing across the screen again and again. */
  | 'cross'
  /** Fireworks over the city. */
  | 'fireworks'
  /** The whole background, computed by a shader (`view/sky`). `art` is its name. */
  | 'sky'
  /** One thing that stays at its place in the sky. */
  | 'hang'
  /** As wide as the screen, fixed to its upper edge. */
  | 'ceiling'
  /** Falling stars. */
  | 'meteors';

export interface LayerSpec {
  readonly art: string;
  readonly mode: LayerMode;
  /** Share of the movement of the tower: 0 stands still, 1 moves with the tower. */
  readonly depth: number;
  readonly alpha: number;
  /** Own speed, tower units per second. */
  readonly speed?: number;
  /** Light added to what is behind it. */
  readonly glow?: boolean;
  /** Things that hang: middle, tower units right of the middle of the screen and below the upper edge of the play area. */
  readonly at?: readonly [number, number];
  /** Radians: how it is turned, and how much it turns in every step. */
  readonly tilt?: number;
  readonly spin?: number;
}
/** Four numbers for the sky of the zone. What they mean stands above every shader. */
export type Sky = readonly [number, number, number, number];

export type Slots = readonly [LayerSpec | null, LayerSpec | null, LayerSpec | null, LayerSpec | null];

/** What the world looks like from this floor of the zone on. */
export interface Beat {
  readonly from: number;
  /** From the back to the front. The first ones stay on slow phones. */
  readonly layers: Slots;
  /** Floating specks of light, 0-1. */
  readonly dust: number;
  readonly palette?: Partial<Palette>;
  readonly mix: Mix;
  readonly sky?: Sky;
  /** Lightning, once in about so many seconds. */
  readonly bolts?: number;
}

export interface ZoneSpec {
  readonly id: string;
  /** The background keeps its own pace, however long the combo is. Its light still follows the combo. */
  readonly steady?: boolean;
  /** Set of music loops. */
  readonly song: Song;
  readonly palette: Palette;
  readonly beats: readonly Beat[];
  /** When the climber stays longer than the beats last, they come back from this one. */
  readonly loop: { readonly beat: number; readonly floors: number };
  /** The big moment: floor of the zone, and after how many floors it comes back (0: never). */
  readonly climax: { readonly floor: number; readonly again: number };
  /** Colours and sky for every next part of a zone without an end, 25 floors each. */
  readonly endless?: (part: number) => { palette: Palette; sky: Sky };
}

const layer = (art: string, mode: LayerMode, depth: number, alpha: number, more: Partial<LayerSpec> = {}): LayerSpec => ({ art, mode, depth, alpha, ...more });

const L = {
  streetSky: layer('street-sky', 'still', 0.05, 1),
  blocks: layer('street-blocks', 'tile', 0.22, 1),
  ground: layer('street-ground', 'still', 0.8, 1),
  signs: layer('street-signs', 'tile', 0.42, 1),
  garlands: layer('street-garlands', 'tile', 0.42, 1),
  rain: layer('rain', 'fall', 0.7, 0.55, { speed: 26, glow: true }),
  drizzle: layer('rain', 'fall', 0.7, 0.26, { speed: 19, glow: true }),
  roofSky: layer('roofs-sky', 'still', 0.035, 1),
  roofLit: layer('roofs-lit', 'still', 0.035, 1, { glow: true }),
  tops: layer('roofs-tops', 'still', 0.17, 1),
  masts: layer('roofs-masts', 'tile', 0.4, 1),
  train: layer('street-train', 'cross', 0.3, 1, { speed: 11 }),
  koi: layer('street-koi', 'cross', 0.12, 0.85, { speed: 1.7, glow: true }),
  airship: layer('roofs-airship', 'cross', 0.1, 1, { speed: 1.5 }),
  fireworks: layer('firework', 'fireworks', 0, 1, { glow: true }),
  drones: layer('drone', 'drones', 0.3, 1),
  beams: layer('beam', 'beams', 0, 0.5, { glow: true }),
} as const;

export const ZONE_SPECS: readonly ZoneSpec[] = [
  {
    id: 'street',
    song: 'street',
    palette: { main: 0xff5470, accent: 0xffc46b, night: 0x0b0a1f },
    beats: [
      { from: 0, layers: [L.streetSky, L.blocks, L.ground, L.rain], dust: 0, mix: { pad: 0.8, beat: 0, bass: 0.35, arp: 0, lead: 0 } },
      { from: 9, layers: [L.streetSky, L.blocks, L.signs, L.rain], dust: 0.2, mix: { pad: 0.8, beat: 0.35, bass: 0.5, arp: 0, lead: 0 } },
      { from: 18, layers: [L.streetSky, L.blocks, L.train, L.rain], dust: 0.3, palette: { main: 0xff7a4a }, mix: { pad: 0.8, beat: 0.45, bass: 0.6, arp: 0.1, lead: 0 } },
      { from: 27, layers: [L.streetSky, L.blocks, L.koi, L.garlands], dust: 0.45, palette: { main: 0xff5f8a }, mix: { pad: 0.8, beat: 0.45, bass: 0.6, arp: 0.2, lead: 0 } },
      { from: 38, layers: [L.streetSky, L.blocks, L.koi, L.train], dust: 0.8, palette: { main: 0xff5fa8, night: 0x130c2b }, mix: { pad: 0.9, beat: 0.5, bass: 0.6, arp: 0.35, lead: 0 } },
    ],
    loop: { beat: 1, floors: 40 },
    climax: { floor: 0, again: 0 },
  },
  {
    id: 'roofs',
    song: 'roofs',
    palette: { main: 0xa06bff, accent: 0xff7ad1, night: 0x140a33 },
    beats: [
      { from: 0, layers: [L.roofSky, L.tops, L.airship, L.masts], dust: 0.3, mix: { pad: 0.9, beat: 0.3, bass: 0.5, arp: 0.3, lead: 0 } },
      { from: 13, layers: [L.roofSky, L.tops, L.beams, L.drones], dust: 0.5, mix: { pad: 0.9, beat: 0.5, bass: 0.6, arp: 0.4, lead: 0 } },
      { from: 27, layers: [L.roofSky, L.beams, L.airship, L.masts], dust: 0.6, palette: { main: 0xb45cff }, mix: { pad: 0.9, beat: 0.5, bass: 0.65, arp: 0.5, lead: 0.15 } },
      { from: 40, layers: [L.roofSky, L.roofLit, L.fireworks, L.masts], dust: 1, palette: { main: 0xd45cff, accent: 0xffb0a0 }, mix: { pad: 1, beat: 0.6, bass: 0.7, arp: 0.55, lead: 0.3 } },
      { from: 55, layers: [L.roofSky, L.roofLit, L.airship, L.drones], dust: 0.8, palette: { main: 0xff62c8, accent: 0xffd08a }, mix: { pad: 1, beat: 0.6, bass: 0.7, arp: 0.6, lead: 0.3 } },
    ],
    loop: { beat: 2, floors: 43 },
    climax: { floor: 41, again: 43 },
  },
  ...HIGH_ZONES,
];

/** Modes whose pictures are in the atlas of lights or are computed. */
const READY: readonly LayerMode[] = ['drones', 'beams', 'fireworks', 'meteors', 'sky'];
/** Pictures of their own that the zone needs, in the order in which they appear. */
export const zoneArts = (zone: number): string[] =>
  [...new Set((ZONE_SPECS[zone]?.beats ?? []).flatMap((b) => b.layers.flatMap((l) => (l && !READY.includes(l.mode) ? [l.art] : []))))];
