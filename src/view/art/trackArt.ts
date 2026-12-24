import type { Drawing } from './atlas';
import { glow, gradient, line, TAU, type Ctx } from './paint';
import { TRACKS } from './trackColours';
import { tube } from './tube';

/** One piece of the side of the tower. Every zone starts at a multiple of this height. */
export const PIECE = 4;
/** The pillars stand outside the track, so they never take any room from it. */
export const PILLAR = 0.95;
/** Space around the tubes for their glow. */
export const PILLAR_GLOW = 0.3;

const rgb = (color: string): string => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).join(',');
const W = PILLAR, H = PIECE;

/** Left pillar, tower units: x = PILLAR is the wall of the track, y grows down. Lines that leave a piece meet in the next one. */
interface Pillar { solid: (c: Ctx, light: string, deep: string) => void; neon: (c: Ctx, u: number, a: string, b: string) => void }

const chevron = (c: Ctx, u: number, color: string, y: number, r: number): void => tube(c, u, color, 0.07, (p) => { p.moveTo(W / 2 - r, y + r * 0.6); p.lineTo(W / 2, y - r * 0.3); p.lineTo(W / 2 + r, y + r * 0.6); });
const bulb = (c: Ctx, x: number, y: number, r: number, color: string): void => { glow(c, x, y, r * 3, rgb(color), 0.75); c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

const PILLARS: readonly Pillar[] = [
  { // Street: bricks, and arrows of a sign: up.
    solid: (c) => { c.fillStyle = 'rgba(20,6,24,.6)'; for (let r = 0; r < 8; r++) { c.fillRect(0, r * 0.5, W, 0.05); c.fillRect(((r % 2) * 0.35 + 0.2), r * 0.5, 0.05, 0.5); } },
    neon: (c, u, a, b) => { for (let i = 0; i < 3; i++) chevron(c, u, i === 1 ? b : a, 0.9 + i * 0.55, 0.26); tube(c, u, a, 0.06, (p) => { p.moveTo(0.2, 2.9); p.lineTo(0.2, 3.6); p.lineTo(0.75, 3.6); p.lineTo(0.75, 2.9); p.lineTo(0.2, 2.9); }); bulb(c, W / 2, 3.25, 0.09, b); },
  },
  { // Roofs: a lattice mast.
    solid: (c, light) => { for (const x of [0.12, W - 0.1]) line(c, 0.1, light, x, 0, x, H); },
    neon: (c, u, a, b) => { tube(c, u, a, 0.055, (p) => { p.moveTo(0.12, 0); for (let i = 0; i < 4; i++) { p.lineTo(W - 0.1, i + 0.5); p.lineTo(0.12, i + 1); } }); bulb(c, W / 2, 2, 0.12, b); },
  },
  { // Clouds: soft columns of puffs.
    solid: (c, light) => { c.fillStyle = light; for (let i = 0; i <= 4; i++) { c.globalAlpha = 0.5; c.beginPath(); c.arc(W / 2 - 0.1, i, 0.48, 0, TAU); c.fill(); } c.globalAlpha = 1; },
    neon: (c, u, a, b) => { tube(c, u, a, 0.07, (p) => { p.moveTo(W - 0.1, 0); for (let i = 0; i < 4; i++) p.quadraticCurveTo(-0.45, i + 0.5, W - 0.1, i + 1); }); for (const y of [1, 3]) bulb(c, W - 0.22, y - 0.5, 0.06, b); },
  },
  { // Storm: coils with a bolt between them.
    solid: (c, light) => { c.fillStyle = light; for (let y = 0; y < H; y += 0.25) c.fillRect(0.25, y, 0.5, 0.13); },
    neon: (c, u, a, b) => { tube(c, u, a, 0.075, (p) => { p.moveTo(W / 2, 0); p.lineTo(0.2, 0.9); p.lineTo(0.62, 0.8); p.lineTo(0.25, 1.9); p.lineTo(0.75, 1.7); p.lineTo(0.35, 2.9); p.lineTo(0.7, 2.8); p.lineTo(W / 2, 4); }); bulb(c, W / 2, 2.35, 0.1, b); },
  },
  { // Aurora: tall crystals.
    solid: (c, light, deep) => { c.fillStyle = gradient(c, 0, 0, W, 0, [[0, deep], [1, light]]); for (const [y, s] of [[2.1, 1.7], [4, 1.3]] as const) { c.beginPath(); c.moveTo(0.1, y); c.lineTo(0.5, y - s); c.lineTo(0.9, y); c.fill(); } },
    neon: (c, u, a, b) => { for (const [y, s, color] of [[2.1, 1.7, a], [4, 1.3, b]] as const) tube(c, u, color, 0.06, (p) => { p.moveTo(0.1, y); p.lineTo(0.5, y - s); p.lineTo(0.9, y); p.moveTo(0.5, y - s); p.lineTo(0.55, y); }); },
  },
  { // Orbit: the hull with round windows and a line of approach lights.
    solid: (c, light, deep) => { c.fillStyle = gradient(c, 0, 0, W, 0, [[0, deep], [0.6, light], [1, deep]]); c.fillRect(0.05, 0.05, W - 0.1, H - 0.1); },
    neon: (c, u, a, b) => { for (const y of [1, 3]) { tube(c, u, a, 0.065, (p) => { p.moveTo(W / 2 + 0.27, y); p.arc(W / 2, y, 0.27, 0, TAU); }); bulb(c, W / 2, y, 0.1, b); } for (const y of [0, 1.75, 2.25, 4]) tube(c, u, b, 0.045, (p) => { p.moveTo(0.18, y); p.lineTo(W - 0.18, y); }); },
  },
  { // Nebula: a double helix of star dust.
    solid: () => undefined,
    neon: (c, u, a, b) => {
      for (const [color, off] of [[a, 0], [b, Math.PI]] as const) tube(c, u, color, 0.06, (p) => { for (let y = 0; y <= H + 0.01; y += 0.1) p.lineTo(W / 2 + 0.33 * Math.sin((y / 2) * TAU + off), y); });
      for (let i = 0; i < 4; i++) bulb(c, W / 2 + (i % 2 ? 0.33 : -0.33), i + 0.5, 0.07, i % 2 ? a : b);
    },
  },
  { // Beyond time: squares turning into each other.
    solid: () => undefined,
    neon: (c, u, a, b) => { for (let i = 0; i < 4; i++) for (const [r, color] of [[0.42, a], [0.22, b]] as const) tube(c, u, color, 0.05, (p) => { const y = i + 0.5; p.moveTo(W / 2, y - r); p.lineTo(W / 2 + r, y); p.lineTo(W / 2, y + r); p.lineTo(W / 2 - r, y); p.lineTo(W / 2, y - r); }); },
  },
];

export function pillarDrawings(u: number): Drawing[] {
  return PILLARS.map((p, i) => ({ name: `pillar-${i}`, width: PILLAR * u, height: PIECE * u, inset: 0, draw: (c) => {
    const { light, deep } = TRACKS[i]!;
    c.scale(u, u);
    c.fillStyle = gradient(c, 0, 0, W, 0, [[0, 'rgba(8,4,20,.25)'], [1, deep]]);
    c.globalAlpha = 0.8;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    p.solid(c, light, deep);
  } }));
}
export function pillarNeon(u: number): Drawing[] {
  return PILLARS.map((p, i) => ({ name: `pillar-neon-${i}`, width: (PILLAR + 2 * PILLAR_GLOW) * u, height: PIECE * u, draw: (c) => {
    const { a, b } = TRACKS[i]!;
    c.scale(u, u);
    // The glow of a line that crosses an edge goes on in the next piece.
    for (const dy of [-H, 0, H]) { c.save(); c.translate(PILLAR_GLOW, dy); p.neon(c, u, a, b); c.restore(); }
  } }));
}

/** Glass of the track: dark enough for every background, with a quiet pattern of the zone. */
export function drawGlass(c: Ctx, w: number, h: number, u: number, zone: number): void {
  const { a, b } = TRACKS[zone]!, cx = w / 2;
  // Above the city the view is the reward, and those skies are never as bright as an edge.
  c.fillStyle = `rgba(12,6,28,${zone < 2 ? 0.34 : 0.2})`;
  c.fillRect(0, 0, w, h);
  // The track glows a little at its walls and is darkest in the middle, where the eyes are.
  for (const [x0, x1] of [[0, 2.6 * u], [w, w - 2.6 * u]] as const) { c.fillStyle = gradient(c, x0, 0, x1, 0, [[0, `rgba(${rgb(a)},.16)`], [1, `rgba(${rgb(a)},0)`]]); c.fillRect(Math.min(x0, x1), 0, 2.6 * u, h); }
  const soft = (color: string, alpha: number) => `rgba(${rgb(color)},${alpha})`, one = soft(a, 0.13), two = soft(b, 0.12), t = 0.07 * u;
  const draw: readonly (() => void)[] = [
    () => { for (let r = 0; r < 4; r++) { c.fillStyle = one; c.fillRect(0, r * u, w, t * 0.7); for (let x = (r % 2) * u; x < w; x += 2 * u) c.fillRect(x, r * u, t * 0.7, u); } },
    () => { for (let i = 0; i < 2; i++) { line(c, t, one, (i * w) / 2, 0, ((i + 1) * w) / 2, h); line(c, t, one, ((i + 1) * w) / 2, 0, (i * w) / 2, h); } },
    () => { c.strokeStyle = one; c.lineWidth = t; for (let y = -1; y < 5; y += 1) for (let x = 0; x < 10; x += 2) { c.beginPath(); c.arc((x + (((y + 2) % 2) ? 1 : 0) + 0.5) * u, (y + 1) * u, u, Math.PI, 0); c.stroke(); } },
    () => { for (const x of [1.6, 5, 8.4]) line(c, t, x === 5 ? two : one, x * u, 0, (x - 0.5) * u, 1.4 * u, (x + 0.3) * u, 1.5 * u, (x - 0.4) * u, 2.9 * u, (x + 0.2) * u, 2.8 * u, x * u, h); },
    () => { for (let x = 0; x < 10; x += 0.25) { const v = 0.5 + 0.5 * Math.sin((x / 10) * TAU * 3); c.fillStyle = v > 0.5 ? soft(a, 0.17 * v) : soft(b, 0.13 * (1 - v)); c.fillRect(x * u, 0, 0.25 * u, h); } },
    () => { c.strokeStyle = one; c.lineWidth = t; for (const x of [0, 2.5, 5, 7.5, 10]) line(c, t, one, x * u, 0, x * u, h); for (const x of [1.25, 3.75, 6.25, 8.75]) { c.beginPath(); c.arc(x * u, 2 * u, 0.7 * u, 0, TAU); c.stroke(); } },
    () => { for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? soft(a, 0.4) : soft(b, 0.45); const s = (0.04 + (i % 4) * 0.02) * u; c.fillRect(((i * 0.618) % 1) * w, ((i * 0.377) % 1) * h, s, s); } c.strokeStyle = one; c.lineWidth = t; c.beginPath(); c.ellipse(cx, h / 2, 4 * u, 1.3 * u, -0.25, 0, TAU); c.stroke(); },
    () => { for (let i = 0; i < 5; i++) for (const r of [1, 0.6]) line(c, t, r === 1 ? one : two, (i * 2 + 1) * u, (2 - 2 * r) * u, (i * 2 + 1 + r) * u, 2 * u, (i * 2 + 1) * u, (2 + 2 * r) * u, (i * 2 + 1 - r) * u, 2 * u, (i * 2 + 1) * u, (2 - 2 * r) * u); },
  ];
  draw[zone]!();
}
