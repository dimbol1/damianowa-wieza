import { BODY } from '../../core/config';
import type { Skin, TrailLook } from '../../meta/looks';
import { FALL, hipHeight, J, RISE, runPose, STAND, type Pose } from '../hero/poses';
import type { Drawing } from './atlas';
import { BONES, HEAD, heroDrawings, limbOrigin, limbRadius, TORSO, type Limb } from './heroArt';
import { css, type Ctx } from './paint';
import { bent, TRAIL_STYLES } from './skins';

const MIDDLE = BODY.height / 2;
const HEAD_SCALE = 0.87;
const running = (phase: number): Pose => { const out = [...STAND]; runPose(out, phase, 0.8); return out; };
export const RUN_POSE = running(0.9);

/** The whole climber in one picture, the middle of the body at 0, 0: for the shop and for the ghost. The living one is `Hero`. */
export function drawHero(c: Ctx, u: number, pose: Pose, skin: Skin, grounded = true): void {
  const parts = new Map(heroDrawings(u, skin).map((d) => [d.name, d]));
  const put = (name: string, ox: number, oy: number, x: number, y: number, turn: number, scale = 1): void => {
    const d = parts.get(name)!;
    c.save();
    c.translate(x * u, y * u);
    c.rotate(turn);
    c.scale(scale, scale);
    c.translate(-d.width * ox, -d.height * oy);
    d.draw(c);
    c.restore();
  };
  const hipX = -0.04, hipY = grounded ? MIDDLE - hipHeight(pose) : 0.02, lean = pose[J.Torso]!, sin = Math.sin(lean), cos = Math.cos(lean);
  const limb = (upper: Limb, lower: Limb, back: string, x: number, y: number, first: number, second: number): void => {
    const long = BONES[upper], at = (l: Limb) => limbOrigin(limbRadius(l), BONES[l]);
    put(lower + back, 0.5, at(lower), x + long * Math.sin(first), y + long * Math.cos(first), -second);
    put(upper + back, 0.5, at(upper), x, y, -first);
  };
  const sx = hipX + BONES.torso * 0.84 * sin, sy = hipY - BONES.torso * 0.84 * cos;
  const arm = (first: number, bend: number, back: string, x: number): void => limb('arm', 'forearm', back, x, sy, first - lean * 0.5, first - lean * 0.5 + bend);
  arm(pose[J.ArmB]!, pose[J.ElbowB]!, '-back', sx + 0.02);
  limb('thigh', 'shin', '-back', hipX - 0.03, hipY, pose[J.LegB]!, pose[J.LegB]! - pose[J.KneeB]!);
  limb('thigh', 'shin', '', hipX + 0.03, hipY, pose[J.LegF]!, pose[J.LegF]! - pose[J.KneeF]!);
  put('torso', TORSO.hipX / TORSO.width, TORSO.hipY / TORSO.height, hipX, hipY, lean);
  put('head', HEAD.neckX / HEAD.width, HEAD.neckY / HEAD.height, hipX + (BONES.torso + BONES.neck) * sin, hipY - (BONES.torso + BONES.neck) * cos, lean + pose[J.Head]!, HEAD_SCALE);
  arm(pose[J.ArmF]!, pose[J.ElbowF]!, '', sx);
}

const GHOST = { width: 2.1, height: 2.8 } as const;
export type GhostFrame = 'stand' | 'run-0' | 'run-1' | 'rise' | 'fall';
const GHOSTS: Readonly<Record<GhostFrame, Pose>> = { stand: STAND, 'run-0': running(0.9), 'run-1': running(0.9 + Math.PI), rise: RISE, fall: FALL };
/** The ghost: one pale shape in a few poses, so he costs one picture on the screen and is never taken for the climber. */
export const ghostDrawings = (u: number): Drawing[] => (Object.keys(GHOSTS) as GhostFrame[]).map((name) => ({
  name: `ghost-${name}`, width: GHOST.width * u, height: GHOST.height * u, draw: (c) => {
    c.save();
    c.translate((GHOST.width / 2) * u, (GHOST.height / 2) * u);
    drawHero(c, u, GHOSTS[name], 'night', name === 'stand' || name.startsWith('run'));
    c.restore();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(214,190,255,.62)';
    c.fillRect(0, 0, GHOST.width * u, GHOST.height * u);
  },
}));

/** A still picture of a trail and its scarf behind the running climber, for the shop. */
export function drawTrail(c: Ctx, u: number, look: TrailLook, long: number): void {
  const style = TRAIL_STYLES[look], pieces = 26, step = long / pieces;
  const at = (i: number, side: number): readonly [number, number] => [-i * step, 0.16 * Math.sin(i * 0.3) + bent(style.bend, i) * style.swing * side];
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const side of style.twin ? [1, -1] : [1])
    for (let i = 0; i < pieces; i++) {
      const [x0, y0] = at(i, side), [x1, y1] = at(i + 1, side), fade = 1 - i / pieces, color = css(style.colours[Math.floor((i / pieces) * style.colours.length)]!);
      c.globalAlpha = fade;
      c.fillStyle = c.strokeStyle = c.shadowColor = color;
      c.shadowBlur = 0.25 * u;
      if (style.frame === 'ribbon') {
        c.lineWidth = 0.26 * style.wide * (0.35 + 0.65 * fade) * u;
        c.lineCap = 'round';
        c.beginPath(); c.moveTo(x0 * u, y0 * u); c.lineTo(x1 * u, y1 * u); c.stroke();
      } else if (i % style.every === 0) {
        const r = (style.frame === 'star' ? 0.17 : 0.13) * (0.5 + 0.5 * fade) * u;
        c.beginPath();
        if (style.frame === 'star') for (let n = 0; n < 8; n++) { const d = n % 2 ? r * 0.3 : r * 1.3, a = (n / 8) * Math.PI * 2; c.lineTo(x0 * u + d * Math.cos(a), y0 * u + d * Math.sin(a)); }
        else c.arc(x0 * u, y0 * u, r, 0, Math.PI * 2);
        c.fill();
      }
    }
  c.restore();
  c.lineCap = 'butt';
  c.lineWidth = 0.15 * u;
  c.strokeStyle = style.scarf[1];
  c.beginPath(); c.moveTo(0.02 * u, 0); c.quadraticCurveTo(-0.35 * u, -0.2 * u, -0.8 * u, 0.02 * u); c.stroke();
}
