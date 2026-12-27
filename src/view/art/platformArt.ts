import type Phaser from 'phaser';
import { DEEP, TOWER } from '../../core/config';
import { Kind, moves, type Platform } from '../../core/elements';
import type { Drawing } from './atlas';
import { bareDrawings, bareName, cutRows, dropHelpers, gemDrawings, gemName, GLITCH, hasDeepWidth, INFINITY, pieceOf, rayDrawings, rayName, rowDrawings, rowName, ROWS, slipOf } from './deepPlatforms';
import { MARKS, RAIL_UNDER, WHEEL } from './elementArt';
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
const DRAWN_LOOKS: readonly Look[] = [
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
/** Under special platforms and gates of the two highest zones. Their plain platforms are in `deepPlatforms.ts`. */
const SLAB: Look['body'] = (c, t) => { c.fillStyle = vertical(c, 0, 0.36, t.light, t.deep); slab(c, 0.34, 0.08); c.fill(); };
const BODIES: readonly Look['body'][] = [...DRAWN_LOOKS.map((l) => l.body), SLAB, SLAB];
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
export const HALFWAY: readonly number[] = [25, 85, 160, 250, 375, 550, 775, 1000, 2000, 2750];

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
  const plain = (name: string, zone: number, halo: string): Drawing => ({ name, ...frameSize(u), draw: (c) => {
    inUnits(c, u, () => BODIES[zone]!(c, TRACKS[zone]!));
    landingEdge(c, u, HALF + 2 * GLOW, halo);
  } });
  return [...BODIES.map((_, i) => plain(`platform-${i}`, i, TRACKS[i]!.a)), ...bareDrawings(u, (c, from, to, color) => landingEdge(c, u, to - from, color, from)),
    ...rowDrawings(u, (c, zone) => { const t = TRACKS[zone]!, look = DRAWN_LOOKS[zone]!; look.body(c, t); c.globalCompositeOperation = 'lighter'; look.neon(c, u, t.a, t.b); }),
    ...gemDrawings(u, (c, w) => landingEdge(c, u, w, TRACKS[INFINITY]!.a))];
}
function landingEdge(c: Ctx, u: number, wide: number, halo: string, from = 0): void {
  c.save();
  c.translate(from * u, 0);
  // A thin shadow between the line and the shape keeps the line sharp.
  c.fillStyle = 'rgba(6,4,20,.6)';
  c.fillRect(GLOW * u, (GLOW + 0.13) * u, wide * u, 0.05 * u);
  if (halo) { c.shadowColor = halo; c.shadowBlur = GLOW * 0.85 * u; }
  c.fillStyle = '#ffeed0';
  for (let n = 0; n < 2; n++) c.fillRect(GLOW * u, GLOW * u, wide * u, Math.max(2, u * 0.13));
  c.restore();
}
/** What makes a platform special, drawn over its solid part. */
export function markDrawings(u: number): Drawing[] {
  return MARKS.map((mark, i) => ({ name: `mark-${i + 1}`, ...frameSize(u), draw: (c) => inUnits(c, u, () => mark(c)) }));
}
/** Glass tubes alone, for the atlas of lights: they can be off, breathe and flare up. */
export function neonDrawings(u: number): Drawing[] {
  return [...DRAWN_LOOKS.flatMap((look, i) => [0, 1].map((swap) => ({ name: `neon-${i}-${swap}`, ...frameSize(u), draw: (c: Ctx) => {
    const { a, b } = TRACKS[i]!;
    // Never over the landing edge: it needs no help.
    c.beginPath(); c.rect(0, (GLOW + 0.15) * u, 99 * u, 9 * u); c.clip();
    inUnits(c, u, () => look.neon(c, u, swap ? b : a, swap ? a : b));
  } }))), ...rayDrawings(u)];
}

/** Thickness of the landing edge with high contrast. */
const STRONG = 0.22;
/** The view is clear everywhere except right behind a platform: there the landing edge needs darkness. */
const SHADE = 0.62;

const cut = (name: string, width: number, shallow = false): string => `${name}-${width}${shallow ? '-gate' : ''}`;

/** Cuts the halves of all widths out of the drawings: they share the same pixels. */
export function cutPlatforms(scene: Phaser.Scene, u: number, atlas: 'base' | 'light'): void {
  const texture = scene.textures.get(atlas);
  const names = atlas === 'base' ? [...BODIES.map((_, i) => `platform-${i}`), ...MARKS.map((_, i) => `mark-${i + 1}`)] : DRAWN_LOOKS.flatMap((_, i) => [`neon-${i}-0`, `neon-${i}-1`]);
  if (atlas === 'base') { cutRows(texture, u); dropHelpers(); }
  for (const name of names) {
    const f = texture.get(name);
    for (let w: number = DEEP.narrowest; w <= TOWER.width; w += 0.5) {
      const wide = Math.round((w / 2 + GLOW) * u);
      texture.add(cut(name, w), 0, f.cutX, f.cutY, wide, f.cutHeight);
      if (w === TOWER.width) texture.add(cut(name, w, true), 0, f.cutX, f.cutY, wide, Math.round((GLOW + SHALLOW) * u));
    }
  }
}

type Image = Phaser.GameObjects.Image;

/** Steps of the push when a spring throws somebody. */
export const PUSH_STEPS = 16;

/** Pictures of one platform: two mirrored halves of everything, and what only moving ones need. */
export interface PlatformParts { shade: Image; solid: Image[]; marks: Image[]; neon: Image[]; /** Glitch: the rows it fell into. */ rows: Image[]; under: Image; wheels: Image[]; rail: Image; stops: Image[]; /** Only with high contrast: a dark frame, a white line, a post at each end. */ strong: Image[] }

/** One platform on the screen. */
export class PlatformView {
  floor = -1;
  frozen = false;
  zone = 0;
  private wide = 1;
  private gate = false;
  private kind: number = Kind.Plain;
  private moving = false;
  /** One picture for the whole platform instead of halves. */
  private single = false;
  /** Infinity: crystals, and the light that comes out of them. */
  private gems = false;
  /** Glitch: the platform is cut into rows. */
  private torn = false;
  private tubes = true;
  private readonly all: Image[];

  constructor(private readonly parts: PlatformParts, private readonly u: number) {
    this.all = [parts.shade, ...parts.solid, ...parts.marks, ...parts.neon, ...parts.rows, parts.under, ...parts.wheels, parts.rail, ...parts.stops, ...parts.strong];
  }

  hide(): void { for (const i of this.all) i.setVisible(false); }

  dress(floor: number, p: Platform, zone: number, gate: boolean, frozen = false): void {
    const { solid, marks, neon, wheels, rail, stops } = this.parts, { u } = this, width = p.right - p.left;
    this.hide();
    this.floor = floor;
    this.zone = zone;
    this.wide = width;
    this.gate = gate;
    this.frozen = frozen;
    this.kind = frozen ? Kind.Ice : p.kind;
    this.moving = moves(p);
    const shallow = gate && width === TOWER.width, swap = floor >= HALFWAY[zone]! ? 1 : 0;
    const size = (i: Image, name: string) => { i.setFrame(cut(name, width, shallow)); i.setRotation(0).setAlpha(1).setDisplaySize((width / 2 + GLOW) * u, i.frame.height); };
    const own = !this.kind && !gate && hasDeepWidth(width);
    this.gems = own && zone === INFINITY;
    this.torn = own && zone === GLITCH && width !== 3.5;
    this.tubes = !this.kind && zone < GLITCH;
    this.single = this.gems || this.torn;
    if (this.single) {
      const all = (i: Image, name: string): void => { i.setFrame(name).setRotation(0).setAlpha(1).setDisplaySize((width + 2 * GLOW) * u, i.frame.height); };
      all(solid[0]!, this.gems ? gemName(floor, width) : bareName(width));
      if (this.gems) all(neon[0]!, rayName(floor, width));
    } else {
      for (const i of solid) size(i, `platform-${zone}`);
      if (this.tubes) for (const i of neon) size(i, `neon-${zone}-${swap}`);
    }
    if (this.torn) this.parts.rows.forEach((i, n) => i.setFrame(rowName(pieceOf(floor, width), width, n)));
    if (this.kind) for (const i of marks) size(i, `mark-${this.kind}`);
    if (!this.moving) return;
    rail.setDisplaySize((width + p.hi - p.lo) * u, 0.12 * u).setAlpha(0.5);
    for (const s of stops) s.setAlpha(0.7);
    for (const w of wheels) w.setDisplaySize(WHEEL * u, WHEEL * u);
  }

  /** Takes the light of the scenery. `night`: its dark colour, `tubes`: a pale one for the glass, `light`: what falls below. */
  tone(night: number, tubes: number, light: number): void {
    const { shade, neon, under } = this.parts;
    shade.setTint(night);
    for (const n of neon) n.setTint(tubes);
    under.setTint(light);
  }

  /**
   * `left`, `middle`, `y`: pixels, where the platform is now. `lit`: 0 dark tubes, 1 the usual light, more for a moment after a landing.
   * `push`: steps since a spring threw somebody.
   */
  place(left: number, middle: number, y: number, lit: number, push = PUSH_STEPS): void {
    const { u } = this, { shade, solid, marks, neon, under } = this.parts, top = y - GLOW * u, special = this.kind !== Kind.Plain;
    const pair = (images: Image[], on: boolean): void => {
      images[0]!.setVisible(on).setPosition(left - GLOW * u, top);
      images[1]!.setVisible(on && !this.single).setPosition(middle, top);
    };
    if (this.kind === Kind.Gap) {
      pair(marks, true);
      return;
    }
    pair(solid, true);
    shade.setVisible(true).setPosition(middle, y + 0.3 * u).setDisplaySize((this.wide + 2.2) * u, 2.5 * u).setAlpha(SHADE);
    pair(marks, special);
    const { strong } = this.parts;
    if (strong.length) {
      const w = this.wide * u, h = STRONG * u, black = 0.07 * u;
      strong[0]!.setPosition(middle - w / 2 - black, y - black).setDisplaySize(w + 2 * black, h + 2 * black);
      strong[1]!.setPosition(middle - w / 2, y).setDisplaySize(w, h);
      // The posts tell where it ends without looking at colours.
      for (const [i, x] of [[2, middle - w / 2], [3, middle + w / 2 - h]] as const) strong[i]!.setPosition(x, y).setDisplaySize(h, 0.55 * u);
      for (const s of strong) s.setVisible(true).setAlpha(1);
      shade.setAlpha(1);
    }
    if (this.kind === Kind.Spring) {
      // The coils jump down and swing back. The edge itself stays where it is.
      const k = push / PUSH_STEPS, stretch = k < 1 ? 1 + 0.55 * Math.sin(k * Math.PI) * (1 - k * 0.4) : 1;
      for (const m of marks) m.setScale(m.scaleX, stretch).setY(top - GLOW * u * (stretch - 1));
    }
    pair(neon, lit > 0.02 && (this.tubes || this.gems));
    for (const n of neon) n.setAlpha(Math.min(1, lit * 0.78));
    const light = this.gate ? 0 : Math.min(0.8, (0.2 + this.zone * 0.045) * lit * lit);
    under.setVisible(light > 0.01).setPosition(middle, y + 0.8 * u).setAlpha(light).setDisplaySize((this.wide + 1) * u, (1.9 + 0.5 * Math.max(0, lit - 1)) * u);
  }
  /** Glitch: moves the rows apart. `lit` as in `place`, `push`: 0-1, a landing or the big moment of the zone. The landing edge never moves. */
  tear(middle: number, y: number, lit: number, age: number, push: number): void {
    if (!this.torn) return;
    const { u } = this, light = Math.round(255 * Math.min(1, 0.34 + 0.66 * lit)), tint = (light << 16) | (light << 8) | light;
    this.parts.rows.forEach((row, i) => row.setVisible(true).setPosition(middle + slipOf(i, this.floor, age, push) * u, y + ROWS[i]! * u).setTint(tint));
  }
  /** The rail stands still while the platform runs along it. `from`, `to`: its ends, `way`: which way the platform is going. */
  placeRail(from: number, to: number, left: number, y: number, way: number): void {
    if (!this.moving) return;
    const { wheels, rail, stops } = this.parts, { u } = this, line = y + RAIL_UNDER * u;
    rail.setVisible(true).setPosition((from + to) / 2, line);
    stops[0]!.setVisible(true).setPosition(from, line);
    stops[1]!.setVisible(true).setPosition(to, line);
    wheels[0]!.setVisible(true).setPosition(left + 0.6 * u, line).setAlpha(way < 0 ? 1 : 0.5);
    wheels[1]!.setVisible(true).setPosition(left + (this.wide - 0.6) * u, line).setAlpha(way > 0 ? 1 : 0.5);
  }
  /** Before it falls apart it trembles, `k` goes from 0 to 1. */
  tremble(k: number, age: number): void {
    const { solid, marks } = this.parts, d = Math.sin(age * 1.9) * 0.05 * k * this.u, open = 0.05 * k;
    for (const [i, side] of [[0, -1], [1, 1]] as const) for (const image of [solid[i]!, marks[i]!]) image.setX(image.x + d).setRotation(side * open * -0.35);
  }
  /** It is gone: `k` is how far the halves have fallen, `back` how near it is to coming back. Only a faint trace stays. */
  broken(k: number, back: number): void {
    const { shade, solid, marks, under, strong } = this.parts, { u } = this;
    for (const s of strong) s.setVisible(false);
    under.setVisible(false);
    shade.setVisible(false);
    for (const [i, side] of [[0, -1], [1, 1]] as const) {
      const falling = k < 1;
      solid[i]!.setVisible(falling).setAlpha(1 - k).setPosition(solid[i]!.x + side * k * 0.7 * u, solid[i]!.y + k * k * 5 * u).setRotation(side * k * 0.55);
      if (falling) marks[i]!.setAlpha(1 - k).setPosition(solid[i]!.x, solid[i]!.y).setRotation(side * k * 0.55);
      else marks[i]!.setAlpha(0.1 + 0.3 * back).setRotation(0);
    }
  }
  /** After it has come back. */
  whole(): void { for (const i of [...this.parts.solid, ...this.parts.marks]) i.setAlpha(1).setRotation(0); }
}
