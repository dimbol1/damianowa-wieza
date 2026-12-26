import { TOWER } from '../../core/config';
import type { Rng } from '../../core/rng';
import { glow, gradient, line, TAU, wrapped, type Ctx } from './paint';

const SUN = '255,160,80', GOLD = '255,217,138';

/** A small moon, half of it in the sun. */
export function drawSmallMoon(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const x = w / 2, y = h / 2, r = 2 * u;
  glow(c, x, y, w / 2, SUN, 0.28);
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.fillStyle = gradient(c, x + r * 0.6, y + r, x - r * 0.5, y - r * 0.6, [[0, '#e8c19a'], [0.35, '#96707e'], [0.62, '#33233f'], [1, '#150e22']]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) {
    const cx = x + (rng.float() * 1.9 - 0.95) * r, cy = y + (rng.float() * 1.9 - 0.95) * r, cr = r * (0.04 + rng.float() ** 2 * 0.2);
    c.fillStyle = 'rgba(30,16,38,.45)'; c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = cr * 0.18; c.beginPath(); c.arc(cx, cy, cr, 3.6, 5.8); c.stroke();
  }
  c.restore();
}

function panel(c: Ctx, x: number, y: number, w: number, h: number): void {
  c.fillStyle = gradient(c, x, y, x + w, y + h, [[0, '#6a3f86'], [0.5, '#c8703e'], [0.62, '#ffcf8a'], [0.75, '#a8583e'], [1, '#3a2160']]);
  c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(24,12,36,.8)'; c.lineWidth = 0.035;
  c.beginPath();
  for (let i = 1; i < 6; i++) { c.moveTo(x + (w * i) / 6, y); c.lineTo(x + (w * i) / 6, y + h); }
  c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2);
  c.stroke();
  c.strokeStyle = 'rgba(255,217,138,.7)'; c.lineWidth = 0.04; c.strokeRect(x, y, w, h);
}

/** A station with a turning ring. Passes to the right. */
export function drawStation(c: Ctx, w: number, h: number, u: number): void {
  glow(c, w / 2, h / 2, 6 * u, SUN, 0.24);
  c.scale(u, u);
  const y = h / u / 2, hull = (a: number, b: number) => gradient(c, 0, a, 0, b, [[0, '#e0b89a'], [0.35, '#927a8e'], [1, '#2c2038']]);
  c.fillStyle = hull(y - 0.12, y + 0.12); c.fillRect(0.6, y - 0.12, 12.8, 0.24);
  for (const x of [0.5, 11.1]) for (const s of [-1, 1]) panel(c, x, s < 0 ? y - 2.7 : y + 0.3, 2.4, 2.4);
  c.fillStyle = hull(y - 0.55, y + 0.55); c.fillRect(3.7, y - 0.55, 6.6, 1.1);
  c.fillStyle = '#241a30'; for (const x of [4.9, 6.2, 8.4]) c.fillRect(x, y - 0.55, 0.08, 1.1);
  for (let x = 3.95; x < 10.1; x += 0.42) { c.fillStyle = Math.round(x * 7) % 3 ? '#ffd98a' : '#4c3a55'; c.fillRect(x, y - 0.1, 0.2, 0.17); }
  // The ring, seen from the side: its back, the hub, its front.
  for (const [from, to, color] of [[Math.PI, TAU, '#574560'], [0, Math.PI, '#c9a596']] as const) {
    c.strokeStyle = color; c.lineWidth = 0.46; c.beginPath(); c.ellipse(7, y, 3.05, 3.3, 0, from, to); c.stroke();
    c.strokeStyle = 'rgba(255,200,120,.95)'; c.lineWidth = 0.07; c.setLineDash([0.18, 0.2]); c.beginPath(); c.ellipse(7, y, 3.05, 3.3, 0, from, to); c.stroke(); c.setLineDash([]);
  }
  for (const s of [-1, 1]) line(c, 0.16, '#8f7488', 7, y, 7 + s * 2.1, y - s * 2.35);
  c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(7, y, 0.62, 0, TAU); c.fill();
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x, dy, color] of [[7, -3.45, '255,110,90'], [7, 3.45, '255,110,90'], [13.5, 0, GOLD], [0.5, 0, GOLD]] as const) glow(c, x * u, (y + dy) * u, 0.7 * u, color, 1);
}

function wing(c: Ctx, x: number, y: number, w: number, h: number, lean: number): void {
  c.save();
  c.globalAlpha = 0.5;
  c.transform(1, lean, 0, 1, 0, -lean * x);
  panel(c, x, y, w, h);
  c.restore();
}

/** Trusses with golden wings at both sides. Repeats upwards. */
export function drawWings(c: Ctx, w: number, h: number, u: number): void {
  const mid = w / 2 / u;
  c.save();
  wrapped(c, h, () => {
    c.save();
    c.scale(u, u);
    for (const side of [-1, 1]) {
      const x = mid + (side * TOWER.width) / 2, off = side < 0 ? 0 : 6.5;
      for (const d of [-0.24, 0.24]) line(c, 0.07, '#7c6680', x + d, 0, x + d, 26);
      for (let y = 0; y < 26; y += 0.65) line(c, 0.035, 'rgba(190,150,170,.7)', x - 0.24, y, x + 0.24, y + 0.325, x - 0.24, y + 0.65);
      for (const y of [2 + off, 15 + off]) {
        // Dim and seen from a corner: nothing here may look like a platform.
        for (const [a, b] of [[0, 1.5], [1.7, 1.5]] as const) wing(c, side < 0 ? x + 0.4 : x - 3.9, y + a, 3.5, b, side * 0.3);
        c.fillStyle = '#d9b48c'; c.fillRect(x - 0.45, y + 3.5, 0.9, 0.9);
      }
    }
    c.restore();
    for (const side of [-1, 1]) for (const y of [6, 19]) glow(c, (mid + (side * TOWER.width) / 2) * u, (y + (side < 0 ? 0 : 6.5)) * u, 0.9 * u, '255,120,80', 0.9);
  });
  c.restore();
}

/** A shuttle on its way up, with a long flame. Flies right. */
export function drawShuttle(c: Ctx, _w: number, h: number, u: number): void {
  const y = h / u / 2;
  for (let i = 0; i < 7; i++) glow(c, (5.4 - i * 0.75) * u, y * u, (1.25 - i * 0.1) * u, i < 2 ? '255,226,170' : SUN, 0.75 - i * 0.09);
  c.scale(u, u);
  c.fillStyle = gradient(c, 0.4, 0, 5.8, 0, [[0, 'rgba(255,120,60,0)'], [0.7, 'rgba(255,170,80,.7)'], [1, '#fff0c8']]);
  c.beginPath(); c.moveTo(5.8, y - 0.36); c.quadraticCurveTo(3, y - 0.3, 0.3, y); c.quadraticCurveTo(3, y + 0.3, 5.8, y + 0.36); c.fill();
  c.fillStyle = gradient(c, 0, y - 0.8, 0, y + 0.8, [[0, '#f0d6c0'], [0.5, '#a88a9c'], [1, '#3c2c48']]);
  c.beginPath(); c.moveTo(5.7, y - 0.5); c.lineTo(9, y - 0.5); c.quadraticCurveTo(10.7, y - 0.4, 11.3, y + 0.1); c.quadraticCurveTo(10.4, y + 0.55, 9, y + 0.55); c.lineTo(5.7, y + 0.55); c.fill();
  c.fillStyle = '#6a5068';
  c.beginPath(); c.moveTo(5.7, y - 0.45); c.lineTo(5.3, y - 1.7); c.lineTo(6.2, y - 1.7); c.lineTo(7.4, y - 0.45); c.fill();
  c.beginPath(); c.moveTo(5.6, y + 0.3); c.lineTo(5, y + 1.5); c.lineTo(6, y + 1.5); c.lineTo(8.6, y + 0.4); c.fill();
  c.fillStyle = '#ffd98a'; for (const x of [9.6, 9.95]) c.fillRect(x, y - 0.26, 0.24, 0.18);
  line(c, 0.07, '#ff8a3c', 5.8, y + 0.12, 10.8, y + 0.18);
}

/** Flies across like the drones of the roofs. For the atlas of lights. */
export function drawSatellite(c: Ctx, u: number): void {
  c.scale(u, u);
  panel(c, 0.1, 0.32, 0.72, 0.4);
  panel(c, 1.38, 0.32, 0.72, 0.4);
  c.fillStyle = '#d9b48c'; c.fillRect(0.88, 0.24, 0.44, 0.56);
  line(c, 0.04, '#ffd98a', 1.1, 0.24, 1.1, 0.06);
  c.fillStyle = '#ff8a5c'; c.beginPath(); c.arc(1.1, 0.88, 0.07, 0, TAU); c.fill();
}
