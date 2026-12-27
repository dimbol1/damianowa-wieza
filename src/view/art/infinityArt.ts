import { Rng } from '../../core/rng';
import { glow, gradient, TAU, wrapped, type Ctx } from './paint';
import { tube } from './tube';

const GOLD = '#ffd25e', PALE = '#fff3c4', PRISM = ['#ffe27a', '#ffb02e', '#ff7a4a', '#ff4fa8', '#a56bff', '#7dff8e'] as const;
const shape = (c: Ctx, ...p: number[]): void => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!); c.closePath(); };

/** A flower of golden glass with twelve leaves. Turns slowly. */
export function drawRose(c: Ctx, w: number, _h: number, u: number): void {
  const m = w / 2 / u;
  glow(c, w / 2, w / 2, w / 2, '201,140,255', 0.2);
  c.scale(u, u);
  c.translate(m, m);
  for (let i = 0; i < 12; i++) {
    c.save();
    c.rotate((i / 12) * TAU);
    const color = PRISM[i % 6]!;
    for (const [from, to, half, tint, alpha] of [[2.1, 5.7, 0.62, color, 0.34], [1.1, 3.3, 0.42, PALE, 0.3]] as const) {
      c.globalAlpha = alpha;
      c.fillStyle = gradient(c, from, 0, to, 0, [[0, tint], [1, `${tint}22`]]);
      shape(c, from, 0, (from + to) / 2, -half, to, 0, (from + to) / 2, half); c.fill();
      c.globalAlpha = alpha * 0.7;
      c.fillStyle = PALE;
      shape(c, from, 0, (from + to) / 2, -half, to, 0); c.fill();
      c.globalAlpha = 0.9;
      tube(c, u, GOLD, 0.045, (p) => { p.moveTo(from, 0); p.lineTo((from + to) / 2, -half); p.lineTo(to, 0); p.lineTo((from + to) / 2, half); p.lineTo(from, 0); p.lineTo(to, 0); });
    }
    c.restore();
  }
  c.globalAlpha = 1;
  for (const r of [0.9, 2.15, 5.9]) tube(c, u, GOLD, 0.05, (p) => { for (let i = 0; i <= 12; i++) p[i ? 'lineTo' : 'moveTo'](r * Math.cos((i / 12) * TAU), r * Math.sin((i / 12) * TAU)); });
}

/** The sign of infinity, folded from facets. */
export function drawSign(c: Ctx, w: number, h: number, u: number): void {
  const parts = 40, at = (k: number, wide: number): readonly [number, number] => {
    const a = k * TAU, d = 1 + Math.sin(a) ** 2, x = (4.9 * Math.cos(a)) / d, y = (4.9 * Math.sin(a) * Math.cos(a)) / d, b = a + 0.01, e = 1 + Math.sin(b) ** 2;
    const dx = (4.9 * Math.cos(b)) / e - x, dy = (4.9 * Math.sin(b) * Math.cos(b)) / e - y, l = Math.hypot(dx, dy);
    return [x - (dy / l) * wide, y + (dx / l) * wide];
  };
  glow(c, w / 2, h / 2, w / 2, '255,210,94', 0.32);
  c.translate(w / 2, h / 2);
  c.scale(u, u);
  for (let i = 0; i < parts; i++) {
    const a = at(i / parts, 0.42), b = at((i + 1) / parts, 0.42), d = at((i + 1) / parts, -0.42), e = at(i / parts, -0.42);
    c.globalAlpha = 0.62;
    c.fillStyle = PRISM[Math.floor(i / 2) % 6]!; shape(c, ...a, ...b, ...d); c.fill();
    c.fillStyle = i % 2 ? PALE : '#c98a2a'; shape(c, ...a, ...d, ...e); c.fill();
  }
  c.globalAlpha = 1;
  for (const side of [0.42, -0.42]) tube(c, u, GOLD, 0.08, (p) => { for (let i = 0; i <= 80; i++) p[i ? 'lineTo' : 'moveTo'](...at(i / 80, side)); });
}

/** One crystal with facets, its middle at x, y. */
function crystal(c: Ctx, x: number, y: number, s: number, turn: number, first: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  const [a, b, d] = [PRISM[first % 6]!, PRISM[(first + 2) % 6]!, PRISM[(first + 4) % 6]!], wide = 0.42 * s;
  for (const [color, p] of [[a, [0, -s, -wide, -0.3 * s, -0.1 * s, -0.2 * s]], [PALE, [0, -s, -0.1 * s, -0.2 * s, wide, -0.3 * s]], [b, [-wide, -0.3 * s, -0.1 * s, -0.2 * s, 0, s]], ['#5a2f8a', [-0.1 * s, -0.2 * s, wide, -0.3 * s, 0, s]]] as const) {
    c.fillStyle = gradient(c, -wide, -s, wide, s, [[0, color], [1, '#2a124e']]);
    shape(c, ...p); c.fill();
  }
  c.strokeStyle = d === '#7dff8e' ? GOLD : d;
  c.lineWidth = 0.035 * s;
  c.lineJoin = 'round';
  shape(c, 0, -s, wide, -0.3 * s, 0, s, -wide, -0.3 * s); c.stroke();
  c.restore();
}
/** Crystals that float beside the tower. Repeats upwards. */
export function drawShards(c: Ctx, w: number, h: number, u: number): void {
  const rng = new Rng(31), items = Array.from({ length: 15 }, (_, i) => ({ x: (i % 2 ? 0.8 + rng.float() * 0.24 : rng.float() * 0.24 - 0.04) * w, y: ((i + rng.float() * 0.5) / 15) * h, s: (i % 5 === 0 ? 1.7 : 0.45 + rng.float() * 0.6) * u, turn: (rng.float() - 0.5) * 1.1 }));
  wrapped(c, h, () => items.forEach(({ x, y, s, turn }, i) => { glow(c, x, y, s * 1.7, i % 3 ? '255,210,94' : '201,162,255', 0.2); crystal(c, x, y, s, turn, i); }));
}

/** A cut jewel as big as a house, seen from above. Turns and passes by. */
export function drawJewel(c: Ctx, w: number, _h: number, u: number): void {
  const m = w / 2 / u, at = (r: number, i: number): readonly [number, number] => [r * Math.cos((i / 16) * TAU), r * Math.sin((i / 16) * TAU)];
  glow(c, w / 2, w / 2, w / 2, '255,210,94', 0.32);
  c.scale(u, u);
  c.translate(m, m);
  const R = m - 0.9;
  for (let i = 0; i < 16; i += 2) {
    const one = (color: string, deep: string, ...p: number[]): void => { c.fillStyle = gradient(c, p[0]!, p[1]!, p[p.length - 2]!, p[p.length - 1]!, [[0, color], [1, deep]]); shape(c, ...p); c.fill(); };
    const color = PRISM[(i / 2) % 6]!;
    one(color, '#4a2478', ...at(R, i), ...at(R, i + 2), ...at(R * 0.72, i + 1));
    one(PALE, '#c98a2a', ...at(R, i), ...at(R * 0.72, i + 1), ...at(R * 0.5, i), ...at(R * 0.72, i - 1));
    one(PRISM[(i / 2 + 3) % 6]!, '#6a3a92', ...at(R * 0.72, i + 1), ...at(R * 0.5, i), ...at(R * 0.5, i + 2));
    one('#ffe9a8', '#b87ad0', 0, 0, ...at(R * 0.5, i), ...at(R * 0.5, i + 2));
  }
  tube(c, u, GOLD, 0.07, (p) => { for (let i = 0; i <= 16; i += 2) p[i ? 'lineTo' : 'moveTo'](...at(R, i)); });
  c.strokeStyle = 'rgba(255,246,214,.6)';
  c.lineWidth = 0.03;
  c.beginPath();
  for (let i = 0; i < 16; i += 2) { c.moveTo(...at(R, i)); c.lineTo(...at(R * 0.72, i + 1)); c.lineTo(...at(R, i + 2)); c.moveTo(...at(R * 0.72, i + 1)); c.lineTo(...at(R * 0.5, i)); c.moveTo(...at(R * 0.72, i + 1)); c.lineTo(...at(R * 0.5, i + 2)); c.lineTo(...at(R * 0.5, i)); }
  c.stroke();
}
