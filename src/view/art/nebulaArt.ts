import type { Rng } from '../../core/rng';
import { glow, gradient, TAU, wrapped, type Ctx } from './paint';
import { tube } from './tube';

const PINK = '255,95,216', ORANGE = '255,176,94';

/** A giant with rings. */
export function drawRinged(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const x = w / 2, y = h / 2, r = 2.6 * u, tilt = -0.36;
  glow(c, x, y, h * 0.6, PINK, 0.4);
  const rings = (from: number, to: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    for (let i = 0; i < 15; i++) {
      if (i === 6) continue;
      const k = i / 14;
      c.strokeStyle = `rgba(${i % 3 === 0 ? '255,226,196' : i % 3 === 1 ? ORANGE : PINK},${0.75 - 0.35 * k})`;
      c.lineWidth = 0.12 * u;
      c.beginPath(); c.ellipse(0, 0, r * (1.32 + k * 0.72), r * (0.3 + k * 0.17), 0, from, to); c.stroke();
    }
    c.restore();
  };
  rings(Math.PI, TAU);
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.translate(x, y);
  c.rotate(tilt);
  for (let i = 0; i < 22; i++) {
    c.fillStyle = ['#ffb98a', '#e07aa8', '#a24bb8', '#ff9a72', '#c65cc0'][rng.int(5)]!;
    c.globalAlpha = 0.85;
    const at = -r + (i / 22) * 2 * r;
    c.beginPath(); c.ellipse(0, at + r * 0.05, r * 1.1, r * (0.05 + rng.float() * 0.05), 0, 0, TAU); c.fill();
    c.fillRect(-r * 1.1, at, r * 2.2, r * 0.07);
  }
  c.globalAlpha = 1;
  c.fillStyle = '#ffd6a8'; c.beginPath(); c.ellipse(-r * 0.3, r * 0.32, r * 0.26, r * 0.12, 0, 0, TAU); c.fill();
  c.rotate(-tilt);
  const shade = c.createRadialGradient(-r * 0.5, -r * 0.5, r * 0.3, -r * 0.2, -r * 0.2, r * 1.5);
  shade.addColorStop(0, 'rgba(30,6,50,0)'); shade.addColorStop(0.6, 'rgba(30,6,50,.5)'); shade.addColorStop(1, 'rgba(20,4,36,.95)');
  c.fillStyle = shade; c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
  rings(0, Math.PI);
}

/** Asteroids overgrown with shining crystals. Repeats upwards. */
export function drawAsteroids(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const items = Array.from({ length: 12 }, (_, i) => ({ x: ((i * 0.618 + 0.09) % 1) * w, y: ((i + rng.float() * 0.6) / 12) * h, r: (i % 4 === 0 ? 1.35 : 0.35 + rng.float() * 0.55) * u, turn: rng.float() * TAU, bumps: Array.from({ length: 10 }, () => 0.78 + rng.float() * 0.34), warm: i % 3 === 0 }));
  wrapped(c, h, () => {
    for (const { x, y, r, turn, bumps, warm } of items) {
      c.save();
      c.translate(x, y);
      glow(c, 0, 0, r * 2.1, warm ? ORANGE : PINK, 0.34);
      c.rotate(turn);
      for (const [a, l] of [[0.2, 1.75], [0.55, 1.5], [-0.12, 1.45], [3.3, 1.55], [3.65, 1.35]] as const) {
        c.fillStyle = gradient(c, 0, 0, Math.cos(a) * r * l, Math.sin(a) * r * l, [[0.4, warm ? '#c0603a' : '#9a2f90'], [1, warm ? '#ffe0b0' : '#ffc4f2']]);
        c.beginPath(); c.moveTo(Math.cos(a - 0.17) * r * 0.8, Math.sin(a - 0.17) * r * 0.8); c.lineTo(Math.cos(a) * r * l, Math.sin(a) * r * l); c.lineTo(Math.cos(a + 0.17) * r * 0.8, Math.sin(a + 0.17) * r * 0.8); c.fill();
      }
      c.fillStyle = gradient(c, -r, -r, r, r, [[0, '#7c4a8c'], [0.5, '#3c1d52'], [1, '#1c0a2c']]);
      c.beginPath(); bumps.forEach((b, i) => { const a = (i / 10) * TAU; c.lineTo(Math.cos(a) * r * b, Math.sin(a) * r * b); }); c.fill();
      c.fillStyle = 'rgba(16,4,28,.5)'; for (const [a, d, s] of [[1.2, 0.4, 0.2], [2.4, 0.55, 0.14], [5, 0.45, 0.17]] as const) { c.beginPath(); c.arc(Math.cos(a) * r * d, Math.sin(a) * r * d, r * s, 0, TAU); c.fill(); }
      c.restore();
    }
  });
}

/** A jellyfish as big as a house. Drifts right. */
export function drawJelly(c: Ctx, w: number, _h: number, u: number): void {
  glow(c, w / 2, 3.4 * u, 4.3 * u, PINK, 0.42);
  c.scale(u, u);
  const x = w / u / 2;
  const bell = (p: Ctx): void => { p.moveTo(x - 2.7, 3.7); p.bezierCurveTo(x - 2.9, 0.4, x + 2.9, 0.4, x + 2.7, 3.7); for (let i = 0; i < 6; i++) { const a = x + 2.7 - i * 0.9; p.quadraticCurveTo(a - 0.45, 4.35, a - 0.9, 3.7); } };
  c.beginPath(); bell(c); c.fillStyle = gradient(c, 0, 1, 0, 4, [[0, 'rgba(255,176,94,.55)'], [1, 'rgba(255,95,216,.22)']]); c.fill();
  for (let i = 0; i < 7; i++) {
    const a = x - 2.25 + i * 0.75, long = 7.2 + 2.2 * Math.sin(i * 2.3);
    tube(c, u, i % 2 ? '#ffb05e' : '#ff5fd8', 0.045, (p) => { p.moveTo(a, 3.9); for (let y = 4.2; y < long; y += 0.3) p.lineTo(a + Math.sin(y * 1.7 + i) * 0.28 * ((y - 3.8) / 3), y); });
  }
  tube(c, u, '#ff7ae0', 0.085, bell);
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,240,214,.85)'; c.beginPath(); c.arc(x - 1.7 + (i % 5) * 0.85, 2 + (i % 2) * 0.7 + Math.floor(i / 5) * 0.5, 0.075, 0, TAU); c.fill(); }
}

/** The comet: a white heart and a tail longer than the screen. Flies right. */
export function drawComet(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const x = w - 2.4 * u, y = h / 2;
  // The tail is many thin veils, one inside the other, so it has no edge anywhere.
  const veils = 14;
  for (const [color, spread, alpha] of [[PINK, 2.7, 0.05], [ORANGE, 1.7, 0.035], ['255,236,214', 0.7, 0.045]] as const) {
    c.fillStyle = gradient(c, 0, 0, x, 0, [[0, `rgba(${color},0)`], [0.35, `rgba(${color},${alpha * 0.25})`], [0.8, `rgba(${color},${alpha * 0.8})`], [1, `rgba(${color},${alpha})`]]);
    for (let n = 1; n <= veils; n++) {
      const k = n / veils, s = spread * k * u, head = 0.5 * k * u;
      c.beginPath(); c.moveTo(x, y - head); c.quadraticCurveTo(w * 0.55, y - s * 0.5 - head * 0.5, 0, y - s); c.lineTo(0, y + s * 0.8); c.quadraticCurveTo(w * 0.55, y + s * 0.45 + head * 0.5, x, y + head); c.fill();
    }
  }
  for (let i = 0; i < 46; i++) {
    const k = rng.float() ** 0.7, s = (0.03 + rng.float() * 0.07) * u, dy = (rng.float() - 0.5) * 4 * (1 - k) * u;
    c.fillStyle = `rgba(255,232,206,${0.25 + 0.6 * k})`; c.beginPath(); c.arc(k * x, y + dy, s, 0, TAU); c.fill();
  }
  glow(c, x, y, 2.4 * u, PINK, 0.8);
  glow(c, x, y, 1.3 * u, '255,236,214', 1);
  c.fillStyle = '#fff6ea'; c.beginPath(); c.arc(x, y, 0.42 * u, 0, TAU); c.fill();
}
