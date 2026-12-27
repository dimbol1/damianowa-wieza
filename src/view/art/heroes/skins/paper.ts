import { cut, facet, oval, stroke, TAU, type Ctx } from '../kit';
import { bird, makePaper, PAPER } from '../paper';
import { bead, blossom, star } from './bits';
import { heart, rays, RAYS, RING, twinkles } from './light';

/** Folded from the morning paper, with a printer's hat. */
const rows = (c: Ctx, x: number, y: number, w: number, n: number, step: number, colour: string, width: number): void => { for (let i = 0; i < n; i++) stroke(c, colour, width, [x, y + i * step, x + w * (i % 3 === 2 ? 0.65 : 1), y + i * step]); };
const PRINT = '#6b6470', BLACK = '#2a2430';
const headliner = makePaper({
  ...PAPER, sheet: '#f7f4ec', fold: '#dedad0', shade: '#bcb7b0', deep: '#918c90', belly: '#ece8de', pleat: '#efebe1', ink: BLACK, inkBack: '#1c1822', red: '#e23b3b', redder: '#a02430', legLight: '#ff8080',
  edge: [BLACK, '#5c5662'], bird: ['#ffffff', '#cfcac4', '#8a858c'],
  crest: (c) => {
    // The hat every child can fold.
    cut(c, '#f7f4ec', [-0.42, -0.66, -0.1, -1.08, 0.3, -0.72], 0.035);
    facet(c, '#cfcac0', [-0.42, -0.66, -0.1, -1.08, -0.12, -0.69]);
    rows(c, 0.0, -0.93, 0.07, 3, 0.055, PRINT, 0.02);
    cut(c, '#ffffff', [-0.46, -0.66, -0.4, -0.78, 0.32, -0.83, 0.36, -0.7], 0.03);
    stroke(c, '#e23b3b', 0.05, [-0.34, -0.725, 0.26, -0.765]);
  },
  headBox: { width: 1.5, height: 1.4, x: 0.55, y: 1.16 },
  overTorso: (c) => { rows(c, 0.03, -0.27, 0.13, 4, 0.06, PRINT, 0.018); stroke(c, BLACK, 0.045, [-0.2, -0.32, -0.08, -0.36]); rows(c, -0.21, -0.24, 0.12, 3, 0.055, PRINT, 0.016); },
  overWing: (c) => {
    c.save(); c.translate(0.02, 0.02); c.rotate(0.55);
    stroke(c, BLACK, 0.095, [-0.72, -0.12, -0.42, -0.12]); stroke(c, BLACK, 0.095, [-0.33, -0.12, 0.1, -0.12]);
    rows(c, -0.75, 0.0, 0.32, 5, 0.062, PRINT, 0.022);
    facet(c, '#8a858c', [-0.36, -0.03, -0.02, -0.03, -0.02, 0.22, -0.36, 0.22]); facet(c, '#4a4450', [-0.36, 0.22, -0.24, 0.06, -0.15, 0.15, -0.08, 0.09, -0.02, 0.22]); oval(c, '#f7f4ec', -0.09, 0.03, 0.03);
    rows(c, 0.05, 0.0, 0.3, 5, 0.062, PRINT, 0.022); rows(c, -0.3, -0.42, 0.34, 4, 0.062, PRINT, 0.022); rows(c, 0.12, -0.42, 0.3, 4, 0.062, PRINT, 0.022);
    c.restore();
  },
  mote: (c) => { cut(c, '#f7f4ec', [-0.14, -0.1, 0.12, -0.13, 0.14, 0.1, -0.1, 0.13], 0.02); stroke(c, BLACK, 0.035, [-0.08, -0.05, 0.07, -0.07]); rows(c, -0.07, 0.01, 0.14, 2, 0.05, PRINT, 0.018); },
});

/** Pink paper and a branch in flower. */
const PETAL = '#fff0f5', PINK = '#ff9dbd', ROSE = '#d8487c';
const sakura = makePaper({
  ...PAPER, sheet: '#fff3f7', fold: '#ffd0df', shade: '#f0a3bf', deep: '#b87494', belly: '#ffe3ec', pleat: '#ffe0ea', red: '#d8487c', redder: '#9c2c58', legLight: '#ff8fb4', ink: '#7c3a52', inkBack: '#552438',
  beak: '#ffc46b', beakDeep: '#e0924a', edge: ['#ff86ae', '#d8487c'],
  crest: (c) => {
    stroke(c, '#150a2c', 0.1, [0.1, -0.72, -0.14, -0.84, -0.5, -0.86]); stroke(c, '#8a5240', 0.05, [0.1, -0.72, -0.14, -0.84, -0.5, -0.86]);
    blossom(c, -0.42, -0.86, 0.12, PINK, ROSE, 0.025, 0.4); blossom(c, 0.12, -0.78, 0.13, PINK, ROSE, 0.025, 0.9); blossom(c, -0.14, -0.87, 0.18, PETAL, ROSE, 0.03);
  },
  headBox: { width: 1.55, height: 1.4, x: 0.62, y: 1.13 },
  overTorso: (c) => blossom(c, 0.1, -0.32, 0.12, PINK, ROSE, 0.02),
  overWing: (c) => {
    stroke(c, '#a8604e', 0.04, [0.8, 0.5, 0.3, 0.08, -0.1, -0.12, -0.55, -0.22]); stroke(c, '#a8604e', 0.028, [0.3, 0.08, 0.18, -0.35]); stroke(c, '#a8604e', 0.028, [-0.1, -0.12, -0.35, -0.48]);
    for (const [x, y, r, k] of [[-0.55, -0.2, 0.15, 0], [-0.34, -0.48, 0.13, 1], [0.17, -0.38, 0.15, 0], [-0.08, -0.08, 0.13, 1], [0.34, 0.06, 0.12, 0]] as const) blossom(c, x, y, r, k ? '#ffffff' : PINK, ROSE, 0, r * 20);
  },
  orbit: (c) => blossom(c, 0, 0, 0.23, PINK, ROSE, 0.03),
  mote: (c) => { cut(c, '#ffb0ca', [-0.12, 0.02, -0.04, -0.1, 0.12, -0.08, 0.08, 0.0, 0.12, 0.07, -0.03, 0.1], 0.018); },
  show: {
    aura: 0xff9dbd, shine: 0.28, rim: '#ffe3ec',
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 4, rx: 1.35, ry: 0.42, y: 1.0, size: 0.6, speed: 0.04, spin: 1.2 },
    motes: { frame: 'art-mote', colours: [0xffffff], every: 4, rise: -0.5, life: 60, size: 0.42 }, burst: { frame: 'art-mote', colours: [0xffffff], count: 9, speed: 4, emblem: 0xff9dbd },
  },
});

/** An old map: the way to the treasure leads over the wing. */
const BURNT = '#6a3d22', BROWN = '#8a5a34', CROSS = '#d8322c';
const map = makePaper({
  ...PAPER, sheet: '#ffe9b8', fold: '#e6c485', shade: '#c0935a', deep: '#8a6440', belly: '#f6d9a0', pleat: '#f8dda6', red: '#8a5a34', redder: '#5a3820', legLight: '#b98250', ink: BURNT, inkBack: '#452616', edge: [BURNT, '#8a5432'], bird: ['#ffe9b8', '#e0b878', '#a87444'],
  crest: (c) => {
    // A captain needs a hat and a patch over one eye.
    stroke(c, '#241820', 0.035, [-0.26, -0.6, 0.3, -0.66]); oval(c, '#241820', 0.13, -0.58, 0.09, 0.085);
    cut(c, '#4a3040', [-0.5, -0.72, -0.44, -0.9, -0.24, -0.86, -0.08, -1.06, 0.12, -0.9, 0.36, -0.94, 0.42, -0.74, -0.04, -0.7], 0.035);
    stroke(c, '#ffd35a', 0.035, [-0.45, -0.74, -0.04, -0.72, 0.38, -0.77]);
    stroke(c, '#fff4de', 0.03, [-0.13, -0.82, 0.05, -0.92]); stroke(c, '#fff4de', 0.03, [-0.13, -0.92, 0.05, -0.82]); oval(c, '#fff4de', -0.04, -0.9, 0.05, 0.045);
  },
  headBox: { width: 1.6, height: 1.38, x: 0.62, y: 1.14 },
  overTorso: (c) => { star(c, BROWN, 0.05, -0.2, 0.15, 4, 0.28); star(c, CROSS, 0.05, -0.2, 0.09, 4, 0.3, 0, 0.785); oval(c, '#ffe9b8', 0.05, -0.2, 0.025); },
  overWing: (c) => {
    for (const [x, y] of [[-0.52, -0.32], [-0.38, -0.34]] as const) { stroke(c, BROWN, 0.028, [x - 0.09, y + 0.09, x, y - 0.05, x + 0.09, y + 0.09]); }
    c.setLineDash([0.075, 0.075]); c.lineCap = 'butt'; c.strokeStyle = CROSS; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.6, 0.38); c.bezierCurveTo(0.2, 0.3, 0.3, -0.05, 0.05, 0.02); c.bezierCurveTo(-0.3, 0.12, -0.25, -0.1, -0.5, -0.1); c.stroke(); c.setLineDash([]);
    stroke(c, CROSS, 0.075, [-0.74, -0.2, -0.56, -0.04]); stroke(c, CROSS, 0.075, [-0.74, -0.04, -0.56, -0.2]);
    c.strokeStyle = BROWN; c.lineWidth = 0.022; c.beginPath(); c.arc(0.12, -0.42, 0.13, 0, TAU); c.stroke(); star(c, BROWN, 0.12, -0.42, 0.17, 4, 0.25);
    stroke(c, BROWN, 0.022, [-0.2, -0.24, -0.13, -0.28, -0.07, -0.24, 0.0, -0.28]);
  },
  mote: (c) => { bead(c, '#ffc93d', 0, 0, 0.12); c.strokeStyle = '#b8781e'; c.lineWidth = 0.02; c.beginPath(); c.arc(0, 0, 0.08, 0, TAU); c.stroke(); },
  show: { aura: 0xffc868, shine: 0.24, rim: '#fff0c4' },
});

/** Coloured glass in lead, with light behind it. */
const LEAD = '#2c1c3c', GLASS = ['#ff5a6e', '#ffb03a', '#ffe06a', '#ff7ab0', '#a65cf0', '#e23d7a', '#ffc94a', '#6cc85c', '#ff8a3d', '#c878f5', '#ff5a6e', '#ffd86a'];
const glass = makePaper({
  ...PAPER, sheet: '#ffe99a', fold: '#ffb43e', shade: '#e85a80', deep: '#8a3f9c', belly: '#a5dc6e', pleat: '#ffd86a', red: '#ff5a6e', redder: '#b0305a', legLight: '#ffb03a', ink: '#a03cc0', inkBack: '#5a2470', beak: '#ffb03a', beakDeep: '#e0602e',
  edge: ['#ffd35a', '#b04ae0'], bird: ['#ffe27a', '#ff7ab0', '#a65cf0'], pane: (n) => GLASS[n]!,
  behindHead: (c) => {
    // A round window stands behind the head like a halo.
    c.save(); c.translate(-0.06, -0.6);
    oval(c, '#150a2c', 0, 0, 0.47); oval(c, '#ffd35a', 0, 0, 0.43); oval(c, LEAD, 0, 0, 0.385);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, b = ((i + 0.84) / 10) * TAU; facet(c, GLASS[(i * 3) % 12]!, [Math.cos(a) * 0.15, Math.sin(a) * 0.15, Math.cos(a) * 0.36, Math.sin(a) * 0.36, Math.cos((a + b) / 2) * 0.38, Math.sin((a + b) / 2) * 0.38, Math.cos(b) * 0.36, Math.sin(b) * 0.36, Math.cos(b) * 0.15, Math.sin(b) * 0.15]); }
    c.restore();
  },
  headBox: { width: 1.55, height: 1.4, x: 0.62, y: 1.15 },
  crest: (c) => { cut(c, '#ff5a6e', [-0.3, -0.86, 0.0, -0.84, 0.2, -0.72, -0.08, -0.69], 0.03); facet(c, '#ffb03a', [-0.3, -0.86, 0.2, -0.72, -0.08, -0.69]); },
  overTorso: (c) => { for (const p of [[-0.02, -0.56, -0.02, 0, -0.16, 0.12], [-0.02, 0, 0.26, -0.14], [-0.02, 0, 0.1, 0.14], [-0.02, 0, -0.3, -0.12], [-0.02, -0.34, 0.2, -0.38]]) stroke(c, LEAD, 0.026, p); star(c, '#ffffff', 0.1, -0.23, 0.08, 4, 0.3); },
  overWing: (c) => {
    const x = 0.92, y = 0.62, tips = [[-1, -0.02], [-0.96, -0.3], [-0.82, -0.54], [-0.6, -0.7], [-0.32, -0.8], [0.0, -0.8], [0.3, -0.7]] as const;
    for (const [a, b] of tips) stroke(c, LEAD, 0.03, [x, y, a, b]);
    for (const k of [0.17, 0.45, 0.68]) stroke(c, LEAD, 0.028, tips.flatMap(([a, b], i) => { const r = k + (i % 2 && k > 0.2 ? 0.06 : 0); return [a + (x - a) * r, b + (y - b) * r]; }));
    facet(c, 'rgba(255,255,255,.34)', [-0.62, -0.3, -0.42, -0.44, 0.24, 0.12, 0.18, 0.18]);
  },
  mote: (c) => { cut(c, '#ff7ab0', [-0.12, 0.06, 0.02, -0.14, 0.13, 0.08], 0.02); facet(c, '#ffd86a', [0.02, -0.14, 0.13, 0.08, 0.02, 0.07]); },
  // The window of a whole cathedral turns behind him and throws its colours around.
  extra: [RAYS, RING, { name: 'art-halo', width: 2, height: 2, draw: (c) => {
    c.globalAlpha = 0.78;
    for (const [r0, r1, n, k] of [[0.2, 0.46, 8, 1], [0.5, 0.92, 16, 5]] as const) for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.03, b = ((i + 1) / n) * TAU - 0.03, m = (a + b) / 2;
      facet(c, GLASS[(i * k + n) % 12]!, [Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1 * 0.9, Math.sin(a) * r1 * 0.9, Math.cos(m) * r1, Math.sin(m) * r1, Math.cos(b) * r1 * 0.9, Math.sin(b) * r1 * 0.9, Math.cos(b) * r0, Math.sin(b) * r0]);
    }
    c.globalAlpha = 1; c.strokeStyle = '#ffd35a'; for (const [r, w] of [[0.96, 0.035], [0.48, 0.03], [0.19, 0.03]] as const) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  } }],
  show: {
    aura: 0xff9a6a, shine: 0.5, rim: '#ffd35a', crisp: false, ring: [0xffe27a, 0xff5a8a, 0xa65cf0],
    fx: [rays([0xff5a6e, 0xffc94a, 0xa65cf0, 0xff7ab0], 5, 0.75, 0.006), { frame: 'art-halo', x: -0.05, y: -0.25, width: 2.9, height: 2.9, move: 'turn', colours: [0xffffff], speed: -0.008, alpha: 0.8 }, heart(0.1, -0.15, 1.1, [0xffd86a, 0xff7ab0]), ...twinkles([0xffffff, 0xffe27a], [[-0.75, -0.75, 1], [0.15, -0.75, 0.8], [-0.35, 0.1, 0.8]])],
  },
});

/** Foil that takes every warm colour of the light, and a train of it. */
const FOIL = ['#ffffff', '#ffc2e4', '#ffe9a0', '#e6ffb8', '#ffd0ee', '#d9b8ff', '#fff6d0', '#ffb8d8', '#eaffc8', '#e0c4ff', '#ffffff', '#ffd6a8'];
const RAINBOW = [0xff6ac0, 0xff9a6a, 0xffe27a, 0xb8f05a, 0xc88aff] as const;
const holo = makePaper({
  extra: [RAYS, RING],
  ...PAPER, sheet: '#ffffff', fold: '#ffd0ee', shade: '#d9b8ff', deep: '#a886d8', belly: '#e9ffc4', pleat: '#ffffff', red: '#ff6ac0', redder: '#b03ae0', legLight: '#ffe27a', ink: '#9a4ae0', inkBack: '#6430a0', beak: '#ffe27a', beakDeep: '#ffab5a',
  edge: ['#ff6ac0', '#b8f05a'], bird: ['#ffffff', '#ffc2e4', '#b890ff'], pane: (n) => FOIL[n]!,
  crest: (c) => {
    // Five rays with stars at their ends.
    for (const [x, y, col] of [[-0.52, -0.74, '#d9b8ff'], [-0.42, -0.94, '#ff8ad0'], [-0.2, -1.07, '#ffe27a'], [0.06, -1.04, '#d4ff7a']] as const) { stroke(c, '#150a2c', 0.075, [-0.05, -0.72, x, y]); stroke(c, col, 0.035, [-0.05, -0.72, x, y]); star(c, col, x, y, 0.1, 4, 0.36, 0.022); }
    cut(c, '#ff8ad0', [-0.24, -0.72, -0.06, -0.8, 0.2, -0.72, -0.08, -0.68], 0.025);
  },
  headBox: { width: 1.65, height: 1.5, x: 0.7, y: 1.25 },
  overTorso: (c) => { star(c, '#ff6ac0', 0.08, -0.22, 0.14, 4, 0.34); star(c, '#ffffff', 0.08, -0.22, 0.07, 4, 0.34); },
  overWing: (c) => {
    c.globalAlpha = 0.75; for (const [x, y, r] of [[-0.6, -0.28, 0.16], [-0.25, -0.5, 0.12], [0.15, -0.42, 0.15], [-0.18, -0.08, 0.13], [0.3, 0.02, 0.1], [-0.62, 0.02, 0.08]] as const) star(c, '#ffffff', x, y, r, 4, 0.22);
    c.globalAlpha = 0.5; facet(c, '#ffffff', [-0.9, -0.12, -0.72, -0.3, 0.5, 0.36, 0.46, 0.4]); facet(c, '#ffffff', [-0.46, -0.76, -0.36, -0.79, 0.62, 0.32, 0.58, 0.34]);
  },
  orbit: (c) => bird(c, '#ffffff', '#ffd0ee', '#c49aff'),
  show: {
    aura: 0xffa0e0, shine: 0.6, rim: '#ffffff', crisp: false, echo: [0xff6ac0, 0xffe27a, 0xb8f05a], ring: [0xffffff, 0xff8ad0, 0xffe27a, 0xb8f05a],
    rimCycle: { colours: RAINBOW, speed: 0.03 }, foil: { colours: [0xffffff, 0xffb0dc, 0xffeaa0, 0xd8ff9a, 0xd8b0ff], speed: 0.03 },
    fx: [rays(RAINBOW, 5.2, 0.8, 0.008), rays(RAINBOW, 3.9, 0.7, -0.013, -0.1, 2.5), heart(0.05, -0.1, 1.2, RAINBOW, 0.6), ...twinkles([0xffffff, 0xffe27a, 0xffb0e0], [[-0.85, -0.85, 1.3], [0.2, -0.95, 1], [-0.4, -0.45, 1], [0.1, 0.1, 0.8], [-1.1, -0.35, 1]])],
    fountain: { frame: 'star', x: -0.1, y: -0.9, every: 150, long: 30, speed: 6, wide: 7, life: 46, size: 0.7, colours: RAINBOW },
    tail: { frame: 'star', colours: [0xff6ac0, 0xff9a7a, 0xffe27a, 0xb8f05a, 0xc88aff], pieces: 15, step: 0.12, from: 0.6, to: 0.5, lift: 0.006, wave: 0.005 },
    motes: { frame: 'star', colours: [0xffffff, 0xff8ad0, 0xffe27a, 0xc8ff7a, 0xd0a0ff], every: 3, rise: -0.5, life: 48, size: 0.5 },
    burst: { frame: 'star', colours: [0xff8ad0, 0xffe27a, 0xc8ff7a], count: 9, speed: 5, emblem: 0xffa0e0 },
  },
});

export const paperSkins = { headliner, sakura, map, glass, holo } as const;
