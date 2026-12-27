import { across, ball, cut, down, facet, oval, solid, stroke, TAU, type Ctx } from '../kit';
import { cog, makeOwl, OWL_LOOK } from '../owl';
import { bead, gem, star } from './bits';
import { BEAM, heart, rays, RAYS, RING, twinkles } from './light';

/** The twelfth lamp stands right above the head: hats stay low, or lean into the gap between two lamps. */
const leaf = (c: Ctx, x: number, y: number, long: number, turn: number): void => { c.save(); c.translate(x, y); c.rotate(turn); solid(c, down(c, -long * 0.3, long * 0.3, '#c8ea7a', '#5a963c'), () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * 0.4, -long * 0.42, long, 0); c.quadraticCurveTo(long * 0.4, long * 0.42, 0, 0); }, 0.022); stroke(c, '#3c6a2c', 0.016, [long * 0.1, 0, long * 0.8, 0]); c.restore(); };
/** What hangs on the rod of the pendulum. */
const rod = (c: Ctx, colour: string): void => { stroke(c, '#150a2c', 0.1, [0, -0.02, 0, 0.6]); stroke(c, colour, 0.045, [0, -0.02, 0, 0.6]); };

/** Carved in the mountains, with a small bird behind the door. */
const cuckoo = makeOwl({
  ...OWL_LOOK, pale: '#ffdca6', brass: '#d89a58', old: '#96602f', dark: '#5a3218', copper: '#c2703a', rust: '#7c3e20', brow: '#8fc85a', window: '#4a2414', pin: '#d83a2c',
  belly: (c) => {
    // The door is open and the bird is out.
    facet(c, '#fff0c8', [-0.13, -0.13, 0.13, -0.13, 0.13, 0.15, -0.13, 0.15]); facet(c, '#3a1c14', [-0.1, -0.1, 0.1, -0.1, 0.1, 0.15, -0.1, 0.15]);
    cut(c, '#ff5a45', [-0.1, 0.12, -0.08, -0.03, 0.02, -0.09, 0.1, -0.02, 0.1, 0.08, 0.04, 0.13], 0.014); cut(c, '#ffc93d', [0.09, -0.03, 0.21, 0.02, 0.09, 0.05], 0.014); oval(c, '#ffffff', 0.045, -0.025, 0.028); oval(c, '#150a2c', 0.052, -0.025, 0.014);
  },
  headBox: { width: 1.5, height: 1.25, x: 0.7, y: 0.92 },
  behindHead: (c) => { leaf(c, -0.36, -0.42, 0.34, -2.5); leaf(c, 0.36, -0.42, 0.3, -0.7); },
  overHead: (c) => {
    // A roof of shingles over the brow.
    c.translate(0, 0.05);
    cut(c, down(c, -0.7, -0.36, '#ff8a5c', '#b0402c'), [0.04, -0.7, 0.62, -0.46, 0.56, -0.35, 0.04, -0.54, -0.48, -0.35, -0.55, -0.46], 0.035);
    for (const k of [-0.75, -0.45, 0.45, 0.75]) stroke(c, 'rgba(90,20,20,.6)', 0.022, [0.04 + k * 0.56, -0.7 + Math.abs(k) * 0.24, 0.04 + k * 0.52, -0.55 + Math.abs(k) * 0.19]);
    leaf(c, 0.04, -0.53, 0.18, 0.35); leaf(c, 0.04, -0.53, 0.18, 2.8); bead(c, '#ff4a4a', 0.04, -0.54, 0.045);
  },
  overTorso: (c) => { for (const [x, y] of [[-0.28, -0.35], [-0.31, -0.2], [-0.26, -0.05]] as const) stroke(c, 'rgba(90,50,24,.6)', 0.02, [x, y, x + 0.08, y + 0.02, x + 0.14, y - 0.01]); },
  pendulum: (c) => {
    // A cone, as on every such clock.
    rod(c, '#ffdca6'); solid(c, down(c, 0.4, 0.95, '#c2703a', '#6a3418'), () => { c.beginPath(); c.moveTo(0, 0.42); c.quadraticCurveTo(0.24, 0.5, 0.17, 0.75); c.quadraticCurveTo(0.1, 0.93, 0, 0.95); c.quadraticCurveTo(-0.1, 0.93, -0.17, 0.75); c.quadraticCurveTo(-0.24, 0.5, 0, 0.42); }, 0.035);
    for (const y of [0.54, 0.65, 0.76, 0.86]) { const w = 0.17 * (1 - Math.abs(y - 0.6) * 1.5); stroke(c, '#ffc48a', 0.02, [-w, y, -w / 2, y + 0.05, 0, y, w / 2, y + 0.05, w, y]); }
  },
  mote: (c) => leaf(c, -0.13, 0.03, 0.27, -0.2),
  show: { aura: 0xffb868, rim: '#ffe6bc', motes: { frame: 'art-mote', colours: [0xffffff], every: 6, rise: -0.5, life: 56, size: 0.44 } },
});

/** He gets up when everybody else goes to bed. */
const moon = (c: Ctx, r: number, line: number): void => solid(c, down(c, -r, r, '#fff6c8', '#ffc85a'), () => { c.beginPath(); c.arc(0, 0, r, -0.9, Math.PI + 0.9 + 0.3, false); c.bezierCurveTo(-r * 0.1, r * 0.55, r * 0.5, r * 0.4, r * Math.cos(-0.9), r * Math.sin(-0.9)); c.closePath(); }, line);
const nightowl = makeOwl({
  ...OWL_LOOK, pale: '#ffffff', brass: '#c3b2f0', old: '#8069c0', dark: '#3e2e78', copper: '#ffd27a', rust: '#b07a3c', brow: '#ffd27a', window: '#2a1a5a', pin: '#ff8ac0', ink: '#2a1a5a',
  belly: (c) => { c.save(); c.translate(-0.01, 0.01); c.rotate(0.5); moon(c, 0.13, 0.012); c.restore(); star(c, '#ffffff', 0.08, -0.07, 0.055, 4, 0.35); star(c, '#ffffff', 0.12, 0.06, 0.035, 4, 0.35); },
  overHead: (c) => {
    // Heavy lids, and a cap that hangs far down his back.
    for (const [x, r] of [[-0.1, 0.2], [0.29, 0.18]] as const) { c.beginPath(); c.arc(x, -0.24, r, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); c.fillStyle = '#9a84d8'; c.fill(); stroke(c, '#2a1a5a', 0.03, [x - r * 0.98, -0.265, x + r * 0.98, -0.265]); }
    c.translate(0, 0.06);
    solid(c, across(c, 0.6, '#8a2c6a', '#ff6aa8'), () => { c.beginPath(); c.moveTo(0.38, -0.5); c.quadraticCurveTo(0.28, -0.7, -0.06, -0.69); c.quadraticCurveTo(-0.62, -0.74, -0.72, -0.24); c.quadraticCurveTo(-0.58, -0.36, -0.46, -0.44); c.quadraticCurveTo(-0.36, -0.52, -0.3, -0.48); c.closePath(); }, 0.035);
    star(c, '#ffe9a0', -0.02, -0.615, 0.05); star(c, '#ffe9a0', -0.33, -0.58, 0.06); star(c, '#ffe9a0', 0.2, -0.59, 0.035); star(c, '#ffe9a0', -0.55, -0.46, 0.045);
    solid(c, '#ffffff', () => { c.beginPath(); c.roundRect(-0.36, -0.55, 0.78, 0.115, 0.055); }, 0.028); bead(c, '#ffffff', -0.73, -0.17, 0.1, 0.028);
  },
  headBox: { width: 1.6, height: 1.2, x: 0.95, y: 0.92 },
  pendulum: (c) => { rod(c, '#ffffff'); c.save(); c.translate(0, 0.7); c.rotate(0.45); moon(c, 0.23, 0.035); c.restore(); },
  mote: (c) => star(c, '#ffe9a0', 0, 0, 0.15, 5, 0.45, 0.018),
  show: { aura: 0xd0a8ff, shine: 0.36, rim: '#ffffff', burst: { frame: 'art-mote', colours: [0xffffff], count: 8, speed: 5.5, emblem: 0xffe9a0 } },
});

/** Many years at sea have made the brass green. */
const wheel = (c: Ctx): void => {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a), y = Math.sin(a); stroke(c, '#150a2c', 0.13, [0, 0, x * 0.53, y * 0.53]); stroke(c, '#c2763c', 0.065, [0, 0, x * 0.52, y * 0.52]); stroke(c, '#ffd9a0', 0.075, [x * 0.46, y * 0.46, x * 0.53, y * 0.53]); }
  for (const [colour, w] of [['#150a2c', 0.17], ['#a85c2c', 0.1], ['#e8a058', 0.045]] as const) { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.arc(0, 0, 0.36, 0, TAU); c.stroke(); }
  ball(c, '#ffd35a', 0, 0, 0.1, 0.1, 0.03);
};
const captain = makeOwl({
  ...OWL_LOOK, pale: '#e4ffdc', brass: '#84d0a4', old: '#3f8f70', dark: '#1d4c44', copper: '#ffc85a', rust: '#b4762c', brow: '#ffd35a', window: '#ffe0a0', pin: '#e8403c',
  belly: (c) => { facet(c, '#2f8a78', [-0.19, 0.03, 0.19, 0.03, 0.13, 0.14, 0, 0.19, -0.13, 0.14]); stroke(c, '#ffffff', 0.022, [-0.18, 0.03, -0.1, 0.0, -0.02, 0.03, 0.07, 0.0, 0.18, 0.03]); cut(c, '#ff7a4a', [-0.1, -0.05, 0.03, -0.12, 0.12, -0.05, 0.03, 0.01], 0.014); facet(c, '#ff7a4a', [-0.08, -0.05, -0.17, -0.12, -0.16, 0.02]); oval(c, '#150a2c', 0.06, -0.065, 0.015); },
  overHead: (c) => {
    c.translate(0, 0.05);
    solid(c, down(c, -0.8, -0.52, '#ffffff', '#d8d2e6'), () => { c.beginPath(); c.moveTo(-0.32, -0.5); c.quadraticCurveTo(-0.56, -0.7, -0.36, -0.72); c.quadraticCurveTo(0.0, -0.66, 0.3, -0.79); c.quadraticCurveTo(0.6, -0.78, 0.4, -0.5); c.closePath(); }, 0.035);
    cut(c, '#2c2648', [-0.34, -0.55, 0.41, -0.55, 0.41, -0.45, -0.34, -0.45], 0.028); stroke(c, '#ffd35a', 0.024, [-0.32, -0.47, 0.4, -0.47]);
    solid(c, '#2c2648', () => { c.beginPath(); c.moveTo(0.04, -0.46); c.quadraticCurveTo(0.42, -0.48, 0.67, -0.36); c.quadraticCurveTo(0.42, -0.4, 0.08, -0.4); c.closePath(); }, 0.026);
    star(c, '#ffd35a', 0.25, -0.62, 0.095, 5, 0.45, 0.018);
  },
  overTorso: (c) => { cut(c, '#2c2648', [-0.3, -0.58, -0.1, -0.44, 0.06, -0.62, -0.02, -0.68, -0.26, -0.68], 0.02); for (const y of [-0.53, -0.41]) bead(c, '#ffd35a', -0.18, y + 0.1, 0.032, 0.014); },
  headBox: { width: 1.45, height: 1.2, x: 0.64, y: 0.9 },
  gear: wheel,
  pendulum: (c) => {
    // The anchor swings under him.
    for (const [colour, w] of [['#150a2c', 0.17], ['#ffe9b0', 0.085]] as const) { stroke(c, colour, w, [0, 0.0, 0, 0.86]); stroke(c, colour, w, [-0.13, 0.32, 0.13, 0.32]); c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.arc(0, 0.64, 0.21, 0.1, Math.PI - 0.1); c.stroke(); }
    for (const s of [-1, 1]) cut(c, '#ffe9b0', [s * 0.13, 0.67, s * 0.22, 0.53, s * 0.275, 0.69], 0.022);
  },
  mote: (c) => { ball(c, 'rgba(228,255,220,.55)', 0, 0, 0.11, 0.11, 0.012); c.strokeStyle = '#ffffff'; c.lineWidth = 0.022; c.beginPath(); c.arc(0, 0, 0.1, 0, TAU); c.stroke(); oval(c, '#ffffff', 0.035, -0.04, 0.025); },
  show: { aura: 0xa8f0a0, shine: 0.3, rim: '#f0ffe0', motes: { frame: 'art-mote', colours: [0xffffff], every: 6, rise: 1.3, life: 52, size: 0.46 }, burst: { frame: 'art-mote', colours: [0xffffff], count: 8, speed: 5, emblem: 0xb8f0a0 } },
});

/** Dressed for the opera. */
const SATIN = '#6a5c8c', NIGHT = '#33284c', PIPING = '#ffd35a', GALA = [0xffe9a0, 0xffc23d, 0xff6a7a, 0xffc23d] as const;
const blacktie = makeOwl({
  extra: [RAYS, RING, BEAM],
  ...OWL_LOOK, pale: '#ffffff', brass: '#cfc8dc', old: '#6e6488', dark: '#2e2640', copper: '#ffd35a', rust: '#b07c24', brow: '#ffffff', window: '#ffffff', pin: '#d8283c',
  belly: (c) => { oval(c, '#fff8ee', 0, 0, 0.235); for (const y of [-0.12, 0.0, 0.12]) bead(c, '#2e2640', 0.02, y, 0.027, 0.006); stroke(c, '#d8d0de', 0.014, [-0.06, -0.16, -0.06, 0.17]); stroke(c, '#d8d0de', 0.014, [0.1, -0.16, 0.1, 0.17]); },
  overHead: (c) => {
    // One glass on a chain, and a small hat that sits aside, between two lamps.
    c.strokeStyle = '#150a2c'; c.lineWidth = 0.075; c.beginPath(); c.arc(0.29, -0.24, 0.215, 0, TAU); c.stroke(); c.strokeStyle = '#ffd35a'; c.lineWidth = 0.042; c.beginPath(); c.arc(0.29, -0.24, 0.215, 0, TAU); c.stroke();
    stroke(c, '#ffd35a', 0.022, [0.42, -0.07, 0.46, 0.04, 0.38, 0.14, 0.26, 0.2]);
    for (const s of [-1, 1]) solid(c, NIGHT, () => { c.beginPath(); c.moveTo(0.12, 0.0); c.quadraticCurveTo(0.12 + s * 0.12, -0.05, 0.12 + s * 0.26, -0.06); c.quadraticCurveTo(0.12 + s * 0.16, 0.09, 0.12, 0.05); c.closePath(); }, 0.012);
    c.save(); c.translate(0.36, -0.5); c.rotate(0.42); c.scale(0.84, 0.84);
    cut(c, across(c, 0.2, NIGHT, SATIN), [-0.19, -0.02, -0.21, -0.36, 0.21, -0.36, 0.19, -0.02], 0.03); facet(c, 'rgba(255,255,255,.4)', [0.08, -0.34, 0.14, -0.34, 0.13, -0.13, 0.08, -0.13]); facet(c, '#d8283c', [-0.195, -0.12, 0.195, -0.12, 0.19, -0.03, -0.19, -0.03]);
    solid(c, SATIN, () => { c.beginPath(); c.ellipse(0, 0, 0.33, 0.055, 0, 0, TAU); }, 0.028); c.restore();
  },
  headBox: { width: 1.4, height: 1.35, x: 0.62, y: 1.03 },
  overTorso: (c) => {
    // Lapels, a red bow, a flower.
    c.save(); c.beginPath(); c.ellipse(0, -0.26, 0.4, 0.46, 0, 0, TAU); c.clip();
    facet(c, NIGHT, [-0.42, -0.75, -0.12, -0.75, -0.17, -0.2, 0.06, 0.24, -0.42, 0.24]); facet(c, SATIN, [-0.14, -0.7, -0.17, -0.2, -0.33, -0.36, -0.25, -0.43, -0.32, -0.52]); facet(c, NIGHT, [0.42, -0.6, 0.33, -0.55, 0.34, -0.15, 0.1, 0.24, 0.42, 0.24]);
    stroke(c, PIPING, 0.026, [-0.14, -0.7, -0.32, -0.52, -0.25, -0.43, -0.33, -0.36, -0.17, -0.2, 0.06, 0.24]); stroke(c, PIPING, 0.026, [0.33, -0.55, 0.34, -0.15, 0.1, 0.24]);
    c.restore();
    oval(c, '#ff4a5a', -0.26, -0.27, 0.05); oval(c, '#ffb0b8', -0.25, -0.285, 0.018);
    cut(c, '#e8283c', [0.09, -0.52, -0.1, -0.62, -0.1, -0.42], 0.022); cut(c, '#ff5a6a', [0.09, -0.52, 0.28, -0.62, 0.28, -0.42], 0.022); bead(c, '#ff8a94', 0.09, -0.52, 0.045, 0.018);
  },
  overLimb: (c, limb, back, long) => { if (limb === 'arm') cut(c, back ? NIGHT : across(c, 0.18, NIGHT, SATIN), [-0.15, -0.1, 0.0, -0.17, 0.15, -0.1, 0.17, long - 0.02, -0.17, long - 0.02], 0.026); else if (limb === 'forearm') { cut(c, back ? NIGHT : across(c, 0.18, NIGHT, SATIN), [-0.16, -0.07, 0.16, -0.07, 0.15, 0.12, -0.15, 0.12], 0.024); stroke(c, back ? '#a8a0b8' : '#ffffff', 0.045, [-0.13, 0.15, 0.13, 0.15]); if (!back) oval(c, '#ffd35a', 0.08, 0.15, 0.026); } },
  gear: (c) => cog(c, { ...OWL_LOOK, dark: '#7a5418', pale: '#ffffff' }, 0.52, 12, '#ffe9a0', '#d89a2c'),
  pendulum: (c) => { rod(c, '#ffd35a'); ball(c, '#ffd35a', 0, 0.7, 0.21); ball(c, down(c, 0.5, 0.9, '#ff7a84', '#a8142c'), 0, 0.7, 0.14, 0.14, 0.012); oval(c, 'rgba(255,255,255,.8)', 0.05, 0.64, 0.035); },
  // Opening night: searchlights behind him, and golden fireworks.
  show: {
    aura: 0xffd97a, shine: 0.55, rim: '#ffffff', crisp: false, rimCycle: { colours: [0xffffff, 0xffe27a, 0xffb83d, 0xffe27a], speed: 0.03 }, ring: [0xffffff, 0xffd35a, 0xff5a6a],
    fx: [rays(GALA, 4.4, 0.5, 0.006), ...[-0.62, 0.62].map((phase, i) => ({ frame: 'show-beam', x: phase * 0.9, y: 0.6, width: 1.7, height: 3.9, move: 'sway', colours: i ? [0xffe9a0] : [0xffb8c0], speed: 0.03, alpha: 0.85, phase }) as const), ...twinkles([0xffffff, 0xffe27a], [[0.38, -0.62, 1.2], [0.42, -1.0, 0.9], [-0.15, -0.1, 0.8]])],
    fountain: { frame: 'star', x: 0.1, y: -0.7, every: 110, long: 34, speed: 7, wide: 9, life: 44, size: 0.75, colours: [0xffffff, 0xffd35a, 0xff5a6a, 0xffb83d] },
    motes: { frame: 'star', colours: [0xffe9a0, 0xffc23d, 0xff8a94], every: 5, rise: 0.5, life: 46, size: 0.46 }, burst: { frame: 'star', colours: [0xffffff, 0xffd35a, 0xff5a6a], count: 9, speed: 6.5, emblem: 0xffd35a },
  },
});

/** From the treasury of a king who was always on time. */
const RUBY = ['#ffb0c0', '#f0284c', '#9c1038'] as const, GOLD = ['#fff6c0', '#ffc93d', '#c88418'] as const;
const REGAL = [0xffd35a, 0xffffff, 0xff7a9c, 0xf0285c, 0xff9a3d] as const;
const crownjewel = makeOwl({
  extra: [RAYS, RING, { name: 'art-orbit', width: 0.6, height: 0.6, draw: (c) => { gem(c, 0, 0, 0.22, ...RUBY, 0.03); star(c, '#ffffff', -0.07, -0.08, 0.09, 4, 0.28); } }],
  ...OWL_LOOK, pale: '#fff4e4', brass: '#ffb49c', old: '#cc6478', dark: '#742848', copper: '#ffd35a', rust: '#c88418', brow: '#ffd35a', window: '#5a0c2c', pin: '#f0284c', face: '#fff8f4',
  belly: (c) => { gem(c, 0, 0.0, 0.18, ...RUBY, 0.01); star(c, '#ffffff', -0.06, -0.07, 0.07, 4, 0.28); },
  overHead: (c) => {
    // A low wide crown, so the lamp above it stays free.
    solid(c, '#b0183c', () => { c.beginPath(); c.ellipse(0.04, -0.52, 0.3, 0.14, 0, Math.PI, 0); c.closePath(); }, 0.02);
    cut(c, down(c, -0.86, -0.5, GOLD[0], GOLD[1]), [-0.36, -0.42, -0.45, -0.76, -0.27, -0.6, -0.16, -0.69, 0.02, -0.57, 0.2, -0.7, 0.31, -0.6, 0.51, -0.77, 0.43, -0.42], 0.032);
    stroke(c, GOLD[2], 0.022, [-0.37, -0.535, 0.45, -0.535]);
    for (const [x, y] of [[-0.45, -0.77], [-0.16, -0.7], [0.2, -0.71], [0.51, -0.78]] as const) bead(c, '#fff4f0', x, y, 0.038, 0.016);
    gem(c, 0.03, -0.48, 0.055, ...RUBY, 0.01); for (const x of [-0.2, 0.26]) gem(c, x, -0.48, 0.042, '#eaffc8', '#6cd05a', '#2c8a3c', 0.01);
  },
  headBox: { width: 1.4, height: 1.25, x: 0.62, y: 0.95 },
  behindHead: (c) => {
    // A collar of white fur with black tails.
    solid(c, down(c, -0.02, 0.24, '#ffffff', '#e6d6e4'), () => { c.beginPath(); c.ellipse(0.02, 0.1, 0.46, 0.16, 0, 0, TAU); }, 0.03); for (const [x, y] of [[-0.34, 0.12], [-0.18, 0.2], [0.02, 0.22], [0.22, 0.2], [0.38, 0.1]] as const) stroke(c, '#2c1430', 0.035, [x, y - 0.02, x - 0.01, y + 0.02]);
  },
  overTorso: (c) => { for (const [x, y] of [[-0.24, -0.42], [-0.3, -0.24], [-0.24, -0.06]] as const) gem(c, x, y, 0.05, ...RUBY, 0.01); c.strokeStyle = GOLD[1]; c.lineWidth = 0.035; c.beginPath(); c.arc(0.09, -0.22, 0.235, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; oval(c, '#ffffff', 0.09 + Math.cos(a) * 0.235, -0.22 + Math.sin(a) * 0.235, 0.02); } },
  gear: (c) => { cog(c, { ...OWL_LOOK, dark: '#a8641c', pale: '#ffffff' }, 0.52, 12, GOLD[0], '#e8a02c'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; oval(c, i % 2 ? '#6cd05a' : RUBY[1], Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.045); } },
  pendulum: (c) => { rod(c, GOLD[0]); ball(c, GOLD[1], 0, 0.48, 0.07, 0.07, 0.025); gem(c, 0, 0.7, 0.21, ...RUBY, 0.035); star(c, '#ffffff', -0.07, 0.62, 0.07, 4, 0.28); },
  mote: (c) => gem(c, 0, 0, 0.13, ...RUBY, 0.018),
  show: {
    aura: 0xff8a9c, shine: 0.62, rim: '#ffffff', crisp: false, rimCycle: { colours: REGAL, speed: 0.03 }, echo: [0xffd35a, 0xff5a7c, 0xffffff], ring: [0xffffff, 0xffd35a, 0xf0284c],
    // The jewels keep between him and the lamps.
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 4, rx: 0.92, ry: 0.24, y: 0.6, size: 0.42, speed: 0.045, spin: 0.2 },
    fx: [rays(REGAL, 5, 0.75, 0.007), rays([0xffe9a0, 0xffd35a], 3.4, 0.7, -0.012, -0.1, 1), heart(0.08, -0.2, 1.5, [0xff5a7c, 0xffb0c0], 0.75), ...twinkles([0xffffff, 0xfff0b0], [[-0.38, -1.02, 1], [0.4, -1.05, 1.1], [0.08, -0.22, 1]])],
    fountain: { frame: 'star', x: 0.03, y: -0.9, every: 140, long: 32, speed: 6.5, wide: 7, life: 46, size: 0.75, colours: [0xffffff, 0xffd35a, 0xff5a7c] },
    motes: { frame: 'star', colours: [0xffffff, 0xffd97a, 0xff8a9c], every: 4, rise: 0.5, life: 48, size: 0.48 }, burst: { frame: 'art-mote', colours: [0xffffff], count: 10, speed: 6, emblem: 0xffd35a },
  },
});

export const owlSkins = { cuckoo, nightowl, captain, blacktie, crownjewel } as const;
