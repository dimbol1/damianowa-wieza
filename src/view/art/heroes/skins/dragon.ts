import { across, ball, cut, down, facet, oval, scaleOf, solid, stroke, TAU, type Ctx, type Limb } from '../kit';
import { DRAGON, makeDragon } from '../dragon';
import { bead, star } from './bits';
import { GALAXY, heart, rays, RAYS, RING, twinkles } from './light';

const WRIST = [0.42, -0.72] as const, TIPS = [[-1.22, -0.86], [-1.2, -0.12], [-0.82, 0.5], [-0.2, 0.92]] as const;
/** Both horns, the far one first. */
const twice = (c: Ctx, draw: (back: boolean) => void): void => { c.save(); c.translate(0.12, -0.03); draw(true); c.restore(); draw(false); };

/** Hot from the tail to the horns. */
const pepper = (c: Ctx, long: number, wide: number, line: number, back = false): void => {
  // A pepper that lies to the right, bent like a horn.
  solid(c, back ? '#a8341c' : down(c, -wide, wide * 1.5, '#ffb03a', '#ff5a24'), () => { c.beginPath(); c.moveTo(0, -wide); c.quadraticCurveTo(long * 0.6, -wide * 1.3, long, wide * 1.6); c.quadraticCurveTo(long * 0.5, wide * 1.2, 0, wide); c.closePath(); }, line);
  if (!back) stroke(c, '#fff0b0', line * 0.8, [long * 0.14, -wide * 0.5, long * 0.5, -wide * 0.42]);
};
const hotsauce = makeDragon({
  ...DRAGON, pale: '#ff9468', scale: '#ee3a30', deep: '#a41a2c', night: '#5c0c20', gold: '#ffe27a', amber: '#ffab3d', red: '#ff8a2a', bone: '#d8a060', mouth: '#ffe27a', dark: '#4a0c1c', eye: '#d4ff5a', eyeGlow: '#b8f03a',
  mark: 'rgba(110,10,30,.5)', markDeep: 'rgba(110,10,30,.55)', markHead: 'rgba(110,10,30,.45)', skin: ['#e6ff8a', '#8ed04a', '#3c8a38', '#1c5a34'], crease: 'rgba(20,80,40,.6)',
  horns: (c) => twice(c, (back) => { c.save(); c.translate(-0.06, -0.36); c.rotate(Math.PI + 0.95); c.scale(1, -1); pepper(c, 0.74, 0.115, 0.032, back); c.restore(); }),
  frill: (c) => {
    // The green cap of a pepper sits around his neck.
    for (const [x, y, turn, tall] of [[-0.2, -0.24, -1.15, 0.38], [-0.24, -0.1, -1.6, 0.38], [-0.2, 0.06, -2.05, 0.32]] as const) { c.save(); c.translate(x, y); c.rotate(turn); solid(c, down(c, -tall, 0, '#c8f06a', '#3c8a38'), () => { c.beginPath(); c.moveTo(-0.09, 0.03); c.quadraticCurveTo(-0.14, -tall * 0.6, 0.04, -tall); c.quadraticCurveTo(0.13, -tall * 0.5, 0.09, 0.03); c.closePath(); }, 0.026); c.restore(); }
  },
  overHead: (c) => { for (const [x, y] of [[0.5, -0.25], [0.44, -0.19], [0.58, -0.19]] as const) oval(c, '#ffe27a', x, y, 0.02, 0.014, 0.4); },
  overWing: (c) => { for (const [i, k] of [[0, 1], [1, 1], [2, 1], [3, 1]] as const) { const [x, y] = TIPS[i]!, dx = (x - WRIST[0]) * k, dy = (y - WRIST[1]) * k; for (const s of [0.4, 0.6, 0.8]) for (const side of [-1, 1]) stroke(c, 'rgba(235,255,170,.55)', 0.024, [WRIST[0] + dx * s, WRIST[1] + dy * s, WRIST[0] + dx * (s + 0.12) - dy * 0.1 * side, WRIST[1] + dy * (s + 0.12) + dx * 0.1 * side]); } },
  tip: (c) => { c.save(); c.translate(0.0, 0.24); c.rotate(-Math.PI / 2 - 0.12); pepper(c, 0.6, 0.15, 0.036); c.restore(); solid(c, '#6cb83c', () => { c.beginPath(); c.ellipse(0, 0.25, 0.19, 0.075, 0, 0, TAU); }, 0.03); },
  show: { aura: 0xff5a2a, shine: 0.42, rim: '#ffe0a8', breath: { x: 0.78, y: -0.7, colours: [0xfff6b0, 0xffd23d, 0xff4a24], count: 11 } },
});

/** Half dragon, half bee. */
const STRIPE = '#3a2030';
const band = (c: Ctx, y: number, half: number, tall = 0.075): void => { c.beginPath(); c.moveTo(-half, y); c.quadraticCurveTo(0, y + 0.05, half, y); c.lineTo(half, y + tall); c.quadraticCurveTo(0, y + tall + 0.05, -half, y + tall); c.closePath(); c.fillStyle = STRIPE; c.fill(); };
const bumble = makeDragon({
  ...DRAGON, pale: '#fff0a0', scale: '#ffc526', deep: '#d0861c', night: '#5a3218', gold: '#fff4c0', amber: '#ffdc6a', ivory: '#fff6e0', bone: '#c8a878', red: '#ffab2a', mouth: '#ff8a5a', dark: '#2a1428', eye: '#ffffff', eyeGlow: '#ffe27a', headBox: { width: 1.9, height: 1.42, x: 0.82, y: 1.05 },
  mark: 'rgba(0,0,0,0)', markDeep: 'rgba(0,0,0,0)', markHead: 'rgba(0,0,0,0)', skin: ['#fffbe0', '#ffe48a', '#ffb93a', '#e8862a'], crease: 'rgba(150,80,20,.4)',
  horns: (c) => twice(c, (back) => { const p = [-0.08, -0.4, -0.12, -0.66, -0.3, -0.84]; stroke(c, '#150a2c', 0.12, p); stroke(c, back ? '#2c1826' : '#5a3a48', 0.06, p); bead(c, back ? '#d0861c' : '#ffd23d', -0.33, -0.86, 0.085, 0.03); }),
  frill: (c) => { for (const [x, y, r] of [[-0.2, 0.14, 0.13], [-0.27, 0.0, 0.14], [-0.28, -0.16, 0.13], [-0.22, -0.3, 0.11]] as const) ball(c, '#fff6e0', x, y, r, r, 0.03); for (const [x, y, r] of [[-0.18, 0.12, 0.12], [-0.23, 0.0, 0.13], [-0.24, -0.15, 0.12]] as const) oval(c, '#ffffff', x, y, r); },
  overLimb: (c, limb, _back, long) => { if (limb === 'thigh') { band(c, 0.02, 0.15); band(c, 0.18, 0.115); } else if (limb === 'arm') band(c, 0.07, 0.1, 0.07); else if (limb === 'forearm') { band(c, 0.02, 0.09, 0.06); band(c, 0.13, 0.095, 0.05); } else band(c, long * 0.35, 0.07, 0.06); },
  overTorso: (c) => { c.save(); c.beginPath(); c.moveTo(-0.24, 0.17); c.quadraticCurveTo(-0.42, -0.2, -0.26, -0.52); c.quadraticCurveTo(0, -0.7, 0.24, -0.5); c.quadraticCurveTo(0.4, -0.24, 0.2, 0.15); c.closePath(); c.clip(); for (const y of [-0.46, -0.26, -0.06]) band(c, y, 0.42, 0.1); c.restore(); },
  overHead: (c) => { c.save(); c.shadowColor = '#ffe27a'; c.shadowBlur = 0.08 * scaleOf(c); oval(c, '#241226', 0.16, -0.27, 0.11, 0.095, 0.2); c.restore(); oval(c, '#ffffff', 0.2, -0.31, 0.035); oval(c, '#ff9a8a', 0.34, -0.18, 0.06, 0.035); for (const x of [-0.14, -0.02]) stroke(c, STRIPE, 0.05, [x, -0.45, x - 0.05, -0.33]); },
  overWing: (c) => {
    // Honeycomb, some cells full.
    const r = 0.17, w = r * Math.sqrt(3);
    for (let row = 0, y = -1.1; y < 1.1; row++, y += r * 1.5) for (let col = 0, x = -1.35 + (row % 2) * w * 0.5; x < 1.2; col++, x += w) {
      const p: number[] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      if ((row * 5 + col * 3) % 7 < 2) facet(c, 'rgba(240,130,20,.6)', p); stroke(c, 'rgba(190,100,20,.75)', 0.024, [...p, p[0]!, p[1]!]);
    }
  },
  link: (c) => { solid(c, across(c, 0.24, '#d0861c', '#ffd23d'), () => { c.beginPath(); c.ellipse(0, 0, 0.21, 0.24, 0, 0, TAU); }, 0.035); c.save(); c.beginPath(); c.ellipse(0, 0, 0.21, 0.24, 0, 0, TAU); c.clip(); c.fillStyle = STRIPE; c.fillRect(-0.3, -0.05, 0.6, 0.12); c.restore(); },
  tip: (c) => { cut(c, across(c, 0.12, '#241226', '#7a5468'), [0, -0.4, 0.13, 0.1, 0.08, 0.34, -0.08, 0.34, -0.13, 0.1], 0.035); stroke(c, '#fff6e0', 0.026, [0.03, -0.18, 0.06, 0.08]); },
  show: {
    aura: 0xffc83a, shine: 0.36, rim: '#fff6d0', breath: { x: 0.78, y: -0.7, colours: [0xfff6c0, 0xffd23d, 0xffa01e], count: 9 },
    motes: { frame: 'show-flame', colours: [0xfff0a0, 0xffc83a, 0xffa01e], every: 4, rise: 0.9, life: 40, size: 0.3 }, burst: { frame: 'show-flame', colours: [0xfff0a0, 0xffc83a, 0xffa01e], count: 9, speed: 6, emblem: 0xffc83a },
  },
});

/** The dragon who ate the knight and liked his clothes. */
const STEEL = '#e8e4f0', IRON = '#9a92b0', SHADOW = '#5c5478', TRIM = '#ffd35a';
const plume = (c: Ctx): void => {
  // Long feathers that fall to the back, the lowest first.
  for (const [x, y, bx, by, light] of [[-0.6, -0.16, -0.66, -0.52, 0], [-0.72, -0.36, -0.62, -0.72, 1], [-0.74, -0.6, -0.48, -0.86, 0], [-0.6, -0.8, -0.28, -0.94, 1], [-0.36, -0.93, -0.06, -0.86, 0]] as const) {
    solid(c, across(c, 0.7, '#9c1430', light ? '#ff6a62' : '#ee3a46'), () => { c.beginPath(); c.moveTo(-0.02, -0.52); c.quadraticCurveTo(bx, by, x, y); c.quadraticCurveTo(bx * 0.62, by * 0.72 - 0.04, -0.1, -0.42); c.closePath(); }, 0.026);
    c.strokeStyle = 'rgba(255,214,200,.75)'; c.lineWidth = 0.016; c.beginPath(); c.moveTo(-0.06, -0.49); c.quadraticCurveTo(bx * 0.84, by * 0.88, x * 0.97, y); c.stroke();
  }
};
const plated = (c: Ctx, limb: Limb, back: boolean, long: number): void => {
  const fill = back ? SHADOW : across(c, 0.17, IRON, '#ffffff'), edge = back ? '#a87c34' : TRIM;
  if (limb === 'thigh') { cut(c, fill, [-0.18, -0.08, 0.0, -0.17, 0.18, -0.06, 0.15, 0.2, -0.13, 0.2], 0.028); stroke(c, edge, 0.03, [-0.13, 0.17, 0.14, 0.17]); }
  else if (limb === 'shin') { cut(c, fill, [-0.11, -0.12, 0.1, -0.15, 0.13, -0.02, 0.09, long - 0.08, -0.09, long - 0.08, -0.12, 0.0], 0.028); stroke(c, edge, 0.028, [-0.09, 0.0, 0.1, -0.01]); }
  else if (limb === 'arm') { solid(c, fill, () => { c.beginPath(); c.ellipse(0, 0.0, 0.17, 0.17, 0, 0, TAU); }, 0.03); stroke(c, edge, 0.03, [-0.14, 0.09, 0, 0.14, 0.14, 0.09]); }
  else { cut(c, fill, [-0.12, -0.05, 0.13, -0.05, 0.1, 0.16, -0.09, 0.16], 0.028); stroke(c, edge, 0.03, [-0.1, -0.02, 0.11, -0.02]); }
};
const sirscales = makeDragon({
  ...DRAGON, pale: '#d8f0a8', scale: '#86bc74', deep: '#48785c', night: '#2c3a54', gold: '#fff0b8', amber: '#d8a040', mark: 'rgba(40,80,60,.4)', markDeep: 'rgba(40,80,60,.4)', markHead: 'rgba(40,80,60,.4)',
  skin: ['#ff7a6a', '#e8343c', '#b01c38', '#6a1030'], crease: 'rgba(80,8,34,.55)', horns: plume, frill: () => undefined, overLimb: plated,
  overTorso: (c) => {
    solid(c, across(c, 0.36, SHADOW, '#ffffff'), () => { c.beginPath(); c.moveTo(-0.29, 0.02); c.quadraticCurveTo(-0.4, -0.26, -0.27, -0.53); c.quadraticCurveTo(0, -0.7, 0.25, -0.51); c.quadraticCurveTo(0.42, -0.28, 0.27, -0.0); c.quadraticCurveTo(0, 0.1, -0.29, 0.02); }, 0.04);
    stroke(c, TRIM, 0.036, [-0.27, -0.01, 0.0, 0.05, 0.26, -0.03]); stroke(c, TRIM, 0.036, [-0.25, -0.5, 0, -0.6, 0.23, -0.49]);
    // His sign: a flame on a red shield.
    solid(c, '#d8283c', () => { c.beginPath(); c.moveTo(-0.06, -0.43); c.lineTo(0.25, -0.43); c.quadraticCurveTo(0.26, -0.18, 0.095, -0.08); c.quadraticCurveTo(-0.07, -0.18, -0.06, -0.43); }, 0.022);
    solid(c, TRIM, () => { c.beginPath(); c.moveTo(0.1, -0.4); c.quadraticCurveTo(0.21, -0.26, 0.1, -0.16); c.quadraticCurveTo(-0.02, -0.24, 0.1, -0.4); }, 0.001);
  },
  overHead: (c) => {
    // The helmet is open: the eye looks out under the raised visor.
    solid(c, down(c, -0.56, 0.12, '#ffffff', IRON), () => { c.beginPath(); c.moveTo(-0.27, 0.12); c.quadraticCurveTo(-0.38, -0.5, 0.02, -0.56); c.quadraticCurveTo(0.22, -0.56, 0.33, -0.4); c.lineTo(0.05, -0.36); c.quadraticCurveTo(0.02, -0.2, 0.09, -0.12); c.lineTo(0.02, 0.12); c.closePath(); }, 0.036);
    cut(c, across(c, 0.4, IRON, STEEL), [-0.06, -0.5, 0.3, -0.52, 0.53, -0.41, 0.42, -0.35, 0.02, -0.37], 0.03); for (const x of [0.14, 0.24, 0.34]) stroke(c, '#352c50', 0.024, [x, -0.47, x + 0.03, -0.41]);
    stroke(c, TRIM, 0.032, [0.045, -0.36, 0.02, -0.24, 0.08, -0.12, 0.02, 0.1]); bead(c, TRIM, -0.07, -0.43, 0.048, 0.018); for (const [x, y] of [[-0.21, -0.12], [-0.21, 0.03], [-0.08, 0.04]] as const) oval(c, SHADOW, x, y, 0.018);
  },
  overWing: (c) => {
    // The banner he took: a gold hem and gold lilies.
    for (let i = 1; i < 4; i++) { const [ax, ay] = TIPS[i - 1]!, [bx, by] = TIPS[i]!; c.strokeStyle = TRIM; c.lineWidth = 0.12; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2 + 0.3, (ay + by) / 2 - 0.12, bx, by); c.stroke(); }
    for (const [x, y, r] of [[-0.62, -0.5, 0.13], [-0.36, -0.06, 0.13], [0.06, 0.28, 0.12], [-0.12, -0.6, 0.09], [0.44, 0.16, 0.09]] as const) { star(c, TRIM, x, y, r, 4, 0.34); oval(c, '#fff0b8', x, y, r * 0.22); }
  },
  link: (c) => { solid(c, across(c, 0.24, SHADOW, '#ffffff'), () => { c.beginPath(); c.ellipse(0, 0, 0.21, 0.24, 0, 0, TAU); }, 0.035); stroke(c, TRIM, 0.04, [-0.18, 0.08, 0, 0.14, 0.18, 0.08]); oval(c, SHADOW, 0.02, -0.05, 0.026); },
  tip: (c) => { ball(c, across(c, 0.2, SHADOW, '#ffffff'), 0, -0.02, 0.17, 0.17, 0.036); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.72; c.save(); c.translate(Math.cos(a) * 0.15, -0.02 + Math.sin(a) * 0.15); c.rotate(a + Math.PI / 2); cut(c, TRIM, [-0.05, 0.02, 0, -0.17, 0.05, 0.02], 0.018); c.restore(); } cut(c, IRON, [-0.06, 0.14, 0.06, 0.14, 0.05, 0.34, -0.05, 0.34], 0.028); },
  show: { aura: 0xffc8a0, shine: 0.34, rim: '#ffffff' },
});

/** Found in a cave, still awake. */
const BONE = '#fff4dc', OLD = '#d8bf98', PIT = '#3a1838', FIRE = '#ff8a2a';
/** A long bone: two knobs at every end. */
const bone = (c: Ctx, long: number, half: number, back: boolean): void => {
  const fill = back ? '#a08a78' : across(c, half * 1.6, OLD, '#ffffff'), k = half * 0.75;
  solid(c, fill, () => { c.beginPath(); for (const [x, y] of [[-k, 0], [k, 0], [-k, long], [k, long]] as const) { c.moveTo(x + half * 0.95, y); c.arc(x, y, half * 0.95, 0, TAU); } c.moveTo(-half * 0.62, 0); c.lineTo(half * 0.62, 0); c.lineTo(half * 0.62, long); c.lineTo(-half * 0.62, long); c.closePath(); }, 0.036);
};
const COAL = [0xff5a1f, 0xff9a2a, 0xffe27a, 0xff9a2a] as const;
const fossil = makeDragon({
  extra: [RAYS, RING],
  ...DRAGON, pale: '#ffffff', scale: '#f0dcb8', deep: '#c4a67c', night: '#5a4048', gold: '#fff0c8', amber: OLD, ivory: '#ffffff', bone: '#b89c78', red: '#e0b070', mouth: '#ff7a24', dark: '#fff0b0', eye: FIRE, eyeGlow: '#ff6a1e',
  mark: 'rgba(0,0,0,0)', markDeep: 'rgba(0,0,0,0)', markHead: 'rgba(0,0,0,0)', skin: ['#ffd88a', '#ff9a4a', '#c04a3c', '#5e1c40'], crease: 'rgba(94,28,64,.6)',
  limb: (c, limb, back, long) => {
    const claw = back ? '#a08a78' : '#ffffff';
    if (limb === 'thigh') bone(c, long, 0.085, back); else if (limb === 'arm') bone(c, long, 0.07, back);
    else if (limb === 'shin') { bone(c, long - 0.04, 0.065, back); cut(c, claw, [-0.1, long + 0.085, -0.05, long - 0.02, 0.09, long - 0.01, 0.24, long + 0.085, 0.13, long + 0.05, 0.08, long + 0.085, 0.02, long + 0.05], 0.03); }
    else { bone(c, long - 0.03, 0.062, back); for (const x of [-0.08, 0.015, 0.11]) cut(c, claw, [x - 0.045, long - 0.04, x + 0.045, long - 0.04, x + 0.02, long + 0.15], 0.024); }
  },
  torso: (c) => {
    // An open chest with a fire where the heart was.
    for (const [x, y, turn] of [[-0.24, -0.5, -0.9], [-0.31, -0.3, -1.2], [-0.29, -0.08, -1.5]] as const) { c.save(); c.translate(x, y); c.rotate(turn); cut(c, BONE, [-0.055, 0.03, 0, -0.2, 0.055, 0.03], 0.028); c.restore(); }
    solid(c, PIT, () => { c.beginPath(); c.ellipse(0.0, -0.26, 0.3, 0.34, 0, 0, TAU); }, 0.03);
    c.save(); c.shadowColor = '#ff6a1e'; c.shadowBlur = 0.26 * scaleOf(c); c.beginPath(); c.moveTo(0.06, -0.52); c.quadraticCurveTo(0.24, -0.27, 0.05, -0.11); c.quadraticCurveTo(-0.13, -0.25, 0.06, -0.52); c.fillStyle = FIRE; c.fill(); c.fill(); c.restore(); oval(c, '#fff0a8', 0.05, -0.23, 0.05, 0.085);
    for (const y of [-0.54, -0.38, -0.22, -0.06]) ball(c, across(c, 0.1, OLD, '#ffffff'), -0.24 + Math.abs(y + 0.26) * 0.25, y, 0.085, 0.075, 0.024);
    for (const [y, w, d] of [[-0.51, 0.24, 0.05], [-0.37, 0.31, 0.07], [-0.22, 0.31, 0.08], [-0.08, 0.24, 0.07]] as const) { for (const [colour, t] of [['#150a2c', 0.105], [BONE, 0.055]] as const) { c.strokeStyle = colour; c.lineWidth = t; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.2, y); c.quadraticCurveTo(0.08, y - 0.07, w, y + d); c.stroke(); } }
    solid(c, across(c, 0.2, OLD, '#ffffff'), () => { c.beginPath(); c.moveTo(-0.2, 0.02); c.quadraticCurveTo(0, 0.1, 0.18, 0.02); c.quadraticCurveTo(0.2, 0.17, 0.08, 0.17); c.lineTo(-0.12, 0.17); c.quadraticCurveTo(-0.24, 0.14, -0.2, 0.02); }, 0.032);
  },
  frill: (c) => { for (const [x, y, turn, tall] of [[-0.22, -0.22, -1.25, 0.34], [-0.22, -0.06, -1.7, 0.3], [-0.16, 0.1, -2.1, 0.24]] as const) { c.save(); c.translate(x, y); c.rotate(turn); cut(c, down(c, -tall, 0, '#ffffff', OLD), [-0.05, 0.03, 0, -tall, 0.05, 0.03], 0.026); c.restore(); } },
  overHead: (c) => {
    // A deep eye with a coal in it, a hollow behind it, and cracks.
    oval(c, PIT, 0.15, -0.27, 0.125, 0.105, 0.2); c.save(); c.shadowColor = '#ff6a1e'; c.shadowBlur = 0.16 * scaleOf(c); oval(c, FIRE, 0.17, -0.265, 0.062); c.restore(); oval(c, '#fff0a8', 0.18, -0.27, 0.03);
    oval(c, PIT, -0.13, -0.24, 0.055, 0.075, 0.3); oval(c, PIT, 0.68, -0.23, 0.05, 0.035, 0.3); stroke(c, '#a88a64', 0.02, [0.0, -0.49, 0.03, -0.42, -0.01, -0.37]);
    for (const x of [0.36, 0.46, 0.56, 0.66]) stroke(c, PIT, 0.02, [x, -0.11, x, -0.17]);
  },
  overWing: (c) => {
    // The skin is torn: holes with burnt edges.
    for (const [x, y, rx, ry, turn] of [[-0.72, -0.46, 0.15, 0.08, 0.5], [-0.62, 0.1, 0.1, 0.16, 0.5], [-0.12, 0.42, 0.08, 0.14, -0.3], [-0.26, -0.18, 0.07, 0.05, 0]] as const) { c.globalCompositeOperation = 'source-over'; oval(c, '#ffe08a', x, y, rx + 0.035, ry + 0.035, turn); oval(c, '#7a2438', x, y, rx + 0.012, ry + 0.012, turn); c.globalCompositeOperation = 'destination-out'; oval(c, '#000000', x, y, rx, ry, turn); }
    c.globalCompositeOperation = 'source-over';
  },
  link: (c) => { cut(c, BONE, [-0.05, -0.06, -0.27, -0.12, -0.08, 0.08], 0.028); solid(c, across(c, 0.2, OLD, '#ffffff'), () => { c.beginPath(); c.moveTo(-0.15, -0.2); c.quadraticCurveTo(0, -0.27, 0.15, -0.2); c.quadraticCurveTo(0.06, 0, 0.15, 0.2); c.quadraticCurveTo(0, 0.27, -0.15, 0.2); c.quadraticCurveTo(-0.06, 0, -0.15, -0.2); }, 0.034); },
  // Small skulls follow him, each in its own fire.
  orbit: (c) => { c.scale(0.44, 0.44); c.translate(-0.12, 0.32); solid(c, across(c, 0.6, OLD, '#ffffff'), () => { c.beginPath(); c.moveTo(-0.3, -0.1); c.quadraticCurveTo(-0.34, -0.6, 0.06, -0.6); c.quadraticCurveTo(0.3, -0.58, 0.36, -0.38); c.quadraticCurveTo(0.66, -0.34, 0.62, -0.1); c.lineTo(0.2, -0.02); c.lineTo(-0.1, 0.06); c.closePath(); }, 0.07); oval(c, PIT, 0.1, -0.32, 0.13, 0.12); oval(c, FIRE, 0.12, -0.32, 0.07); oval(c, PIT, 0.52, -0.24, 0.045); },
  show: {
    aura: 0xff7a2a, shine: 0.64, rim: '#ffffff', crisp: false, rimCycle: { colours: COAL, speed: 0.045 }, foil: { colours: [0xffffff, 0xffc070, 0xffffff, 0xff9a70], speed: 0.035 }, ring: [0xfff0a8, 0xff8a2a, 0xff3d1f],
    crown: { colours: [0xff5a1f, 0xff8a2a, 0xffc23d, 0xff8a2a, 0xff5a1f], count: 5, size: 1.3 }, breath: { x: 0.78, y: -0.7, colours: [0xffffff, 0xffb03d, 0xff5a1f], count: 14 },
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 3, rx: 1.3, ry: 0.36, y: 0.8, size: 0.7, speed: 0.045, spin: 0.001 },
    fx: [rays([0xff5a1f, 0xffa03a], 4.8, 0.55, 0.006), heart(0.05, -0.15, 1.6, COAL, 0.95, 0.12), heart(0.32, -0.66, 0.85, COAL, 0.95, 0.16), ...([[-0.3, -0.35, 1.1], [-0.36, -0.02, 0.95], [-0.12, 0.25, 0.75]] as const).map(([x, y, tall], i) => ({ frame: 'show-flame', x, y, width: tall * 0.62, height: tall, move: 'flare', colours: COAL, speed: 0.31 + i * 0.04, alpha: 0.7, phase: i * 1.9 }) as const)],
    fountain: { frame: 'show-flame', x: 0, y: -0.2, every: 120, long: 30, speed: 7, wide: 6, life: 42, size: 0.7, colours: [0xfff0a8, 0xffb03d, 0xff5a1f] },
  },
});

/** Made of the same night he flies through. */
const NEBULA = [0xff7ac8, 0xffd97a, 0xd88aff, 0x9a5aff] as const;
const starborn = makeDragon({
  extra: [RING, GALAXY],
  ...DRAGON, pale: '#ffeaff', scale: '#c79af5', deep: '#7a4cc8', night: '#3a2080', gold: '#fff2b8', amber: '#ffb868', ivory: '#fff6d0', bone: '#d8a050', red: '#ff9ad8', mouth: '#ff9ad8', dark: '#3a1060', eye: '#fff6c0', eyeGlow: '#ffe27a',
  mark: 'rgba(90,40,160,.45)', markDeep: 'rgba(90,40,160,.5)', markHead: 'rgba(90,40,160,.4)', skin: ['#ffd0a0', '#ff5ab0', '#8a34c8', '#2c1468'], crease: 'rgba(255,200,240,.28)',
  horns: (c) => { for (const [dx, dy, back] of [[0.1, -0.03, true], [0, 0, false]] as const) { cut(c, back ? '#c08838' : down(c, -0.9, -0.3, '#ffffff', '#ffc84a'), [-0.02 + dx, -0.4 + dy, -0.24 + dx, -0.62 + dy, -0.42 + dx, -0.66 + dy, -0.6 + dx, -0.9 + dy, -0.46 + dx, -0.52 + dy, -0.14 + dx, -0.24 + dy], 0.034); if (!back) { facet(c, 'rgba(255,255,255,.75)', [-0.04, -0.4, -0.24, -0.6, -0.42, -0.64, -0.28, -0.52]); star(c, '#ffffff', -0.6, -0.86, 0.12, 4, 0.26); } } },
  overHead: (c) => { for (const [x, y, r] of [[0.02, -0.4, 0.05], [0.42, -0.24, 0.035], [0.58, -0.2, 0.028], [-0.14, -0.2, 0.035]] as const) star(c, '#ffffff', x, y, r, 4, 0.34); },
  overTorso: (c) => { star(c, '#ffffff', 0.16, -0.3, 0.13, 4, 0.28); const p = [-0.24, -0.4, -0.12, -0.28, -0.2, -0.12, -0.06, -0.02]; stroke(c, 'rgba(255,255,255,.7)', 0.016, p); for (let i = 0; i < p.length; i += 2) star(c, '#ffffff', p[i]!, p[i + 1]!, 0.045, 4, 0.36); },
  overLimb: (c, limb, back) => { if (!back && limb !== 'forearm') { star(c, '#ffffff', 0.03, 0.08, 0.05, 4, 0.34); star(c, '#fff2b8', -0.03, 0.22, 0.036, 4, 0.34); } },
  overWing: (c) => {
    // A river of light, small stars, and a constellation from finger to finger.
    c.save(); c.translate(-0.35, -0.15); c.rotate(0.95); for (const [w, h, a] of [[1.2, 0.3, 0.16], [1.05, 0.19, 0.2], [0.9, 0.1, 0.28]] as const) oval(c, `rgba(255,225,245,${a})`, 0, 0, w, h); c.restore();
    for (let i = 0; i < 46; i++) { const x = -1.2 + ((i * 0.618034) % 1) * 2, y = -1 + ((i * 0.7548777) % 1) * 1.9; oval(c, i % 4 ? '#ffffff' : '#ffe9a0', x, y, 0.012 + (i % 3) * 0.007); }
    const p = [-0.98, -0.72, -0.6, -0.6, -0.72, -0.22, -0.3, -0.12, -0.42, 0.28, -0.02, 0.44, 0.34, 0.2]; stroke(c, 'rgba(255,245,210,.85)', 0.022, p); for (let i = 0; i < p.length; i += 2) star(c, '#ffffff', p[i]!, p[i + 1]!, i % 4 ? 0.085 : 0.12, 4, 0.28);
  },
  link: (c) => { solid(c, across(c, 0.24, '#7a4cc8', '#d8b0ff'), () => { c.beginPath(); c.ellipse(0, 0, 0.21, 0.24, 0, 0, TAU); }, 0.035); star(c, '#fff2b8', 0.02, 0, 0.14, 4, 0.34); },
  tip: (c) => { star(c, '#ffe27a', 0, -0.05, 0.33, 5, 0.46, 0.04); star(c, '#ffffff', 0, -0.05, 0.17, 5, 0.46); },
  // Small planets, as many as fit between his wings.
  orbit: (c) => { const ring = (a: number, b: number): void => { for (const [col, w] of [['#150a2c', 0.095], ['#ffe27a', 0.045]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, 0.28, 0.085, -0.35, a, b); c.stroke(); } }; ring(Math.PI, TAU); ball(c, down(c, -0.16, 0.16, '#ffc2e4', '#c03aa0'), 0, 0, 0.155, 0.155, 0.03); oval(c, 'rgba(255,255,255,.6)', 0.05, -0.06, 0.045); ring(0, Math.PI); },
  show: {
    aura: 0xd88aff, shine: 0.6, rim: '#ffffff', crisp: false, rimCycle: { colours: NEBULA, speed: 0.028 }, foil: { colours: [0xffffff, 0xffc0e8, 0xffe9b0, 0xd0b0ff], speed: 0.025 }, echo: [0xff7ac8, 0xb86aff, 0xffd97a], ring: [0xffffff, 0xff9ad8, 0x9a5aff],
    // He carries a galaxy of his own.
    fx: [{ frame: 'show-galaxy', x: 0, y: -0.15, width: 5.2, height: 5.2, move: 'turn', colours: NEBULA, speed: -0.012, alpha: 0.95 }, { frame: 'show-galaxy', x: 0, y: -0.15, width: 3.6, height: 3.6, move: 'turn', colours: [0xffffff, 0xffd97a, 0xff9ad8], speed: -0.02, alpha: 0.6, phase: 2 }, heart(0.12, -0.15, 1.3, NEBULA, 0.6), ...twinkles([0xffffff, 0xfff0b0], [[-0.52, -1.25, 1.3], [0.35, -0.6, 0.9], [-0.95, -1.0, 1.1], [-0.2, 0.05, 0.9], [-1.25, -0.6, 1]])],
    fountain: { frame: 'star', x: -0.2, y: -0.5, every: 130, long: 34, speed: 7.5, wide: 9, life: 46, size: 0.85, colours: [0xffffff, 0xffe27a, 0xff9ad8, 0xb86aff] }, breath: { x: 0.78, y: -0.7, colours: [0xffffff, 0xff9ad8, 0xb86aff], count: 12 },
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 3, rx: 1.35, ry: 0.36, y: 0.75, size: 0.62, speed: 0.035, spin: 0.15 },
    motes: { frame: 'show-flame', colours: [0xffffff, 0xff9ad8, 0xffe27a, 0xb86aff], every: 3, rise: 0.8, life: 46, size: 0.3 }, burst: { frame: 'star', colours: [0xffffff, 0xff9ad8, 0xffe27a, 0xb86aff], count: 11, speed: 6.5, emblem: 0xffe27a },
  },
});

export const dragonSkins = { hotsauce, bumble, sirscales, fossil, starborn } as const;
