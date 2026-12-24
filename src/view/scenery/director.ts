import { COMBO, ZONES } from '../../core/config';
import { zoneIndex } from '../../core/tower';
import { ZONE_SPECS, type Beat, type LayerSpec, type Mix, type Palette } from './zones';

export const MAX_LAYERS = 4;
/** Steps. A layer goes out, is replaced in the dark, and comes back. */
const FADE_OUT = 45;
const FADE_IN = 75;
/** On entering a zone the layers change one after another: the whole passage takes 4 s. */
const STAGGER = 40;
const PALETTE_STEPS = 240;
const CLIMAX_STEPS = 150;

export interface Slot { layer: LayerSpec | null; /** 0-1, the share of the layer's own alpha. */ fade: number }
type Rgb = [number, number, number];

const rgb = (hex: number): Rgb => [hex >> 16, (hex >> 8) & 255, hex & 255];
const hex = (c: Rgb): number => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);

/** The last described zone lasts until the next one is made. */
export const sceneryZone = (floor: number): number => Math.min(zoneIndex(floor), ZONE_SPECS.length - 1);

/** Index of the beat for a floor counted from the start of its zone. */
export function beatAt(zone: number, inside: number): number {
  const { beats, loop } = ZONE_SPECS[zone]!, first = beats[loop.beat]!.from;
  const at = inside < first + loop.floors ? inside : first + ((inside - first) % loop.floors);
  let found = 0;
  for (let i = 0; i < beats.length; i++) if (at >= beats[i]!.from) found = i;
  return found;
}

/**
 * Decides what the world looks like. Height drives the world, the combo drives the energy, and the two never mix:
 * in: floor and combo threshold, out: colours, layers, specks of light, music. No Phaser here, so it can be tested.
 */
export class Director {
  readonly slots: Slot[] = [];
  /** Colours right now. */
  main = 0; accent = 0; night = 0;
  dust = 0;
  /** 0-1: follows the combo threshold softly. */
  energy = 0;
  /** How many times faster the background lives. */
  pace = 1;
  /** 1 at the big moment of a zone, then slowly down to 0. */
  climax = 0;
  /** True only in the step in which the big moment starts. */
  climaxNow = false;
  zone = 0;
  beat = 0;
  readonly mix: Mix = { pad: 0, beat: 0, bass: 0, arp: 0, lead: 0 };

  private top = 0;
  private readonly wait = new Int32Array(MAX_LAYERS);
  private from: Rgb[] = [];
  private to: Rgb[] = [];
  private paletteT = PALETTE_STEPS;
  private nextClimax = Infinity;

  /** `limit`: how many layers this phone can afford. */
  constructor(public limit = MAX_LAYERS) {
    for (let i = 0; i < MAX_LAYERS; i++) this.slots.push({ layer: null, fade: 0 });
    this.reset(0);
  }

  /** Everything at once, without fading: a new run or a training start. */
  reset(floor: number): void {
    this.top = floor;
    this.zone = sceneryZone(floor);
    this.beat = beatAt(this.zone, floor - ZONES[this.zone]!);
    this.energy = 0;
    this.climax = 0;
    this.climaxNow = false;
    this.wait.fill(0);
    this.slots.forEach((s, i) => { s.layer = this.wanted(i); s.fade = 1; });
    this.to = this.colours();
    this.from = this.to;
    this.paletteT = PALETTE_STEPS;
    this.nextClimax = this.climaxAfter(floor - 1);
    this.dust = this.now().dust;
    this.paint();
    this.blendMix(0, 1);
  }

  /** Once per simulation step. */
  step(floor: number, tier: number): void {
    // Falling back never turns the world back.
    if (floor > this.top) this.top = floor;
    const zone = sceneryZone(this.top), beat = beatAt(zone, this.top - ZONES[zone]!);
    if (zone !== this.zone || beat !== this.beat) {
      const passage = zone !== this.zone;
      this.zone = zone;
      this.beat = beat;
      for (let i = 0; i < MAX_LAYERS; i++) this.wait[i] = passage ? i * STAGGER : 0;
      this.from = [rgb(this.main), rgb(this.accent), rgb(this.night)];
      this.to = this.colours();
      this.paletteT = 0;
      if (passage) this.nextClimax = this.climaxAfter(this.top - 1);
    }
    this.fadeLayers();
    if (this.paletteT < PALETTE_STEPS) { this.paletteT++; this.paint(); }
    this.dust += (this.now().dust - this.dust) * 0.02;

    this.climaxNow = this.top >= this.nextClimax;
    if (this.climaxNow) { this.climax = 1; this.nextClimax = this.climaxAfter(this.top); }
    else this.climax = Math.max(0, this.climax - 1 / CLIMAX_STEPS);

    this.energy += (tier / COMBO.tiers.length - this.energy) * 0.04;
    this.pace = 1 + this.energy * 1.6;
    this.blendMix(tier, 0.03);
  }

  /** Layers that are really drawn. */
  get active(): number { return this.slots.reduce((n, s) => n + (s.layer && s.fade > 0 ? 1 : 0), 0); }

  private now(): Beat { return ZONE_SPECS[this.zone]!.beats[this.beat]!; }
  private wanted(i: number): LayerSpec | null { return i < this.limit ? this.now().layers[i]! : null; }
  private colours(): Rgb[] {
    const p: Palette = { ...ZONE_SPECS[this.zone]!.palette, ...this.now().palette };
    return [rgb(p.main), rgb(p.accent), rgb(p.night)];
  }

  private fadeLayers(): void {
    for (let i = 0; i < MAX_LAYERS; i++) {
      const slot = this.slots[i]!, wanted = this.wanted(i);
      if (this.wait[i]! > 0) { this.wait[i]!--; continue; }
      if (slot.layer !== wanted) {
        if (slot.layer && slot.fade > 0) { slot.fade = Math.max(0, slot.fade - 1 / FADE_OUT); continue; }
        slot.layer = wanted;
        slot.fade = 0;
      }
      if (slot.fade < 1) slot.fade = Math.min(1, slot.fade + 1 / FADE_IN);
    }
  }

  private paint(): void {
    const k = this.paletteT / PALETTE_STEPS;
    const mixed = this.from.map((f, n) => hex(f.map((v, j) => v + (this.to[n]![j]! - v) * k) as Rgb));
    [this.main, this.accent, this.night] = mixed as [number, number, number];
  }

  private climaxAfter(floor: number): number {
    const { climax: c } = ZONE_SPECS[this.zone]!, first = ZONES[this.zone]! + c.floor;
    if (floor < first) return first;
    return c.again ? first + (Math.floor((floor - first) / c.again) + 1) * c.again : Infinity;
  }

  /** Height sets the mood, the combo adds rhythm, bass and melody on top. */
  private blendMix(tier: number, k: number): void {
    const { mix } = this.now(), m = this.mix;
    const to = (key: keyof Mix, from: number, full: number) => {
      const extra = Math.max(0, Math.min(1, (tier - from + 1) / (full - from + 1)));
      m[key] += (Math.max(mix[key], extra) - m[key]) * k;
    };
    to('pad', 9, 9);
    to('beat', 1, 2);
    to('bass', 1, 3);
    to('arp', 3, 5);
    to('lead', 5, 8);
  }
}
