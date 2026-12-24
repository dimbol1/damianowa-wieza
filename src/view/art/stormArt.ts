import type { Rng } from '../../core/rng';
import { glow, gradient, line, TAU, wrapped, type Ctx } from './paint';
import { tube } from './tube';

const AMBER = '255,192,46', FIRE = '255,106,61';

/** Broken masts, chains and coils that catch the lightning. Repeats upwards. */
export function drawRods(c: Ctx, w: number, h: number, u: number): void {
  const mid = w / 2;
  wrapped(c, h, () => {
    for (const side of [-1, 1]) {
      const off = side < 0 ? 0 : 11, x = mid + side * 4.7 * u;
      const y0 = (3 + off) * u, y1 = (13 + off) * u;
      for (const d of [-0.4, 0.4]) line(c, 0.11 * u, '#1a1026', x + d * u, y1, x + d * 0.45 * u, y0);
      for (let i = 0; i < 9; i++) { const k = i / 9, a = (0.4 - 0.22 * (1 - k)) * u, y = y0 + (y1 - y0) * k; line(c, 0.05 * u, 'rgba(150,104,150,.75)', x - a, y, x + a, y + 1.05 * u, x + a, y); }
      // The coil on the top.
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#3a2344' : '#6d4a5e'; c.beginPath(); c.ellipse(x, y0 - (0.2 + i * 0.28) * u, (0.62 - i * 0.07) * u, 0.13 * u, 0, 0, TAU); c.fill(); }
      glow(c, x, y0 - 1.6 * u, 1.9 * u, AMBER, 0.75);
      c.fillStyle = '#ffe2a0';
      c.beginPath(); c.arc(x, y0 - 1.6 * u, 0.32 * u, 0, TAU); c.fill();
      // A chain hanging across the way.
      c.strokeStyle = '#2a1836';
      c.lineWidth = 0.1 * u;
      c.setLineDash([0.26 * u, 0.12 * u]);
      c.beginPath(); c.moveTo(x, y0 + 1.2 * u); c.quadraticCurveTo(mid - side * u, y0 + 6.5 * u, x - side * 9.4 * u, y0 + 3 * u); c.stroke();
      c.setLineDash([]);
    }
  });
}

/** Rocks torn off the ground, still glowing inside. Repeats upwards. */
export function drawRocks(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const rocks = Array.from({ length: 11 }, (_, i) => {
    const r = (i % 3 === 0 ? 1.25 : 0.4 + rng.float() * 0.5) * u, points = Array.from({ length: 9 }, (_v, n) => { const a = (n / 9) * TAU, l = r * (0.72 + rng.float() * 0.42); return [Math.cos(a) * l * 1.25, Math.sin(a) * l] as const; });
    return { x: ((i * 0.618 + 0.05) % 1) * w, y: ((i + rng.float() * 0.5) / 11) * h, r, points };
  });
  wrapped(c, h, () => {
    for (const { x, y, r, points } of rocks) {
      glow(c, x, y + r * 0.4, r * 2, FIRE, 0.32);
      c.fillStyle = gradient(c, x, y - r, x, y + r, [[0, '#5d4468'], [0.5, '#2d1c3c'], [1, '#1a0f22']]);
      c.beginPath();
      points.forEach(([px, py], i) => (i ? c.lineTo(x + px, y + py) : c.moveTo(x + px, y + py)));
      c.closePath();
      c.fill();
      const [a, b, d] = [points[1]!, points[4]!, points[6]!];
      c.save(); c.shadowColor = `rgb(${FIRE})`; c.shadowBlur = 0.25 * u;
      line(c, 0.055 * u, '#ffb04a', x + a[0] * 0.8, y + a[1] * 0.8, x + a[0] * 0.2, y + 0.1 * r, x + b[0] * 0.75, y + b[1] * 0.75);
      line(c, 0.04 * u, '#ff7a3d', x + a[0] * 0.2, y + 0.1 * r, x + d[0] * 0.7, y + d[1] * 0.7);
      c.restore();
    }
  });
}

/** A galleon that lost its sea long ago. Sails right. */
export function drawGalleon(c: Ctx, w: number, h: number, u: number): void {
  glow(c, w * 0.45, h * 0.62, 6 * u, AMBER, 0.3);
  c.scale(u, u);
  const dark = '#22132f', sail = gradient(c, 0, 0.6, 0, 6, [[0, '#a5789a'], [1, '#4d2e58']]);
  for (const [x, top] of [[3.2, 1.4], [6.4, 0.4], [9.4, 1.6]] as const) {
    line(c, 0.13, dark, x, 7, x, top);
    for (const [y, half] of [[top + 0.5, 0.95], [top + 2.1, 1.4], [top + 3.9, 1.65]] as const) {
      if (y > 5.6) continue;
      c.fillStyle = sail;
      c.beginPath(); c.moveTo(x - half, y); c.lineTo(x + half * 0.9, y); c.quadraticCurveTo(x + half * 1.45, y + 0.75, x + half * 0.95, y + 1.4); c.lineTo(x + half * 0.4, y + 1.22); c.lineTo(x, y + 1.5); c.lineTo(x - half * 0.55, y + 1.2); c.lineTo(x - half * 0.95, y + 1.42); c.quadraticCurveTo(x - half * 0.6, y + 0.7, x - half, y); c.fill();
      line(c, 0.06, 'rgba(255,192,90,.8)', x - half, y, x + half * 0.9, y);
    }
  }
  c.fillStyle = gradient(c, 0, 6, 0, 8.9, [[0, '#6b4050'], [0.4, '#38203c'], [1, '#160b20']]);
  c.beginPath(); c.moveTo(0.5, 5.5); c.lineTo(2.2, 5.6); c.lineTo(2.4, 6.6); c.lineTo(10.4, 6.7); c.lineTo(11.4, 6.2); c.lineTo(13.6, 5.1); c.quadraticCurveTo(11.8, 7.8, 10, 8.9); c.lineTo(3, 8.9); c.quadraticCurveTo(0.8, 8.2, 0.5, 5.5); c.fill();
  line(c, 0.07, '#ffc02e', 0.8, 6.2, 2.3, 6.9, 10.4, 7.05, 12.4, 6.1);
  for (let x = 1.1; x < 10.4; x += 0.85) { c.fillStyle = '#ffce6b'; c.fillRect(x, x < 2.2 ? 6.6 : 7.5, 0.3, 0.32); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x, y] of [[0.7, 5.1], [13.5, 4.9], [6.4, 0.3]] as const) { glow(c, x * u, y * u, 1.1 * u, AMBER, 0.9); c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(x * u, y * u, 0.12 * u, 0, TAU); c.fill(); }
}

/** A serpent made of lightning. Swims right. */
export function drawSerpent(c: Ctx, w: number, h: number, u: number): void {
  const y = h / u / 2;
  for (let x = 2; x < w / u - 1; x += 2) glow(c, x * u, (y + Math.sin(x * 0.95) * 1.5) * u, 2.4 * u, AMBER, 0.3);
  c.scale(u, u);
  const wave = (x: number): number => y + Math.sin(x * 0.95) * 1.5;
  for (const [color, width, off] of [['#ffc02e', 0.13, 0], ['#ff6a3d', 0.06, 0.42], ['#ff6a3d', 0.06, -0.42]] as const)
    tube(c, u, color, width, (p) => { p.moveTo(0.4, wave(0.4)); for (let x = 0.8, i = 0; x < 14.4; x += 0.4, i++) p.lineTo(x, wave(x) + off * Math.min(1, x / 5) + (i % 2 ? 0.1 : -0.1)); });
  for (let x = 2.4; x < 14; x += 0.8) tube(c, u, '#ffd98a', 0.035, (p) => { p.moveTo(x, wave(x) - 0.42); p.lineTo(x - 0.35, wave(x) - 0.95 - 0.25 * Math.sin(x)); });
  const hy = wave(14.4);
  tube(c, u, '#ffc02e', 0.1, (p) => { p.moveTo(14.2, hy - 0.45); p.lineTo(15.6, hy - 0.5); p.lineTo(16.6, hy); p.lineTo(15.2, hy + 0.25); p.lineTo(16.1, hy + 0.55); p.lineTo(14.4, hy + 0.45); p.moveTo(14.6, hy - 0.5); p.lineTo(13.6, hy - 1.3); });
  c.fillStyle = '#fff2d0'; c.beginPath(); c.arc(15.3, hy - 0.18, 0.12, 0, TAU); c.fill();
}
