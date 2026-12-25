import type { ShowFrame, ShowLook } from '../shows';
import { BONES, OUTLINE, type Limb } from '../bones';
import { gradient, scaleOf, TAU, type Ctx } from '../paint';

/** Size of a picture and where its joint lies in it, tower units. */
export interface Box { readonly width: number; readonly height: number; readonly x: number; readonly y: number }
/** A picture that goes with a character, its middle at 0, 0. */
export interface Piece { readonly name: ShowFrame; readonly width: number; readonly height: number; readonly draw: (c: Ctx) => void }

/**
 * A character: every part of the body is his own, on the same skeleton as the night climber. He is painted and not made of
 * light, and he always looks right. Tower units, y down, the joint at 0, 0, a limb hangs straight down.
 */
export interface HeroArt {
  /** Half of the widest place of a limb. */
  readonly girth: Readonly<Record<Limb, number>>;
  readonly torsoBox: Box;
  readonly headBox: Box;
  readonly limb: (c: Ctx, limb: Limb, back: boolean, long: number) => void;
  readonly torso: (c: Ctx) => void;
  readonly head: (c: Ctx) => void;
  readonly pieces: readonly Piece[];
  readonly show: ShowLook;
}

type Fill = string | CanvasGradient;
/** Points one after another: x, y, x, y... */
export function trace(c: Ctx, points: readonly number[]): void {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.closePath();
}
/** A shape with the dark line all characters share, so they stand out from any sky. */
export function solid(c: Ctx, fill: Fill, path: () => void, line = 0.04): void {
  path();
  c.lineJoin = 'round';
  c.strokeStyle = OUTLINE;
  c.lineWidth = line * 2;
  c.stroke();
  c.fillStyle = fill;
  c.fill();
}
export const cut = (c: Ctx, fill: Fill, points: readonly number[], line = 0.04): void => solid(c, fill, () => trace(c, points), line);
/** A side of something folded or broken: colour only. */
export function facet(c: Ctx, fill: Fill, points: readonly number[]): void { trace(c, points); c.fillStyle = fill; c.fill(); }
export function oval(c: Ctx, fill: Fill, x: number, y: number, rx: number, ry = rx, turn = 0): void { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fillStyle = fill; c.fill(); }
export const ball = (c: Ctx, fill: Fill, x: number, y: number, rx: number, ry = rx, line = 0.04): void => solid(c, fill, () => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }, line);
export function stroke(c: Ctx, color: string, width: number, points: readonly number[]): void {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.stroke();
}
export const down = (c: Ctx, from: number, to: number, light: string, deep: string): CanvasGradient => gradient(c, 0, from, 0, to, [[0, light], [1, deep]]);
/** Light from the front, like on every climber. */
export const across = (c: Ctx, half: number, back: string, front: string): CanvasGradient => gradient(c, -half, 0, half, 0, [[0, back], [0.75, front], [1, front]]);
export { BONES, OUTLINE, scaleOf, TAU };
export type { Ctx, Limb };
