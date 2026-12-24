import type { Rng } from '../../core/rng';
import { glow, gradient, line, TAU, wrapped, type Ctx } from './paint';
import { tube } from './tube';

const GREEN = '125,255,110', PINK = '255,107,214';

/** Mountains of ice far below, their ridges lit by the sky. */
export function drawPeaks(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  for (let row = 0; row < 3; row++) {
    const base = h - (2.1 - row) * 2.6 * u, tall = (6.4 - row * 1.1) * u;
    const ridge: [number, number][] = [];
    for (let x = -u; x < w + 2 * u; x += (0.9 + rng.float() * 1.1) * u) ridge.push([x, base - tall * (ridge.length % 2 ? 0.45 + rng.float() * 0.55 : 0.12 + rng.float() * 0.2)]);
    c.fillStyle = gradient(c, 0, base - tall, 0, base + 2 * u, [[0, ['#2c5a62', '#1f4650', '#16343e'][row]!], [1, ['#12303a', '#0d222c', '#081820'][row]!]]);
    c.beginPath(); c.moveTo(-u, h); for (const [x, y] of ridge) c.lineTo(x, y); c.lineTo(w + 2 * u, h); c.fill();
    // One side of every peak catches the light.
    ridge.forEach(([x, y], i) => {
      const next = ridge[i + 1];
      if (!next || i % 2 === 0) return;
      c.fillStyle = gradient(c, 0, y, 0, y + tall * 0.6, [[0, `rgba(${rng.int(3) ? GREEN : PINK},.42)`], [1, `rgba(${GREEN},0)`]]);
      c.beginPath(); c.moveTo(x, y); c.lineTo(next[0], next[1]); c.lineTo(x + (next[0] - x) * 0.3, y + tall * 0.62); c.lineTo(x + 0.12 * u, y + tall * 0.3); c.fill();
      line(c, 0.05 * u, `rgba(200,255,205,${0.5 - row * 0.1})`, ridge[i - 1]![0], ridge[i - 1]![1], x, y, next[0], next[1]);
    });
  }
}

function crystal(c: Ctx, x: number, y: number, s: number, tilt: number, color: string): void {
  c.save();
  c.translate(x, y);
  glow(c, 0, 0, s * 1.6, color, 0.35);
  c.rotate(tilt);
  const faces: [string, number[]][] = [['rgba(180,255,205,.5)', [0, -1, -0.34, -0.4, -0.3, 0.55, 0, 0.2]], ['rgba(70,140,130,.75)', [0, -1, 0.36, -0.3, 0.28, 0.6, 0, 0.2]], ['rgba(40,84,92,.9)', [-0.3, 0.55, 0, 0.2, 0.28, 0.6, 0.02, 1]]];
  for (const [fill, p] of faces) { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]! * s, p[i + 1]! * s); c.fill(); }
  line(c, s * 0.04, 'rgba(225,255,230,.8)', 0, -s, -0.34 * s, -0.4 * s, -0.3 * s, 0.55 * s);
  line(c, s * 0.03, 'rgba(225,255,230,.55)', 0, -s, 0, 0.2 * s, 0.02 * s, s);
  c.restore();
}
/** Floating crystals of ice. Repeats upwards. */
export function drawIce(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const items = Array.from({ length: 13 }, (_, i) => ({ x: ((i * 0.618 + 0.02) % 1) * w, y: ((i + rng.float() * 0.6) / 13) * h, s: (i % 4 === 0 ? 2 : 0.5 + rng.float() * 0.7) * u, tilt: (rng.float() - 0.5) * 1.2, pink: i % 3 === 0 }));
  wrapped(c, h, () => { for (const i of items) crystal(c, i.x, i.y, i.s, i.tilt, i.pink ? PINK : GREEN); });
}

/** Draws stars joined with thin lines. */
function constellation(c: Ctx, u: number, points: readonly (readonly [number, number])[], joins: readonly (readonly number[])[], color: string): void {
  for (const way of joins) tube(c, u, color, 0.045, (p) => way.forEach((n, i) => (i ? p.lineTo(...points[n]!) : p.moveTo(...points[n]!))));
  points.forEach(([x, y], i) => {
    const r = i % 3 === 0 ? 0.13 : 0.08;
    glow(c, x, y, r * 5, '255,255,240', 0.9);
    c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  });
}

/** A whale among the stars, drawn like a constellation. Swims right. */
export function drawWhale(c: Ctx, w: number, h: number, u: number): void {
  glow(c, w * 0.6, h * 0.55, 5.5 * u, GREEN, 0.32);
  glow(c, w * 0.25, h * 0.45, 3.4 * u, PINK, 0.3);
  c.scale(u, u);
  c.fillStyle = gradient(c, 1, 0, 13, 0, [[0, 'rgba(255,107,214,.12)'], [1, 'rgba(125,255,140,.34)']]);
  c.beginPath(); c.moveTo(13, 4.2); c.bezierCurveTo(12.6, 1.6, 8.6, 0.9, 5.6, 2.6); c.bezierCurveTo(4, 3.4, 3, 3.3, 1.9, 2.9); c.lineTo(0.4, 1.4); c.lineTo(0.9, 3.5); c.lineTo(0.3, 5.2); c.lineTo(2.1, 4.1); c.bezierCurveTo(5, 6.2, 10.6, 6.9, 13, 4.2); c.fill();
  constellation(c, u, [[13, 4.2], [12.1, 2.2], [9.8, 1.5], [7.2, 1.9], [5, 2.9], [2, 3], [0.4, 1.4], [0.9, 3.5], [0.3, 5.2], [2.1, 4.1], [5, 5.4], [8.2, 6.1], [11.2, 5.7], [8.4, 4.3], [6.6, 6.9], [10.2, 3.4]],
    [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0], [12, 15, 2], [11, 13, 3], [13, 15], [13, 14, 10], [4, 9]], '#8dff9a');
}

/** A stag of light, running right. */
export function drawStag(c: Ctx, w: number, h: number, u: number): void {
  glow(c, w * 0.5, h * 0.5, 4.6 * u, PINK, 0.35);
  c.scale(u, u);
  c.fillStyle = 'rgba(255,107,214,.2)';
  c.beginPath(); for (const [x, y] of [[2.2, 5], [4.8, 4.5], [7, 4.4], [8.2, 2.9], [9.4, 3.3], [8.5, 4], [7.7, 5.9], [5.4, 6.2], [2.6, 6.2]] as const) c.lineTo(x, y); c.fill();
  constellation(c, u, [[2.2, 5], [4.8, 4.5], [7, 4.4], [8.2, 2.9], [9.5, 3.3], [8.5, 4], [7.7, 5.9], [5.4, 6.2], [2.6, 6.2], [9.4, 7.3], [10.4, 6.6], [7.2, 8.2], [1.4, 7.7], [0.5, 8.9], [3.6, 8.2], [7.7, 1.6], [6.6, 0.8], [8.4, 0.5], [9.1, 1.7], [10, 0.7]],
    [[0, 1, 2, 3, 4, 5, 6, 7, 8, 0], [6, 9, 10], [6, 11], [8, 12, 13], [8, 14], [3, 15, 16], [15, 17], [3, 18, 19]], '#ff8ee0');
}
