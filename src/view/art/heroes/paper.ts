import type { ShowLook } from '../shows';
import { cut, facet, stroke, oval, trace, type Box, type Ctx, type HeroArt, type Limb, type Piece } from './kit';

type Paint = (c: Ctx) => void;
/** What a skin may change: colours, and drawings on top of the same body. The wings keep their shape, because they are his parachute. */
export interface PaperLook {
  sheet: string; fold: string; shade: string; deep: string; red: string; redder: string; ink: string; inkBack: string;
  legLight: string; belly: string; beak: string; beakDeep: string; pleat: string;
  /** Ends of the pleats, every second one, and the three colours of the small cranes. */
  edge: readonly [string, string]; bird: readonly [string, string, string];
  /** Colour of a half of a pleat, 0 to 11. */
  pane?: (n: number) => string;
  /** Instead of the red crest. */
  crest?: Paint;
  behindHead?: Paint; behindTorso?: Paint; overTorso?: Paint; overWing?: Paint; overLimb?: (c: Ctx, limb: Limb, back: boolean, long: number) => void;
  orbit?: Paint; mote?: Paint; headBox?: Box; show?: Partial<ShowLook>;
  /** Pictures of light that only this skin has. */
  extra?: readonly Piece[];
}
export const PAPER: PaperLook = {
  sheet: '#fffaf0', fold: '#eadfce', shade: '#c9b9ab', deep: '#a08d8c', red: '#e8503a', redder: '#b5322c', ink: '#4a3a50', inkBack: '#33273c',
  legLight: '#ff8a6a', belly: '#f6ecdf', beak: '#ffb13d', beakDeep: '#d9822a', pleat: '#f3e8da', edge: ['#e8503a', '#4a3a50'], bird: ['#ffffff', '#ffc9ae', '#e8503a'],
};

/** A crane folded from one small sheet: it circles around the big one. */
export function bird(c: Ctx, light: string, middle: string, deep: string): void {
  cut(c, deep, [-0.02, 0.02, -0.17, -0.2, 0.08, -0.03], 0.022);
  cut(c, middle, [-0.06, 0.1, -0.3, -0.02, -0.08, -0.02], 0.022);
  cut(c, middle, [0.02, 0.1, 0.2, -0.13, 0.3, -0.06, 0.21, -0.07, 0.1, 0.07], 0.022);
  cut(c, light, [-0.1, 0.11, 0.1, 0.11, 0.1, -0.02, -0.05, -0.28], 0.022);
  facet(c, middle, [0.1, 0.11, 0.1, -0.02, 0.0, 0.0]);
}

export const makePaper = (p: PaperLook): HeroArt => ({
  girth: { thigh: 0.12, shin: 0.13, arm: 0.12, forearm: 0.15 },
  torsoBox: { width: 1.5, height: 1.15, x: 0.9, y: 0.7 },
  headBox: p.headBox ?? { width: 1.5, height: 1.2, x: 0.5, y: 0.95 },
  limb: (c, limb, back, long) => {
    const light = back ? p.shade : p.sheet, deep = back ? p.deep : p.fold;
    if (limb === 'thigh') {
      cut(c, light, [-0.12, -0.08, 0.12, -0.08, 0.045, long + 0.03, -0.045, long + 0.03]);
      facet(c, deep, [-0.12, -0.08, 0, -0.08, -0.045, long + 0.03]);
    } else if (limb === 'shin') {
      const leg = back ? p.redder : p.red;
      cut(c, leg, [-0.05, -0.04, 0.05, -0.04, 0.035, long, 0.2, long + 0.075, -0.1, long + 0.075, -0.035, long - 0.05]);
      if (!back) facet(c, p.legLight, [0.0, -0.04, 0.05, -0.04, 0.035, long, 0.0, long]);
    } else if (limb === 'arm') {
      cut(c, light, [-0.1, -0.07, 0.1, -0.07, 0.07, long, -0.07, long]);
      facet(c, deep, [-0.1, -0.07, 0, -0.07, -0.07, long]);
    } else {
      // The forearm ends like a feather dipped in ink.
      cut(c, light, [-0.09, -0.05, 0.09, -0.05, 0.12, 0.12, 0, long + 0.12, -0.08, 0.14]);
      facet(c, deep, [-0.09, -0.05, 0, -0.05, 0, long + 0.12, -0.08, 0.14]);
      facet(c, back ? p.inkBack : p.ink, [0.075, 0.2, 0, long + 0.12, -0.05, 0.21]);
    }
    p.overLimb?.(c, limb, back, long);
  },
  torso: (c) => {
    p.behindTorso?.(c);
    // Three feathers of the tail, each a folded strip.
    for (const [x, y, turn] of [[-0.78, 0.12, 0], [-0.74, 0.32, 1], [-0.5, 0.42, 2]] as const) {
      cut(c, turn === 1 ? p.sheet : p.fold, [-0.08, -0.16, x, y, x + 0.2, y + 0.02, 0.0, 0.12]);
      facet(c, p.ink, [x, y, x + 0.2, y + 0.02, x + 0.22, y - 0.12 + turn * 0.03]);
    }
    cut(c, p.sheet, [-0.02, -0.56, 0.2, -0.38, 0.26, -0.14, 0.1, 0.14, -0.16, 0.12, -0.3, -0.12, -0.18, -0.42]);
    facet(c, p.fold, [-0.02, -0.56, -0.02, 0.0, -0.3, -0.12, -0.18, -0.42]);
    facet(c, p.shade, [-0.02, 0.0, -0.3, -0.12, -0.16, 0.12]);
    facet(c, p.belly, [-0.02, 0.0, 0.26, -0.14, 0.1, 0.14, -0.16, 0.12]);
    facet(c, p.red, [-0.02, -0.56, 0.2, -0.38, 0.03, -0.34]);
    stroke(c, 'rgba(120,95,95,.5)', 0.018, [-0.02, -0.5, -0.02, 0.0, 0.1, 0.13]);
    p.overTorso?.(c);
  },
  head: (c) => {
    p.behindHead?.(c);
    // A long folded neck, a small sharp head, and a beak that shows where he is going.
    cut(c, p.sheet, [-0.17, 0.1, 0.15, 0.1, 0.1, -0.24, 0.15, -0.5, -0.13, -0.5, -0.12, -0.24]);
    facet(c, p.fold, [-0.17, 0.1, -0.02, 0.1, -0.03, -0.24, 0.0, -0.5, -0.13, -0.5, -0.12, -0.24]);
    facet(c, p.ink, [-0.17, 0.1, -0.02, 0.1, -0.03, -0.1]);
    cut(c, p.beak, [0.2, -0.62, 0.84, -0.43, 0.2, -0.42], 0.035);
    facet(c, p.beakDeep, [0.2, -0.5, 0.84, -0.43, 0.2, -0.42]);
    cut(c, p.sheet, [-0.3, -0.52, -0.1, -0.76, 0.16, -0.76, 0.32, -0.56, 0.2, -0.38, -0.08, -0.38]);
    facet(c, p.fold, [-0.3, -0.52, 0.02, -0.55, -0.08, -0.38]);
    if (!p.crest) { cut(c, p.red, [-0.42, -0.86, -0.02, -0.86, 0.2, -0.72, -0.08, -0.68], 0.035); facet(c, p.redder, [-0.42, -0.86, 0.2, -0.72, -0.08, -0.68]); }
    oval(c, p.ink, 0.12, -0.58, 0.055, 0.06);
    oval(c, '#ffffff', 0.14, -0.6, 0.02);
    p.crest?.(c);
  },
  pieces: [
    { name: 'art-wing', width: 2.1, height: 1.7, draw: (c) => {
      // A fan of pleats, the root at the lower right corner. Every second side lies in the shade.
      const x = 0.92, y = 0.62, tips = [[-1, -0.02], [-0.96, -0.3], [-0.82, -0.54], [-0.6, -0.7], [-0.32, -0.8], [0.0, -0.8], [0.3, -0.7]] as const;
      cut(c, p.sheet, [x, y, ...tips.flatMap(([a, b]) => [a, b])], 0.035);
      for (let i = 0; i + 1 < tips.length; i++) {
        const [ax, ay] = tips[i]!, [bx, by] = tips[i + 1]!, mx = (ax + bx) / 2, my = (ay + by) / 2;
        facet(c, p.pane?.(i * 2) ?? (i % 2 ? p.pleat : p.sheet), [x, y, ax, ay, mx, my]);
        facet(c, p.pane?.(i * 2 + 1) ?? (i % 2 ? p.shade : p.fold), [x, y, mx, my, bx, by]);
        const k = 0.17, to = (px: number, py: number): [number, number] => [px + (x - px) * k, py + (y - py) * k];
        facet(c, i % 2 ? p.edge[0] : p.edge[1], [ax, ay, bx, by, ...to(bx, by), ...to(ax, ay)]);
      }
      if (p.overWing) { c.save(); trace(c, [x, y, ...tips.flatMap(([a, b]) => [a, b])]); c.clip(); p.overWing(c); c.restore(); }
    } },
    { name: 'art-orbit', width: 0.72, height: 0.52, draw: p.orbit ?? ((c) => bird(c, ...p.bird)) },
    { name: 'art-mote', width: 0.42, height: 0.42, draw: p.mote ?? ((c) => { cut(c, p.sheet, [-0.14, -0.08, 0.1, -0.14, 0.14, 0.09, -0.09, 0.14], 0.02); facet(c, p.red, [-0.14, -0.08, 0.1, -0.14, 0.02, 0.0]); }) },
    { name: 'show-emblem', width: 1.3, height: 1.3, draw: (c) => { c.scale(1.7, 1.7); c.fillStyle = '#ffffff'; for (const p of [[-0.02, 0.02, -0.17, -0.2, 0.08, -0.03], [-0.06, 0.1, -0.3, -0.02, -0.08, -0.02], [0.02, 0.1, 0.2, -0.13, 0.3, -0.06, 0.1, 0.07], [-0.1, 0.11, 0.1, 0.11, 0.1, -0.02, -0.05, -0.28]]) facet(c, '#ffffff', p); } },
    ...(p.extra ?? []),
  ],
  show: {
    rim: '#fff3dc', crisp: true, aura: 0xffd9a8, shine: 0.2,
    wings: { frame: 'art-wing', colours: [0xffffff, 0xffffff], size: 1.5, beat: 0.5 },
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 3, rx: 1.35, ry: 0.42, y: 1.05, size: 0.72, speed: 0.045 },
    motes: { frame: 'art-mote', colours: [0xffffff], every: 6, rise: -0.7, life: 50, size: 0.4 },
    burst: { frame: 'art-mote', colours: [0xffffff], count: 7, speed: 4, emblem: 0xffd9a8 },
    ...p.show,
  },
});
export const paper: HeroArt = makePaper(PAPER);
