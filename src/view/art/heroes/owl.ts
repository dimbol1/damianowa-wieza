import { across, ball, cut, down, facet, oval, solid, stroke, TAU, type Ctx, type HeroArt } from './kit';

const PALE = '#fff0c0', BRASS = '#f0bc58', OLD = '#b07a30', DARK = '#6e4520', COPPER = '#e08a50', RUST = '#a04e2c', GREEN = '#7cc0a0', FACE = '#fffaf0', INK = '#3a2430';

function cog(c: Ctx, r: number, teeth: number, light: string, deep: string, line = 0.035): void {
  solid(c, down(c, -r, r, light, deep), () => {
    c.beginPath();
    for (let i = 0; i < teeth * 4; i++) { const out = i % 4 < 2, a = ((i + 0.5) / (teeth * 4)) * TAU; c.lineTo(Math.cos(a) * (out ? r : r * 0.8), Math.sin(a) * (out ? r : r * 0.8)); }
    c.closePath();
  }, line);
  c.strokeStyle = DARK; c.lineWidth = r * 0.1;
  c.beginPath(); c.arc(0, 0, r * 0.58, 0, TAU); c.stroke();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; stroke(c, DARK, r * 0.12, [0, 0, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55]); }
  oval(c, PALE, 0, 0, r * 0.17);
}
/** An enamel dial with its hands: the eyes, and the big clock behind him. */
function dial(c: Ctx, x: number, y: number, r: number, hour: number, minute: number): void {
  ball(c, BRASS, x, y, r * 1.18, r * 1.18, 0.035);
  oval(c, FACE, x, y, r);
  for (let i = 0; i < 12; i += 3) { const a = (i / 12) * TAU; stroke(c, OLD, r * 0.12, [x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9]); }
  stroke(c, INK, r * 0.2, [x, y, x + Math.cos(hour) * r * 0.45, y + Math.sin(hour) * r * 0.45]);
  stroke(c, INK, r * 0.14, [x, y, x + Math.cos(minute) * r * 0.72, y + Math.sin(minute) * r * 0.72]);
  oval(c, '#e8503a', x, y, r * 0.17);
}
/** Plates that lie over each other like feathers. */
function plates(c: Ctx, rows: number, y: number, step: number, half: number, light: string, deep: string): void {
  for (let i = rows - 1; i >= 0; i--) { const w = half * (1 - i * 0.16), at = y + i * step; solid(c, across(c, w, deep, light), () => { c.beginPath(); c.moveTo(-w, at); c.lineTo(w, at); c.quadraticCurveTo(w * 0.9, at + step * 1.5, 0, at + step * 1.9); c.quadraticCurveTo(-w * 0.9, at + step * 1.5, -w, at); }, 0.024); }
}

export const owl: HeroArt = {
  girth: { thigh: 0.17, shin: 0.19, arm: 0.17, forearm: 0.19 },
  torsoBox: { width: 1.4, height: 1.3, x: 0.78, y: 0.88 },
  headBox: { width: 1.4, height: 1.2, x: 0.62, y: 0.86 },
  limb: (c, limb, back, long) => {
    const light = back ? OLD : PALE, deep = back ? DARK : BRASS;
    if (limb === 'thigh') { ball(c, across(c, 0.17, deep, light), 0, long * 0.4, 0.155, long * 0.62); oval(c, back ? DARK : OLD, 0, long, 0.06); }
    else if (limb === 'shin') {
      cut(c, back ? RUST : COPPER, [-0.05, -0.05, 0.05, -0.05, 0.045, long, -0.045, long]);
      for (const y of [0.1, 0.2]) stroke(c, back ? DARK : PALE, 0.03, [-0.04, y, 0.04, y + 0.02]);
      // Claws of a bird of prey.
      cut(c, back ? OLD : BRASS, [-0.12, long + 0.08, -0.05, long - 0.05, 0.08, long - 0.06, 0.24, long + 0.08, 0.13, long + 0.05, 0.08, long + 0.08, 0.0, long + 0.05, -0.05, long + 0.08], 0.035);
    } else if (limb === 'arm') { plates(c, 2, -0.12, 0.15, 0.16, light, deep); ball(c, back ? RUST : COPPER, 0, -0.02, 0.07, 0.07, 0.02); }
    else plates(c, 3, -0.06, 0.12, 0.17, light, deep);
  },
  torso: (c) => {
    // The tail of copper feathers, then a barrel of brass.
    for (const [x, y] of [[-0.6, 0.12], [-0.52, 0.28], [-0.36, 0.38]] as const) cut(c, down(c, 0, 0.4, COPPER, RUST), [-0.12, -0.1, x, y, x + 0.15, y + 0.05, 0.02, 0.1], 0.03);
    solid(c, across(c, 0.42, OLD, BRASS), () => { c.beginPath(); c.ellipse(0, -0.26, 0.4, 0.46, 0, 0, TAU); }, 0.045);
    c.save(); c.beginPath(); c.ellipse(0, -0.26, 0.4, 0.46, 0, 0, TAU); c.clip();
    c.fillStyle = 'rgba(255,248,220,.55)'; c.beginPath(); c.ellipse(0.2, -0.46, 0.13, 0.2, 0.5, 0, TAU); c.fill();
    stroke(c, DARK, 0.025, [-0.42, -0.5, 0.42, -0.5]); stroke(c, DARK, 0.025, [-0.42, 0.02, 0.42, 0.02]);
    for (let n = -3; n < 4; n++) { oval(c, PALE, n * 0.115, -0.46, 0.018); oval(c, PALE, n * 0.115, 0.06, 0.018); }
    c.restore();
    // A window in the belly shows what drives him.
    ball(c, COPPER, 0.09, -0.22, 0.235, 0.235, 0.025);
    oval(c, '#3c2028', 0.09, -0.22, 0.19);
    c.save(); c.translate(0.05, -0.24); cog(c, 0.13, 8, PALE, BRASS, 0.01); c.restore();
    c.save(); c.translate(0.2, -0.13); cog(c, 0.075, 7, COPPER, RUST, 0.01); c.restore();
  },
  head: (c) => {
    for (const [x, tip, side] of [[-0.3, -0.5, 1], [0.24, 0.42, -1]] as const) cut(c, side > 0 ? RUST : COPPER, [x - 0.02, -0.42, tip, -0.82, x + 0.24 * side, -0.56], 0.035);
    solid(c, across(c, 0.45, OLD, BRASS), () => {
      c.beginPath(); c.moveTo(-0.4, -0.1); c.quadraticCurveTo(-0.46, -0.58, -0.3, -0.62); c.quadraticCurveTo(0, -0.5, 0.36, -0.62); c.quadraticCurveTo(0.54, -0.5, 0.48, -0.1); c.quadraticCurveTo(0.36, 0.14, 0.04, 0.15); c.quadraticCurveTo(-0.32, 0.12, -0.4, -0.1); c.closePath();
    }, 0.045);
    facet(c, GREEN, [-0.12, -0.53, 0.04, -0.4, 0.2, -0.54, 0.04, -0.49]);
    for (let n = 0; n < 4; n++) oval(c, PALE, -0.33 + n * 0.02, -0.1 - n * 0.12, 0.018);
    dial(c, -0.1, -0.24, 0.185, -2.4, -0.5);
    dial(c, 0.29, -0.24, 0.165, 0.7, -1.57);
    cut(c, down(c, -0.2, 0.1, COPPER, RUST), [0.05, -0.2, 0.18, -0.2, 0.13, 0.08], 0.03);
  },
  pieces: [
    { name: 'art-gear', width: 1.2, height: 1.2, draw: (c) => cog(c, 0.52, 12, BRASS, OLD) },
    { name: 'art-cog', width: 0.9, height: 0.9, draw: (c) => cog(c, 0.38, 9, COPPER, RUST) },
    { name: 'art-key', width: 0.8, height: 0.9, draw: (c) => { cut(c, OLD, [0.0, -0.045, 0.36, -0.045, 0.36, 0.045, 0.0, 0.045], 0.03); for (const y of [-0.2, 0.2]) { ball(c, BRASS, -0.12, y, 0.2, 0.17, 0.035); oval(c, OLD, -0.12, y, 0.09, 0.075); } } },
    // The rod hangs from the upper end.
    { name: 'art-pendulum', width: 0.6, height: 2, draw: (c) => { stroke(c, '#150a2c', 0.1, [0, -0.02, 0, 0.7]); stroke(c, PALE, 0.045, [0, -0.02, 0, 0.7]); ball(c, down(c, 0.45, 0.95, PALE, OLD), 0, 0.7, 0.21); oval(c, BRASS, 0, 0.7, 0.13); oval(c, PALE, 0.05, 0.64, 0.045); } },
    { name: 'art-dial', width: 3, height: 3, draw: (c) => {
      c.strokeStyle = BRASS; c.lineWidth = 0.05; c.beginPath(); c.arc(0, 0, 1.4, 0, TAU); c.stroke();
      c.lineWidth = 0.02; c.beginPath(); c.arc(0, 0, 1.12, 0, TAU); c.stroke();
      for (let n = 0; n < 60; n++) { const a = (n / 60) * TAU, big = n % 5 === 0; stroke(c, big ? PALE : BRASS, big ? 0.055 : 0.02, [Math.cos(a) * (big ? 1.18 : 1.28), Math.sin(a) * (big ? 1.18 : 1.28), Math.cos(a) * 1.34, Math.sin(a) * 1.34]); }
    } },
    { name: 'art-hand', width: 0.4, height: 2.6, draw: (c) => { cut(c, PALE, [-0.045, 0.3, 0.045, 0.3, 0.03, -0.75, 0.1, -0.8, 0, -1.2, -0.1, -0.8, -0.03, -0.75], 0.02); } },
    { name: 'art-hour', width: 0.5, height: 0.5, draw: (c) => { ball(c, BRASS, 0, 0, 0.2, 0.2, 0.05); oval(c, FACE, 0, 0, 0.13); } },
    { name: 'art-mote', width: 0.42, height: 0.42, draw: (c) => cog(c, 0.16, 7, PALE, BRASS, 0.018) },
    { name: 'show-emblem', width: 1.3, height: 1.3, draw: (c) => { c.strokeStyle = '#ffffff'; c.lineWidth = 0.05; c.beginPath(); c.arc(0, 0, 0.5, 0, TAU); c.stroke(); for (let n = 0; n < 12; n++) { const a = (n / 12) * TAU; stroke(c, '#ffffff', 0.045, [Math.cos(a) * 0.38, Math.sin(a) * 0.38, Math.cos(a) * 0.45, Math.sin(a) * 0.45]); } stroke(c, '#ffffff', 0.05, [0, -0.32, 0, 0, 0.2, 0.12]); } },
  ],
  show: {
    rim: '#fff0c8', crisp: true, aura: 0xffc868, shine: 0.26,
    things: [
      { frame: 'art-dial', x: 0, y: -0.05, width: 3, height: 3, move: 'face', speed: 0, alpha: 0.9 },
      { frame: 'art-hand', x: 0, y: -0.05, width: 0.46, height: 1.7, move: 'face', speed: 0, alpha: 0.9 },
      { frame: 'art-hand', x: 0, y: -0.05, width: 0.4, height: 2.6, move: 'count', speed: 0, alpha: 1 },
      // The hand is often behind him, the lamps never are.
      ...Array.from({ length: 12 }, (_, i) => ({ frame: 'art-hour', x: i + 1, y: 1.4, width: 0.4, height: 0.4, move: 'hour', speed: 0, alpha: 1 }) as const),
      { frame: 'art-gear', x: -0.5, y: -0.42, width: 1.2, height: 1.2, move: 'spin', speed: 0.045, alpha: 1 },
      { frame: 'art-cog', x: -0.72, y: 0.12, width: 0.9, height: 0.9, move: 'spin', speed: -0.06, alpha: 1 },
      { frame: 'art-key', x: -0.92, y: -0.4, width: 0.8, height: 0.9, move: 'key', speed: 0.05, alpha: 1 },
      { frame: 'art-pendulum', x: -0.34, y: 0.12, width: 0.6, height: 2, move: 'swing', speed: 0.075, alpha: 1 },
    ],
    motes: { frame: 'art-mote', colours: [0xffffff], every: 7, rise: 0.9, life: 44, size: 0.42 },
    burst: { frame: 'art-mote', colours: [0xffffff], count: 8, speed: 5.5, emblem: 0xffd98a },
  },
};
