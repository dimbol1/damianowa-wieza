import { cut, facet, stroke, oval, type Ctx, type HeroArt } from './kit';

const SHEET = '#fffaf0', FOLD = '#eadfce', SHADE = '#c9b9ab', DEEP = '#a08d8c', RED = '#e8503a', REDDER = '#b5322c', INK = '#4a3a50';

/** A crane folded from one small sheet: it circles around the big one. */
function bird(c: Ctx, light: string, middle: string, deep: string): void {
  cut(c, deep, [-0.02, 0.02, -0.17, -0.2, 0.08, -0.03], 0.022);
  cut(c, middle, [-0.06, 0.1, -0.3, -0.02, -0.08, -0.02], 0.022);
  cut(c, middle, [0.02, 0.1, 0.2, -0.13, 0.3, -0.06, 0.21, -0.07, 0.1, 0.07], 0.022);
  cut(c, light, [-0.1, 0.11, 0.1, 0.11, 0.1, -0.02, -0.05, -0.28], 0.022);
  facet(c, middle, [0.1, 0.11, 0.1, -0.02, 0.0, 0.0]);
}

export const paper: HeroArt = {
  girth: { thigh: 0.12, shin: 0.13, arm: 0.12, forearm: 0.15 },
  torsoBox: { width: 1.5, height: 1.15, x: 0.9, y: 0.7 },
  headBox: { width: 1.5, height: 1.2, x: 0.5, y: 0.95 },
  limb: (c, limb, back, long) => {
    const light = back ? SHADE : SHEET, deep = back ? DEEP : FOLD;
    if (limb === 'thigh') {
      cut(c, light, [-0.12, -0.08, 0.12, -0.08, 0.045, long + 0.03, -0.045, long + 0.03]);
      facet(c, deep, [-0.12, -0.08, 0, -0.08, -0.045, long + 0.03]);
    } else if (limb === 'shin') {
      const leg = back ? REDDER : RED;
      cut(c, leg, [-0.05, -0.04, 0.05, -0.04, 0.035, long, 0.2, long + 0.075, -0.1, long + 0.075, -0.035, long - 0.05]);
      if (!back) facet(c, '#ff8a6a', [0.0, -0.04, 0.05, -0.04, 0.035, long, 0.0, long]);
    } else if (limb === 'arm') {
      cut(c, light, [-0.1, -0.07, 0.1, -0.07, 0.07, long, -0.07, long]);
      facet(c, deep, [-0.1, -0.07, 0, -0.07, -0.07, long]);
    } else {
      // The forearm ends like a feather dipped in ink.
      cut(c, light, [-0.09, -0.05, 0.09, -0.05, 0.12, 0.12, 0, long + 0.12, -0.08, 0.14]);
      facet(c, deep, [-0.09, -0.05, 0, -0.05, 0, long + 0.12, -0.08, 0.14]);
      facet(c, back ? '#33273c' : INK, [0.075, 0.2, 0, long + 0.12, -0.05, 0.21]);
    }
  },
  torso: (c) => {
    // Three feathers of the tail, each a folded strip.
    for (const [x, y, turn] of [[-0.78, 0.12, 0], [-0.74, 0.32, 1], [-0.5, 0.42, 2]] as const) {
      cut(c, turn === 1 ? SHEET : FOLD, [-0.08, -0.16, x, y, x + 0.2, y + 0.02, 0.0, 0.12]);
      facet(c, INK, [x, y, x + 0.2, y + 0.02, x + 0.22, y - 0.12 + turn * 0.03]);
    }
    cut(c, SHEET, [-0.02, -0.56, 0.2, -0.38, 0.26, -0.14, 0.1, 0.14, -0.16, 0.12, -0.3, -0.12, -0.18, -0.42]);
    facet(c, FOLD, [-0.02, -0.56, -0.02, 0.0, -0.3, -0.12, -0.18, -0.42]);
    facet(c, SHADE, [-0.02, 0.0, -0.3, -0.12, -0.16, 0.12]);
    facet(c, '#f6ecdf', [-0.02, 0.0, 0.26, -0.14, 0.1, 0.14, -0.16, 0.12]);
    facet(c, RED, [-0.02, -0.56, 0.2, -0.38, 0.03, -0.34]);
    stroke(c, 'rgba(120,95,95,.5)', 0.018, [-0.02, -0.5, -0.02, 0.0, 0.1, 0.13]);
  },
  head: (c) => {
    // A long folded neck, a small sharp head, and a beak that shows where he is going.
    cut(c, SHEET, [-0.17, 0.1, 0.15, 0.1, 0.1, -0.24, 0.15, -0.5, -0.13, -0.5, -0.12, -0.24]);
    facet(c, FOLD, [-0.17, 0.1, -0.02, 0.1, -0.03, -0.24, 0.0, -0.5, -0.13, -0.5, -0.12, -0.24]);
    facet(c, INK, [-0.17, 0.1, -0.02, 0.1, -0.03, -0.1]);
    cut(c, '#ffb13d', [0.2, -0.62, 0.84, -0.43, 0.2, -0.42], 0.035);
    facet(c, '#d9822a', [0.2, -0.5, 0.84, -0.43, 0.2, -0.42]);
    cut(c, SHEET, [-0.3, -0.52, -0.1, -0.76, 0.16, -0.76, 0.32, -0.56, 0.2, -0.38, -0.08, -0.38]);
    facet(c, FOLD, [-0.3, -0.52, 0.02, -0.55, -0.08, -0.38]);
    cut(c, RED, [-0.42, -0.86, -0.02, -0.86, 0.2, -0.72, -0.08, -0.68], 0.035);
    facet(c, REDDER, [-0.42, -0.86, 0.2, -0.72, -0.08, -0.68]);
    oval(c, INK, 0.12, -0.58, 0.055, 0.06);
    oval(c, '#ffffff', 0.14, -0.6, 0.02);
  },
  pieces: [
    { name: 'art-wing', width: 2.1, height: 1.7, draw: (c) => {
      // A fan of pleats, the root at the lower right corner. Every second side lies in the shade.
      const x = 0.92, y = 0.62, tips = [[-1, -0.02], [-0.96, -0.3], [-0.82, -0.54], [-0.6, -0.7], [-0.32, -0.8], [0.0, -0.8], [0.3, -0.7]] as const;
      cut(c, SHEET, [x, y, ...tips.flatMap(([a, b]) => [a, b])], 0.035);
      for (let i = 0; i + 1 < tips.length; i++) {
        const [ax, ay] = tips[i]!, [bx, by] = tips[i + 1]!, mx = (ax + bx) / 2, my = (ay + by) / 2;
        facet(c, i % 2 ? '#f3e8da' : SHEET, [x, y, ax, ay, mx, my]);
        facet(c, i % 2 ? SHADE : FOLD, [x, y, mx, my, bx, by]);
        const k = 0.17, to = (px: number, py: number): [number, number] => [px + (x - px) * k, py + (y - py) * k];
        facet(c, i % 2 ? RED : INK, [ax, ay, bx, by, ...to(bx, by), ...to(ax, ay)]);
      }
    } },
    { name: 'art-orbit', width: 0.72, height: 0.52, draw: (c) => bird(c, '#ffffff', '#ffc9ae', RED) },
    { name: 'art-mote', width: 0.42, height: 0.42, draw: (c) => { cut(c, SHEET, [-0.14, -0.08, 0.1, -0.14, 0.14, 0.09, -0.09, 0.14], 0.02); facet(c, RED, [-0.14, -0.08, 0.1, -0.14, 0.02, 0.0]); } },
    { name: 'show-emblem', width: 1.3, height: 1.3, draw: (c) => { c.scale(1.7, 1.7); c.fillStyle = '#ffffff'; for (const p of [[-0.02, 0.02, -0.17, -0.2, 0.08, -0.03], [-0.06, 0.1, -0.3, -0.02, -0.08, -0.02], [0.02, 0.1, 0.2, -0.13, 0.3, -0.06, 0.1, 0.07], [-0.1, 0.11, 0.1, 0.11, 0.1, -0.02, -0.05, -0.28]]) facet(c, '#ffffff', p); } },
  ],
  show: {
    rim: '#fff3dc', crisp: true, aura: 0xffd9a8, shine: 0.2,
    wings: { frame: 'art-wing', colours: [0xffffff, 0xffffff], size: 1.5, beat: 0.5 },
    orbit: { frame: 'art-orbit', colours: [0xffffff], count: 3, rx: 1.35, ry: 0.42, y: 1.05, size: 0.72, speed: 0.045 },
    motes: { frame: 'art-mote', colours: [0xffffff], every: 6, rise: -0.7, life: 50, size: 0.4 },
    burst: { frame: 'art-mote', colours: [0xffffff], count: 7, speed: 4, emblem: 0xffd9a8 },
  },
};
