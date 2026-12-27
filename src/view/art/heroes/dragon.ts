import type { ShowLook } from '../shows';
import { across, cut, down, facet, oval, scaleOf, solid, stroke, TAU, type Box, type Ctx, type HeroArt, type Limb, type Piece } from './kit';

type Paint = (c: Ctx) => void;
/** What a skin may change: colours, and drawings on the same body. The wings keep their shape: they are his second jump. */
export interface DragonLook {
  pale: string; scale: string; deep: string; night: string; gold: string; amber: string; ivory: string; bone: string; red: string; dark: string;
  mouth: string; eye: string; eyeGlow: string;
  /** Lines of the scales: on a thigh, on the body, on the head. */
  mark: string; markDeep: string; markHead: string;
  /** Skin of the wings from the wrist to the ends, and its folds. */
  skin: readonly [string, string, string, string]; crease: string;
  horns?: Paint; frill?: Paint; overHead?: Paint; torso?: Paint; overTorso?: Paint; overWing?: Paint;
  limb?: HeroArt['limb']; overLimb?: (c: Ctx, limb: Limb, back: boolean, long: number) => void;
  link?: Paint; tip?: Paint; orbit?: Paint; headBox?: Box; show?: Partial<ShowLook>;
  /** Pictures of light that only this skin has. */
  extra?: readonly Piece[];
}
export const DRAGON: DragonLook = {
  pale: '#c8f59a', scale: '#5cc47a', deep: '#23805c', night: '#155040', gold: '#ffd978', amber: '#e89a3a', ivory: '#fff2d4', bone: '#d8b88a', red: '#ff7a45', dark: '#5e1532',
  mouth: '#ff9a4a', eye: '#ffd23d', eyeGlow: '#ffb02e', mark: 'rgba(20,90,64,.55)', markDeep: 'rgba(12,70,50,.6)', markHead: 'rgba(20,90,64,.5)',
  skin: ['#ffb45a', '#ff7a45', '#a8283f', '#5e1532'], crease: 'rgba(94,21,50,.55)',
};

/** Rows of scales: small arcs, each row shifted by a half. */
export function scales(c: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, size = 0.09): void {
  c.strokeStyle = color; c.lineWidth = 0.022;
  for (let row = 0, y = y0; y < y1; row++, y += size * 0.8) for (let x = x0 + (row % 2) * size * 0.5; x < x1; x += size) { c.beginPath(); c.arc(x, y, size * 0.48, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
}
export const spike = (c: Ctx, p: DragonLook, x: number, y: number, turn: number, tall: number): void => { c.save(); c.translate(x, y); c.rotate(turn); cut(c, down(c, -tall, 0, p.gold, p.red), [-0.08, 0.03, 0, -tall, 0.08, 0.03], 0.028); c.restore(); };

export const makeDragon = (p: DragonLook): HeroArt => ({
  girth: { thigh: 0.19, shin: 0.21, arm: 0.14, forearm: 0.18 },
  torsoBox: { width: 1.3, height: 1.3, x: 0.7, y: 0.88 },
  headBox: p.headBox ?? { width: 1.9, height: 1.35, x: 0.82, y: 0.98 },
  limb: (c, limb, back, long) => {
    if (p.limb) { p.limb(c, limb, back, long); return; }
    const light = back ? p.deep : p.pale, deep = back ? p.night : p.scale, claw = back ? p.bone : p.ivory;
    if (limb === 'thigh') {
      solid(c, across(c, 0.19, deep, light), () => { c.beginPath(); c.moveTo(-0.17, -0.06); c.quadraticCurveTo(0, -0.2, 0.17, -0.04); c.quadraticCurveTo(0.19, 0.2, 0.07, long + 0.05); c.lineTo(-0.08, long + 0.05); c.quadraticCurveTo(-0.2, 0.2, -0.17, -0.06); });
      if (!back) scales(c, -0.08, 0.0, 0.1, 0.26, p.mark);
    } else if (limb === 'shin') {
      cut(c, across(c, 0.1, deep, light), [-0.09, -0.06, 0.08, -0.06, 0.07, long - 0.05, 0.2, long + 0.03, 0.2, long + 0.085, -0.12, long + 0.085, -0.08, long - 0.08]);
      for (const x of [0.06, 0.14, 0.21]) cut(c, claw, [x - 0.04, long + 0.03, x + 0.05, long + 0.09, x - 0.04, long + 0.09], 0.014);
    } else if (limb === 'arm') {
      cut(c, across(c, 0.12, deep, light), [-0.12, -0.08, 0.12, -0.08, 0.09, long + 0.02, -0.08, long + 0.02]);
    } else {
      cut(c, across(c, 0.12, deep, light), [-0.08, -0.05, 0.09, -0.05, 0.11, long - 0.02, -0.09, long - 0.02]);
      spike(c, p, -0.07, 0.1, -1.2, 0.12);
      for (const x of [-0.07, 0.02, 0.11]) cut(c, claw, [x - 0.05, long - 0.05, x + 0.05, long - 0.05, x + 0.025, long + 0.13], 0.024);
    }
    p.overLimb?.(c, limb, back, long);
  },
  torso: (c) => {
    if (p.torso) { p.torso(c); return; }
    for (const [x, y, turn] of [[-0.29, -0.46, -0.9], [-0.35, -0.25, -1.2], [-0.32, -0.03, -1.5]] as const) spike(c, p, x, y, turn, 0.2);
    solid(c, across(c, 0.36, p.deep, p.scale), () => { c.beginPath(); c.moveTo(-0.24, 0.17); c.quadraticCurveTo(-0.42, -0.2, -0.26, -0.52); c.quadraticCurveTo(0, -0.7, 0.24, -0.5); c.quadraticCurveTo(0.4, -0.24, 0.2, 0.15); c.closePath(); }, 0.045);
    scales(c, -0.28, -0.46, 0.0, 0.12, p.markDeep, 0.11);
    // Golden plates from the throat to the hip.
    const plate = (x: number, y: number, w: number): void => solid(c, across(c, w, p.amber, p.gold), () => { c.beginPath(); c.ellipse(x, y, w, 0.085, 0.12, 0, TAU); }, 0.014);
    for (const [x, y, w] of [[0.12, 0.08, 0.12], [0.16, -0.05, 0.155], [0.18, -0.18, 0.165], [0.17, -0.31, 0.165], [0.13, -0.44, 0.145]] as const) plate(x, y, w);
    p.overTorso?.(c);
  },
  head: (c) => {
    // Horns that go far back, a frill, a long mouth with teeth.
    if (p.horns) p.horns(c);
    else for (const [dx, dy, back] of [[0.1, -0.03, true], [0, 0, false]] as const) solid(c, back ? p.bone : down(c, -0.8, -0.3, p.ivory, p.bone), () => { c.beginPath(); c.moveTo(-0.02 + dx, -0.4 + dy); c.quadraticCurveTo(-0.3 + dx, -0.5 + dy, -0.62 + dx, -0.86 + dy); c.quadraticCurveTo(-0.5 + dx, -0.4 + dy, -0.14 + dx, -0.24 + dy); c.closePath(); }, 0.035);
    if (p.frill) p.frill(c);
    else for (const [x, y, turn, tall] of [[-0.24, -0.2, -1.3, 0.34], [-0.24, -0.06, -1.7, 0.32], [-0.2, 0.08, -2.1, 0.26]] as const) spike(c, p, x, y, turn, tall);
    cut(c, across(c, 0.3, p.deep, p.scale), [-0.22, 0.14, -0.26, -0.24, 0.1, -0.2, 0.18, 0.14]);
    // The lower jaw hangs open a little.
    cut(c, across(c, 0.6, p.deep, p.pale), [-0.04, -0.02, 0.3, 0.02, 0.62, 0.06, 0.66, 0.0, 0.3, -0.12, 0.0, -0.16], 0.035);
    facet(c, p.mouth, [0.1, -0.12, 0.34, -0.1, 0.62, 0.01, 0.4, -0.02]);
    solid(c, down(c, -0.52, -0.06, p.pale, p.scale), () => { c.beginPath(); c.moveTo(-0.26, -0.14); c.quadraticCurveTo(-0.3, -0.48, 0.04, -0.5); c.quadraticCurveTo(0.24, -0.5, 0.34, -0.36); c.quadraticCurveTo(0.6, -0.36, 0.78, -0.26); c.quadraticCurveTo(0.86, -0.16, 0.76, -0.08); c.lineTo(0.3, -0.1); c.quadraticCurveTo(0.0, -0.02, -0.26, -0.14); c.closePath(); }, 0.04);
    scales(c, -0.18, -0.36, 0.1, -0.12, p.markHead, 0.1);
    for (const x of [0.4, 0.52, 0.66]) facet(c, p.ivory, [x - 0.035, -0.105, x + 0.035, -0.1, x + 0.005, 0.0]);
    oval(c, p.night, 0.71, -0.23, 0.035, 0.025);
    cut(c, p.scale, [0.02, -0.42, 0.34, -0.33, 0.3, -0.27, 0.04, -0.33], 0.02);
    c.save(); c.shadowColor = p.eyeGlow; c.shadowBlur = 0.1 * scaleOf(c); oval(c, p.eye, 0.17, -0.27, 0.075, 0.06, 0.2); c.restore();
    oval(c, p.dark, 0.19, -0.27, 0.022, 0.055);
    p.overHead?.(c);
  },
  pieces: [
    { name: 'art-wing', width: 2.7, height: 2.3, draw: (c) => {
      // The hand of a bat: four long fingers and skin between them. The root at the lower right corner.
      const x = 1.18, y = 0.86, wrist = [0.42, -0.72] as const, tips = [[-1.22, -0.86], [-1.2, -0.12], [-0.82, 0.5], [-0.2, 0.92]] as const;
      const skin = (): void => { c.beginPath(); c.moveTo(x, y); c.lineTo(wrist[0], wrist[1]); c.quadraticCurveTo(-0.5, -1.06, tips[0][0], tips[0][1]); for (let i = 1; i < tips.length; i++) { const [ax, ay] = tips[i - 1]!, [bx, by] = tips[i]!; c.quadraticCurveTo((ax + bx) / 2 + 0.3, (ay + by) / 2 - 0.12, bx, by); } c.quadraticCurveTo(0.4, 0.62, x, y); c.closePath(); };
      const g = c.createRadialGradient(wrist[0], wrist[1], 0.1, wrist[0], wrist[1], 2);
      for (const [at, color] of [0, 0.35, 0.75, 1].map((at, i) => [at, p.skin[i]!] as const)) g.addColorStop(at, color);
      solid(c, g, skin, 0.045);
      if (p.overWing) { c.save(); skin(); c.clip(); p.overWing(c); c.restore(); }
      // Folds of the skin, then the fingers over them.
      tips.forEach(([tx, ty], i) => { if (i) { const [ax, ay] = tips[i - 1]!; stroke(c, p.crease, 0.03, [wrist[0], wrist[1], (ax + tx) / 2 + 0.2, (ay + ty) / 2 - 0.08]); } });
      for (const [tx, ty] of tips) { stroke(c, p.night, 0.1, [wrist[0], wrist[1], tx, ty]); stroke(c, p.scale, 0.055, [wrist[0], wrist[1], tx, ty]); }
      stroke(c, '#150a2c', 0.22, [x, y, wrist[0], wrist[1]]); stroke(c, p.scale, 0.14, [x, y, wrist[0], wrist[1]]); stroke(c, p.pale, 0.05, [x + 0.03, y - 0.05, wrist[0] + 0.03, wrist[1]]);
      cut(c, p.ivory, [wrist[0] - 0.07, wrist[1] + 0.02, wrist[0] + 0.05, wrist[1] - 0.3, wrist[0] + 0.09, wrist[1] + 0.03], 0.03);
    } },
    // One link of the tail, its end up.
    { name: 'art-link', width: 0.6, height: 0.6, draw: p.link ?? ((c) => { spike(c, p, -0.17, 0.02, -1.35, 0.13); solid(c, across(c, 0.24, p.deep, p.scale), () => { c.beginPath(); c.ellipse(0, 0, 0.21, 0.24, 0, 0, TAU); }, 0.035); oval(c, p.gold, 0.12, 0, 0.055, 0.17); }) },
    { name: 'art-tip', width: 0.8, height: 0.9, draw: p.tip ?? ((c) => cut(c, down(c, -0.4, 0.3, p.gold, p.red), [0, -0.4, 0.3, 0.05, 0.1, 0.02, 0.06, 0.34, -0.06, 0.34, -0.1, 0.02, -0.3, 0.05])) },
    { name: 'show-emblem', width: 1.3, height: 1.3, draw: (c) => { for (const x of [-0.3, 0, 0.3]) facet(c, '#ffffff', [x + 0.12, -0.5, x + 0.04, 0.05, x - 0.12, 0.5, x - 0.05, 0.0]); } },
    ...(p.orbit ? [{ name: 'art-orbit', width: 0.72, height: 0.72, draw: p.orbit } as const] : []),
    ...(p.extra ?? []),
  ],
  show: {
    rim: '#ffe9b0', crisp: true, aura: 0xff8a2a, shine: 0.4,
    wings: { frame: 'art-wing', colours: [0xffffff, 0xffffff], size: 2.15, beat: 0.8 },
    tail: { frame: 'art-link', tip: 'art-tip', colours: [0xffffff], pieces: 13, step: 0.16, from: 0.62, to: 0.2, lift: 0.006, wave: 0.006 },
    breath: { x: 0.78, y: -0.7, colours: [0xfff0b0, 0xffb13d, 0xff6a24], count: 9 },
    motes: { frame: 'show-flame', colours: [0xffd97a, 0xff8a2a, 0xff5a1f], every: 4, rise: 1.8, life: 38, size: 0.34 },
    burst: { frame: 'show-flame', colours: [0xffe27a, 0xff8a2a, 0xff5a1f], count: 9, speed: 6.5, emblem: 0xff8a2a },
    ...p.show,
  },
});
export const dragon: HeroArt = makeDragon(DRAGON);
