import { ball, cut, down, facet, oval, scaleOf, solid, stroke, type Ctx } from '../kit';
import { GOLEM, makeGolem, type GolemLook } from '../golem';
import { bead, crystal, drips, flag, star } from './bits';
import { heart, rays, RAYS, RING, twinkles } from './light';

const LEDGE = { width: 1.75, height: 1.5, x: 0.85, y: 1.1 } as const, TALL = { width: 1.5, height: 1.6, x: 0.72, y: 1.3 } as const;

/** A builder's work of one afternoon. */
const SHELL = '#ffd9cf', CORAL = '#ff7a5c';
const shell = (c: Ctx, x: number, y: number, r: number): void => { solid(c, SHELL, () => { c.beginPath(); c.moveTo(x, y + r * 0.8); c.lineTo(x - r, y - r * 0.1); c.quadraticCurveTo(x - r * 0.9, y - r, x, y - r); c.quadraticCurveTo(x + r * 0.9, y - r, x + r, y - r * 0.1); c.closePath(); }, 0.02); for (const k of [-0.6, 0, 0.6]) stroke(c, '#e88a78', r * 0.14, [x, y + r * 0.6, x + k * r, y - r * 0.6]); };
/** A round tower with teeth, its foot at x, y. */
const tower = (c: Ctx, x: number, y: number, half: number, tall: number): void => {
  const t = half * 0.5, top = y - tall;
  cut(c, down(c, top, y, '#ffeebc', '#e2b46a'), [x - half, y, x - half, top, x - half * 0.5, top, x - half * 0.5, top + t, x - half * 0.2, top + t, x - half * 0.2, top, x + half * 0.25, top, x + half * 0.25, top + t, x + half * 0.55, top + t, x + half * 0.55, top, x + half, top, x + half, y], 0.03);
  facet(c, 'rgba(150,96,44,.35)', [x - half, y, x - half, top, x - half * 0.5, top, x - half * 0.5, y]);
  oval(c, '#8a5a34', x + half * 0.2, y - tall * 0.42, half * 0.2, tall * 0.16);
};
const sandcastle = makeGolem({
  ...GOLEM, light: '#fff2c8', stone: '#f0cf8e', mid: '#cda868', dark: '#c79c58', deep: '#8f6a3c', belly: '#ffe6ac', brow: '#5a3a28', rune: '#ff9a3a', runeGlow: '#ff8a2a', heart: ['#ff8a5a', '#ff8a5c', '#ffd0b8'],
  tuft: (c, x, y, wide, tall) => { if (wide > 0.22) { for (const k of [-0.62, 0, 0.62]) tower(c, x + k * wide, y + tall * 0.5, wide * 0.3, tall * (k ? 1.7 : 2.4)); } else if (y < 0) shell(c, x, y, 0.11); else { shell(c, x + 0.03, y + 0.05, 0.1); } },
  top: (c) => { tower(c, -0.19, -0.3, 0.1, 0.2); tower(c, 0.17, -0.3, 0.09, 0.18); tower(c, -0.01, -0.34, 0.13, 0.28); flag(c, 0.0, -0.6, 0.27, CORAL, '#d04a3c'); },
  headBox: { width: 1.4, height: 1.55, x: 0.62, y: 1.27 }, torsoBox: LEDGE,
  overTorso: (c) => { star(c, CORAL, -0.3, -0.34, 0.15, 5, 0.5, 0.025, -1.2); for (const [x, y] of [[-0.3, -0.34], [-0.27, -0.42], [-0.23, -0.31], [-0.36, -0.29]] as const) oval(c, '#ffd0b8', x, y, 0.014); },
  overOrbit: (c) => shell(c, 0.02, 0.0, 0.1),
  leaf: (c) => shell(c, 0, 0, 0.12),
  show: { aura: 0xffc868, rim: '#fff0c8' },
});

/** The mountain in January. */
const snow = (c: Ctx, x: number, y: number, wide: number, tall: number): void => {
  for (const k of [-0.65, -0.2, 0.3, 0.7]) cut(c, '#e6dcff', [x + k * wide - 0.035, y, x + k * wide + 0.035, y, x + k * wide, y + tall * (k < 0 ? 1.5 : 1.1)], 0.018);
  solid(c, down(c, y - tall, y + tall * 0.6, '#ffffff', '#d8ccf2'), () => { c.beginPath(); c.moveTo(x - wide, y + tall * 0.2); c.quadraticCurveTo(x - wide * 0.95, y - tall, x - wide * 0.2, y - tall * 1.05); c.quadraticCurveTo(x + wide * 0.9, y - tall * 1.1, x + wide, y + tall * 0.2); c.quadraticCurveTo(x + wide * 0.6, y + tall * 0.7, x + wide * 0.3, y + tall * 0.25); c.quadraticCurveTo(x, y + tall * 0.8, x - wide * 0.35, y + tall * 0.25); c.quadraticCurveTo(x - wide * 0.7, y + tall * 0.7, x - wide, y + tall * 0.2); }, 0.03);
};
const flake = (c: Ctx, r: number, line = 0.03): void => { for (const [colour, w] of [['#150a2c', line * 2.2], ['#ffffff', line]] as const) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI, x = Math.cos(a) * r, y = Math.sin(a) * r; stroke(c, colour, w, [-x, -y, x, y]); } };
const snowcap = makeGolem({
  ...GOLEM, light: '#ffffff', stone: '#d9d0e6', mid: '#aca0c0', dark: '#a094b8', deep: '#665a80', belly: '#ece6f5', brow: '#352a48', fresh: '#7cc87a', moss: '#4a9c5c', under: '#2c6a44',
  tuft: snow,
  top: (c) => {
    // A small fir under snow.
    stroke(c, '#150a2c', 0.1, [-0.04, -0.4, -0.04, -0.48]); stroke(c, '#8a5a3a', 0.05, [-0.04, -0.38, -0.04, -0.48]);
    for (const [y, w, h] of [[-0.44, 0.21, 0.18], [-0.56, 0.16, 0.17], [-0.68, 0.11, 0.15]] as const) { cut(c, '#4a9c5c', [-0.04 - w, y, -0.04, y - h, -0.04 + w, y], 0.026); facet(c, '#7cc87a', [-0.04, y - h, -0.04 + w, y, 0.0, y]); facet(c, '#ffffff', [-0.04 - w * 0.5, y - h * 0.5, -0.04, y - h, -0.04 + w * 0.5, y - h * 0.5, -0.04 + w * 0.2, y - h * 0.36, -0.04 - w * 0.1, y - h * 0.5]); }
    star(c, '#ffd35a', -0.04, -0.87, 0.075, 5, 0.45, 0.02);
  },
  headBox: { width: 1.35, height: 1.55, x: 0.62, y: 1.26 }, torsoBox: LEDGE,
  overTorso: (c) => {
    // Somebody gave him a scarf.
    cut(c, '#c8283c', [-0.24, -0.62, -0.42, -0.2, -0.26, -0.14, -0.1, -0.58], 0.03); for (const k of [0.3, 0.62]) stroke(c, '#ffffff', 0.045, [-0.25 - k * 0.17, -0.6 + k * 0.42, -0.1 - k * 0.15, -0.56 + k * 0.42]);
    cut(c, '#ff4a5a', [-0.3, -0.72, 0.36, -0.68, 0.36, -0.54, -0.28, -0.56], 0.03); for (const x of [-0.16, 0.02, 0.2]) stroke(c, '#ffffff', 0.05, [x, -0.69, x - 0.02, -0.57]);
  },
  leaf: (c) => flake(c, 0.13),
  show: { aura: 0xe8d8ff, shine: 0.3, rim: '#ffffff', motes: { frame: 'art-leaf', colours: [0xffffff], every: 5, rise: -0.6, life: 66, size: 0.4 } },
});

/** Chocolate, icing and marshmallows. */
const ICING = '#ffe3f0', ROSY = '#ff9ec6', SUGAR = ['#ffe27a', '#ff5a8a', '#b8f05a', '#ffffff', '#ff9a3d'];
const sprinkles = (c: Ctx, x: number, y: number, wide: number, tall: number, n: number): void => { for (let i = 0; i < n; i++) { const a = i * 2.4, px = x + Math.cos(a) * wide * 0.72 * ((i % 3) + 1) / 3, py = y + Math.sin(a) * tall * 0.4 - tall * 0.3; stroke(c, SUGAR[i % 5]!, 0.032, [px - 0.022 * Math.cos(a), py - 0.022 * Math.sin(a), px + 0.022 * Math.cos(a), py + 0.022 * Math.sin(a)]); } };
const mallow = (c: Ctx, x: number, y: number, s: number, turn: number): void => { c.save(); c.translate(x, y); c.rotate(turn); solid(c, down(c, -s, s, '#ffffff', '#ffd8e4'), () => { c.beginPath(); c.roundRect(-s, -s * 0.8, s * 2, s * 1.6, s * 0.45); }, 0.024); oval(c, '#ffffff', 0, -s * 0.42, s * 0.72, s * 0.24); c.restore(); };
const rocky = makeGolem({
  ...GOLEM, light: '#e8ac78', stone: '#b9774a', mid: '#8c5636', dark: '#84502f', deep: '#4c2a1c', belly: '#cf8f5c', brow: '#3a1c18', rune: '#ffd35a', runeGlow: '#ffb03a', heart: ['#ff5a8a', '#ff5a8a', '#ffc2d8'],
  tuft: (c, x, y, wide, tall) => { drips(c, x, y, wide * 1.05, tall * 1.1, ICING, ROSY); sprinkles(c, x, y, wide, tall, wide > 0.22 ? 11 : 6); },
  top: (c) => {
    // Cream and a cherry.
    for (const [y, w, h] of [[-0.42, 0.2, 0.09], [-0.52, 0.145, 0.08], [-0.6, 0.085, 0.065]] as const) ball(c, down(c, y - h, y + h, '#ffffff', '#ffd3e4'), -0.03, y, w, h, 0.026);
    bead(c, '#f0304a', -0.03, -0.69, 0.085, 0.026); stroke(c, '#4a8a3c', 0.026, [-0.03, -0.76, 0.03, -0.84, 0.11, -0.87]);
  },
  headBox: { width: 1.35, height: 1.55, x: 0.62, y: 1.26 }, torsoBox: LEDGE,
  overTorso: (c) => { mallow(c, -0.38, -0.32, 0.085, 0.4); mallow(c, 0.3, -0.24, 0.07, -0.5); mallow(c, -0.12, -0.02, 0.07, 0.2); },
  overOrbit: (c) => mallow(c, 0.03, 0.03, 0.09, 0.3),
  leaf: (c) => mallow(c, 0, 0, 0.1, 0.4),
  show: { aura: 0xff9ec6, shine: 0.28, rim: '#ffe9d8', burst: { frame: 'art-mote', colours: [0xffffff], count: 9, speed: 6, emblem: 0xff9ec6 } },
});

/** Not quite cold yet. */
const lava = (c: Ctx, width: number, points: readonly number[]): void => { c.save(); c.shadowColor = '#ff5a1e'; c.shadowBlur = 0.14 * scaleOf(c); stroke(c, '#ff7a24', width, points); c.restore(); stroke(c, '#ffe27a', width * 0.45, points); };
const EMBER = [0xff5a1f, 0xff9a2a, 0xffd23d, 0xff9a2a] as const;
const hothead = makeGolem({
  extra: [RAYS, RING],
  ...GOLEM, light: '#c9b0b4', stone: '#8d727c', mid: '#6a5260', dark: '#5f4856', deep: '#3a2838', belly: '#a2868e', brow: '#2a1420', rune: '#ffb03a', runeGlow: '#ff5a1e', runeCore: '#fff0a8', eye: '#fff6c8', heart: ['#ff5a1e', '#ff8a24', '#ffe98a'],
  tuft: (c, x, y, wide, tall) => { c.save(); c.shadowColor = '#ff5a1e'; c.shadowBlur = 0.14 * scaleOf(c); drips(c, x, y, wide, tall * 1.1, '#ffe27a', '#ff4a1e'); c.restore(); stroke(c, '#fff6c0', 0.03, [x - wide * 0.45, y - tall * 0.5, x + wide * 0.35, y - tall * 0.55]); },
  top: (c) => {
    // A volcano instead of a tree.
    cut(c, '#7d6470', [-0.3, -0.33, -0.13, -0.62, 0.07, -0.62, 0.24, -0.34], 0.032); facet(c, '#b09aa2', [0.0, -0.62, 0.07, -0.62, 0.24, -0.34, 0.08, -0.35]);
    lava(c, 0.05, [-0.06, -0.6, -0.1, -0.48, -0.05, -0.38]); lava(c, 0.04, [0.03, -0.6, 0.07, -0.46]);
    ball(c, '#ff8a24', -0.03, -0.62, 0.1, 0.035, 0.022); oval(c, '#fff0a8', -0.03, -0.625, 0.065, 0.018);
  },
  headBox: { width: 1.35, height: 1.4, x: 0.62, y: 1.1 }, torsoBox: LEDGE,
  overLimb: (c, limb, back, long) => {
    if (back) return;
    if (limb === 'forearm') { lava(c, 0.035, [0.18, 0.08, 0.08, 0.2, 0.16, 0.32]); lava(c, 0.03, [-0.17, 0.2, -0.08, 0.3]); } else if (limb === 'shin') lava(c, 0.032, [0.06, 0.02, -0.02, 0.12, 0.05, long - 0.16]); else if (limb === 'thigh') lava(c, 0.032, [-0.06, 0.06, 0.04, 0.16, -0.02, 0.3]); else lava(c, 0.03, [0.04, -0.02, -0.03, 0.1, 0.03, 0.2]);
  },
  overTorso: (c) => { lava(c, 0.036, [0.2, -0.36, 0.34, -0.4, 0.4, -0.52]); lava(c, 0.034, [-0.26, -0.3, -0.18, -0.16, -0.24, -0.04]); },
  overOrbit: (c) => { lava(c, 0.036, [-0.15, 0.06, -0.02, -0.02, 0.05, 0.1, 0.15, 0.04]); },
  show: {
    aura: 0xff6a24, shine: 0.62, rim: '#ffffff', crisp: false, rimCycle: { colours: EMBER, speed: 0.045 }, crown: { colours: [0xff5a1f, 0xff8a24, 0xffc23d, 0xff8a24, 0xff5a1f], count: 5, size: 1.25 }, ring: [0xffe27a, 0xff8a2a, 0xff3d1f],
    // The volcano is awake.
    fountain: { frame: 'show-flame', x: 0.06, y: -1.15, every: 100, long: 36, speed: 9, wide: 5, life: 40, size: 0.75, colours: [0xfff0a8, 0xffb03d, 0xff5a1f] },
    fx: [rays([0xff5a1f, 0xff9a2a], 4.6, 0.55, 0.005), heart(0.05, -0.2, 1.5, EMBER, 0.8, 0.13), heart(0.05, -1, 1, EMBER, 0.7, 0.17), { frame: 'show-flame', x: -0.42, y: -0.5, width: 0.7, height: 1.15, move: 'flare', colours: EMBER, speed: 0.33, alpha: 0.75 }, { frame: 'show-flame', x: 0.42, y: -0.45, width: 0.6, height: 0.95, move: 'flare', colours: EMBER, speed: 0.37, alpha: 0.7, phase: 2 }],
    motes: { frame: 'show-flame', colours: [0xffd97a, 0xff8a2a, 0xff5a1f], every: 4, rise: 2, life: 40, size: 0.36 }, burst: { frame: 'art-mote', colours: [0xffffff], count: 10, speed: 7, emblem: 0xff7a24 },
  },
});

/** Plain outside, a treasure inside. */
type Trio = readonly [string, string, string];
const VIOLET: Trio = ['#f6dcff', '#b56af0', '#6a2cb0'], BLUSH: Trio = ['#ffe3f4', '#ff7ac8', '#a82c88'], VEIN = '#ffd35a';
const tint = (v: number): Trio => (v ? BLUSH : VIOLET);
const bunch = (c: Ctx, x: number, y: number, s: number): void => { for (const [dx, tall, wide, turn, v] of [[-0.6, 0.62, 0.2, -0.75, 1], [0.6, 0.6, 0.2, 0.7, 1], [-0.3, 0.92, 0.22, -0.32, 0], [0.34, 0.86, 0.22, 0.34, 0], [0, 1.1, 0.25, 0.02, 1]] as const) crystal(c, x + dx * s * 0.6, y, tall * s, wide * s, turn, ...tint(v), 0.022); };
const PRISM = [0xff7ac8, 0xffd35a, 0xd080ff, 0xa050f0] as const;
const geodeLook: GolemLook = {
  ...GOLEM, light: '#ffffff', stone: '#ddd2e8', mid: '#a99cba', dark: '#9e8fb2', deep: '#5c4a78', belly: '#efe6f6', brow: '#38205a', rune: VEIN, runeGlow: '#ffb03a', runeCore: '#fff6d0', eye: '#ffffff', heart: ['#ff7ac8', '#ff8ad4', '#ffe3f4'],
  tuft: (c, x, y, wide, tall) => bunch(c, x, y + tall * 0.6, wide * (wide > 0.22 ? 1.45 : 1.25)),
  top: (c) => bunch(c, -0.02, -0.33, 0.48),
  headBox: TALL, torsoBox: { width: 1.75, height: 1.6, x: 0.85, y: 1.2 },
  overTorso: (c) => {
    // The broken side of the stone: gold on the edge, crystals within.
    cut(c, VEIN, [-0.1, -0.52, 0.08, -0.62, 0.3, -0.5, 0.33, -0.28, 0.18, -0.12, -0.04, -0.16, -0.14, -0.34], 0.025); facet(c, '#4a1c80', [-0.06, -0.49, 0.08, -0.57, 0.26, -0.47, 0.29, -0.29, 0.16, -0.16, -0.02, -0.19, -0.1, -0.34]);
    c.save(); c.beginPath(); c.moveTo(-0.06, -0.49); for (const [x, y] of [[0.08, -0.57], [0.26, -0.47], [0.29, -0.29], [0.16, -0.16], [-0.02, -0.19], [-0.1, -0.34]] as const) c.lineTo(x, y); c.clip();
    for (const [x, y, turn, v] of [[-0.12, -0.36, 1.5, 1], [-0.04, -0.52, 2.4, 0], [0.12, -0.6, 3.1, 1], [0.3, -0.48, -2.3, 0], [0.32, -0.28, -1.5, 1], [0.16, -0.12, -0.3, 0], [0.0, -0.15, 0.6, 1]] as const) crystal(c, x, y, 0.19, 0.06, turn, ...tint(v), 0.008);
    c.restore();
    c.save(); c.shadowColor = '#ff9ae0'; c.shadowBlur = 0.2 * scaleOf(c); star(c, '#ffffff', 0.1, -0.36, 0.12, 4, 0.32); c.restore();
  },
  overLimb: (c, limb, back) => { if (back) return; if (limb === 'forearm') stroke(c, VEIN, 0.028, [0.2, 0.06, 0.08, 0.2, 0.14, 0.34, 0.06, 0.42]); else if (limb === 'shin') crystal(c, -0.06, 0.02, 0.2, 0.05, -0.3, ...VIOLET, 0.018); else if (limb === 'thigh') stroke(c, VEIN, 0.026, [-0.1, 0.02, 0.02, 0.14, -0.04, 0.3]); },
  // Halves of small geodes circle around him.
  overOrbit: (c) => { oval(c, VEIN, 0, 0, 0.145, 0.13); oval(c, '#4a1c80', 0, 0, 0.115, 0.1); for (const a of [0.3, 1.6, 2.9, 4.1, 5.3]) crystal(c, Math.cos(a) * 0.1, Math.sin(a) * 0.09, 0.09, 0.028, a - Math.PI / 2, ...tint(+(a > 2)), 0.005); oval(c, '#ffffff', 0, 0, 0.025); },
  leaf: (c) => crystal(c, 0, 0.13, 0.27, 0.06, 0, ...BLUSH, 0.018),
  mote: (c) => crystal(c, 0, 0.13, 0.27, 0.07, 0, ...VIOLET, 0.018),
  // A crown of crystals as tall as he is.
  extra: [RAYS, RING, { name: 'art-halo', width: 2.6, height: 2.6, draw: (c) => {
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 0.72, tall = [0.52, 0.3, 0.4][i % 3]!; crystal(c, Math.cos(a) * r, Math.sin(a) * r, tall, 0.075 + (i % 3 ? 0 : 0.025), a + Math.PI / 2, ...tint(i % 2), 0.022); }
    c.strokeStyle = '#150a2c'; c.lineWidth = 0.11; c.beginPath(); c.arc(0, 0, 0.72, 0, Math.PI * 2); c.stroke(); c.strokeStyle = VEIN; c.lineWidth = 0.055; c.stroke();
  } }],
  show: {
    aura: 0xd080ff, shine: 0.62, rim: '#ffffff', crisp: false, rimCycle: { colours: PRISM, speed: 0.028 }, echo: [0xff7ac8, 0xb56af0, 0xffd35a], ring: [0xffffff, 0xff9ae0, 0xa050f0],
    fx: [rays(PRISM, 5.2, 0.8, 0.007), { frame: 'art-halo', x: 0, y: -0.2, width: 3.1, height: 3.1, move: 'turn', colours: [0xffffff], speed: -0.009, alpha: 1 }, heart(0.1, -0.2, 1.4, PRISM, 0.75), ...twinkles([0xffffff, 0xffd0f4], [[0.02, -1.35, 1.3], [-0.45, -0.75, 1], [0.35, -0.95, 0.9], [-0.95, -0.9, 0.9], [0.9, 0.2, 0.9]])],
    fountain: { frame: 'star', x: 0, y: -1.2, every: 140, long: 30, speed: 6.5, wide: 6, life: 46, size: 0.7, colours: [0xffffff, 0xff9ae0, 0xffd97a, 0xd0a0ff] },
    motes: { frame: 'star', colours: [0xffffff, 0xff9ae0, 0xffd97a, 0xd0a0ff], every: 4, rise: 0.6, life: 50, size: 0.46 }, burst: { frame: 'art-mote', colours: [0xffffff], count: 11, speed: 6.5, emblem: 0xff9ae0 },
  },
};
const geode = makeGolem(geodeLook);

export const golemSkins = { sandcastle, snowcap, rocky, hothead, geode } as const;
