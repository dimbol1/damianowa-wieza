import type { Rng } from '../../core/rng';
import { NEON } from '../palette';
import { glow, gradient, TAU, type Ctx } from './paint';
import { tube } from './tube';

type P = readonly [number, number];
/** A place on the tower: along the wall and up the zone, both 0 to 1. */
type Wall = (u: number, v: number) => P;

/**
 * Where everything stands on the start screen, in units: 402 of them are as wide as the phone it was designed on. The buttons
 * use the same units through `--k` in `style.css`, so the picture and the page always fit together.
 */
export interface Stage {
  width: number; height: number;
  /** Middle of the row of small buttons at the top. */
  head: number;
  /** Left edge of the middle part, 402 wide. */
  left: number;
  /** Upper left corner of the logo. */
  logo: P;
  moon: { x: number; y: number; r: number };
  /** Lower edge of what matters: behind the buttons it gets dark. */
  floor: number;
  /** The jumps go round these: left end, landing edge, width, zone of the colours. */
  steps: readonly { x: number; y: number; wide: number; zone: number }[];
  /** Middle of the big button. */
  play: P;
}
export const DESIGN = 402;
/** Pixels of the page in one unit. */
export const unitOf = (width: number, height: number): number => Math.min(width / DESIGN, height / 690, 1.5);

/** `safeTop`, `safeBottom`: the notch and the bar of gestures. All in units. */
export function stageOf(width: number, height: number, safeTop: number, safeBottom: number): Stage {
  const left = (width - DESIGN) / 2, base = height - safeBottom - 22, floor = base - 244, spare = Math.max(0, floor - safeTop - 454);
  // The box of the logo has room for sparks above the letters: they may fly behind the buttons at the top.
  const top = safeTop + 26 + spare * 0.12, letters = top + 212, rise = Math.min(150, Math.max(60, floor - letters - 108));
  const at = (x: number, up: number, wide: number, zone: number) => ({ x: left + x, y: floor - rise * up, wide, zone });
  return {
    width, height, left, head: safeTop + 27, logo: [left, top], floor, play: [width / 2, base - 126],
    moon: { x: left + 128, y: (letters + floor) / 2 + 6, r: Math.min(120, (floor - letters) / 2 + 12) },
    steps: [at(22, 0, 116, 0), at(166, 0.3, 92, 0), at(270, 0.66, 78, 1), at(172, 1, 74, 2), at(34, 0.62, 80, 1)],
  };
}

const { cyan: CYAN, lime: LIME, blue: BLUE, magenta: MAGENTA } = NEON;
/** Bright line, and the wall from the top to the bottom, in the order of ZONES. Only for this screen: the zones keep their own colours. */
const WALLS = [[MAGENTA, '#7a0f62', '#2a0838'], [BLUE, '#0f3f9a', '#0a1c58'], [CYAN, '#0c7f95', '#08405e'], [LIME, '#3c5a1c', '#122a30'], ['#2cffb0', '#0c7a68', '#083a48'],
  ['#8f8cff', '#3a36a0', '#161448'], ['#ff5fd8', '#6a1f8a', '#250a44'], ['#e6ff8a', '#5a3a9a', '#1c0f40'], ['#c6ff3d', '#5a1f6a', '#1a0c34'], ['#fff3c4', '#6a56b0', '#1c1440']] as const;

function shape(c: Ctx, points: readonly P[]): void {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** What a discovered zone shows on the tower. */
function motif(c: Ctx, zone: number, at: Wall, rng: Rng): void {
  const color = WALLS[zone]![0];
  const line = (...points: P[]): void => { c.beginPath(); points.forEach((p, i) => (i ? c.lineTo(...at(...p)) : c.moveTo(...at(...p)))); c.stroke(); };
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 4;
  c.globalAlpha = 0.8;
  if (zone === 0) for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) {
    if (rng.float() < 0.35) continue;
    const u = 0.07 + k * 0.13, v = 0.1 + r * 0.22;
    c.globalAlpha = 0.3 + rng.float() * 0.45;
    c.fillStyle = rng.float() < 0.6 ? '#ff6fd0' : '#7fd8ff';
    shape(c, [at(u, v), at(u + 0.07, v), at(u + 0.07, v + 0.12), at(u, v + 0.12)]);
    c.fill();
  }
  if (zone === 1) line([0.03, 0.05], ...[0.35, 0.6, 0.42, 0.8, 0.5, 0.68, 0.38, 0.55].flatMap((h, k): P[] => [[0.03 + k * 0.118, h], [0.03 + (k + 1) * 0.118, h]]));
  if (zone === 2) for (const [u, v, w] of [[0.12, 0.2, 0.34], [0.5, 0.52, 0.4], [0.2, 0.72, 0.25]] as const)
    line(...Array.from({ length: 21 }, (_, k): P => [u + (w * k) / 20, v + 0.14 * Math.abs(Math.sin((k / 20) * Math.PI * 3))]), [u, v]);
  if (zone === 3) for (const u of [0.2, 0.68]) line([u + 0.06, 0.95], [u - 0.03, 0.5], [u + 0.06, 0.52], [u - 0.02, 0.08]);
  if (zone === 4) for (let k = 0; k < 26; k++) {
    const u = 0.04 + k * 0.036, v = 0.2 + 0.14 * Math.sin(k * 0.5);
    c.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(k * 0.8));
    c.strokeStyle = k % 9 > 5 ? BLUE : color;
    line([u, v], [u, v + 0.55]);
  }
  if (zone === 5) {
    const [x, y] = at(0.5, 0.5), r = Math.abs(at(0.5, 0)[1] - y) * 0.42;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 2.1, r * 0.55, -0.35, 0, TAU); c.stroke();
  }
  if (zone === 6) for (let k = 0; k < 26; k++) {
    const a = k * 0.62, d = 0.02 + k * 0.016, [x, y] = at(0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d);
    c.globalAlpha = 1 - k * 0.025; c.beginPath(); c.arc(x, y, 2.6 - k * 0.05, 0, TAU); c.fill();
  }
  if (zone === 7) for (const from of [0.2, 0.8]) { c.lineWidth = 2.6; line(...Array.from({ length: 9 }, (_, k): P => [k / 8, k % 2 ? 1 - from : from])); }
  if (zone === 8) for (let k = 0; k < 5; k++) { c.lineWidth = 3; const u = 0.12 + (k % 3) * 0.14; line([u, 0.15 + k * 0.17], [u + 0.45, 0.15 + k * 0.17]); }
  if (zone === 9) { c.lineWidth = 2.6; line(...Array.from({ length: 33 }, (_, k): P => { const a = (k / 32) * TAU, d = 1 + Math.sin(a) ** 2; return [0.5 + (0.38 * Math.cos(a)) / d, 0.5 + (0.75 * Math.sin(a) * Math.cos(a)) / d]; })); }
  c.globalAlpha = 1;
}

/** One zone on one wall. The ones still to be discovered are dark. `lit`: the wall turned to the player. */
function band(c: Ctx, px: number, zone: number, seen: boolean, at: Wall, lit: boolean, rng: Rng): void {
  const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], [color, light, deep] = WALLS[zone]!, y0 = at(0.5, 0)[1], y1 = at(0.5, 1)[1];
  c.save();
  shape(c, corners);
  c.fillStyle = seen ? gradient(c, 0, y1, 0, y0, [[0, light], [1, deep]]) : gradient(c, 0, y1, 0, y0, [[0, '#1c1a44'], [1, '#100e2c']]);
  c.fill();
  if (!lit) { c.fillStyle = 'rgba(4,6,26,.5)'; c.fill(); }
  c.clip();
  if (seen) { c.globalAlpha = 1; motif(c, zone, at, rng); }
  c.restore();
  if (seen) {
    tube(c, 14 * px, color, 3.6, (p) => { p.moveTo(...at(0, 0)); p.lineTo(...at(1, 0)); });
    tube(c, 8 * px, color, 2.2, (p) => { p.moveTo(...at(0, 0)); p.lineTo(...at(0, 1)); p.moveTo(...at(1, 0)); p.lineTo(...at(1, 1)); });
    return;
  }
  c.strokeStyle = 'rgba(140,130,220,.55)';
  c.lineWidth = 1.2;
  shape(c, corners);
  c.stroke();
}

export function drawStep(c: Ctx, px: number, x: number, y: number, wide: number, zone: number): void {
  const [color, light, deep] = WALLS[zone]!;
  const box = (g: number, r: number) => (p: Ctx): void => {
    p.moveTo(x + g, y + g); p.lineTo(x + g, y + 16 - r); p.quadraticCurveTo(x + g, y + 16 - g, x + r, y + 16 - g);
    p.lineTo(x + wide - r, y + 16 - g); p.quadraticCurveTo(x + wide - g, y + 16 - g, x + wide - g, y + 16 - r); p.lineTo(x + wide - g, y + g);
  };
  c.save();
  c.fillStyle = gradient(c, 0, y, 0, y + 16, [[0, light], [1, deep]]);
  c.beginPath(); box(0, 8)(c); c.fill();
  tube(c, 24 * px, color, 2.4, box(1.5, 7));
  c.shadowColor = color; c.shadowBlur = 12 * px; c.fillStyle = '#fff6ee';
  c.fillRect(x - 1, y - 2, wide + 2, 4);
  c.restore();
}

/** Everything that stands still, in one picture. `top`: the highest zone the player has seen. `px`: pixels in a unit. */
export function drawStage(c: Ctx, px: number, s: Stage, top: number, rng: Rng): void {
  const { width: w, height: h, moon, floor, left } = s;
  c.scale(px, px);
  c.fillStyle = gradient(c, 0, 0, 0, h, [[0, '#030616'], [0.4, '#07184a'], [0.68, '#0c3a8a'], [0.8, '#0a1c55'], [1, NEON.night]]);
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#d9d4ff';
  for (let i = 0; i < 110 * (w / DESIGN); i++) { c.globalAlpha = 0.2 + rng.float() * 0.7; c.beginPath(); c.arc(rng.float() * w, rng.float() * floor * 0.8, 0.5 + rng.float() * 0.9, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  glow(c, moon.x, moon.y, moon.r * 2.1, '22,139,255', 0.8);
  c.fillStyle = gradient(c, 0, moon.y - moon.r, 0, moon.y + moon.r, [[0, '#55dbe8'], [0.35, '#2389e6'], [1, '#123fae']]);
  c.beginPath(); c.arc(moon.x, moon.y, moon.r, 0, TAU); c.fill();
  c.fillStyle = 'rgba(5,30,120,.2)';
  for (const [x, y, r] of [[-0.56, 0.28, 0.17], [0.56, 0.53, 0.12], [-0.56, -0.34, 0.09], [0.6, -0.3, 0.14], [0.06, 0.8, 0.08]] as const) { c.beginPath(); c.arc(moon.x + x * moon.r, moon.y + y * moon.r, r * moon.r, 0, TAU); c.fill(); }
  // Roofs far below.
  for (const [down, color, size, tall, light] of [[8, '#123f96', 31, 74, 0.3], [48, '#0b2566', 40, 80, 0.6], [98, '#070f38', 50, 90, 0.9]] as const)
    for (let x = -6; x < w; x += size) {
      const wide = size * 1.12, high = tall * (0.35 + rng.float() * 0.65), y = floor + down - high;
      c.fillStyle = color;
      c.fillRect(x, y, wide, h - y);
      if (rng.float() < 0.4) c.fillRect(x + wide * 0.45, y - 20, 2.5, 22);
      for (let yy = y + 8; yy < floor + down + 20; yy += 10) for (let xx = x + 5; xx < x + wide - 6; xx += 9) {
        if (rng.float() >= 0.3) continue;
        const tone = rng.float();
        c.globalAlpha = light * (0.4 + rng.float() * 0.6);
        c.fillStyle = tone < 0.6 ? '#5fb4ff' : tone < 0.85 ? CYAN : MAGENTA;
        c.fillRect(xx, yy, 4, 5);
        c.globalAlpha = 1;
      }
    }
  drawTower(c, px, s, top, rng);
  for (const { x, y, wide, zone } of s.steps) drawStep(c, px, x, y, wide, zone);
  // Quiet behind the logo and behind the buttons.
  c.save();
  c.translate(left + 185, s.logo[1] + 128);
  c.scale(250, 125);
  const calm = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  calm.addColorStop(0, 'rgba(3,6,28,.85)'); calm.addColorStop(0.6, 'rgba(3,6,28,.5)'); calm.addColorStop(1, 'rgba(3,6,28,0)');
  c.fillStyle = calm;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
  c.fillStyle = gradient(c, 0, floor + 6, 0, floor + 92, [[0, 'rgba(4,6,26,0)'], [1, 'rgba(4,6,26,.94)']]);
  c.fillRect(0, floor + 6, w, h - floor);
  const [bx, by] = s.play;
  glow(c, bx, by, 130, '182,255,0', 0.2);
}

/** The tower from its corner. It gets narrower and leaves the screen: every zone is on it. */
function drawTower(c: Ctx, px: number, s: Stage, top: number, rng: Rng): void {
  const { left, floor } = s, foot = floor + 128, eye = floor + 48, bent = foot + 520, first = foot * 0.176;
  const edge = (x: number, y: number): number => left + 360 + (x - 360) * ((y + 520) / bent), slope = (y: number): number => (eye - y) * 0.17;
  glow(c, left + 330, foot * 0.42, 300, '22,139,255', 0.4);
  const marks: (readonly [number, number, number])[] = [];
  for (let zone = 0, y = foot, high = first; zone < WALLS.length; zone++, y -= high, high *= 0.87) {
    const at = (v: number): number => y - high * v, seen = zone <= top;
    band(c, px, zone, seen, (u, v) => { const b = at(v), a = edge(334, b); return [a + (edge(500, b) - a) * u, b + slope(b) * u]; }, false, rng);
    const front: Wall = (u, v) => { const b = at(v), a = edge(204, b); return [a + (edge(334, b) - a) * u, b + slope(b) * (1 - u)]; };
    band(c, px, zone, seen, front, true, rng);
    if (!seen) marks.push([...front(0.5, 0.5), high] as const);
  }
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#a9a2ea';
  for (const [x, y, high] of marks) { c.font = `400 ${Math.min(34, high * 0.6)}px 'Tilt Neon'`; c.fillText('?', x, y + (Math.abs(y - s.head) < 40 ? (y < s.head ? -40 : 40) - (y - s.head) : 0)); }
  c.restore();
}
