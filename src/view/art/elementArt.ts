import { TOWER } from '../../core/config';
import type { Drawing } from './atlas';
import { glow, gradient, line, TAU, type Ctx } from './paint';

/**
 * Marks of the special platforms. They replace the tubes of the zone, so they look the same at every height and are known
 * by their shape: broken stones, coils with arrows, a slab of ice with flakes, wheels on a rail. Tower units, y = 0 is the edge to land on.
 */
const END = TOWER.width / 2 + 0.7;
const every = (from: number, step: number, draw: (x: number, i: number) => void): void => { for (let i = 0, x = from; x < END; i++, x += step) draw(x, i); };

function crumble(c: Ctx): void {
  every(0, 0.83, (x, i) => {
    const d = [0.62, 0.42, 0.74, 0.5][i % 4]!, l = x + 0.06, r = x + 0.77;
    c.fillStyle = gradient(c, 0, 0.1, 0, d, [[0, '#d9c3c9'], [0.35, '#9a7f92'], [1, '#4a3550']]);
    c.beginPath(); c.moveTo(l, 0.12); c.lineTo(r, 0.12); c.lineTo(r - 0.05, d * 0.6); c.lineTo(r - 0.24, d); c.lineTo(l + 0.12, d * 0.86); c.lineTo(l + 0.05, d * 0.5); c.fill();
    line(c, 0.045, '#2c1c34', l + 0.36, 0.12, l + 0.27, 0.3, l + 0.42, 0.42, l + 0.33, d * 0.88);
    // Gaps in the bright edge: the line itself says that it will not hold.
    c.fillStyle = '#150b22';
    c.beginPath(); c.moveTo(r, -0.02); c.lineTo(r + 0.13, -0.02); c.lineTo(r + 0.17, 0.34); c.lineTo(r + 0.02, 0.34); c.fill();
  });
}

function spring(c: Ctx): void {
  c.fillStyle = '#1d1030'; c.fillRect(0, 0.15, END, 0.7);
  line(c, 0.12, '#9a6a2a', 0.04, 0.86, END, 0.86);
  every(0.12, 1.25, (x) => {
    c.lineJoin = 'round';
    for (const [w, color] of [[0.13, '#7a4a18'], [0.075, '#ffe27a']] as const) line(c, w, color, x, 0.2, x + 0.6, 0.29, x, 0.42, x + 0.6, 0.54, x, 0.66, x + 0.6, 0.78);
    for (const y of [0.34, 0.6]) { c.fillStyle = '#fff6d8'; c.beginPath(); c.moveTo(x + 0.93, y - 0.13); c.lineTo(x + 1.14, y + 0.13); c.lineTo(x + 0.93, y + 0.05); c.lineTo(x + 0.72, y + 0.13); c.fill(); }
  });
}

function ice(c: Ctx): void {
  c.fillStyle = gradient(c, 0, 0.1, 0, 0.62, [[0, '#f6eaff'], [0.4, '#c9b4ea'], [1, '#6b4f96']]);
  c.beginPath(); c.moveTo(-0.02, 0.13); c.lineTo(END, 0.13); c.lineTo(END, 0.6); c.lineTo(0.5, 0.6); c.quadraticCurveTo(0.02, 0.58, -0.02, 0.13); c.fill();
  // The nose curls up like a sledge.
  line(c, 0.09, '#f6eaff', 0.12, 0.4, -0.22, 0.28, -0.32, 0.04, -0.2, -0.13);
  every(0.35, 1.5, (x) => {
    for (const d of [0, 0.17]) line(c, d ? 0.04 : 0.08, 'rgba(255,255,255,.85)', x + d + 0.22, 0.2, x + d, 0.52);
    const m = x + 0.92, y = 0.37;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = (i / 6) * TAU, cx = Math.cos(a) * 0.19, cy = Math.sin(a) * 0.19; line(c, 0.055, '#4b2f7a', m - cx, y - cy, m + cx, y + cy); }
    c.lineCap = 'butt';
  });
  for (const [x, l] of [[0.9, 0.2], [1.7, 0.32], [2.9, 0.18], [3.8, 0.3], [4.7, 0.22]] as const) { c.fillStyle = '#b59ae0'; c.beginPath(); c.moveTo(x - 0.08, 0.59); c.lineTo(x + 0.08, 0.59); c.lineTo(x, 0.6 + l); c.fill(); }
}

/** Nothing to land on: a frame torn into pieces, with crosses inside and no line along the top. */
function gap(c: Ctx): void {
  c.lineCap = 'round';
  for (const [w, color] of [[0.17, '#2a0f2c'], [0.085, '#ffb08a']] as const) {
    line(c, w, color, 0.34, 0.04, 0.05, 0.08, 0.14, 0.74, 0.42, 0.68);
    every(0.85, 1.3, (x, i) => {
      const t = i % 2 ? 0.13 : -0.1;
      line(c, w, color, x, 0.12 + t, x + 0.42, 0.12 - t);
      line(c, w, color, x + 0.1, 0.78 - t, x + 0.5, 0.78 + t * 0.6);
      line(c, w * 0.8, color, x + 0.62, 0.3, x + 0.94, 0.6);
      line(c, w * 0.8, color, x + 0.94, 0.3, x + 0.62, 0.6);
    });
  }
  c.lineCap = 'butt';
}

/** In the order of `Kind`, without the plain one. */
export const MARKS: readonly ((c: Ctx) => void)[] = [crumble, spring, ice, gap];

/** Wheel with an arrow to the left. Size in tower units. */
export const WHEEL = 0.92;
export const RAIL_UNDER = 0.98;
export function moverDrawings(u: number): Drawing[] {
  const s = WHEEL * u;
  return [
    { name: 'wheel', width: s, height: s, draw: (c) => {
      c.scale(u, u);
      const m = WHEEL / 2;
      glow(c, m, m, m, '255,220,170', 0.5);
      c.fillStyle = '#1d1030'; c.beginPath(); c.arc(m, m, 0.29, 0, TAU); c.fill();
      c.strokeStyle = '#ffe3b8'; c.lineWidth = 0.055; c.beginPath(); c.arc(m, m, 0.28, 0, TAU); c.stroke();
      c.fillStyle = '#fff1d6'; c.beginPath(); c.moveTo(m - 0.19, m); c.lineTo(m + 0.1, m - 0.17); c.lineTo(m + 0.03, m); c.lineTo(m + 0.1, m + 0.17); c.fill();
    } },
    { name: 'rail', width: 5 * u, height: 0.12 * u, inset: 1, draw: (c) => { c.fillStyle = '#ffe3b8'; for (let x = 0; x < 5 * u; x += 0.4 * u) c.fillRect(x, 0.03 * u, 0.22 * u, 0.06 * u); } },
    { name: 'stop', width: 0.16 * u, height: 0.5 * u, inset: 1, draw: (c) => { c.fillStyle = '#ffe3b8'; c.fillRect(0, 0, 0.16 * u, 0.5 * u); } },
  ];
}
