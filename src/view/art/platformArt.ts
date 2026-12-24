import type Phaser from 'phaser';
import { TOWER } from '../../core/config';
import type { Drawing } from './atlas';
import { GLOW } from './gameArt';
import { glow, gradient, TAU, type Ctx } from './paint';
import { TRACKS, type TrackColours } from './trackColours';
import { tube, type Path } from './tube';

/** Deepest shape under the landing edge, tower units. Only a picture: the rules know just the edge. */
const DEPTH = 0.85;
/** Under the first floor of a zone hangs its name, so only this much of the platform is drawn there. */
const SHALLOW = 0.3;
/** Every platform is the left half of the longest one and its mirror image. */
const HALF = TOWER.width / 2;
const END = HALF + 0.7;

/** Tower units: x from the left end, y down from the landing edge. */
interface Look { body: (c: Ctx, t: TrackColours) => void; neon: (c: Ctx, u: number, a: string, b: string) => void }

const vertical = (c: Ctx, y: number, h: number, light: string, deep: string): CanvasGradient => gradient(c, 0, y, 0, y + h, [[0, light], [1, deep]]);
/** A slab with a rounded lower corner. */
function slab(c: Ctx, h: number, r: number, inset = 0): void {
  c.beginPath();
  c.moveTo(inset, inset);
  c.lineTo(inset, h - r);
  c.quadraticCurveTo(inset, h - inset, r + inset, h - inset);
  c.lineTo(END, h - inset);
  c.lineTo(END, inset);
}
const scallop = (y: number, r: number, step: number, from = 0): Path => (c) => { c.moveTo(from, y - r * 0.6); for (let x = from; x < END; x += step) c.quadraticCurveTo(x + step / 2, y + r * 1.7, x + step, y); };
const every = (from: number, step: number, draw: (x: number, i: number) => void): void => { for (let i = 0, x = from; x < END; i++, x += step) draw(x, i); };

/** One look for every zone, in the order of ZONES. */
const LOOKS: readonly Look[] = [
  { // Street: the marquee of a cinema, a tube around it and a row of bulbs.
    body: (c, t) => { c.fillStyle = vertical(c, 0, 0.56, t.light, t.deep); slab(c, 0.56, 0.2); c.fill(); },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.075, (p) => slab(p, 0.56, 0.2, 0.05));
      every(0.32, 0.36, (x) => { glow(c, x, 0.35, 0.2, rgbOf(b), 0.7); c.fillStyle = '#fff0cf'; c.beginPath(); c.arc(x, 0.35, 0.055, 0, TAU); c.fill(); });
    },
  },
  { // Roofs: the arm of a crane, every bar is a tube, a lamp at the end.
    body: (c, t) => {
      c.fillStyle = vertical(c, 0, 0.75, t.light, t.deep);
      c.globalAlpha = 0.72; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.42, 0.72); c.lineTo(END, 0.72); c.lineTo(END, 0); c.fill(); c.globalAlpha = 1;
    },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.075, (p) => { p.moveTo(0.06, 0.2); p.lineTo(0.42, 0.7); p.lineTo(END, 0.7); });
      tube(c, u, a, 0.05, (p) => { every(0.42, 0.7, (x) => { p.moveTo(x, 0.7); p.lineTo(x + 0.35, 0.22); p.lineTo(x + 0.7, 0.7); }); });
      lamp(c, 0.42, 0.7, 0.11, b);
      every(1.12, 0.7, (x) => lamp(c, x, 0.7, 0.065, b));
    },
  },
  { // Above the clouds: a cloud drawn with one soft line.
    body: (c, t) => { c.fillStyle = vertical(c, 0, 0.8, t.light, t.deep); c.beginPath(); c.moveTo(0, 0); scallop(0.42, 0.24, 0.62)(c); c.lineTo(END, 0); c.fill(); },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.08, (p) => { p.moveTo(0.02, 0.18); scallop(0.42, 0.24, 0.62)(p); });
      tube(c, u, b, 0.045, scallop(0.26, 0.13, 0.62, 0.31));
    },
  },
  { // Storm: a black coil, lightning runs along it.
    body: (c, t) => {
      c.fillStyle = vertical(c, 0, 0.6, t.light, t.deep); c.beginPath(); c.moveTo(0, 0); c.lineTo(0.16, 0.42);
      every(0.16, 0.9, (x) => { c.lineTo(x + 0.45, 0.42); c.lineTo(x + 0.6, 0.72); c.lineTo(x + 0.75, 0.42); c.lineTo(x + 0.9, 0.42); });
      c.lineTo(END, 0); c.fill();
    },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.075, (p) => { p.moveTo(0.1, 0.3); every(0.1, 0.9, (x) => { p.lineTo(x + 0.26, 0.24); p.lineTo(x + 0.2, 0.38); p.lineTo(x + 0.56, 0.3); p.lineTo(x + 0.5, 0.42); p.lineTo(x + 0.9, 0.3); }); });
      every(0.16, 0.9, (x) => { tube(c, u, b, 0.045, (p) => { p.moveTo(x + 0.45, 0.46); p.lineTo(x + 0.6, 0.74); p.lineTo(x + 0.75, 0.46); }); });
      lamp(c, 0.08, 0.3, 0.12, b);
    },
  },
  { // Aurora: ice, and curtains of light hanging from it.
    body: (c, t) => {
      c.fillStyle = vertical(c, 0, 0.4, t.light, t.deep); c.fillRect(0, 0, END, 0.24);
      every(0, 0.44, (x, i) => { const d = icicle(i); c.beginPath(); c.moveTo(x, 0.24); c.lineTo(x + 0.22, d); c.lineTo(x + 0.44, 0.24); c.fill(); });
    },
    neon: (c, u, a, b) => {
      for (let x = 0; x < END; x += 0.05) {
        const h = 0.5 + 0.28 * Math.sin(x * 2.1) * Math.sin(x * 0.9 + 1), mix = 0.5 + 0.5 * Math.sin(x * 1.3);
        c.globalAlpha = 0.34;
        c.fillStyle = gradient(c, 0, 0.22, 0, 0.22 + h, [[0, mix > 0.5 ? a : b], [1, 'rgba(0,0,0,0)']]);
        c.fillRect(x, 0.22, 0.05, h);
      }
      c.globalAlpha = 1;
      tube(c, u, a, 0.065, (p) => { p.moveTo(0.02, 0.22); every(0, 0.44, (x, i) => { p.lineTo(x + 0.22, icicle(i)); p.lineTo(x + 0.44, 0.24); }); });
    },
  },
  { // Orbit: a module of a station with a hatch, windows and a small engine.
    body: (c, t) => {
      c.fillStyle = vertical(c, 0, 0.62, t.light, t.deep); slab(c, 0.62, 0.3); c.fill();
      c.fillStyle = t.deep; every(1.5, 1.5, (x) => c.fillRect(x, 0, 0.08, 0.62));
    },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.07, (p) => slab(p, 0.62, 0.3, 0.05));
      every(0.5, 1.5, (x) => { for (const d of [0, 0.4]) { glow(c, x + d + 0.12, 0.37, 0.3, rgbOf(b), 0.45); c.fillStyle = b; c.beginPath(); c.arc(x + d + 0.12, 0.37, 0.1, 0, TAU); c.fill(); } });
      c.fillStyle = gradient(c, 0, 0.62, 0, 0.98, [[0, b], [1, 'rgba(0,0,0,0)']]);
      every(0.62, 1.5, (x) => { c.beginPath(); c.moveTo(x - 0.12, 0.62); c.lineTo(x + 0.12, 0.62); c.lineTo(x, 0.98); c.fill(); });
    },
  },
  { // Nebula: planets with rings on an orbit.
    body: (c, t) => { c.fillStyle = vertical(c, 0, 0.36, t.light, t.deep); slab(c, 0.34, 0.16); c.fill(); },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.06, (p) => slab(p, 0.34, 0.16, 0.05));
      every(0.5, 0.95, (x, i) => {
        const y = 0.6, r = i % 2 ? 0.1 : 0.15, color = i % 2 ? a : b;
        glow(c, x, y, 0.42, rgbOf(color), 0.55);
        c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        tube(c, u, i % 2 ? b : a, 0.035, (p) => { p.moveTo(x + r * 2.1 * Math.cos(-0.35), y + r * 2.1 * Math.sin(-0.35)); p.ellipse(x, y, r * 2.1, r * 0.6, -0.35, 0, TAU); });
      });
    },
  },
  { // Beyond time: a pattern without an end.
    body: (c, t) => { c.fillStyle = vertical(c, 0, 0.7, t.light, 'rgba(20,4,40,.2)'); c.fillRect(0, 0, END, 0.7); },
    neon: (c, u, a, b) => {
      tube(c, u, a, 0.065, (p) => { p.moveTo(0.04, 0.2); every(0, 0.8, (x) => { p.lineTo(x + 0.4, 0.8); p.lineTo(x + 0.8, 0.2); }); });
      tube(c, u, b, 0.05, (p) => { p.moveTo(0.04, 0.72); every(0, 0.8, (x) => { p.lineTo(x + 0.4, 0.22); p.lineTo(x + 0.8, 0.72); }); });
      every(0.4, 0.8, (x) => lamp(c, x, 0.8, 0.05, b));
    },
  },
];
function icicle(i: number): number { return 0.42 + 0.34 * Math.abs(Math.sin(i * 2.2 + 1)); }
function rgbOf(color: string): string { return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).join(','); }
function lamp(c: Ctx, x: number, y: number, r: number, color: string): void {
  glow(c, x, y, r * 3.4, rgbOf(color), 0.8);
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

/** In the second part of a zone its two colours change places. */
export const HALFWAY: readonly number[] = [25, 85, 160, 250, 375, 550, 775, 1000];

const frameSize = (u: number) => ({ width: (HALF + 2 * GLOW) * u, height: (DEPTH + 2 * GLOW) * u });
function inUnits(c: Ctx, u: number, draw: () => void): void {
  c.save();
  c.scale(u, u);
  c.translate(GLOW, GLOW);
  draw();
  c.restore();
}

/** Solid part. The landing edge is the same bright line in every zone, only its halo has the colour of the zone. */
export function platformDrawings(u: number): Drawing[] {
  return LOOKS.map((look, i) => ({ name: `platform-${i}`, ...frameSize(u), draw: (c) => {
    const t = TRACKS[i]!;
    inUnits(c, u, () => look.body(c, t));
    // A thin shadow between the line and the shape keeps the line sharp.
    c.fillStyle = 'rgba(6,4,20,.6)';
    c.fillRect(GLOW * u, (GLOW + 0.13) * u, (HALF + GLOW) * u, 0.05 * u);
    c.shadowColor = t.a;
    c.shadowBlur = GLOW * 0.85 * u;
    c.fillStyle = '#ffeed0';
    for (let n = 0; n < 2; n++) c.fillRect(GLOW * u, GLOW * u, (HALF + 2 * GLOW) * u, Math.max(2, u * 0.13));
  } }));
}
/** Glass tubes alone, for the atlas of lights: they can be off, breathe and flare up. */
export function neonDrawings(u: number): Drawing[] {
  return LOOKS.flatMap((look, i) => [0, 1].map((swap) => ({ name: `neon-${i}-${swap}`, ...frameSize(u), draw: (c: Ctx) => {
    const { a, b } = TRACKS[i]!;
    // Never over the landing edge: it needs no help.
    c.beginPath(); c.rect(0, (GLOW + 0.15) * u, 99 * u, 9 * u); c.clip();
    inUnits(c, u, () => look.neon(c, u, swap ? b : a, swap ? a : b));
  } })));
}

const cut = (name: string, width: number, shallow = false): string => `${name}-${width}${shallow ? '-gate' : ''}`;

/** Cuts the halves of all widths out of the drawings: they share the same pixels. */
export function cutPlatforms(scene: Phaser.Scene, u: number, atlas: 'base' | 'light'): void {
  const texture = scene.textures.get(atlas);
  const names = LOOKS.flatMap((_, i) => (atlas === 'base' ? [`platform-${i}`] : [`neon-${i}-0`, `neon-${i}-1`]));
  for (const name of names) {
    const f = texture.get(name);
    for (let w = 2.5; w <= TOWER.width; w += 0.5) {
      const wide = Math.round((w / 2 + GLOW) * u);
      texture.add(cut(name, w), 0, f.cutX, f.cutY, wide, f.cutHeight);
      if (w === TOWER.width) texture.add(cut(name, w, true), 0, f.cutX, f.cutY, wide, Math.round((GLOW + SHALLOW) * u));
    }
  }
}

type Image = Phaser.GameObjects.Image;

/** One platform on the screen: two mirrored halves, their tubes, and the light below. */
export class PlatformView {
  floor = -1;
  zone = 0;
  private wide = 1;
  private gate = false;

  constructor(private readonly solid: readonly Image[], private readonly neon: readonly Image[], private readonly under: Image, private readonly u: number) {}

  hide(): void { for (const i of [...this.solid, ...this.neon, this.under]) i.setVisible(false); }

  dress(floor: number, width: number, zone: number, gate: boolean): void {
    this.floor = floor;
    this.zone = zone;
    this.wide = width;
    this.gate = gate;
    const shallow = gate && width === TOWER.width, swap = floor >= HALFWAY[zone]! ? 1 : 0;
    const size = (i: Image, name: string) => { i.setFrame(cut(name, width, shallow)); i.setDisplaySize((width / 2 + GLOW) * this.u, i.frame.height); };
    for (const i of this.solid) size(i, `platform-${zone}`);
    for (const i of this.neon) size(i, `neon-${zone}-${swap}`);
    const { a, b } = TRACKS[zone]!;
    this.under.setTint(parseInt((swap ? b : a).slice(1), 16));
  }
  /** `lit`: 0 dark tubes, 1 the usual light, more for a moment after a landing. */
  place(left: number, middle: number, y: number, lit: number): void {
    const { u } = this, top = y - GLOW * u;
    this.solid[0]!.setVisible(true).setPosition(left - GLOW * u, top);
    this.solid[1]!.setVisible(true).setPosition(middle, top);
    this.neon[0]!.setVisible(lit > 0.02).setPosition(left - GLOW * u, top).setAlpha(Math.min(1, lit * 0.78));
    this.neon[1]!.setVisible(lit > 0.02).setPosition(middle, top).setAlpha(Math.min(1, lit * 0.78));
    const light = this.gate ? 0 : Math.min(0.8, (0.2 + this.zone * 0.045) * lit * lit);
    this.under.setVisible(light > 0.01).setPosition(middle, y + 0.8 * u).setAlpha(light).setDisplaySize((this.wide + 1) * u, (1.9 + 0.5 * Math.max(0, lit - 1)) * u);
  }
}
