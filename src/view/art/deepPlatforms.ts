import type { Drawing } from './atlas';
import { GLOW } from './gameArt';
import { gradient, TAU, type Ctx } from './paint';

/**
 * Plain platforms of the two highest zones. They are not mirrored halves like the others: a platform that broke apart is different
 * on both sides, and a row of crystals has its biggest one in the middle, so there is a picture for every width.
 */
export const GLITCH = 8, INFINITY = 9;
/** Widths that plain platforms have there (5: only on the start screen). Any other falls back to a simple slab. */
export const DEEP_WIDTHS = [2, 2.5, 3, 3.5, 5, 7, 11] as const;
export const hasDeepWidth = (width: number): boolean => (DEEP_WIDTHS as readonly number[]).includes(width);

/** Glitch: platforms of the eight zones below come back, cut into rows. Heights below the landing edge, tower units. */
export const ROWS = [0.15, 0.36, 0.58, 0.8, 1.02, 1.24, 1.5] as const;
export const ROW_COUNT = ROWS.length - 1;
/** Room at both ends of a row for its glow and its torn ends. */
export const ROW_ROOM = 0.8;
/** The old platforms are drawn this much deeper, so that every row shows something. */
const DEEPER = 1.55;
const REACH = 0.05;
export const PIECES = 8;
/** Zones whose platforms come back, in this order. */
const BACK = [0, 4, 5, 2, 3, 6, 1, 7] as const;
/** Wide platforms are rare: all of them share one piece. */
const WIDE_FROM = 5;
const LIME = '#c6ff3d', MAGENTA = '#ff3df0';

/** Which old platform stands on this floor. The layout repeats four platforms three times, and so do the pictures. */
export function pieceOf(floor: number, width: number): number {
  if (width >= WIDE_FROM) return 0;
  const inside = Math.max(0, floor - 1500), wave = Math.floor(inside / 25), step = (inside % 25) - (wave ? 1 : 6);
  return step < 0 ? inside % PIECES : ((wave * 2 + Math.floor(step / 12)) * 4 + (step % 4)) % PIECES;
}
export const rowName = (piece: number, width: number, row: number): string => `rows-${piece}-${width}-${row}`;
const stripName = (piece: number, width: number): string => `rows-${piece}-${width}`;

const noise = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Steps between two slips of one row, and how long a slip takes. */
const SLIP = 170, SLIDE = 16;
const REST = [0.05, 0.22, -0.28, 0.15, -0.19, 0.27] as const;
/**
 * How far a row stands beside its place, tower units. It drifts, now and then it slides to another place, and a landing or the big
 * moment of the zone (`push`, 0-1) throws it further. It always slides, it never blinks. The landing edge itself never moves.
 */
export function slipOf(row: number, floor: number, age: number, push: number): number {
  const side = noise(floor, 3) < 0.5 ? -1 : 1, at = age + noise(floor, row) * SLIP, n = Math.floor(at / SLIP), k = Math.min(1, (at - n * SLIP) / SLIDE), ease = k * k * (3 - 2 * k);
  const from = noise(n - 1 + floor * 7, row), to = noise(n + floor * 7, row), rest = REST[row]! * side;
  const off = rest * (0.5 + from + (to - from) * ease) + 0.035 * Math.sin(age * 0.03 + row * 1.9 + floor);
  return off * (1 + 1.3 * push);
}

type Paint = (c: Ctx, zone: number) => void;
/** The left part of an old platform, kept for the next width: tubes are slow to draw. */
let kept: { key: string; canvas: HTMLCanvasElement } | null = null;
function oldPlatform(u: number, piece: number, wide: boolean, paint: Paint): HTMLCanvasElement {
  const key = `${u} ${piece} ${wide}`;
  if (kept?.key === key) return kept.canvas;
  const canvas = kept?.canvas ?? document.createElement('canvas'), c = canvas.getContext('2d')!;
  canvas.width = Math.ceil(((wide ? 5.5 : 1.75) + ROW_ROOM) * u);
  canvas.height = Math.ceil((ROWS[ROW_COUNT]! + REACH) * u);
  c.scale(u, u * DEEPER);
  c.translate(ROW_ROOM, 0);
  paint(c, BACK[piece]!);
  kept = { key, canvas };
  return canvas;
}
/** Drawn once in one colour: the edges of a picture whose colours came apart. */
let flat: HTMLCanvasElement | null = null;
export function tinted(picture: HTMLCanvasElement, width: number, height: number, color: string): HTMLCanvasElement {
  flat ??= document.createElement('canvas');
  flat.width = width;
  flat.height = height;
  const c = flat.getContext('2d')!;
  c.drawImage(picture, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, width, height);
  return flat;
}
/** Everything is painted: the helpers give their memory back. */
export function dropHelpers(): void {
  for (const canvas of [kept?.canvas, flat]) if (canvas) canvas.width = canvas.height = 1;
  kept = flat = null;
}

/** All rows of one platform, still in their places. The view moves them apart. */
function drawRows(c: Ctx, u: number, piece: number, w: number, paint: Paint): void {
  const wide = w >= WIDE_FROM, old = oldPlatform(u, piece, wide, paint), width = Math.round((w + 2 * ROW_ROOM) * u), height = old.height, half = Math.round(width / 2);
  const whole = document.createElement('canvas'), q = whole.getContext('2d')!;
  whole.width = width; whole.height = height;
  q.drawImage(old, 0, 0, half, height, 0, 0, half, height);
  q.translate(width, 0); q.scale(-1, 1);
  q.drawImage(old, 0, 0, width - half, height, 0, 0, width - half, height);
  const row = (i: number, picture: HTMLCanvasElement, by: number, alpha: number): void => {
    const y0 = ROWS[i]! * u, tall = (ROWS[i + 1]! - ROWS[i]! - 0.035) * u, hole = holes[i]!;
    c.save();
    c.beginPath();
    if (hole) { c.rect(0, y0, hole[0] * u, tall); c.rect(hole[1] * u, y0, width - hole[1] * u, tall); } else c.rect(0, y0, width, tall);
    c.clip();
    c.globalAlpha = alpha;
    c.drawImage(picture, by * u, 0);
    c.restore();
  };
  // Some rows have lost a piece in the middle. Never the first one, so nobody takes it for a platform that breaks.
  const holes = ROWS.map((_, i) => { if (i < 1 || noise(piece * 5 + i, w) > 0.45) return null; const at = ROW_ROOM + 0.3 + noise(i, piece + w) * (w - 1.1); return [at, at + 0.3 + 0.35 * noise(piece, i)] as const; });
  for (const [color, by] of [[LIME, -0.11], [MAGENTA, 0.11]] as const) { const one = tinted(whole, width, height, color); for (let i = 0; i < ROW_COUNT; i++) row(i, one, by, 0.8); }
  for (let i = 0; i < ROW_COUNT; i++) { row(i, whole, 0, 1); row(i, whole, 0, 0.85); }
  // Blocks that came off the torn ends.
  for (let i = 1; i < ROW_COUNT; i++) {
    const y = ROWS[i]! + 0.05, side = noise(piece, i * 3) < 0.5 ? -1 : 1, end = side < 0 ? ROW_ROOM : ROW_ROOM + w, x = end + side * 0.24;
    c.fillStyle = side < 0 ? LIME : MAGENTA;
    c.fillRect((x - 0.09) * u, y * u, 0.18 * u, 0.09 * u);
    c.globalAlpha = 0.6;
    c.fillRect((x + side * 0.22 - 0.045) * u, (y + 0.015) * u, 0.09 * u, 0.06 * u);
    c.globalAlpha = 1;
    const hole = holes[i];
    if (hole) { c.fillStyle = i % 2 ? LIME : MAGENTA; c.fillRect((hole[0] + 0.1) * u, y * u, 0.14 * u, 0.07 * u); }
  }
  whole.width = whole.height = 1;
}
const pieces = (w: number): number[] => (w >= WIDE_FROM ? [0] : [0, 1, 2, 3, 4, 5, 6, 7]);
const GLITCH_WIDTHS = DEEP_WIDTHS.filter((w) => w !== 3.5);
/** The widest first of each piece, so the picture they are cut from is drawn once. */
export const rowDrawings = (u: number, paint: Paint): Drawing[] => pieces(0).flatMap((piece) => GLITCH_WIDTHS.filter((w) => pieces(w).includes(piece)).map((w) => ({
  name: stripName(piece, w), width: (w + 2 * ROW_ROOM) * u, height: (ROWS[ROW_COUNT]! + REACH) * u, draw: (c: Ctx) => drawRows(c, u, piece, w, paint),
})));
/** Every row is a frame of its own. */
export function cutRows(texture: Phaser.Textures.Texture, u: number): void {
  for (const w of GLITCH_WIDTHS) for (const piece of pieces(w)) {
    const f = texture.get(stripName(piece, w));
    for (let i = 0; i < ROW_COUNT; i++) {
      const y0 = Math.round(ROWS[i]! * u), y1 = Math.round((ROWS[i + 1]! - 0.02) * u);
      texture.add(rowName(piece, w, i), 0, f.cutX, f.cutY + y0, f.cutWidth, y1 - y0);
    }
  }
}

/** Infinity: a row of cut crystals set in gold, the biggest in the middle. Light comes out of them in its colours. */
const PRISM = ['#ffe27a', '#ffb02e', '#ff7a4a', '#ff4fa8', '#a56bff', '#7dff8e'] as const;
/** Turns of the colours, so that not every platform is the same. */
export const CUTS = 3;
const GEM_DEPTH = 1.34, RAY_DEPTH = 2.1;
export const gemName = (floor: number, width: number): string => `gem-${floor % CUTS}-${width}`;
export const rayName = (floor: number, width: number): string => `ray-${floor % CUTS}-${width}`;

function star(c: Ctx, x: number, y: number, r: number): void {
  c.fillStyle = '#fffdf0';
  c.beginPath();
  for (let i = 0; i < 8; i++) { const d = i % 2 ? r * 0.12 : r, a = (i / 8) * TAU; c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a)); }
  c.fill();
}
/** Tower units, x from the left end of the platform. */
function drawGems(c: Ctx, u: number, w: number, cut: number): void {
  const n = Math.max(3, Math.round(w / 0.75) | 1), s = w / n, top = 0.13, waist = 0.42;
  const shape = (...p: number[]): void => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!); c.closePath(); };
  c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    // Even from both ends to the middle, so halves of the row match.
    const from = Math.abs(i - (n - 1) / 2), near = 1 - from / ((n - 1) / 2), tip = 0.64 + 0.66 * near - (from % 2 ? 0.14 : 0), x = i * s, m = x + s / 2, l = x + s * 0.3, r = x + s * 0.7;
    const a = PRISM[(from + cut * 2) % 6]!, b = PRISM[(from + cut * 2 + 2) % 6]!, d = PRISM[(from + cut * 2 + 4) % 6]!;
    const facet = (light: string, deep: string, ...p: number[]): void => { c.fillStyle = gradient(c, x, top, x + s, tip, [[0, light], [1, deep]]); shape(...p); c.fill(); };
    facet('#fffbe8', a, x, top, m, top, l, waist);
    facet(a, '#8a5ad0', m, top, x + s, top, r, waist);
    facet('#fff3c4', b, m, top, l, waist, r, waist);
    facet(b, '#3a1a6a', x, top, l, waist, m, tip);
    facet(a, '#c98a2a', l, waist, r, waist, m, tip);
    facet('#8a5ad0', d, x + s, top, r, waist, m, tip);
    c.strokeStyle = 'rgba(255,246,214,.55)';
    c.lineWidth = 0.022;
    c.beginPath();
    for (const [x0, y0, x1, y1] of [[x, top, l, waist], [l, waist, r, waist], [r, waist, x + s, top], [l, waist, m, tip], [r, waist, m, tip], [m, top, l, waist], [m, top, r, waist]] as const) { c.moveTo(x0, y0); c.lineTo(x1, y1); }
    c.stroke();
    c.save();
    c.strokeStyle = c.shadowColor = '#ffc83d';
    c.shadowBlur = 0.14 * u;
    c.lineWidth = 0.04;
    shape(x, top, m, tip, x + s, top);
    c.stroke();
    c.restore();
  }
  star(c, w / 2, waist, 0.3);
}
function drawRays(c: Ctx, w: number, cut: number): void {
  const n = 6;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    // Six beams with room between them, soft at the end.
    const color = PRISM[(i + cut) % 6]!, at = (k: number): number => (w * (k + 0.5)) / n, lean = (k: number): number => ((k - n / 2) / n) * 0.8, thin = (w / n) * 0.3;
    c.globalAlpha = 0.42;
    c.fillStyle = gradient(c, 0, 0.5, 0, RAY_DEPTH, [[0, color], [0.45, `${color}66`], [1, `${color}00`]]);
    c.beginPath(); c.moveTo(at(i) - thin * 0.6, 0.5); c.lineTo(at(i) + thin * 0.6, 0.5); c.lineTo(at(i) + lean(i + 0.5) + thin * 1.3, RAY_DEPTH); c.lineTo(at(i) + lean(i + 0.5) - thin * 1.3, RAY_DEPTH); c.fill();
  }
}
/** Whole platforms: the colours inside are not the same on both sides. `edge` draws the landing edge over a platform of this width. */
const deep = (u: number, name: string, depth: number, draw: (c: Ctx, w: number, cut: number) => void, edge?: (c: Ctx, w: number) => void): Drawing[] =>
  Array.from({ length: CUTS }, (_, cut) => DEEP_WIDTHS.map((w) => ({ name: `${name}-${cut}-${w}`, width: (w + 2 * GLOW) * u, height: (depth + 2 * GLOW) * u, draw: (c: Ctx) => {
    c.save(); c.scale(u, u); c.translate(GLOW, GLOW); draw(c, w, cut); c.restore();
    edge?.(c, w);
  } }))).flat();
/** Glitch: the landing edge alone, one light at each end. */
export const bareName = (width: number): string => `bare-${width}`;
export const bareDrawings = (u: number, edge: (c: Ctx, from: number, to: number, color: string) => void): Drawing[] => GLITCH_WIDTHS.map((w) => ({
  name: bareName(w), width: (w + 2 * GLOW) * u, height: (0.4 + 2 * GLOW) * u, draw: (c: Ctx) => { edge(c, 0, w / 2, LIME); edge(c, w / 2, w, MAGENTA); edge(c, 0, w, ''); },
}));
export const gemDrawings = (u: number, edge: (c: Ctx, w: number) => void): Drawing[] => deep(u, 'gem', GEM_DEPTH, (c, w, cut) => drawGems(c, u, w, cut), edge);
export const rayDrawings = (u: number): Drawing[] => deep(u, 'ray', RAY_DEPTH - GLOW, (c, w, cut) => drawRays(c, w, cut));
