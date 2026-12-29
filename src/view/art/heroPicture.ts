import { BODY } from '../../core/config';
import type { Look, TrailLook } from '../../meta/looks';
import { FALL, hipHeight, J, RISE, runPose, STAND, type Pose } from '../hero/poses';
import type { Drawing } from './atlas';
import { shed } from './bake';
import { BONES, bodyOrigins, heroDrawings, limbOrigin, limbRadius, rimOrigin, type Limb } from './heroArt';
import { basicLights } from './lightArt';
import { css, type Ctx } from './paint';
import { ShowModel } from '../hero/showModel';
import { isPainted, showDrawings, showOf } from './shows';
import { bent, TRAIL_STYLES } from './skins';

const MIDDLE = BODY.height / 2;
const HEAD_SCALE = 0.87;
const running = (phase: number): Pose => { const out = [...STAND]; runPose(out, phase, 0.8); return out; };
export const RUN_POSE = running(0.9);

/** The whole climber in one picture, the middle of the body at 0, 0: for the shop and for the ghost. The living one is `Hero`. */
export function drawHero(c: Ctx, u: number, pose: Pose, skin: Look, grounded = true, only: 'all' | 'line' = 'all', /** Colour of the line around him, when it changes. */ rim: number | null = null): void {
  const origins = bodyOrigins(skin), parts = new Map(heroDrawings(u, skin).map((d) => [d.name, d]));
  // First the neon line of every part, then the parts themselves.
  const lines: (() => void)[] = [], bodies: (() => void)[] = [];
  const put = (name: string, ox: number, oy: number, x: number, y: number, turn: number, scale = 1): void => {
    const one = (d: Drawing, px: number, py: number): void => {
      c.save();
      c.translate(x * u, y * u);
      c.rotate(turn);
      c.scale(scale, scale);
      c.translate(-d.width * px, -d.height * py);
      d.draw(c);
      c.restore();
    };
    const d = parts.get(name)!, line = parts.get(`${name}-rim`);
    if (line) lines.push(() => one(line, rimOrigin(ox, d.width, u), rimOrigin(oy, d.height, u)));
    bodies.push(() => one(d, ox, oy));
  };
  const hipX = -0.04, hipY = grounded ? MIDDLE - hipHeight(pose) : 0.02, lean = pose[J.Torso]!, sin = Math.sin(lean), cos = Math.cos(lean);
  const limb = (upper: Limb, lower: Limb, back: string, x: number, y: number, first: number, second: number): void => {
    const long = BONES[upper], at = (l: Limb) => limbOrigin(limbRadius(l, skin), BONES[l]);
    put(lower + back, 0.5, at(lower), x + long * Math.sin(first), y + long * Math.cos(first), -second);
    put(upper + back, 0.5, at(upper), x, y, -first);
  };
  const sx = hipX + BONES.torso * 0.84 * sin, sy = hipY - BONES.torso * 0.84 * cos;
  const arm = (first: number, bend: number, back: string, x: number): void => limb('arm', 'forearm', back, x, sy, first - lean * 0.5, first - lean * 0.5 + bend);
  arm(pose[J.ArmB]!, pose[J.ElbowB]!, '-back', sx + 0.02);
  limb('thigh', 'shin', '-back', hipX - 0.03, hipY, pose[J.LegB]!, pose[J.LegB]! - pose[J.KneeB]!);
  limb('thigh', 'shin', '', hipX + 0.03, hipY, pose[J.LegF]!, pose[J.LegF]! - pose[J.KneeF]!);
  put('torso', ...origins.torso, hipX, hipY, lean);
  put('head', ...origins.head, hipX + (BONES.torso + BONES.neck) * sin, hipY - (BONES.torso + BONES.neck) * cos, lean + pose[J.Head]!, HEAD_SCALE);
  arm(pose[J.ArmF]!, pose[J.ElbowF]!, '', sx);
  if (rim === null) for (const draw of lines) draw();
  else {
    // The line is drawn white, so it is coloured on a canvas of its own.
    const { canvas } = c, own = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }), q = own.getContext('2d'), main = c;
    if (q) {
      q.setTransform(c.getTransform());
      c = q;
      for (const draw of lines) draw();
      paintOver(q, own, css(rim));
      c = main;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(own, 0, 0); c.restore();
      shed(own);
    }
  }
  if (only === 'line') c.globalCompositeOperation = 'destination-out';
  for (const draw of bodies) draw();
}

/** One colour over everything that is already there. */
function paintOver(c: Ctx, canvas: HTMLCanvasElement, colour: string, how: GlobalCompositeOperation = 'source-in'): void {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.shadowBlur = 0;
  c.globalCompositeOperation = how;
  c.fillStyle = colour;
  c.fillRect(0, 0, canvas.width, canvas.height);
}

/** Pictures of lights in the colour asked for: the shop has no graphics card to tint them. */
class Tints {
  private readonly made = new Map<string, HTMLCanvasElement>();
  private readonly source: Map<string, Drawing>;
  /** Light runs over his wings. */
  private readonly foil: boolean;
  /** Gives the memory back at once: a list has many pictures. */
  free(): void { for (const canvas of this.made.values()) shed(canvas); this.made.clear(); }
  constructor(u: number, skin: Look) { this.foil = !!showOf(skin)?.foil; this.source = new Map([...basicLights(u), ...showDrawings(u, skin)].map((d) => [d.name, d])); }
  get(frame: string, colour: number): HTMLCanvasElement | undefined {
    const key = `${frame} ${colour}`, old = this.made.get(key), d = this.source.get(frame);
    if (old || !d) return old;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(d.width);
    canvas.height = Math.ceil(d.height);
    const c = canvas.getContext('2d');
    if (!c) return undefined;
    d.draw(c);
    if (!frame.startsWith('art-')) paintOver(c, canvas, css(colour));
    else if (this.foil && frame === 'art-wing' && colour !== 0xffffff) {
      paintOver(c, canvas, css(colour), 'multiply');
      c.globalCompositeOperation = 'destination-in';
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(this.get(frame, 0xffffff)!, 0, 0);
    }
    this.made.set(key, canvas);
    return canvas;
  }
}

/** The climber with everything that shines around him, in the middle of a jump, for the shop. */
export function drawDressed(c: Ctx, u: number, skin: Look): void {
  const look = showOf(skin), tilt = 0.12, tints = new Tints(u, skin);
  const model = look && new ShowModel(look, false);
  const paint = (front: boolean): void => {
    c.save();
    for (const g of model?.glows ?? []) {
      c.globalCompositeOperation = isPainted(g.frame) ? 'source-over' : 'lighter';
      const image = g.on && g.front === front ? tints.get(g.frame, g.colour) : undefined;
      if (!image) continue;
      c.save();
      c.translate(g.x * u, (MIDDLE - g.y) * u);
      c.rotate(g.turn);
      c.scale(g.flip ? -1 : 1, 1);
      c.globalAlpha = g.alpha;
      c.drawImage(image, (-g.width / 2) * u, (-g.height / 2) * u, g.width * u, g.height * u);
      c.restore();
    }
    c.restore();
  };
  if (model) {
    const body = { x: 0, y: 0, vx: 2, vy: 6, facing: 1, angle: tilt, ground: 0, energy: 0 }, steps = 71;
    model.reset(body);
    // He flies up to where the picture is taken.
    for (let i = 0; i < steps; i++) { body.x = (i + 1 - steps) * 0.018; body.y = (i + 1 - steps) * 0.045; model.step(body); }
  }
  paint(false);
  c.save();
  c.rotate(tilt);
  drawHero(c, u, RUN_POSE, skin, false, 'all', model?.rim ?? null);
  c.restore();
  paint(true);
  tints.free();
}

/** Only the line around the body, white: what stays behind a quick one. */
export const echoDrawings = (u: number, skin: Look): Drawing[] => (showOf(skin)?.echo ? ([['echo-run', RUN_POSE], ['echo-rise', RISE], ['echo-fall', FALL]] as const) : []).map(([name, pose]) => ({
  name, width: GHOST.width * u, height: GHOST.height * u, draw: (c) => {
    c.save();
    c.translate((GHOST.width / 2) * u, (GHOST.height / 2) * u);
    drawHero(c, u, pose, skin, name === 'echo-run', 'line');
    c.restore();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, GHOST.width * u, GHOST.height * u);
  },
}));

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
