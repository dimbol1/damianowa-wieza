import type { Rng } from '../../core/rng';
import { glow, gradient, line, TAU, wrapped, type Ctx } from './paint';
import { tube } from './tube';

const PINK = '255,159,206', LILAC = '207,149,255', WARM = '255,196,140';

/** A huge moon, a little blushing from the city. */
export function drawMoon(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const x = w / 2, y = h / 2, r = 3 * u;
  glow(c, x, y, w / 2, PINK, 0.42);
  glow(c, x, y, r * 1.35, '255,225,240', 0.5);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  c.fillStyle = gradient(c, x - r, y - r, x + r * 0.7, y + r, [[0, '#f3dcea'], [0.55, '#d7afd8'], [1, '#7d549e']]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    c.globalAlpha = 0.16 + rng.float() * 0.14;
    c.fillStyle = '#8a62ad';
    c.beginPath();
    c.ellipse(x + (rng.float() * 1.7 - 0.95) * r, y + (rng.float() * 1.6 - 0.8) * r, r * (0.16 + rng.float() * 0.3), r * (0.12 + rng.float() * 0.2), rng.float() * 3, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 16; i++) {
    const cx = x + (rng.float() * 1.8 - 0.9) * r, cy = y + (rng.float() * 1.8 - 0.9) * r, cr = r * (0.03 + rng.float() * 0.07);
    c.globalAlpha = 0.4;
    c.fillStyle = '#9a72b8';
    c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill();
    c.fillStyle = '#fff0f6';
    c.beginPath(); c.arc(cx + cr * 0.28, cy + cr * 0.28, cr * 0.72, 0, TAU); c.fill();
  }
  c.restore();
}

/** The highest towers of the city reach out of the sea of clouds. */
export function drawSpires(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const mid = w / 2;
  for (const [x, wide, tall, tip] of [[-6.6, 1.7, 8, 2], [6, 1.5, 9.2, 2.8], [-4.4, 1.5, 11, 3], [3.6, 1.8, 7.4, 2.2], [-1.6, 1.1, 6.2, 2.6], [1.3, 0.9, 4.6, 1.6]] as const) {
    const px = mid + x * u, top = h - tall * u, half = (wide / 2) * u;
    c.fillStyle = gradient(c, px - half, 0, px + half, 0, [[0, '#2a1758'], [0.6, '#46277f'], [1, '#8a55b4']]);
    c.fillRect(px - half, top, half * 2, tall * u);
    c.beginPath(); c.moveTo(px - half, top + 1); c.lineTo(px - half * 0.35, top - tip * 0.45 * u); c.lineTo(px, top - tip * u); c.lineTo(px + half * 0.35, top - tip * 0.45 * u); c.lineTo(px + half, top + 1); c.fill();
    line(c, 0.045 * u, '#7b4fb0', px, top - tip * u, px, top - (tip + 1.3) * u);
    glow(c, px, top - (tip + 1.3) * u, 0.8 * u, '255,110,150', 0.8);
    c.fillStyle = '#ffd0dc';
    c.beginPath(); c.arc(px, top - (tip + 1.3) * u, 0.07 * u, 0, TAU); c.fill();
    for (let y = 0.4; y < tall; y += 0.42) for (let k = -1; k <= 1; k++) if (rng.float() < 0.5) {
      c.fillStyle = rng.int(3) ? `rgba(${WARM},.75)` : `rgba(${PINK},.7)`;
      c.fillRect(px + k * half * 0.6 - 0.09 * u, top + y * u, 0.2 * u, 0.2 * u);
    }
    c.fillStyle = `rgba(${PINK},.8)`;
    c.fillRect(px - half * 1.08, top - 0.03 * u, half * 2.16, 0.08 * u);
  }
  // Mist around their feet.
  for (let i = 0; i < 34; i++) {
    c.save();
    c.translate(rng.float() * w, h - rng.float() ** 1.6 * 4.6 * u);
    c.scale(1.7, 1);
    glow(c, 0, 0, (1 + rng.float() * 1.5) * u, rng.int(2) ? '196,140,222' : '150,104,206', 0.75);
    c.restore();
  }
}

/** Paper lanterns drifting up. */
export function drawLanterns(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const items = Array.from({ length: 15 }, (_, i) => ({ x: ((i * 0.618 + 0.1) % 1) * w, y: ((i + rng.float() * 0.6) / 15) * h, s: (i % 4 === 0 ? 0.95 : 0.38 + rng.float() * 0.3) * u, tilt: (rng.float() - 0.5) * 0.4, pink: i % 3 === 1 }));
  wrapped(c, h, () => {
    for (const { x, y, s, tilt, pink } of items) {
      const color = pink ? PINK : WARM;
      c.save();
      c.translate(x, y);
      c.rotate(tilt);
      glow(c, 0, 0, s * 2.6, color, 0.5);
      c.fillStyle = gradient(c, 0, -s, 0, s * 0.8, [[0, pink ? '#c9568f' : '#c66a3e'], [0.75, pink ? '#ff9dc6' : '#ffc080'], [1, '#ffe6bd']]);
      c.beginPath(); c.moveTo(-s * 0.42, s * 0.75); c.quadraticCurveTo(-s * 0.85, -s * 0.3, -s * 0.4, -s * 0.85); c.quadraticCurveTo(0, -s * 1.1, s * 0.4, -s * 0.85); c.quadraticCurveTo(s * 0.85, -s * 0.3, s * 0.42, s * 0.75); c.fill();
      c.strokeStyle = 'rgba(120,40,70,.35)';
      c.lineWidth = s * 0.05;
      for (const k of [-0.25, 0.25]) { c.beginPath(); c.moveTo(k * s * 0.7, s * 0.75); c.quadraticCurveTo(k * s * 1.7, -s * 0.3, k * s * 0.6, -s * 0.9); c.stroke(); }
      c.restore();
    }
  });
}

/** Two balloons whose silk is made of light. */
export function drawBalloons(c: Ctx, _w: number, _h: number, u: number): void {
  const balloon = (x: number, y: number, r: number, a: string, b: string) => {
    glow(c, x * u, y * u, r * 1.9 * u, PINK, 0.4);
    c.save();
    c.scale(u, u);
    const shape = () => { c.beginPath(); c.moveTo(x - r * 0.24, y + r * 1.25); c.bezierCurveTo(x - r * 0.5, y + r * 0.8, x - r, y + r * 0.5, x - r, y - r * 0.1); c.arc(x, y - r * 0.1, r, Math.PI, 0); c.bezierCurveTo(x + r, y + r * 0.5, x + r * 0.5, y + r * 0.8, x + r * 0.24, y + r * 1.25); c.closePath(); };
    shape(); c.fillStyle = gradient(c, x - r, y - r, x + r, y + r, [[0, '#d28be0'], [0.5, '#8a4fb8'], [1, '#432170']]); c.fill();
    c.save(); shape(); c.clip();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? a : b; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(x, y, r * (0.95 - i * 0.26), r * 1.4, 0, 0, TAU); c.ellipse(x, y, r * (0.8 - i * 0.26), r * 1.4, 0, 0, TAU, true); c.fill(); }
    c.restore();
    c.strokeStyle = '#3a1c5e'; c.lineWidth = 0.035;
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + k * r * 0.22, y + r * 1.25); c.lineTo(x + k * r * 0.17, y + r * 1.62); c.stroke(); }
    c.fillStyle = '#5a2f4e'; c.fillRect(x - r * 0.2, y + r * 1.6, r * 0.4, r * 0.28);
    c.restore();
    glow(c, x * u, (y + r * 1.35) * u, r * 0.6 * u, '255,190,110', 0.95);
    c.save();
    c.scale(u, u);
    tube(c, u, a, 0.05, (p) => { p.moveTo(x - r, y - r * 0.1); p.arc(x, y - r * 0.1, r, Math.PI, 0); });
    c.restore();
  };
  balloon(3.2, 3, 2.1, '#ffb3d6', '#ffd29a');
  balloon(6.9, 6.1, 0.95, '#ffd29a', '#cf95ff');
}

/** A manta ray of light gliding over the clouds. Flies right. */
export function drawManta(c: Ctx, w: number, h: number, u: number): void {
  glow(c, w * 0.55, h * 0.5, 5 * u, LILAC, 0.4);
  c.scale(u, u);
  const y = h / u / 2;
  const body = (p: Ctx): void => { p.moveTo(10.2, y); p.bezierCurveTo(9.4, y - 0.9, 8.4, y - 1.1, 7.4, y - 2.7); p.bezierCurveTo(6.6, y - 1.6, 5.2, y - 0.9, 3.6, y - 0.1); p.bezierCurveTo(5.2, y + 0.7, 6.4, y + 1.6, 6.6, y + 2.9); p.bezierCurveTo(8.2, y + 1.3, 9.4, y + 0.9, 10.2, y); };
  c.beginPath(); body(c); c.closePath();
  c.fillStyle = gradient(c, 3.6, 0, 10.2, 0, [[0, 'rgba(207,149,255,.15)'], [1, 'rgba(255,159,206,.6)']]);
  c.fill();
  tube(c, u, '#ff9fce', 0.08, body);
  tube(c, u, '#cf95ff', 0.05, (p) => { p.moveTo(3.6, y - 0.1); p.bezierCurveTo(2.2, y - 0.5, 1.4, y + 0.5, 0.4, y - 0.1); });
  for (let i = 0; i < 9; i++) { const k = i / 8, x = 9 - k * 4.4; for (const s of [-1, 1]) { c.fillStyle = `rgba(255,228,190,${0.9 - k * 0.5})`; c.beginPath(); c.arc(x - 0.3, y + s * (0.18 + Math.sin(k * 3.1) * 0.95), 0.06, 0, TAU); c.fill(); } }
}
