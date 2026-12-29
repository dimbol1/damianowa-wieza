import type { Drawing } from './atlas';
import { glow, gradient, line, TAU, type Ctx } from './paint';
import { tube, type Path } from './tube';

/** Boosts and hazards. Everybody of them has a shape of its own, warm colours only: cold blue belongs to the gates. */
export const ICON_SIZE = 1.5, GUST = { width: 3.4, height: 0.9 } as const, SIGN = 1.3, CORNER = { width: 0.55, height: 1.3 } as const, BOLT = { width: 1.8, height: 8 } as const,
  FROST_SIGN = 1.15, CRUST = { width: 2.6, height: 0.8 } as const, METEOR = { width: 4.2, height: 1.7 } as const, ARROW = 0.75, HOLE = 4.2;

/** The frames of a bug, and the edges that an eclipse leaves. */
export const BUG_COLOR = 0xff4df0, EDGE_COLOR = 0xf4ecff;
const AMBER = '#ffb347', ROSE = '#ff6f91', LIME = '#a4ff4a', GOLD = '#ffe27a', CREAM = '#fff1d6', PINK = '#ff9ad5', FIRE = '#ff8a4a', VIOLET = '#d58cff';
const shape = (c: Ctx, fill: string | CanvasGradient, path: Path): void => { c.fillStyle = fill; c.beginPath(); path(c); c.fill(); };

/** Every picture lies on a dark plate, so it is readable over any sky. The middle is 0,0. */
function plate(c: Ctx, u: number, color: string): void {
  shape(c, 'rgba(18,8,34,.88)', (p) => p.arc(0, 0, 0.62, 0, TAU));
  tube(c, u, color, 0.045, (p) => p.arc(0, 0, 0.62, 0, TAU));
}
const zigzag = (s: number): Path => (p) => { p.moveTo(0.1 * s, -0.42 * s); p.lineTo(-0.24 * s, 0.06 * s); p.lineTo(-0.02 * s, 0.06 * s); p.lineTo(-0.12 * s, 0.42 * s); p.lineTo(0.24 * s, -0.1 * s); p.lineTo(0.02 * s, -0.1 * s); p.closePath(); };

/** In the order of `Boost`. */
const ICONS: readonly ((c: Ctx, u: number) => void)[] = [
  (c, u) => { // Espresso: a small cup with steam.
    plate(c, u, AMBER);
    line(c, 0.07, CREAM, 0.24, 0.02, 0.4, 0.04, 0.38, 0.2, 0.2, 0.22);
    shape(c, gradient(c, -0.3, 0, 0.26, 0, [[0, '#fff6e4'], [1, '#e2a66a']]), (p) => { p.moveTo(-0.3, -0.06); p.lineTo(0.26, -0.06); p.quadraticCurveTo(0.24, 0.32, 0.06, 0.34); p.lineTo(-0.1, 0.34); p.quadraticCurveTo(-0.28, 0.32, -0.3, -0.06); });
    shape(c, '#5a2a18', (p) => p.ellipse(-0.02, -0.06, 0.24, 0.05, 0, 0, TAU));
    line(c, 0.05, AMBER, -0.36, 0.42, 0.32, 0.42);
    for (const x of [-0.14, 0.08]) tube(c, u, AMBER, 0.04, (p) => { p.moveTo(x, -0.16); p.quadraticCurveTo(x + 0.12, -0.24, x, -0.32); p.quadraticCurveTo(x - 0.1, -0.4, x + 0.02, -0.47); });
  },
  (c, u) => { // Chimney: bricks and two arrows up.
    plate(c, u, ROSE);
    shape(c, gradient(c, -0.2, 0, 0.2, 0, [[0, '#d9785e'], [1, '#7a2f42']]), (p) => p.rect(-0.2, 0.12, 0.4, 0.36));
    shape(c, '#ffd0b0', (p) => p.rect(-0.26, 0.04, 0.52, 0.1));
    line(c, 0.03, '#3a1226', -0.2, 0.26, 0.2, 0.26); line(c, 0.03, '#3a1226', -0.2, 0.38, 0.2, 0.38);
    for (const y of [-0.08, -0.28]) tube(c, u, '#ffc08a', 0.07, (p) => { p.moveTo(-0.2, y); p.lineTo(0, y - 0.18); p.lineTo(0.2, y); });
  },
  (c, u) => { // Feather.
    plate(c, u, CREAM);
    c.save(); c.rotate(0.65);
    shape(c, gradient(c, 0, -0.5, 0, 0.3, [[0, '#ffffff'], [1, '#e7a6d8']]), (p) => { p.moveTo(0, -0.52); p.quadraticCurveTo(0.27, -0.2, 0.13, 0.24); p.lineTo(0, 0.3); p.lineTo(-0.13, 0.24); p.quadraticCurveTo(-0.27, -0.2, 0, -0.52); });
    for (const y of [-0.1, 0.06]) { line(c, 0.035, '#5a2a5e', 0, y + 0.08, 0.2, y - 0.04); line(c, 0.035, '#5a2a5e', 0, y + 0.08, -0.2, y - 0.04); }
    line(c, 0.045, '#5a2a5e', 0, -0.36, 0, 0.3); line(c, 0.05, CREAM, 0, 0.28, 0, 0.5);
    c.restore();
  },
  (c, u) => { // Charge: a battery with a plus, never to be mistaken for the sign of the lightning.
    plate(c, u, LIME);
    shape(c, '#eaffd0', (p) => p.rect(-0.1, -0.46, 0.2, 0.1));
    tube(c, u, LIME, 0.06, (p) => p.rect(-0.24, -0.34, 0.48, 0.76));
    for (let i = 0; i < 3; i++) shape(c, i ? '#8fe03c' : '#d8ff9e', (p) => p.rect(-0.16, -0.25 + i * 0.22, 0.32, 0.15));
  },
  (c, u) => { // Glow: a sun that holds the bar, with the two strokes of a pause in it.
    plate(c, u, GOLD);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a), y = Math.sin(a); line(c, 0.07, GOLD, x * 0.36, y * 0.36, x * 0.5, y * 0.5); }
    shape(c, gradient(c, 0, -0.3, 0, 0.3, [[0, '#fffbe0'], [1, '#ffb347']]), (p) => p.arc(0, 0, 0.29, 0, TAU));
    for (const x of [-0.13, 0.05]) shape(c, '#5a2a18', (p) => p.rect(x, -0.15, 0.08, 0.3));
  },
  (c, u) => { // Magnet: a horseshoe with two pale ends down, over an edge.
    plate(c, u, ROSE);
    c.lineCap = 'butt';
    c.strokeStyle = '#ff5a7a'; c.lineWidth = 0.19; c.beginPath(); c.moveTo(-0.23, 0.16); c.lineTo(-0.23, -0.12); c.arc(0, -0.12, 0.23, Math.PI, 0); c.lineTo(0.23, 0.16); c.stroke();
    for (const x of [-0.325, 0.135]) shape(c, CREAM, (p) => p.rect(x, 0.06, 0.19, 0.14));
    line(c, 0.07, AMBER, -0.36, 0.36, 0.36, 0.36);
  },
  (c, u) => { // Stardust: a star with an arrow up under it.
    plate(c, u, VIOLET);
    shape(c, gradient(c, 0, -0.5, 0, 0.12, [[0, '#ffffff'], [1, '#ffc6f4']]), (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, d = i % 2 ? 0.14 : 0.33; p.lineTo(Math.cos(a) * d, Math.sin(a) * d - 0.15); } p.closePath(); });
    tube(c, u, VIOLET, 0.07, (p) => { p.moveTo(-0.2, 0.36); p.lineTo(0, 0.2); p.lineTo(0.2, 0.36); });
    for (const [x, y] of [[-0.38, 0.08], [0.38, 0.1], [0, 0.46]] as const) shape(c, CREAM, (p) => p.arc(x, y, 0.045, 0, TAU));
  },
  (c, u) => { // Ctrl+Z: an arrow that turns back.
    plate(c, u, LIME);
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = '#f4ffd8'; c.lineWidth = 0.13; c.beginPath(); c.arc(0.03, 0.06, 0.27, -Math.PI * 0.8, Math.PI * 0.62); c.stroke();
    shape(c, '#f4ffd8', (p) => { p.moveTo(-0.42, 0.04); p.lineTo(-0.34, -0.32); p.lineTo(-0.04, -0.12); p.closePath(); });
  },
  (c, u) => { // Supernova: a star that bursts, and twice.
    plate(c, u, GOLD);
    for (const [turn, far, fill] of [[TAU / 16, 0.5, '#ff8a4a'], [0, 0.44, '#fff6cf']] as const)
      shape(c, fill, (p) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + turn, d = i % 2 ? 0.17 : far; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } p.closePath(); });
    shape(c, '#5a2a18', (p) => p.arc(0, 0, 0.09, 0, TAU));
  },
];

export function eventDrawings(u: number): Drawing[] {
  const inUnits = (width: number, height: number, draw: (c: Ctx) => void) => (c: Ctx): void => { c.scale(u, u); c.translate(width / 2, height / 2); draw(c); };
  const one = (name: string, width: number, height: number, draw: (c: Ctx) => void): Drawing => ({ name, width: width * u, height: height * u, draw: inUnits(width, height, draw) });
  return [
    ...ICONS.map((icon, i) => one(`boost-${i + 1}`, ICON_SIZE, ICON_SIZE, (c) => icon(c, u))),
    // Wind to the right: an arrow head pulls three uneven lines.
    one('gust', GUST.width, GUST.height, (c) => {
      const fade = gradient(c, -1.6, 0, 1.3, 0, [[0, 'rgba(255,241,214,0)'], [0.6, 'rgba(255,241,214,.65)'], [1, 'rgba(255,241,214,1)']]);
      for (const [y, from, to, w] of [[0, -1.6, 1.25, 0.09], [-0.24, -1.1, 0.75, 0.05], [0.24, -0.8, 0.75, 0.05]] as const) { c.fillStyle = fade; c.fillRect(from, y - w / 2, to - from, w); }
      c.lineCap = c.lineJoin = 'round';
      for (const [w, color] of [[0.2, 'rgba(40,14,50,.8)'], [0.11, CREAM]] as const) { line(c, w, color, 1, -0.32, 1.42, 0, 1, 0.32); line(c, w, color, 0.6, -0.32, 1.02, 0, 0.6, 0.32); }
    }),
    // Here the lightning strikes: a warning triangle.
    one('bolt-sign', SIGN, SIGN, (c) => {
      const edge: Path = (p) => { p.moveTo(0, -0.52); p.lineTo(0.55, 0.42); p.lineTo(-0.55, 0.42); p.closePath(); };
      c.lineJoin = 'round';
      shape(c, 'rgba(24,8,30,.92)', edge);
      tube(c, u, GOLD, 0.07, edge);
      c.translate(0, 0.12);
      shape(c, '#fff6cf', zigzag(0.72));
    }),
    // The left one of two brackets that close in on the platform.
    one('bolt-corner', CORNER.width, CORNER.height, (c) => {
      c.lineCap = c.lineJoin = 'round';
      for (const [w, color] of [[0.2, 'rgba(24,8,30,.9)'], [0.1, GOLD]] as const) line(c, w, color, 0.14, -0.5, -0.14, -0.5, -0.14, 0.5, 0.14, 0.5);
    }),
    one('bolt', BOLT.width, BOLT.height, (c) => {
      const points = [0.1, -4, -0.3, -2.9, 0.25, -2.5, -0.35, -1.2, 0.3, -0.8, -0.2, 0.5, 0.35, 0.9, -0.15, 2.3, 0.2, 2.6, 0, 4];
      c.lineJoin = 'round';
      for (const [w, color] of [[0.7, 'rgba(255,190,90,.16)'], [0.36, 'rgba(255,214,120,.4)'], [0.13, '#fffbe6']] as const) line(c, w, color, ...points);
      line(c, 0.06, '#ffe9a8', -0.35, -1.2, -0.7, -0.4, -0.5, 0.2); line(c, 0.06, '#ffe9a8', 0.35, 0.9, 0.7, 1.6, 0.55, 2.2);
      glow(c, 0, 3.4, 0.6, '255,230,150', 0.8);
    }),
    // Frost lies in wait here: a flake on a board with six corners, unlike the triangles and the round boosts.
    one('frost-sign', FROST_SIGN, FROST_SIGN, (c) => {
      const edge: Path = (p) => { for (let i = 0; i < 6; i++) p.lineTo(Math.cos((i / 6) * TAU) * 0.5, Math.sin((i / 6) * TAU) * 0.5); p.closePath(); };
      shape(c, 'rgba(30,8,36,.92)', edge);
      tube(c, u, PINK, 0.055, edge);
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU + TAU / 12); line(c, 0.06, '#fff0fa', 0, 0, 0.33, 0); line(c, 0.045, '#fff0fa', 0.3, -0.1, 0.19, 0, 0.3, 0.1); c.restore(); }
    }),
    // Crystals that grow from the left end of the platform. The edge to land on is a quarter from the top.
    one('frost-crust', CRUST.width, CRUST.height, (c) => {
      const top = -CRUST.height / 4, from = -CRUST.width / 2;
      for (let i = 0; i < 5; i++) {
        const x = from + 0.02 + i * 0.51, h = [0.52, 0.34, 0.45, 0.28, 0.36][i]!, up = [0.12, 0.05, 0.09, 0.04, 0.06][i]!;
        shape(c, '#3a1238', (p) => { p.moveTo(x - 0.03, top); p.lineTo(x + 0.2, top - up - 0.03); p.lineTo(x + 0.54, top); p.lineTo(x + 0.25, top + h + 0.05); });
        shape(c, gradient(c, 0, top - up, 0, top + h, [[0, '#ffffff'], [0.45, '#ffc3e8'], [1, '#d765b4']]), (p) => { p.moveTo(x, top); p.lineTo(x + 0.2, top - up); p.lineTo(x + 0.51, top); p.lineTo(x + 0.25, top + h); });
      }
    }),
    // It flies to the right. The tail is behind, the stone in front.
    one('meteor', METEOR.width, METEOR.height, (c) => {
      const x = 1.25;
      glow(c, x, 0, 0.84, '255,150,80', 0.8);
      for (const [w, color] of [[0.62, 'rgba(255,110,70,.5)'], [0.42, 'rgba(255,170,80,.75)'], [0.2, 'rgba(255,244,200,.95)']] as const)
        shape(c, gradient(c, -2.05, 0, x, 0, [[0, 'rgba(255,110,70,0)'], [1, color]]), (p) => { p.moveTo(x, -w); p.lineTo(-2.05, 0); p.lineTo(x, w); });
      const stone: Path = (p) => { for (const [i, d] of [0.58, 0.5, 0.6, 0.48, 0.57, 0.52, 0.6, 0.5].entries()) p.lineTo(x + Math.cos((i / 8) * TAU) * d, Math.sin((i / 8) * TAU) * d); p.closePath(); };
      shape(c, gradient(c, x - 0.5, 0, x + 0.55, 0, [[0, '#5a2438'], [0.7, '#a8483a'], [1, '#ffd9a0']]), stone);
      tube(c, u, FIRE, 0.05, stone);
      for (const [dx, dy, d] of [[-0.12, -0.2, 0.13], [0.16, 0.12, 0.1], [-0.2, 0.2, 0.08]] as const) shape(c, '#3d1428', (p) => p.arc(x + dx, dy, d, 0, TAU));
    }),
    // Marks of its line: double arrow heads to the right.
    one('meteor-mark', ARROW, ARROW, (c) => {
      c.lineCap = c.lineJoin = 'round';
      for (const [w, color] of [[0.2, 'rgba(40,10,26,.9)'], [0.1, '#ffb27a']] as const) for (const x of [-0.2, 0.06]) line(c, w, color, x, -0.2, x + 0.18, 0, x, 0.2);
    }),
    // A dark middle, three bright arms. The picture turns.
    one('hole', HOLE, HOLE, (c) => {
      glow(c, 0, 0, 2.05, '190,80,255', 0.55);
      c.lineCap = 'round';
      for (let arm = 0; arm < 3; arm++) {
        c.save(); c.rotate((arm / 3) * TAU);
        for (let i = 0; i < 14; i++) { const k = i / 14, a = k * 2.5, b = (k + 1 / 14) * 2.5, d = 1.85 - k * 0.95, e = d - 0.95 / 14; line(c, 0.05 + 0.13 * k, k < 0.5 ? '#ff9a6a' : '#ffd6a0', Math.cos(a) * d, Math.sin(a) * d, Math.cos(b) * e, Math.sin(b) * e); }
        c.restore();
      }
      shape(c, '#07030f', (p) => p.arc(0, 0, 0.88, 0, TAU));
      tube(c, u, '#ffc08a', 0.08, (p) => p.arc(0, 0, 0.88, 0, TAU));
    }),
  ];
}
