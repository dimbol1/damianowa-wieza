import type { ShowLook } from '../shows';
import { cut, down, facet, oval, scaleOf, solid, stroke, type Box, type Ctx, type HeroArt, type Limb, type Piece } from './kit';

type Paint = (c: Ctx) => void;
/** What a skin may change: colours, and drawings on top of the same body. The stones around him stay stones. */
export interface GolemLook {
  light: string; stone: string; mid: string; dark: string; deep: string; moss: string; fresh: string; under: string;
  rune: string; runeGlow: string; runeCore: string; belly: string; brow: string; eye: string;
  /** Glow, body and light side of the heart. */
  heart: readonly [string, string, string];
  /** Instead of moss: what lies on him and hangs down. */
  tuft?: (c: Ctx, x: number, y: number, wide: number, tall: number) => void;
  /** Instead of the young tree. The head is drawn 1.28 times bigger. */
  top?: Paint;
  behindHead?: Paint; behindTorso?: Paint; overTorso?: Paint; overLimb?: (c: Ctx, limb: Limb, back: boolean, long: number) => void;
  overOrbit?: Paint; mote?: Paint; leaf?: Paint; torsoBox?: Box; headBox?: Box; show?: Partial<ShowLook>;
  /** Pictures of light that only this skin has. */
  extra?: readonly Piece[];
}
export const GOLEM: GolemLook = {
  light: '#fff4de', stone: '#d6c8b0', mid: '#b3a592', dark: '#a3937f', deep: '#6e6058', moss: '#8fc04e', fresh: '#c4e87a', under: '#55803a',
  rune: '#ffc84f', runeGlow: '#ff9a2a', runeCore: '#fff3c8', belly: '#eadcc4', brow: '#3a2c34', eye: '#fff6d8', heart: ['#ff8a1e', '#ffb52e', '#fff0b8'],
};

/** A broken stone: light on the upper front side, dark at the back and below. */
export function stone(c: Ctx, p: GolemLook, points: readonly number[], back = false, line = 0.04): void {
  cut(c, back ? p.dark : p.stone, points, line);
  let x = 0, y = 0;
  const n = points.length / 2;
  for (let i = 0; i < n; i++) { x += points[i * 2]! / n; y += points[i * 2 + 1]! / n; }
  for (let i = 0; i < n; i++) {
    const ax = points[i * 2]!, ay = points[i * 2 + 1]!, j = (i + 1) % n, bx = points[j * 2]!, by = points[j * 2 + 1]!;
    const lit = ((ax + bx) / 2 - x) * 0.6 - ((ay + by) / 2 - y);
    facet(c, lit > 0.05 ? (back ? p.mid : p.light) : lit < -0.05 ? (back ? p.deep : p.dark) : back ? p.dark : p.stone, [ax, ay, bx, by, x + (ax + bx - 2 * x) * 0.12, y + (ay + by - 2 * y) * 0.12]);
  }
}
/** Moss grows from above and hangs down in tufts. */
function moss(c: Ctx, p: GolemLook, x: number, y: number, wide: number, tall: number): void {
  if (p.tuft) { p.tuft(c, x, y, wide, tall); return; }
  solid(c, down(c, y - tall, y + tall, p.fresh, p.under), () => {
    c.beginPath();
    c.moveTo(x - wide, y);
    c.quadraticCurveTo(x - wide * 0.8, y - tall, x, y - tall);
    c.quadraticCurveTo(x + wide * 0.85, y - tall, x + wide, y);
    for (let i = 3; i >= 0; i--) { const a = x - wide + (i / 2) * wide * 0.5 * 2 * 0.5; c.quadraticCurveTo(a + wide * 0.25, y + tall * (i % 2 ? 1 : 0.6), a, y); }
    c.closePath();
  }, 0.03);
  oval(c, p.moss, x + wide * 0.2, y - tall * 0.45, wide * 0.42, tall * 0.28);
}
export function rune(c: Ctx, p: GolemLook, points: readonly number[], width = 0.045): void {
  c.save();
  c.shadowColor = p.runeGlow;
  c.shadowBlur = 0.12 * scaleOf(c);
  stroke(c, p.rune, width, points);
  c.restore();
  stroke(c, p.runeCore, width * 0.4, points);
}

export const makeGolem = (p: GolemLook): HeroArt => ({
  girth: { thigh: 0.2, shin: 0.24, arm: 0.2, forearm: 0.31 },
  torsoBox: p.torsoBox ?? { width: 1.5, height: 1.35, x: 0.72, y: 0.95 },
  headBox: p.headBox ?? { width: 1.3, height: 1.35, x: 0.62, y: 1.05 },
  limb: (c, limb, back, long) => {
    if (limb === 'thigh') stone(c, p, [-0.17, -0.12, 0.1, -0.15, 0.19, 0.04, 0.14, long + 0.02, -0.12, long + 0.04, -0.2, 0.1], back);
    else if (limb === 'shin') {
      stone(c, p, [-0.13, -0.05, 0.12, -0.06, 0.17, long - 0.08, -0.17, long - 0.08], back);
      stone(c, p, [-0.2, long - 0.14, 0.12, long - 0.15, 0.25, long + 0.0, 0.25, long + 0.08, -0.22, long + 0.08], back);
    } else if (limb === 'arm') {
      stone(c, p, [-0.17, -0.13, 0.08, -0.17, 0.18, 0.0, 0.11, long, -0.11, long + 0.02, -0.19, 0.06], back);
    } else {
      // A fist bigger than his head.
      stone(c, p, [-0.17, -0.02, 0.13, -0.05, 0.28, 0.12, 0.26, long + 0.1, 0.06, long + 0.2, -0.2, long + 0.13, -0.28, 0.14], back);
      if (!back) { stroke(c, p.deep, 0.025, [0.06, long + 0.15, 0.08, long - 0.02]); stroke(c, p.deep, 0.025, [-0.07, long + 0.13, -0.05, long - 0.02]); moss(c, p, -0.03, 0.05, 0.2, 0.1); }
    }
    p.overLimb?.(c, limb, back, long);
  },
  torso: (c) => {
    p.behindTorso?.(c);
    stone(c, p, [-0.24, 0.16, -0.36, -0.1, -0.62, -0.38, -0.46, -0.72, -0.1, -0.8, 0.3, -0.74, 0.48, -0.44, 0.3, -0.08, 0.2, 0.17]);
    facet(c, p.belly, [-0.1, -0.62, 0.22, -0.58, 0.3, -0.36, 0.1, -0.16, -0.2, -0.28]);
    // The heart of the mountain, and cracks that lead to it.
    c.save(); c.shadowColor = p.heart[0]; c.shadowBlur = 0.2 * scaleOf(c); facet(c, p.heart[1], [0.08, -0.52, 0.2, -0.38, 0.09, -0.22, -0.03, -0.37]); c.restore();
    facet(c, p.heart[2], [0.08, -0.52, 0.2, -0.38, 0.08, -0.37]);
    rune(c, p, [-0.05, -0.36, -0.2, -0.42, -0.26, -0.3], 0.03);
    rune(c, p, [0.1, -0.2, 0.05, -0.08, 0.12, 0.04], 0.03);
    moss(c, p, -0.32, -0.64, 0.27, 0.14);
    moss(c, p, 0.27, -0.68, 0.16, 0.09);
    p.overTorso?.(c);
  },
  head: (c) => {
    c.scale(1.28, 1.28);
    p.behindHead?.(c);
    stone(c, p, [-0.24, 0.12, -0.32, -0.12, -0.2, -0.34, 0.1, -0.38, 0.3, -0.24, 0.32, 0.0, 0.2, 0.13]);
    // A heavy brow over two small warm eyes, and a big jaw.
    facet(c, p.brow, [-0.04, -0.2, 0.3, -0.18, 0.28, -0.05, 0.0, -0.05]);
    for (const x of [0.06, 0.21]) { c.save(); c.shadowColor = p.runeGlow; c.shadowBlur = 0.1 * scaleOf(c); oval(c, p.rune, x, -0.115, 0.058, 0.062); c.restore(); oval(c, p.eye, x + 0.01, -0.125, 0.026); }
    facet(c, p.light, [-0.1, -0.25, 0.34, -0.23, 0.32, -0.16, -0.06, -0.17]);
    stroke(c, p.deep, 0.025, [0.08, 0.045, 0.25, 0.035]);
    moss(c, p, -0.06, -0.31, 0.27, 0.11);
    if (p.top) { p.top(c); return; }
    // A young tree grows on him: he is in no hurry.
    stroke(c, '#150a2c', 0.09, [-0.06, -0.4, -0.04, -0.54]);
    stroke(c, '#a8764a', 0.045, [-0.06, -0.38, -0.04, -0.56]);
    for (const [x, y, turn] of [[-0.16, -0.58, 0.5], [0.08, -0.6, -0.5], [-0.05, -0.67, 1.57]] as const) { c.save(); c.translate(x, y); c.rotate(turn); solid(c, down(c, -0.06, 0.06, p.fresh, p.moss), () => { c.beginPath(); c.ellipse(0, 0, 0.12, 0.062, 0, 0, Math.PI * 2); }, 0.026); c.restore(); }
  },
  pieces: [
    { name: 'art-orbit', width: 0.7, height: 0.7, draw: (c) => { stone(c, p, [-0.22, 0.06, -0.16, -0.14, 0.05, -0.2, 0.22, -0.06, 0.16, 0.16, -0.08, 0.2]); moss(c, p, 0, -0.11, 0.17, 0.08); rune(c, p, [-0.05, 0.03, 0.03, 0.09, 0.08, 0.0], 0.03); p.overOrbit?.(c); } },
    { name: 'art-mote', width: 0.42, height: 0.42, draw: p.mote ?? ((c) => stone(c, p, [-0.13, 0.03, -0.06, -0.12, 0.09, -0.1, 0.14, 0.05, 0.02, 0.14], false, 0.02)) },
    { name: 'art-leaf', width: 0.42, height: 0.42, draw: p.leaf ?? ((c) => { solid(c, p.fresh, () => { c.beginPath(); c.moveTo(-0.15, 0.08); c.quadraticCurveTo(-0.04, -0.15, 0.16, -0.08); c.quadraticCurveTo(0.06, 0.13, -0.15, 0.08); }, 0.02); stroke(c, p.under, 0.018, [-0.13, 0.07, 0.1, -0.05]); }) },
    { name: 'show-emblem', width: 1.3, height: 1.3, draw: (c) => { for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i % 2 ? 0.4 : 0.55; stroke(c, '#ffffff', 0.05, [0.14 * Math.cos(a), 0.14 * Math.sin(a), r * 0.6 * Math.cos(a + 0.2), r * 0.6 * Math.sin(a + 0.2), r * Math.cos(a), r * Math.sin(a)]); } } },
    ...(p.extra ?? []),
  ],
  show: {
    rim: '#f4ead2', crisp: true, aura: 0xffb84d, shine: 0.22,
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 5, rx: 1.3, ry: 0.34, y: 0.7, size: 0.72, speed: 0.03, spin: 0.6 },
    motes: { frame: 'art-leaf', colours: [0xffffff], every: 9, rise: -0.6, life: 60, size: 0.42 },
    burst: { frame: 'art-mote', colours: [0xffffff], count: 9, speed: 6, emblem: 0xffb84d },
    ...p.show,
  },
});
export const golem: HeroArt = makeGolem(GOLEM);
