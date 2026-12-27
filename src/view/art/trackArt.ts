import { TOWER, VIEW_WIDTH } from '../../core/config';
import type { Drawing } from './atlas';
import { glow, gradient, line, TAU, type Ctx } from './paint';
import { TRACKS } from './trackColours';
import { tube } from './tube';

/** One piece of the side of the tower. Every zone starts at a multiple of this height. */
export const PIECE = 4.5;
/** The pictures below are drawn this high and stretched to a piece. */
const DRAWN = 4;
/** The pillars stand outside the track, so they never take any room from it. */
export const PILLAR = 0.95;
/** So much of a pillar, next to the wall, is seen on a phone: all of its pattern is there. The rest is plain and only seen on wider screens. */
const SHOWN = (VIEW_WIDTH - TOWER.width) / 2;
/** Space around the tubes for their glow. */
export const PILLAR_GLOW = 0.3;

const rgb = (color: string): string => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).join(',');
const W = PILLAR, H = DRAWN;
/** Middle of the pattern and half of its width: a little off the wall, which glows. */
const X = W - SHOWN * 0.54, R = SHOWN * 0.34;

/** Left pillar, tower units: x = PILLAR is the wall of the track, y grows down. Lines that leave a piece meet in the next one. */
interface Pillar { solid: (c: Ctx, light: string, deep: string) => void; neon: (c: Ctx, u: number, a: string, b: string) => void }

const bulb = (c: Ctx, x: number, y: number, r: number, color: string): void => { glow(c, x, y, r * 3, rgb(color), 0.75); c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
/** Thin, because the whole pattern is only a dozen points wide. */
const T = 0.055;

/** Lower end and height of the two crystals in a piece. */
const CRYSTALS = [[1.85, 1.6], [3.75, 1.5]] as const;
const crystal = (p: Pick<Ctx, 'moveTo' | 'lineTo'>, y: number, s: number): void => {
  p.moveTo(X, y - s); p.lineTo(X + R, y - s + 0.4); p.lineTo(X + R, y - 0.24); p.lineTo(X, y); p.lineTo(X - R, y - 0.24); p.lineTo(X - R, y - s + 0.4); p.lineTo(X, y - s);
};

const DRAWN_PILLARS: readonly Pillar[] = [
  { // Street: bricks, and arrows of a sign: up. Between them a lit window.
    solid: (c) => { c.fillStyle = 'rgba(20,6,24,.6)'; for (let r = 0; r < 8; r++) { c.fillRect(0, r * 0.5, W, 0.05); c.fillRect((r % 2) * 0.35 + 0.2, r * 0.5, 0.05, 0.5); } },
    neon: (c, u, a, b) => {
      for (let i = 0; i < 3; i++) tube(c, u, i === 1 ? b : a, T, (p) => { const y = 0.75 + i * 0.5; p.moveTo(X - R, y + 0.13); p.lineTo(X, y - 0.1); p.lineTo(X + R, y + 0.13); });
      tube(c, u, a, T, (p) => { p.moveTo(X - R, 2.75); p.lineTo(X - R, 3.4); p.lineTo(X + R, 3.4); p.lineTo(X + R, 2.75); p.lineTo(X - R, 2.75); });
      bulb(c, X, 3.075, 0.06, b);
    },
  },
  { // Roofs: a lattice mast between two posts.
    solid: (c, light) => { for (const x of [X - R, X + R]) line(c, 0.05, light, x, 0, x, H); },
    neon: (c, u, a, b) => { tube(c, u, a, T * 0.9, (p) => { p.moveTo(X - R, 0); for (let i = 0; i < 8; i++) { p.lineTo(X + R, i * 0.5 + 0.25); p.lineTo(X - R, i * 0.5 + 0.5); } }); bulb(c, X, 2, 0.07, b); },
  },
  { // Clouds: a soft column of puffs, round on both sides.
    solid: (c, light) => { c.fillStyle = light; for (let i = 0; i <= 6; i++) { c.globalAlpha = 0.3; c.beginPath(); c.arc(X, (i * H) / 6, 0.3, 0, TAU); c.fill(); } },
    neon: (c, u, a, b) => {
      for (const side of [-1, 1]) tube(c, u, a, T, (p) => { p.moveTo(X + side * 0.05, 0); for (let i = 0; i < 6; i++) p.quadraticCurveTo(X + side * (2 * R - 0.05), ((i + 0.5) * H) / 6, X + side * 0.05, ((i + 1) * H) / 6); });
      for (const i of [1, 4]) bulb(c, X, ((i + 0.5) * H) / 6, 0.045, b);
    },
  },
  { // Storm: coils with a bolt between them, one jag in every unit.
    solid: (c, light) => { c.fillStyle = light; for (let y = 0; y < H; y += 0.25) c.fillRect(X - R - 0.03, y, 2 * R + 0.06, 0.13); },
    neon: (c, u, a, b) => { tube(c, u, a, T * 1.1, (p) => { p.moveTo(X + R, 0); for (let i = 0; i < 4; i++) { p.lineTo(X - R, i + 1.16); p.lineTo(X + R, i + 1); } }); bulb(c, X, 2.58, 0.06, b); },
  },
  { // Aurora: tall crystals, cut at both ends.
    solid: (c, light, deep) => { c.fillStyle = gradient(c, X - R, 0, X + R, 0, [[0, deep], [1, light]]); for (const [y, s] of CRYSTALS) { c.beginPath(); crystal(c, y, s); c.fill(); } },
    neon: (c, u, a, b) => { CRYSTALS.forEach(([y, s], i) => tube(c, u, i ? b : a, T * 0.9, (p) => { crystal(p, y, s); p.moveTo(X, y - s); p.lineTo(X + 0.03, y - s + 0.4); p.lineTo(X + 0.03, y - 0.24); })); },
  },
  { // Orbit: the hull with round windows and a line of approach lights.
    solid: (c, light, deep) => { c.fillStyle = gradient(c, 0, 0, W, 0, [[0, deep], [X / W, light], [1, deep]]); c.fillRect(0, 0.05, W, H - 0.1); },
    neon: (c, u, a, b) => {
      for (const y of [1, 3]) { tube(c, u, a, T, (p) => { p.moveTo(X + R, y); p.ellipse(X, y, R, (R * DRAWN) / PIECE, 0, 0, TAU); }); bulb(c, X, y, 0.05, b); }
      for (const y of [0, 1.8, 2.2, 4]) tube(c, u, b, T * 0.8, (p) => { p.moveTo(X - R, y); p.lineTo(X + R, y); });
    },
  },
  { // Nebula: a double helix of star dust.
    solid: () => undefined,
    neon: (c, u, a, b) => {
      for (const [color, off] of [[a, 0], [b, Math.PI]] as const) tube(c, u, color, T, (p) => { for (let y = 0; y <= H + 0.01; y += 0.05) p.lineTo(X + R * Math.sin(((y * 3) / 4) * TAU + off), y); });
      for (let i = 0; i < 3; i++) bulb(c, X + (i % 2 ? R : -R), ((i + (i % 2 ? 0.25 : 0.75)) * 4) / 3, 0.05, i % 2 ? a : b);
    },
  },
  { // Beyond time: a square that turns a little further in every picture.
    solid: () => undefined,
    neon: (c, u, a, b) => { for (let i = 0; i < 6; i++) tube(c, u, i % 2 ? b : a, T * 0.9, (p) => { const y = ((i + 0.5) * H) / 6; for (let n = 0; n <= 4; n++) { const at = (n / 4 + i / 12) * TAU; p.lineTo(X + 1.1 * R * Math.cos(at), y + (1.1 * R * Math.sin(at) * DRAWN) / PIECE); } }); },
  },
];

/** Glitch: pieces of the pillars below, each a little beside its place. Zone and shift for every half of a unit. */
const TORN = [[0, 0], [0, 0.05], [5, -0.05], [5, 0.04], [3, 0], [3, -0.06], [7, 0.05], [7, -0.03]] as const;
const torn = (c: Ctx, draw: (p: Pillar, t: { a: string; b: string; light: string; deep: string }) => void): void => TORN.forEach(([zone, by], i) => {
  c.save();
  c.beginPath(); c.rect(-1, (i * H) / 8, 4, H / 8 - 0.03); c.clip();
  c.translate(by, 0);
  draw(DRAWN_PILLARS[zone]!, TRACKS[zone]!);
  c.restore();
});
/** Infinity: long prisms of gold, one above the other. Upper end and height in a piece. */
const PRISMS = [[0.08, 2.35], [2.55, 1.37]] as const;
const prism = (p: Pick<Ctx, 'moveTo' | 'lineTo'>, y: number, h: number): void => {
  p.moveTo(X, y); p.lineTo(X + R, y + 0.3); p.lineTo(X + R, y + h - 0.3); p.lineTo(X, y + h); p.lineTo(X - R, y + h - 0.3); p.lineTo(X - R, y + 0.3); p.lineTo(X, y);
};
const PILLARS: readonly Pillar[] = [...DRAWN_PILLARS,
  { solid: (c) => torn(c, (p, t) => p.solid(c, t.light, t.deep)), neon: (c, u) => torn(c, (p, t) => p.neon(c, u, t.a, t.b)) },
  {
    solid: (c) => {
      for (const [y, h] of PRISMS) {
        c.fillStyle = gradient(c, X - R, y, X + R, y + h, [[0, '#fff3c4'], [0.35, '#d9962a'], [0.7, '#7a3f8a'], [1, '#3a1a6a']]);
        c.beginPath(); prism(c, y, h); c.fill();
        c.fillStyle = 'rgba(255,250,225,.5)';
        c.beginPath(); c.moveTo(X, y); c.lineTo(X - R, y + 0.3); c.lineTo(X - R, y + h - 0.3); c.lineTo(X - 0.02, y + h - 0.5); c.fill();
      }
    },
    neon: (c, u, a, b) => {
      for (const [y, h] of PRISMS) {
        tube(c, u, a, T * 0.9, (p) => prism(p, y, h));
        tube(c, u, b, T * 0.5, (p) => { p.moveTo(X + 0.02, y + 0.5); p.lineTo(X + 0.02, y + h - 0.5); });
      }
    },
  },
];

export function pillarDrawings(u: number): Drawing[] {
  return PILLARS.map((p, i) => ({ name: `pillar-${i}`, width: PILLAR * u, height: PIECE * u, inset: 0, draw: (c) => {
    const { light, deep } = TRACKS[i]!;
    c.scale(u, (u * PIECE) / DRAWN);
    c.fillStyle = gradient(c, 0, 0, W, 0, [[0, 'rgba(8,4,20,.25)'], [1, deep]]);
    // Above the city the view goes on behind the pillars.
    c.globalAlpha = i < 2 ? 0.7 : 0.34;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = i < 2 ? 1 : 0.62;
    p.solid(c, light, deep);
  } }));
}
export function pillarNeon(u: number): Drawing[] {
  return PILLARS.map((p, i) => ({ name: `pillar-neon-${i}`, width: (PILLAR + 2 * PILLAR_GLOW) * u, height: PIECE * u, draw: (c) => {
    const { a, b } = TRACKS[i]!;
    c.scale(u, (u * PIECE) / DRAWN);
    // The glow of a line that crosses an edge goes on in the next piece.
    for (const dy of [-H, 0, H]) { c.save(); c.translate(PILLAR_GLOW, dy); p.neon(c, u, a, b); c.restore(); }
  } }));
}

/** Below this zone the glass has a pattern. Above it there is only light at both walls, so nothing is drawn between them. */
export const CLEAR_FROM = 2;
/** Width of the light at a wall, tower units. */
export const WALL_LIGHT = 1.7;
export function drawWallLight(c: Ctx, w: number, h: number, zone: number): void {
  const { a } = TRACKS[zone]!;
  c.fillStyle = gradient(c, 0, 0, w, 0, [[0, `rgba(${rgb(a)},.13)`], [1, `rgba(${rgb(a)},0)`]]);
  c.fillRect(0, 0, w, h);
}

/**
 * Glass of the track. The view behind it is the reward for climbing, so it is nearly clear: a little darker above the busy city,
 * with a quiet pattern there, and only a glow at the walls higher up. Platforms bring their own shade (`shade` in the atlas).
 */
export function drawGlass(c: Ctx, w: number, h: number, u: number, zone: number): void {
  const { a } = TRACKS[zone]!, side = WALL_LIGHT * u;
  c.fillStyle = 'rgba(12,6,28,.2)';
  c.fillRect(0, 0, w, h);
  for (const [x0, x1] of [[0, side], [w, w - side]] as const) { c.fillStyle = gradient(c, x0, 0, x1, 0, [[0, `rgba(${rgb(a)},.13)`], [1, `rgba(${rgb(a)},0)`]]); c.fillRect(Math.min(x0, x1), 0, side, h); }
  const quiet = `rgba(${rgb(a)},.06)`, t = 0.07 * u, row = h / 4;
  if (zone === 0) for (let r = 0; r < 4; r++) { c.fillStyle = quiet; c.fillRect(0, r * row, w, t * 0.7); for (let x = (r % 2) * u; x < w; x += 2 * u) c.fillRect(x, r * row, t * 0.7, row); }
  if (zone === 1) for (let i = 0; i < 2; i++) { line(c, t, quiet, (i * w) / 2, 0, ((i + 1) * w) / 2, h); line(c, t, quiet, ((i + 1) * w) / 2, 0, (i * w) / 2, h); }
}
