import { Rng } from '../../core/rng';
import { NEON } from '../palette';
import { TAU, type Ctx } from './paint';

/** The logo in its own units, room for the glow and for the sparks included. */
export const LOGO = { width: 402, height: 262 } as const;
type P = readonly [number, number];
type Letter = (c: Ctx) => void;
type Tones = readonly [top: string, bottom: string, heart: string];

/** Letters in a box 1 high, the origin in the middle. */
const V: Letter = (c) => { c.moveTo(-0.36, -0.5); c.lineTo(0, 0.5); c.lineTo(0.36, -0.5); };
const O: Letter = (c) => { c.moveTo(0.42, 0); c.ellipse(0, 0, 0.42, 0.5, 0, 0, TAU); };
const T: Letter = (c) => { c.moveTo(-0.37, -0.5); c.lineTo(0.37, -0.5); c.moveTo(0, -0.5); c.lineTo(0, 0.5); };
const H: Letter = (c) => { c.moveTo(-0.32, -0.5); c.lineTo(-0.32, 0.5); c.moveTo(0.32, -0.5); c.lineTo(0.32, 0.5); c.moveTo(-0.32, 0); c.lineTo(0.32, 0); };
const PP: Letter = (c) => { c.moveTo(-0.28, 0.5); c.lineTo(-0.28, -0.5); c.lineTo(0.06, -0.5); c.arc(0.06, -0.22, 0.28, -Math.PI / 2, Math.PI / 2); c.lineTo(-0.28, 0.06); };
/** Lightning that reads as an L. */
export const BOLT: readonly P[] = [[-0.02, -0.72], [0.32, -0.72], [0.1, -0.17], [0.3, -0.17], [0, 0.36], [0.46, 0.36], [0.38, 0.61], [-0.42, 0.61], [-0.09, 0], [-0.31, 0]];
const DARK = '#050818';
/** Where the bolt stands in the logo, its height, and how the whole logo is turned. */
const HANG = { x: 188, y: 133, turn: -0.1, size: 108, boltX: 58, boltY: 8 } as const;

export function outline(c: Ctx, points: readonly P[]): void {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** Shadows ignore the scale of the canvas, so it is given in `px`: pixels per unit. */
function letter(c: Ctx, px: number, x: number, y: number, h: number, wide: number, [top, bottom, heart]: Tones, path: Letter): void {
  c.save();
  c.translate(x, y);
  c.scale(h, h);
  c.lineCap = c.lineJoin = 'round';
  const go = (): void => { c.beginPath(); path(c); c.stroke(); };
  if (wide > 0.15) {
    c.strokeStyle = DARK;
    c.lineWidth = wide * 1.55;
    c.save(); c.translate(0, 0.05); go(); c.restore();
    go();
  }
  c.strokeStyle = c.shadowColor = bottom;
  c.lineWidth = wide;
  c.globalAlpha = 0.8;
  for (const blur of [0.5, 0.18]) { c.shadowBlur = h * blur * px; go(); }
  c.shadowBlur = 0;
  c.globalAlpha = 1;
  const g = c.createLinearGradient(0, -0.5, 0, 0.5);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.strokeStyle = g;
  go();
  c.strokeStyle = heart;
  c.lineWidth = wide * 0.2;
  c.globalAlpha = 0.9;
  go();
  c.restore();
}

export function drawBolt(c: Ctx, px: number, x: number, y: number, h: number): void {
  c.save();
  c.translate(x, y);
  c.scale(h, h);
  c.lineJoin = 'round';
  outline(c, BOLT);
  c.strokeStyle = DARK;
  c.lineWidth = 0.15;
  c.stroke();
  c.shadowColor = c.fillStyle = NEON.lime;
  c.shadowBlur = 0.55 * h * px;
  c.fill();
  c.shadowBlur = 0;
  const g = c.createLinearGradient(0, -0.7, 0, 0.6);
  g.addColorStop(0, '#fbffe0'); g.addColorStop(0.45, '#d2ff4a'); g.addColorStop(1, '#9be800');
  c.fillStyle = c.strokeStyle = g;
  c.lineWidth = 0.035;
  c.fill();
  c.stroke();
  c.restore();
}

/** HOP small, VOLT big, lightning in place of the L. `px`: pixels per unit of the logo. */
export function drawLogo(c: Ctx, px: number): void {
  c.save();
  c.scale(px, px);
  c.translate(HANG.x, HANG.y);
  c.rotate(HANG.turn);
  const small: Tones = ['#ff8fd8', NEON.magenta, '#ffffff'], big: Tones = ['#7ffbf4', '#10b4ff', '#ffffff'], h = HANG.size;
  for (const [x, path] of [[-132, H], [-84, O], [-36, PP]] as const) letter(c, px, x, -80, 44, 0.135, small, path);
  letter(c, px, -124, 12, h, 0.21, big, V);
  letter(c, px, -27, 12, h, 0.21, big, O);
  drawBolt(c, px, HANG.boltX, HANG.boltY, h);
  letter(c, px, 138, 12, h, 0.21, big, T);
  c.restore();
}

/** A forked discharge from `a` to `b`: thick at the root, thin at the tip. */
export function fork(c: Ctx, px: number, rng: Rng, a: P, b: P, wide: number, color: string, rough = 0.24, twigs = 2): void {
  let line: P[] = [a, b];
  for (let n = 0; n < 4; n++) {
    const finer: P[] = [];
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, y0] = line[i]!, [x1, y1] = line[i + 1]!, k = (rng.float() - 0.5) * rough * 2;
      finer.push([x0, y0], [(x0 + x1) / 2 - (y1 - y0) * k, (y0 + y1) / 2 + (x1 - x0) * k]);
    }
    finer.push(b);
    line = finer;
  }
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.shadowColor = color;
  for (const [k, tone, blur, alpha] of [[2.6, color, 9, 0.35], [1, color, 5, 1], [0.45, '#ffffff', 0, 1]] as const) {
    c.strokeStyle = tone; c.shadowBlur = blur * px; c.globalAlpha = alpha;
    for (let i = 0; i < line.length - 1; i++) {
      c.lineWidth = wide * k * (1 - (0.6 * i) / line.length);
      c.beginPath(); c.moveTo(...line[i]!); c.lineTo(...line[i + 1]!); c.stroke();
    }
  }
  c.restore();
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), way = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let t = 0; t < twigs; t++) {
    const from = line[3 + rng.int(9)]!, turn = way + (rng.int(2) ? 1 : -1) * (0.5 + rng.float() * 0.6), far = long * (0.25 + rng.float() * 0.25);
    fork(c, px, rng, from, [from[0] + Math.cos(turn) * far, from[1] + Math.sin(turn) * far], wide * 0.55, color, 0.26, 0);
  }
}

const inBolt = (u: number, v: number): P => [HANG.boltX + u * HANG.size, HANG.boltY + v * HANG.size];
/** Pictures of the current over the bolt, as big as this box of the logo. */
export const CHARGE = { x: 160, y: 6, width: 176, height: 232 } as const;
/** How many pictures of creeping current and of sudden discharges there are. */
export const CREEPS = 3, STRIKES = 4;
function overBolt(c: Ctx, px: number, draw: () => void): void {
  c.save();
  c.scale(px, px);
  c.translate(HANG.x - CHARGE.x, HANG.y - CHARGE.y);
  c.rotate(HANG.turn);
  draw();
  c.restore();
}
/** Current creeping round the edge and a white-hot thread inside. Every `n` has another path. */
export function drawCreep(c: Ctx, px: number, n: number): void {
  const rng = new Rng(40 + n), at = inBolt;
  overBolt(c, px, () => {
    c.save();
    outline(c, BOLT.map(([u, v]) => at(u, v)));
    c.clip();
    for (const [a, b] of [[at(0.17, -0.74), at(-0.08, -0.1)], [at(-0.08, -0.1), at(0.08, -0.06)], [at(0.08, -0.06), at(-0.22, 0.48)], [at(-0.22, 0.48), at(0.42, 0.5)]] as const) fork(c, px, rng, a, b, 3.4, '#f4ffc0', 0.16, 1);
    c.restore();
    for (const [a, b] of [[at(-0.06, -0.74), at(-0.36, 0.02)], [at(0.36, -0.7), at(0.16, -0.2)], [at(0.34, -0.14), at(0.05, 0.34)], [at(-0.14, 0.04), at(-0.47, 0.6)], [at(0.5, 0.36), at(0.4, 0.65)]] as const) fork(c, px, rng, a, b, 2.2, NEON.lime, 0.16, 1);
    for (let i = 0; i < 12; i++) {
      const turn = rng.float() * TAU, far = 0.62 + rng.float() * 0.4, [x, y] = at(Math.cos(turn) * far * 0.8, Math.sin(turn) * far);
      c.fillStyle = rng.int(3) ? '#e9ff9a' : '#b8fffb';
      c.beginPath(); c.arc(x, y, 0.8 + rng.float() * 1.4, 0, TAU); c.fill();
    }
  });
}
/** Up, to the O, to the T, down. */
export function drawStrike(c: Ctx, px: number, n: number): void {
  const rng = new Rng(70 + n), at = inBolt, { lime, cyan } = NEON;
  overBolt(c, px, () => {
    if (n === 0) { fork(c, px, rng, at(0, -0.72), at(-0.36, -1.1), 3.2, lime); fork(c, px, rng, at(0.3, -0.74), at(0.44, -1.06), 3, lime); }
    if (n === 1) fork(c, px, rng, at(-0.31, -0.02), at(-0.8, -0.3), 3, cyan);
    if (n === 2) fork(c, px, rng, at(0.3, -0.14), at(0.68, 0.06), 3, cyan);
    if (n === 3) { fork(c, px, rng, at(-0.4, 0.62), at(-0.56, 0.96), 3, lime); fork(c, px, rng, at(0.36, 0.62), at(0.5, 0.96), 2.8, lime); }
  });
}
/** Where the lightning leaves the logo to strike the climber, units of the logo. */
export const TIP = { x: 208, y: 210 } as const;
