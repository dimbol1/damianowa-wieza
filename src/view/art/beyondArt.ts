import type { Rng } from '../../core/rng';
import { glow, gradient, line, TAU, wrapped, type Ctx } from './paint';
import { tube } from './tube';

const GOLD = '255,226,138', PINK = '255,122,242';

/** The city from the first floors, hanging upside down. */
export function drawInverted(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  c.fillStyle = gradient(c, 0, 0, 0, h, [[0, `rgba(${PINK},.5)`], [0.5, `rgba(${PINK},.12)`], [1, `rgba(${PINK},0)`]]);
  c.fillRect(0, 0, w, h);
  for (let row = 0; row < 2; row++)
    for (let x = -0.5; x * u < w; ) {
      const wide = 0.9 + rng.float() * 1.3, tall = (row ? 3.2 : 5) + rng.float() ** 1.5 * (row ? 3 : 4.4);
      c.fillStyle = gradient(c, 0, 0, 0, tall * u, [[0, row ? '#2a1046' : '#4a226c'], [1, row ? '#1a0830' : '#341650']]);
      c.fillRect(x * u, 0, wide * u, tall * u);
      c.beginPath(); c.moveTo(x * u, tall * u); c.lineTo((x + wide / 2) * u, (tall + 0.4 + (rng.int(3) ? 0 : 1.1)) * u); c.lineTo((x + wide) * u, tall * u); c.fill();
      line(c, 0.05 * u, `rgba(${rng.int(2) ? GOLD : PINK},.85)`, x * u, tall * u, (x + wide) * u, tall * u);
      for (let y = 0.35; y < tall - 0.3; y += 0.45) for (let k = 0.18; k < wide - 0.25; k += 0.36) if (rng.float() < 0.42) { c.fillStyle = `rgba(${rng.int(3) ? GOLD : PINK},.7)`; c.fillRect((x + k) * u, y * u, 0.17 * u, 0.22 * u); }
      x += wide + (rng.int(3) ? 0.06 : 0.6);
    }
}

/** Rings of a clock that shows no hour. Turns slowly. */
export function drawDial(c: Ctx, w: number, _h: number, u: number): void {
  const m = w / 2 / u;
  c.scale(u, u);
  for (const [r, color, width] of [[m - 0.7, '#ffe28a', 0.07], [m - 1.5, '#ff7af2', 0.05], [m - 3.3, '#ffe28a', 0.05]] as const) tube(c, u, color, width, (p) => { p.moveTo(m + r, m); p.arc(m, m, r, 0, TAU); });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU, big = i % 5 === 0, r = m - 0.75, l = big ? 0.62 : 0.26;
    line(c, big ? 0.075 : 0.035, big ? 'rgba(255,240,200,.95)' : `rgba(${GOLD},.7)`, m + Math.cos(a) * r, m + Math.sin(a) * r, m + Math.cos(a) * (r - l), m + Math.sin(a) * (r - l));
  }
  // Signs of an unknown alphabet between the rings.
  for (let i = 0; i < 12; i++) {
    c.save();
    c.translate(m, m);
    c.rotate((i / 12) * TAU);
    c.translate(0, -(m - 2.4));
    tube(c, u, i % 2 ? '#ff7af2' : '#ffe28a', 0.045, (p) => { const s = 0.36; for (let n = 0; n < 4; n++) { const a = ((i * 5 + n * (2 + (i % 3))) % 8) / 8 * TAU; p[n ? 'lineTo' : 'moveTo'](Math.cos(a) * s, Math.sin(a) * s); } });
    c.restore();
  }
}

/** Stairs that lead nowhere, drawn like in a book of puzzles. Repeats upwards. */
export function drawStairs(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const items = Array.from({ length: 8 }, (_, i) => ({ x: ((i * 0.618 + 0.06) % 1) * w, y: ((i + rng.float() * 0.4) / 8) * h, s: (i % 3 === 0 ? 0.62 : 0.34 + rng.float() * 0.14) * u, steps: 3 + (i % 3), way: i % 2 ? 1 : -1, down: i % 4 === 3 }));
  const cube = (x: number, y: number, s: number) => {
    const a = 0.866 * s, b = s / 2;
    for (const [fill, p] of [['#c79ad8', [0, -s, a, -b, 0, 0, -a, -b]], ['#6a3a92', [-a, -b, 0, 0, 0, s, -a, b]], ['#351858', [a, -b, 0, 0, 0, s, a, b]]] as [string, number[]][]) { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < 8; i += 2) c.lineTo(x + p[i]!, y + p[i + 1]!); c.fill(); }
    line(c, 0.05 * s, `rgb(${GOLD})`, x - a, y - b, x, y - s, x + a, y - b, x, y, x - a, y - b);
  };
  wrapped(c, h, () => {
    for (const { x, y, s, steps, way, down } of items) {
      glow(c, x, y, s * steps * 1.6, PINK, 0.24);
      c.save();
      c.translate(x, y);
      if (down) c.scale(1, -1);
      for (let i = 0; i < steps; i++) for (let k = 0; k <= i; k++) cube(way * (i - steps / 2) * 0.866 * s * 2 * 0.98, -i * s * 0.99 + (i - k) * s, s);
      c.restore();
    }
  });
}

/** A cube inside a cube. Turns and passes to the right. */
export function drawTesseract(c: Ctx, w: number, _h: number, u: number): void {
  const m = w / 2 / u, at = (r: number, i: number) => [m + Math.cos((i / 6) * TAU + 0.26) * r, m + Math.sin((i / 6) * TAU + 0.26) * r] as const;
  glow(c, w / 2, w / 2, w / 2, GOLD, 0.35);
  c.scale(u, u);
  const cube = (r: number, color: string, width: number) => tube(c, u, color, width, (p) => {
    for (let i = 0; i <= 6; i++) p[i ? 'lineTo' : 'moveTo'](...at(r, i));
    for (const i of [0, 2, 4]) { p.moveTo(m, m); p.lineTo(...at(r, i)); }
  });
  cube(m - 0.7, '#ffe28a', 0.09);
  cube((m - 0.7) * 0.48, '#ff7af2', 0.07);
  tube(c, u, '#ff9ae8', 0.04, (p) => { for (let i = 0; i < 6; i++) { p.moveTo(...at((m - 0.7) * 0.48, i)); p.lineTo(...at(m - 0.7, i)); } });
}
