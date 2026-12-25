import type { HeroId } from '../../core/powers';
import type { Skin, TrailLook } from '../../meta/looks';
import { TAU, type Ctx } from './paint';

type Pair = readonly [light: string, deep: string];
/**
 * Clothes of the climber. Always light on the body, so he can be found at a glance at 40 points of height, and the shape
 * of the head differs, not only the colour. Cold blue is for the gates of zones only.
 */
export interface SkinLook {
  jacket: Pair; jacketBack: Pair; trousers: Pair; trousersBack: Pair;
  boot: string; sole: string; bootBack: string; soleBack: string;
  /** Coat and hood from the back to the front. */
  coat: readonly [string, string, string];
  belt: string;
  /** Glow, line and heart of the visor. */
  visor: readonly [string, string, string];
  hood: 'point' | 'round';
  /** Colours of the head when it is not dressed like the coat. */
  head?: readonly [string, string, string];
  /** `bare`: no opening with a visor, `front` draws the face. */
  face?: 'bare';
  /** Behind and in front of the hood, over the coat. Tower units, the neck or the hip in the middle. */
  behind?: (c: Ctx) => void;
  front?: (c: Ctx) => void;
  chest?: (c: Ctx) => void;
}

const OUTLINE = '#150a2c';
/** A shape with the dark line every part of the climber has. */
function solid(c: Ctx, color: string, path: (c: Ctx) => void, line = 0.045): void {
  c.beginPath();
  path(c);
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = OUTLINE;
  c.lineWidth = line * 2;
  c.stroke();
  c.fillStyle = color;
  c.fill();
}
const triangle = (...p: number[]) => (c: Ctx): void => { c.moveTo(p[0]!, p[1]!); c.lineTo(p[2]!, p[3]!); c.lineTo(p[4]!, p[5]!); };
const dot = (c: Ctx, x: number, y: number, r: number, color: string): void => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

const night: SkinLook = {
  jacket: ['#ffffff', '#cdbbff'], jacketBack: ['#a08ad8', '#7a64b8'], trousers: ['#7f68d6', '#5a45a8'], trousersBack: ['#54419a', '#3e2f74'],
  boot: '#ff5470', sole: '#ffe3b0', bootBack: '#a04862', soleBack: '#c9a27a', coat: ['#8f74d8', '#dccfff', '#ffffff'], belt: '#ff5470',
  visor: ['#ff9d2e', '#ffab3d', '#fff0c4'], hood: 'point',
};

export const SKIN_LOOKS: Readonly<Record<Exclude<Skin, HeroId>, SkinLook>> = {
  night,
  fox: {
    jacket: ['#ffb066', '#f07a2c'], jacketBack: ['#b85c26', '#8f441c'], trousers: ['#8a4a34', '#5f2f26'], trousersBack: ['#5a2f28', '#41211f'],
    boot: '#fff0dc', sole: '#ffc46b', bootBack: '#b59a86', soleBack: '#a87c46', coat: ['#d9601f', '#ff9a4a', '#ffd3a0'], belt: '#fff0dc',
    visor: ['#ffe27a', '#ffe27a', '#ffffff'], hood: 'round',
    behind: (c) => { solid(c, '#d9601f', triangle(-0.24, -0.36, -0.2, -0.68, 0, -0.44)); },
    front: (c) => {
      solid(c, '#ff9a4a', triangle(-0.02, -0.42, 0.12, -0.69, 0.22, -0.36));
      c.fillStyle = '#fff0dc'; c.beginPath(); triangle(0.05, -0.43, 0.125, -0.59, 0.175, -0.4)(c); c.fill();
      // The white cheek and the nose.
      c.fillStyle = '#fff0dc'; c.beginPath(); c.moveTo(0.02, -0.08); c.quadraticCurveTo(0.2, -0.12, 0.34, -0.1); c.quadraticCurveTo(0.24, 0.05, 0.06, 0.07); c.fill();
      dot(c, 0.33, -0.1, 0.045, OUTLINE);
    },
    chest: (c) => { c.fillStyle = '#fff0dc'; c.beginPath(); c.moveTo(0.02, -0.44); c.quadraticCurveTo(0.24, -0.25, 0.12, 0); c.quadraticCurveTo(0.02, -0.16, 0.02, -0.44); c.fill(); },
  },
  bones: {
    jacket: ['#ffffff', '#d9cfee'], jacketBack: ['#a79bc4', '#857aa6'], trousers: ['#f4ecff', '#cfc2ea'], trousersBack: ['#9488b4', '#766b96'],
    boot: '#4a2f86', sole: '#c46bff', bootBack: '#33215f', soleBack: '#8a4cb4', coat: ['#33205f', '#4a2f86', '#6a48b4'], belt: '#c46bff',
    visor: ['#ff4fa8', '#ff4fa8', '#ffd3ec'], hood: 'round', head: ['#a79bc4', '#efe8fb', '#ffffff'], face: 'bare',
    front: (c) => {
      // A bare skull: a deep eye and a row of teeth.
      dot(c, 0.09, -0.2, 0.105, OUTLINE);
      c.shadowColor = '#ff4fa8'; c.shadowBlur = 8;
      dot(c, 0.11, -0.2, 0.05, '#ff6ab8');
      c.shadowBlur = 0;
      c.fillStyle = OUTLINE;
      for (let i = 0; i < 4; i++) c.fillRect(0.02 + i * 0.055, -0.035, 0.026, 0.1);
      c.beginPath(); triangle(0.205, -0.13, 0.25, -0.13, 0.225, -0.18)(c); c.fill();
    },
    chest: (c) => {
      c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 0.055;
      for (const [y, w] of [[-0.36, 0.13], [-0.25, 0.14], [-0.14, 0.12]] as const) { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0.02, y + 0.06, w, y); c.stroke(); }
      c.beginPath(); c.moveTo(0, -0.42); c.lineTo(0, -0.04); c.stroke();
    },
  },
  cat: {
    jacket: ['#ffe3f4', '#ff9fd4'], jacketBack: ['#c06a9c', '#984a7c'], trousers: ['#8a3a86', '#642764'], trousersBack: ['#5e2760', '#441b48'],
    boot: '#ffffff', sole: '#ff5fc0', bootBack: '#b8a0b8', soleBack: '#a8407e', coat: ['#e0509f', '#ff9fd4', '#ffe3f4'], belt: '#8a3a86',
    visor: ['#a4ff4a', '#a4ff4a', '#f0ffd8'], hood: 'round',
    behind: (c) => { solid(c, '#e0509f', triangle(-0.25, -0.3, -0.22, -0.6, -0.02, -0.46)); },
    front: (c) => {
      solid(c, '#ff9fd4', triangle(0, -0.45, 0.16, -0.62, 0.24, -0.32));
      c.fillStyle = '#8a3a86'; c.beginPath(); triangle(0.08, -0.45, 0.155, -0.54, 0.195, -0.38)(c); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 0.028; c.lineCap = 'round';
      for (const y of [-0.1, -0.03]) { c.beginPath(); c.moveTo(0.16, y); c.lineTo(0.42, y - 0.045 + (y + 0.1) * 1.6); c.stroke(); }
    },
  },
  astro: {
    jacket: ['#ffffff', '#dcd6e8'], jacketBack: ['#aaa2bc', '#857d9a'], trousers: ['#f2eef8', '#c4bcd6'], trousersBack: ['#958da8', '#736c88'],
    boot: '#ff8a3d', sole: '#ffffff', bootBack: '#a85c2e', soleBack: '#a8a0b8', coat: ['#b8b0ca', '#eeeaf6', '#ffffff'], belt: '#ff8a3d',
    visor: ['#ffb13d', '#ffb13d', '#fff0c4'], hood: 'round', face: 'bare',
    front: (c) => {
      // One big golden window instead of a hood.
      solid(c, '#ff9d2e', (p) => p.ellipse(0.09, -0.21, 0.17, 0.2, 0, 0, TAU), 0.03);
      c.fillStyle = '#ffd27a'; c.beginPath(); c.ellipse(0.12, -0.25, 0.1, 0.11, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0.16, -0.3, 0.035, 0.055, 0.5, 0, TAU); c.fill();
      solid(c, '#ff8a3d', (p) => p.rect(-0.21, -0.28, 0.08, 0.16), 0.025);
    },
    chest: (c) => {
      // The pack on the back and the panel on the chest.
      solid(c, '#c4bcd6', (p) => p.rect(-0.36, -0.42, 0.17, 0.36), 0.035);
      c.fillStyle = '#5a4a78'; c.fillRect(0, -0.32, 0.15, 0.13);
      dot(c, 0.045, -0.255, 0.028, '#ff5470'); dot(c, 0.11, -0.255, 0.028, '#a4ff4a');
    },
  },
  gold: {
    jacket: ['#fff6cf', '#ffc94a'], jacketBack: ['#c08a2e', '#966620'], trousers: ['#a8442e', '#7a2c28'], trousersBack: ['#74302a', '#542022'],
    boot: '#fff6cf', sole: '#ff5470', bootBack: '#b89a5a', soleBack: '#a04862', coat: ['#e08a1c', '#ffd35a', '#fff6cf'], belt: '#ff5470',
    visor: ['#ff5470', '#ff5470', '#ffe0e6'], hood: 'point',
    front: (c) => {
      // The comet itself sits at the end of the hood.
      c.shadowColor = '#ffe27a'; c.shadowBlur = 10;
      c.fillStyle = '#ffffff';
      c.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.055 : 0.15, a = (i / 10) * TAU - Math.PI / 2; c.lineTo(-0.36 + r * Math.cos(a), -0.45 + r * Math.sin(a)); }
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#ff5470'; c.beginPath(); triangle(0.02, -0.5, 0.14, -0.47, 0.06, -0.38)(c); c.fill();
    },
    chest: (c) => { c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.035 : 0.09, a = (i / 10) * TAU - Math.PI / 2; c.lineTo(0.03 + r * Math.cos(a), -0.24 + r * Math.sin(a)); } c.fill(); },
  },
};

/** How a trail is drawn while no combo gives it a colour. In a combo the colour of the threshold wins and the shape stays. */
export interface TrailStyle {
  /** From the climber to the end. */
  colours: readonly number[];
  scarf: Pair;
  /** `ribbon`: joined pieces, otherwise single pictures every `every` steps. */
  frame: 'ribbon' | 'spark' | 'star';
  every: number;
  /** The line leaves its middle: sharp turns or a soft wave, tower units. */
  bend: 'none' | 'zigzag' | 'wave';
  swing: number;
  /** Width of the ribbon or size of the pictures against the usual one. */
  wide: number;
  /** Two of them also without a combo. */
  twin: boolean;
}
const usual: TrailStyle = { colours: [0xff5470], scarf: ['#ff8a9c', '#ff3d63'], frame: 'ribbon', every: 1, bend: 'none', swing: 0, wide: 1, twin: false };
export const TRAIL_STYLES: Readonly<Record<TrailLook, TrailStyle>> = {
  ribbon: usual,
  beads: { ...usual, colours: [0xffc46b, 0xff8a5c], scarf: ['#ffd99a', '#ffab3d'], frame: 'spark', every: 2, wide: 1.25 },
  bolt: { ...usual, colours: [0xffe27a, 0xffb13d], scarf: ['#fff3b0', '#ffd23d'], bend: 'zigzag', swing: 0.17, wide: 0.62 },
  sunset: { ...usual, colours: [0xffe27a, 0xff7a5c, 0xff4fa8, 0xa050ff], scarf: ['#ffc46b', '#ff4fa8'], wide: 1.5 },
  helix: { ...usual, colours: [0xa4ff4a, 0xffe27a], scarf: ['#d8ff9a', '#8ae03a'], bend: 'wave', swing: 0.2, wide: 0.6, twin: true },
  stars: { ...usual, colours: [0xffffff, 0xff9fd4, 0xc46bff], scarf: ['#ffe3f4', '#ff9fd4'], frame: 'star', every: 3, bend: 'wave', swing: 0.16, wide: 2.1 },
};

/** Where a line leaves its middle, -1 to 1. `n`: number of the step, so the shape stays where it was drawn. */
export function bent(bend: 'none' | 'zigzag' | 'wave', n: number): number {
  if (bend === 'none') return 0;
  return bend === 'wave' ? Math.sin(n * 0.7) : Math.abs((n % 6) - 3) / 1.5 - 1;
}
