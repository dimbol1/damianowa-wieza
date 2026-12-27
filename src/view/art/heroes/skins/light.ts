import type { ShowFx } from '../../shows';
import { oval, scaleOf, TAU, type Ctx, type Piece } from '../kit';

/** Pictures of light for the dearest skins. White, coloured while they are shown, and baked small: they are soft anyway. */
const fan = (c: Ctx, r: number, count: number, wide: number, alpha: number, from: number): void => {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, a] of [[0, alpha], [0.45, alpha * 0.75], [1, 0]] as const) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g;
  for (let i = 0; i < count; i++) { const a = from + (i / count) * TAU, w = wide * (i % 2 ? 0.55 : 1); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); c.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); c.fill(); }
};
export const RAYS: Piece = { name: 'show-rays', width: 2.2, height: 2.2, draw: (c) => { for (let i = 1; i <= 7; i++) fan(c, 1.08, 12, 0.14 * (i / 7), 0.16, 0); } };
export const RING: Piece = { name: 'show-ring', width: 1.6, height: 1.6, draw: (c) => { c.strokeStyle = c.shadowColor = '#ffffff'; c.shadowBlur = 0.12 * scaleOf(c); for (const [w, a] of [[0.12, 0.35], [0.045, 1]] as const) { c.globalAlpha = a; c.lineWidth = w; c.beginPath(); c.arc(0, 0, 0.66, 0, TAU); c.stroke(); } } };
/** A cone of a searchlight, narrow below. */
export const BEAM: Piece = { name: 'show-beam', width: 0.9, height: 2, draw: (c) => {
  // Many thin layers make a soft edge.
  for (let i = 1; i <= 14; i++) { const half = 0.43 * (i / 14), a = 0.085; const g = c.createLinearGradient(0, 1, 0, -1); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.65})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.05 * (i / 14), 1); c.lineTo(0.05 * (i / 14), 1); c.lineTo(half, -1); c.lineTo(-half, -1); c.fill(); }
} };
/** Two arms of stars around a bright heart. */
export const GALAXY: Piece = { name: 'show-galaxy', width: 2.6, height: 2.6, draw: (c) => {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.25); for (const [at, a] of [[0, 0.6], [0.18, 0.28], [0.6, 0.08], [1, 0]] as const) g.addColorStop(at, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(-1.3, -1.3, 2.6, 2.6);
  for (let i = 0; i < 420; i++) {
    const k = ((i * 0.618034) % 1) ** 0.8, off = (((i * 0.7548777) % 1) - 0.5) * (0.24 + 0.3 * k), a = k * 4.6 + (i % 2) * Math.PI, r = 0.1 + k * 1.05;
    c.globalAlpha = 0.95 * (1 - k * 0.65); oval(c, '#ffffff', Math.cos(a) * r - Math.sin(a) * off, Math.sin(a) * r + Math.cos(a) * off, i % 9 ? 0.011 + (i % 4) * 0.005 : 0.034);
  }
  // The mist of the arms: soft spots over each other, thinner to the ends.
  c.globalAlpha = 1;
  for (let i = 0; i < 110; i++) { const k = (i >> 1) / 55, a = k * 4.6 + (i % 2) * Math.PI, d = 0.1 + k * 0.98, x = Math.cos(a) * d, y = Math.sin(a) * d, r = 0.1 + 0.13 * k, m = c.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, `rgba(255,255,255,${0.3 * (1 - k * 0.8)})`); m.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = m; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
} };
/** Stars that flash one after another on the body. x, y, size. */
export const twinkles = (colours: readonly number[], places: readonly (readonly [number, number, number])[]): ShowFx[] => places.map(([x, y, s], i) => ({ frame: 'star', x, y, width: s, height: s, move: 'twinkle', colours, speed: 0.055 + (i % 3) * 0.009, alpha: 1, phase: i * 1.7, front: true }));
export const rays = (colours: readonly number[], size: number, alpha: number, speed: number, y = -0.1, phase = 0): ShowFx => ({ frame: 'show-rays', x: 0, y, width: size, height: size, move: 'turn', colours, speed, alpha: alpha * 0.82, phase });
export const heart = (x: number, y: number, size: number, colours: readonly number[], alpha = 0.7, speed = 0.09): ShowFx => ({ frame: 'glow', x, y, width: size, height: size, move: 'pulse', colours, speed, alpha, front: true });
