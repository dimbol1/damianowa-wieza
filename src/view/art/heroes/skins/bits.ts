import { ball, cut, down, facet, oval, solid, stroke, TAU, type Ctx } from '../kit';

/** Small things that several skins wear. Tower units, y down. */
export function star(c: Ctx, fill: string, x: number, y: number, r: number, points = 5, inner = 0.45, line = 0, turn = -Math.PI / 2): void {
  const p: number[] = [];
  for (let i = 0; i < points * 2; i++) { const a = turn + (i / (points * 2)) * TAU, d = i % 2 ? r * inner : r; p.push(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  if (line) cut(c, fill, p, line); else facet(c, fill, p);
}
export function blossom(c: Ctx, x: number, y: number, r: number, light: string, deep: string, line = 0, turn = 0): void {
  const petals = (grow: number, fill: string): void => { for (let i = 0; i < 5; i++) { const a = turn + (i / 5) * TAU - Math.PI / 2; oval(c, fill, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5 + grow, r * 0.38 + grow, a); } };
  if (line) petals(line, '#150a2c');
  petals(0, light);
  for (let i = 0; i < 5; i++) { const a = turn + (i / 5) * TAU - Math.PI / 2; stroke(c, deep, r * 0.1, [x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55]); }
  oval(c, '#ffd35a', x, y, r * 0.2);
}
/** A cut stone: three sides of one colour. */
export function gem(c: Ctx, x: number, y: number, r: number, light: string, middle: string, deep: string, line = 0.02): void {
  cut(c, middle, [x - r, y - r * 0.25, x - r * 0.5, y - r * 0.8, x + r * 0.5, y - r * 0.8, x + r, y - r * 0.25, x, y + r], line);
  facet(c, light, [x - r * 0.5, y - r * 0.8, x + r * 0.5, y - r * 0.8, x + r * 0.35, y - r * 0.25, x - r * 0.35, y - r * 0.25]);
  facet(c, deep, [x + r * 0.35, y - r * 0.25, x + r, y - r * 0.25, x, y + r]);
  facet(c, light, [x - r, y - r * 0.25, x - r * 0.5, y - r * 0.8, x - r * 0.35, y - r * 0.25]);
}
/** A crystal that grows from x, y. */
export function crystal(c: Ctx, x: number, y: number, tall: number, wide: number, turn: number, light: string, middle: string, deep: string, line = 0.025): void {
  c.save(); c.translate(x, y); c.rotate(turn);
  cut(c, middle, [-wide, 0, -wide * 0.9, -tall * 0.7, 0, -tall, wide * 0.9, -tall * 0.72, wide, 0], line);
  facet(c, deep, [-wide, 0, -wide * 0.9, -tall * 0.7, 0, -tall, -wide * 0.25, -tall * 0.62, -wide * 0.25, 0]);
  facet(c, light, [wide * 0.35, 0, wide * 0.35, -tall * 0.62, 0, -tall, wide * 0.9, -tall * 0.72, wide, 0]);
  c.restore();
}
/** What runs down over an edge: icing, snow, lava. Flat above, drops below. */
export function drips(c: Ctx, x: number, y: number, wide: number, tall: number, light: string, deep: string, line = 0.03): void {
  solid(c, down(c, y - tall, y + tall * 1.4, light, deep), () => {
    c.beginPath(); c.moveTo(x - wide, y); c.quadraticCurveTo(x - wide * 0.85, y - tall, x, y - tall); c.quadraticCurveTo(x + wide * 0.85, y - tall, x + wide, y);
    const n = 4, w = (2 * wide) / n;
    for (let i = 0; i < n; i++) { const from = x + wide - i * w, long = tall * [0.7, 1.5, 0.5, 1.1][i]!; c.bezierCurveTo(from, y + long * 1.3, from - w * 0.75, y + long * 1.3, from - w * 0.72, y + tall * 0.1); c.quadraticCurveTo(from - w * 0.86, y - tall * 0.1, from - w, y); }
    c.closePath();
  }, line);
}
export function flag(c: Ctx, x: number, y: number, tall: number, colour: string, deep: string): void {
  stroke(c, '#150a2c', 0.055, [x, y, x, y - tall]); stroke(c, '#fff4de', 0.025, [x, y, x, y - tall]);
  cut(c, colour, [x, y - tall, x - tall * 0.8, y - tall * 0.78, x, y - tall * 0.52], 0.02);
  facet(c, deep, [x, y - tall * 0.7, x - tall * 0.8, y - tall * 0.78, x, y - tall * 0.52]);
}
export const bead = (c: Ctx, fill: string, x: number, y: number, r: number, line = 0.02): void => { ball(c, fill, x, y, r, r, line); oval(c, 'rgba(255,255,255,.75)', x + r * 0.3, y - r * 0.35, r * 0.28); };
