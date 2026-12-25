import type { Drawing } from './atlas';
import { glow, gradient, line, TAU, type Ctx } from './paint';
import { tube, type Path } from './tube';

/** Boosts and hazards. Everybody of them has a shape of its own, warm colours only: cold blue belongs to the gates. */
export const ICON_SIZE = 1.5, GUST = { width: 3.4, height: 0.9 } as const, SIGN = 1.3, CORNER = { width: 0.55, height: 1.3 } as const, BOLT = { width: 1.8, height: 8 } as const;

const AMBER = '#ffb347', ROSE = '#ff6f91', LIME = '#a4ff4a', GOLD = '#ffe27a', CREAM = '#fff1d6';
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
  ];
}
