import type { Skin, TrailLook } from '../../meta/looks';
import type { Drawing } from './atlas';
import { SKIN_LOOKS, TRAIL_STYLES, type SkinLook } from './skins';
import { gradient, scaleOf, TAU, type Ctx } from './paint';
import { SHOWS } from './shows';
import { BONES, OUTLINE, type Limb } from './bones';
import { artOf } from './heroes';

export { BONES, type Limb };

const PAD = 0.12;

/** Where the joint lies in the picture of a limb: middle of the width, `PAD` + radius from the top. */
export const limbOrigin = (radius: number, length: number): number => (PAD + radius) / (length + 2 * (PAD + radius));

function bone(c: Ctx, u: number, length: number, top: number, bottom: number, colours: readonly string[]): void {
  const r = Math.max(top, bottom), x = (PAD + r) * u, y0 = x, y1 = y0 + length * u;
  const shape = (grow: number) => {
    c.beginPath();
    c.arc(x, y0, top * u + grow, Math.PI, 0);
    c.lineTo(x + bottom * u + grow, y1);
    c.arc(x, y1, bottom * u + grow, 0, Math.PI);
    c.closePath();
    c.fill();
  };
  c.fillStyle = OUTLINE;
  shape(0.045 * u);
  c.fillStyle = gradient(c, x - r * u, 0, x + r * u, 0, [[0, colours[1]!], [0.75, colours[0]!], [1, colours[0]!]]);
  shape(0);
}

const LIMBS = {
  thigh: { length: BONES.thigh, top: 0.115, bottom: 0.09 },
  shin: { length: BONES.shin, top: 0.09, bottom: 0.065 },
  arm: { length: BONES.arm, top: 0.09, bottom: 0.075 },
  forearm: { length: BONES.forearm, top: 0.075, bottom: 0.065 },
} as const;
export const limbRadius = (l: Limb, skin: Skin = 'night'): number => artOf(skin)?.girth[l] ?? Math.max(LIMBS[l].top, LIMBS[l].bottom);

function boot(c: Ctx, u: number, back: boolean, look: SkinLook): void {
  // The end of the shin, pointing to the right.
  const x = (PAD + limbRadius('shin')) * u, y = x + BONES.shin * u;
  const shape = (g: number) => {
    c.beginPath();
    c.moveTo(x - 0.1 * u - g, y - 0.13 * u - g);
    c.lineTo(x + 0.07 * u + g, y - 0.13 * u - g);
    c.lineTo(x + 0.19 * u + g, y - 0.005 * u);
    c.lineTo(x + 0.19 * u + g, y + 0.065 * u + g);
    c.lineTo(x - 0.1 * u - g, y + 0.065 * u + g);
    c.fill();
  };
  c.fillStyle = OUTLINE;
  shape(0.04 * u);
  c.fillStyle = back ? look.bootBack : look.boot;
  shape(0);
  c.fillStyle = back ? look.soleBack : look.sole;
  c.fillRect(x - 0.1 * u, y + 0.025 * u, 0.29 * u, 0.045 * u);
}

/** Origin of the torso is the hip, of the head the neck. In tower units from the left upper corner. */
const TORSO = { width: 0.9, height: 1.0, hipX: 0.45, hipY: 0.66 } as const;
const HEAD = { width: 1.1, height: 0.95, neckX: 0.58, neckY: 0.7 } as const;
/** Where the joint lies in the picture of the torso and of the head, shares of its size. */
export function bodyOrigins(skin: Skin): { torso: readonly [number, number]; head: readonly [number, number] } {
  const art = artOf(skin), of = (b: { width: number; height: number; x: number; y: number }) => [b.x / b.width, b.y / b.height] as const;
  return art ? { torso: of(art.torsoBox), head: of(art.headBox) } : { torso: [TORSO.hipX / TORSO.width, TORSO.hipY / TORSO.height], head: [HEAD.neckX / HEAD.width, HEAD.neckY / HEAD.height] };
}

function torso(c: Ctx, u: number, look: SkinLook): void {
  c.scale(u, u);
  const { hipX: x, hipY: y } = TORSO, up = y - BONES.torso;
  // A short coat: its tail flies a little behind the legs.
  const shape = (g: number) => {
    c.beginPath();
    c.moveTo(x - 0.27 - g * 1.4, y + 0.2 + g);
    c.quadraticCurveTo(x - 0.2 - g, y - 0.2, x - 0.18 - g, up + 0.02 - g);
    c.quadraticCurveTo(x, up - 0.08 - g, x + 0.17 + g, up + 0.04 - g);
    c.quadraticCurveTo(x + 0.23 + g, y - 0.24, x + 0.15 + g, y + 0.08 + g);
    c.quadraticCurveTo(x - 0.05, y + 0.06 + g, x - 0.27 - g * 1.4, y + 0.2 + g);
    c.closePath();
    c.fill();
  };
  c.fillStyle = OUTLINE;
  shape(0.045);
  c.fillStyle = gradient(c, x - 0.22, 0, x + 0.2, 0, [[0, look.coat[0]], [0.5, look.coat[1]], [1, look.coat[2]]]);
  shape(0);
  // Belt, strap of the climbing harness.
  c.fillStyle = look.belt;
  c.fillRect(x - 0.17, y - 0.03, 0.32, 0.055);
  c.strokeStyle = 'rgba(90,64,160,.75)';
  c.lineWidth = 0.035;
  c.beginPath();
  c.moveTo(x - 0.16, up + 0.1);
  c.lineTo(x + 0.14, y - 0.06);
  c.stroke();
  c.translate(x, y);
  look.chest?.(c);
}

/** A deep pointed hood with nothing inside but the thin line of the visor. */
function head(c: Ctx, u: number, look: SkinLook): void {
  c.scale(u, u);
  const { neckX: x, neckY: y } = HEAD;
  const extra = (draw?: (c: Ctx) => void): void => { c.save(); c.translate(x, y); draw?.(c); c.restore(); };
  extra(look.behind);
  const shape = (g: number) => {
    c.beginPath();
    c.moveTo(x - 0.2 - g, y + 0.09 + g);
    c.quadraticCurveTo(x - 0.25 - g, y - 0.1, x - 0.24 - g, y - 0.24);
    // The point falls to the back.
    if (look.hood === 'point') {
      c.quadraticCurveTo(x - 0.27 - g, y - 0.37, x - 0.42 - g * 1.5, y - 0.44 - g * 0.6);
      c.quadraticCurveTo(x - 0.16, y - 0.58 - g, x + 0.06, y - 0.5 - g);
    } else c.quadraticCurveTo(x - 0.24 - g, y - 0.5 - g, x + 0.03, y - 0.51 - g);
    c.quadraticCurveTo(x + 0.25 + g, y - 0.42 - g, x + 0.25 + g, y - 0.2);
    c.quadraticCurveTo(x + 0.24 + g, y + 0.02, x + 0.14 + g, y + 0.09 + g);
    c.closePath();
    c.fill();
  };
  const [headBack, headMiddle, headFront] = look.head ?? look.coat;
  c.fillStyle = OUTLINE;
  shape(0.045);
  c.fillStyle = gradient(c, x - 0.3, 0, x + 0.25, 0, [[0, headBack], [0.45, headMiddle], [1, headFront]]);
  shape(0);
  if (look.face !== 'bare') visor(c, x, y, look);
  extra(look.front);
}

function visor(c: Ctx, x: number, y: number, look: SkinLook): void {
  // The opening: from the forehead to the chin, darker than the night.
  c.fillStyle = '#0d0522';
  c.beginPath();
  c.moveTo(x + 0.04, y - 0.4);
  c.quadraticCurveTo(x + 0.23, y - 0.38, x + 0.235, y - 0.19);
  c.quadraticCurveTo(x + 0.22, y - 0.02, x + 0.12, y + 0.04);
  c.quadraticCurveTo(x - 0.05, y - 0.16, x + 0.04, y - 0.4);
  c.fill();
  c.shadowColor = look.visor[0];
  c.shadowBlur = 0.12 * scaleOf(c);
  for (const [color, width] of [[look.visor[1], 0.075], [look.visor[2], 0.04]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x + 0.0, y - 0.225);
    c.lineTo(x + 0.25, y - 0.205);
    c.stroke();
  }
}

/** Free space around a part for its neon line, tower units. */
export const RIM = 0.2;
/** Point of a part in the bigger picture of its line. */
export const rimOrigin = (origin: number, size: number, u: number): number => (origin * size + RIM * u) / (size + 2 * RIM * u);
/** The shape of a part in one colour, a little bigger and glowing. All lines lie behind all parts, so together they go around the body. */
function rimmed(d: Drawing, u: number, colour: string, crisp = false): Drawing {
  const m = RIM * u;
  return { name: `${d.name}-rim`, width: d.width + 2 * m, height: d.height + 2 * m, draw: (c) => {
    const shape = document.createElement('canvas'), s = scaleOf(c);
    shape.width = Math.ceil(d.width * s);
    shape.height = Math.ceil(d.height * s);
    const q = shape.getContext('2d');
    if (!q) return;
    q.scale(s, s);
    d.draw(q);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = colour;
    q.fillRect(0, 0, shape.width, shape.height);
    const stamp = (r: number): void => { for (let i = 0; i < 12; i++) c.drawImage(shape, m + r * u * Math.cos((i / 12) * TAU), m + r * u * Math.sin((i / 12) * TAU), d.width, d.height); };
    if (!crisp) {
      c.shadowColor = colour;
      c.shadowBlur = 0.13 * u;
      c.globalAlpha = 0.3;
      stamp(0.03);
      c.shadowBlur = 0;
      c.globalAlpha = 1;
    }
    stamp(0.028);
  } };
}

/** The night climber in one of his clothes. */
function nightDrawings(list: Drawing[], u: number, look: SkinLook): void {
  for (const limb of Object.keys(LIMBS) as Limb[])
    for (const back of [false, true]) {
      const { length, top, bottom } = LIMBS[limb], r = limbRadius(limb), leg = limb === 'thigh' || limb === 'shin';
      list.push({
        name: `${limb}${back ? '-back' : ''}`, width: 2 * (PAD + r) * u, height: (length + 2 * (PAD + r)) * u,
        draw: (c) => { bone(c, u, length, top, bottom, leg ? (back ? look.trousersBack : look.trousers) : back ? look.jacketBack : look.jacket); if (limb === 'shin') boot(c, u, back, look); },
      });
    }
  list.push({ name: 'torso', width: TORSO.width * u, height: TORSO.height * u, draw: (c) => torso(c, u, look) });
  list.push({ name: 'head', width: HEAD.width * u, height: HEAD.height * u, draw: (c) => head(c, u, look) });
}

/** All parts of the climber, drawn facing right. */
export function heroDrawings(u: number, skin: Skin = 'night', trail: TrailLook = 'ribbon'): Drawing[] {
  const art = artOf(skin), [scarfLight, scarfDeep] = TRAIL_STYLES[trail].scarf;
  const list: Drawing[] = [];
  if (art) {
    const box = (name: string, { width, height, x, y }: typeof art.headBox, draw: (c: Ctx) => void): void => { list.push({ name, width: width * u, height: height * u, draw: (c) => { c.scale(u, u); c.translate(x, y); draw(c); } }); };
    for (const limb of Object.keys(LIMBS) as Limb[]) for (const back of [false, true]) {
      const r = PAD + art.girth[limb], long = BONES[limb];
      box(`${limb}${back ? '-back' : ''}`, { width: 2 * r, height: long + 2 * r, x: r, y: r }, (c) => art.limb(c, limb, back, long));
    }
    box('torso', art.torsoBox, art.torso);
    box('head', art.headBox, art.head);
  } else nightDrawings(list, u, SKIN_LOOKS[skin as keyof typeof SKIN_LOOKS]);
  const show = SHOWS[skin];
  if (show) list.push(...list.map((d) => rimmed(d, u, show.rim, show.crisp)));
  // A piece of the scarf.
  list.push({ name: 'scarf', width: 0.26 * u, height: 0.2 * u, draw: (c) => {
    c.fillStyle = OUTLINE; c.fillRect(0, 0, u, u);
    c.fillStyle = gradient(c, 0, 0, 0, 0.2 * u, [[0, scarfLight], [1, scarfDeep]]);
    c.fillRect(0, 0.03 * u, u, 0.14 * u);
  } });
  list.push({ name: 'cigarette', width: 0.42 * u, height: 0.3 * u, draw: (c) => {
    c.scale(u, u);
    c.fillStyle = '#c98a5a'; c.fillRect(0.05, 0.12, 0.07, 0.06);
    c.fillStyle = '#ffffff'; c.fillRect(0.12, 0.12, 0.15, 0.06);
    c.shadowColor = '#ff6a2a'; c.shadowBlur = 0.12 * u;
    c.fillStyle = '#ff7a30';
    for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(0.29, 0.15, 0.045, 0, TAU); c.fill(); }
  } });
  return list;
}
