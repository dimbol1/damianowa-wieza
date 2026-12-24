import type { Rng } from '../../core/rng';
import { glow, gradient, line, neonText, TAU, wrapped, type Ctx } from './paint';

const PINK = '255,122,209', VIOLET = '160,107,255', GOLD = '255,196,140';
/** Height of the horizon above the lower edge of the picture of the sky, tower units. */
const HORIZON = 13;

/** The same city for the dark and for the bright picture: rows of blocks getting smaller towards the horizon. */
function city(w: number, h: number, u: number, rng: Rng, paint: (x: number, y: number, size: number, near: number, tone: number) => void): void {
  const mid = w / 2, top = h - HORIZON * u;
  for (let r = 0; r < 34; r++) {
    // Perspective: near rows are further apart and their lights bigger.
    const k = r / 34, near = k * k, y = top + (h - top) * near, step = u * (0.1 + 0.62 * near);
    const count = Math.ceil(w / step) + 2;
    for (let i = -count / 2; i < count / 2; i++) {
      const x = mid + (i + 0.5 * (r % 2)) * step + (rng.float() - 0.5) * step * 0.5, tone = rng.float();
      if (rng.float() < 0.62) paint(x, y + (rng.float() - 0.5) * step * 0.4, u * (0.03 + 0.07 * near), near, tone);
    }
  }
}

/** Avenues meeting at the horizon. */
function avenues(c: Ctx, w: number, h: number, u: number, color: string, width: number): void {
  const mid = w / 2, top = h - HORIZON * u;
  for (const x of [-15, -8.5, -4.4, -1.6, 1.1, 3.9, 8, 14]) {
    c.fillStyle = gradient(c, 0, top, 0, h, [[0, color.replace('$', '0')], [0.12, color.replace('$', '.5')], [1, color.replace('$', '.95')]]);
    c.beginPath();
    c.moveTo(mid + x * 0.12 * u, top);
    c.lineTo(mid + (x + width) * u, h);
    c.lineTo(mid + (x - width) * u, h);
    c.fill();
  }
}

/** Night above the roofs: stars, a glowing horizon and the whole city below it. */
export function drawRoofSky(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const top = h - HORIZON * u, at = top / h;
  c.fillStyle = gradient(c, 0, 0, 0, h, [[0, '#0b0726'], [at * 0.4, '#21104f'], [at * 0.7, '#54208a'], [at * 0.92, '#b03a96'], [at, '#d85a86'], [at + 0.015, '#2c1450'], [1, '#0f0728']]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) {
    c.globalAlpha = 0.15 + rng.float() * 0.5;
    c.fillStyle = rng.int(4) ? '#d8ccff' : '#ffc4ea';
    const s = Math.max(1, u * 0.055 * (0.5 + rng.float()));
    c.fillRect(rng.float() * w, rng.float() * top * 0.75, s, s);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 12; i++) {
    c.save();
    c.translate(rng.float() * w, top - u * (1 + rng.float() * 8));
    c.scale(1, 0.09);
    glow(c, 0, 0, u * (2.5 + rng.float() * 4), '255,120,200', 0.22);
    c.restore();
  }
  glow(c, w / 2, top, 7 * u, '255,130,190', 0.3);
  // Skyscrapers on the horizon.
  for (let x = -u; x < w + u; x += u * (0.22 + rng.float() * 0.4)) {
    const tall = u * (0.25 + rng.float() ** 3 * 3), wide = u * (0.18 + rng.float() * 0.3);
    c.fillStyle = '#2a1250';
    c.fillRect(x, top - tall, wide, tall + 0.1 * u);
  }
  avenues(c, w, h, u, `rgba(${PINK},$)`, 0.05);
  c.fillStyle = 'rgba(16,7,42,.5)';
  c.fillRect(0, top, w, h - top);
  city(w, h, u, rng, (x, y, s, near, tone) => {
    c.globalAlpha = 0.25 + 0.3 * near;
    c.fillStyle = tone < 0.45 ? '#ffc9a0' : tone < 0.75 ? '#ff8fd2' : '#a98bff';
    c.fillRect(x, y, s, s);
  });
  c.globalAlpha = 1;
}

/** The big moment: every street and window of the city below at once. Drawn as light over the sky. */
export function drawRoofLit(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const top = h - HORIZON * u;
  glow(c, w / 2, top + 1.5 * u, 10 * u, PINK, 0.3);
  glow(c, w / 2, h - 2 * u, 9 * u, GOLD, 0.2);
  avenues(c, w, h, u, `rgba(${GOLD},$)`, 0.09);
  for (let i = 0; i < 6; i++) {
    const near = (i + 1) / 7, y = top + (h - top) * near * near;
    c.fillStyle = `rgba(${PINK},${0.2 + 0.4 * near})`;
    c.fillRect(0, y, w, Math.max(1, 0.12 * near * u));
  }
  city(w, h, u, rng, (x, y, s, near, tone) => {
    c.globalAlpha = 0.45 + 0.4 * near;
    c.fillStyle = tone < 0.6 ? '#ffd9a8' : '#ff8fd2';
    c.fillRect(x - s * 0.3, y - s * 0.3, s * 1.6, s * 1.6);
  });
  c.globalAlpha = 1;
}

function tank(c: Ctx, x: number, y: number, u: number): void {
  c.fillStyle = '#120830';
  for (const d of [-0.5, 0, 0.5]) c.fillRect(x + d * u - 0.05 * u, y - 1.1 * u, 0.1 * u, 1.1 * u);
  c.fillStyle = gradient(c, x - 0.75 * u, 0, x + 0.75 * u, 0, [[0, '#241152'], [0.7, '#1a0c3e'], [1, '#6a3196']]);
  c.fillRect(x - 0.75 * u, y - 2.6 * u, 1.5 * u, 1.55 * u);
  c.beginPath();
  c.moveTo(x - 0.9 * u, y - 2.6 * u);
  c.lineTo(x, y - 3.3 * u);
  c.lineTo(x + 0.9 * u, y - 2.6 * u);
  c.fill();
}

function antenna(c: Ctx, x: number, y: number, u: number, tall: number): void {
  line(c, 0.08 * u, '#1b0d42', x, y, x, y - tall * u);
  for (let i = 0; i < 4; i++) { const d = (0.75 - i * 0.14) * u, yy = y - (tall - 0.25 - i * 0.34) * u; line(c, 0.055 * u, '#1b0d42', x - d, yy, x + d, yy); }
}

/** Neighbouring roofs, which stay below as the climb goes on. */
export function drawTops(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const mid = w / 2;
  const roof = (x: number, wide: number, tall: number, color: string, more: (left: number, top: number) => void) => {
    const left = mid + x * u, top = h - tall * u;
    more(left, top);
    c.fillStyle = color;
    c.fillRect(left, top, wide * u, tall * u + 1);
    c.fillStyle = `rgba(${PINK},.7)`;
    c.fillRect(left - 0.1 * u, top, (wide + 0.2) * u, 0.09 * u);
    for (let y = 0.7; y < tall; y += 0.95)
      for (let wx = 0.35; wx < wide - 0.5; wx += 0.8) {
        const on = rng.float() < 0.42;
        c.fillStyle = on ? (rng.int(3) ? 'rgba(255,196,140,.5)' : `rgba(${PINK},.5)`) : `rgba(${VIOLET},.1)`;
        c.fillRect(left + wx * u, top + y * u, 0.42 * u, 0.5 * u);
      }
  };
  for (let x = 6.5, i = 0; x * u < mid + 4 * u; x += 4, i++) for (const s of [-1, 1]) roof(s < 0 ? -x - 4 : x, 4, 12 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 1.6, '#200f4a', (l, t) => antenna(c, l + 2 * u, t, u, 2.4));
  roof(-2.6, 5, 8.6, '#26124f', (l, t) => { antenna(c, l + 1.2 * u, t, u, 2.2); c.fillStyle = '#26124f'; c.fillRect(l + 2.8 * u, t - 0.9 * u, 1.5 * u, 1 * u); });
  roof(-7, 4.1, 15, '#1e0e46', (l, t) => { tank(c, l + 2.1 * u, t, u); antenna(c, l + 3.6 * u, t, u, 3); });
  roof(3.1, 4.2, 12.5, '#1e0e46', (l, t) => {
    line(c, 0.1 * u, '#120830', l + 1.1 * u, t, l + 1.1 * u, t - 2.6 * u);
    line(c, 0.1 * u, '#120830', l + 2.7 * u, t, l + 2.7 * u, t - 2.6 * u);
    glow(c, l + 1.9 * u, t - 2 * u, 2.6 * u, PINK, 0.26);
    c.fillStyle = '#1a0a3a';
    c.fillRect(l + 0.3 * u, t - 2.9 * u, 3.2 * u, 1.7 * u);
    neonText(c, 'LUNA', l + 1.9 * u, t - 2.02 * u, 1.1 * u, '#ff7ad1', 0.35 * u, 0.75);
  });
}

/** Lattice masts with cables and warning lights. Repeats upwards. */
export function drawMasts(c: Ctx, w: number, h: number, u: number): void {
  const mid = w / 2;
  wrapped(c, h, () => {
    for (const [y, sag] of [[4, 2.2], [4.7, 2.4], [17, 1.6], [17.6, 1.9]] as const) {
      c.strokeStyle = 'rgba(28,12,66,.95)';
      c.lineWidth = 0.055 * u;
      c.beginPath();
      c.moveTo(mid - 4.6 * u, y * u);
      c.quadraticCurveTo(mid, (y + sag * 2) * u, mid + 4.6 * u, (y - 1.2) * u);
      c.stroke();
    }
    for (const side of [-1, 1]) {
      const x = mid + side * 4.75 * u, half = 0.42 * u, off = side < 0 ? 0 : 5;
      c.fillStyle = 'rgba(20,9,50,.75)';
      c.fillRect(x - half, 0, 2 * half, h);
      for (let y = 0; y < h - 1; y += h / 26) line(c, 0.055 * u, 'rgba(120,70,190,.55)', x - half, y, x + half, y + h / 52, x - half, y + h / 26);
      for (const d of [-half, half]) line(c, 0.09 * u, 'rgba(140,84,214,.7)', x + d, 0, x + d, h);
      for (const y of [6 + off, 19 + off]) {
        glow(c, x, y * u, 1.5 * u, '255,90,140', 0.4);
        c.fillStyle = '#ff7a9c';
        c.beginPath();
        c.arc(x, y * u, 0.14 * u, 0, TAU);
        c.fill();
      }
      // A dish, turned towards the tower.
      c.fillStyle = '#2c1460';
      c.beginPath();
      c.ellipse(x - side * 0.75 * u, (12 + off / 2) * u, 0.42 * u, 0.85 * u, side * 0.35, 0, TAU);
      c.fill();
      line(c, 0.05 * u, `rgba(${PINK},.5)`, x - side * 0.75 * u, (12 + off / 2) * u, x - side * 1.35 * u, (11.7 + off / 2) * u);
    }
  });
}

export function drawRoofWall(c: Ctx, w: number, h: number, u: number): void {
  c.fillStyle = 'rgba(14,6,36,.32)';
  c.fillRect(0, 0, w, h);
  // Light steel cross-bracing: the tower is open here.
  const bays = 2, tall = h / 2;
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < bays; i++) {
      const x = (i * w) / bays, y = r * tall;
      line(c, 0.09 * u, 'rgba(178,140,255,.1)', x, y, x + w / bays, y + tall);
      line(c, 0.09 * u, 'rgba(178,140,255,.1)', x + w / bays, y, x, y + tall);
    }
  for (let i = 0; i <= bays; i++) { c.fillStyle = 'rgba(190,150,255,.13)'; c.fillRect((i * w) / bays - 0.08 * u, 0, 0.16 * u, h); }
  c.fillStyle = 'rgba(255,150,220,.09)';
  for (let r = 0; r < 2; r++) for (let i = 0; i <= bays; i++) { c.beginPath(); c.arc((i * w) / bays, r * tall, 0.3 * u, 0, TAU); c.fill(); }
}

/** An airship with a glowing board on its side. Flies right. */
export function drawAirship(c: Ctx, w: number, _h: number, u: number): void {
  glow(c, w / 2, 2.2 * u, 5 * u, PINK, 0.25);
  c.scale(u, u);
  c.fillStyle = '#4a1f78';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(2, 2.2 + s * 0.6); c.lineTo(0.3, 2.2 + s * 1.9); c.lineTo(1.4, 2.2 + s * 1.9); c.lineTo(3.4, 2.2 + s * 1.2); c.fill(); }
  c.fillStyle = gradient(c, 0, 0.5, 0, 3.9, [[0, '#d58ae0'], [0.35, '#7a3fa8'], [1, '#25104c']]);
  c.beginPath();
  c.ellipse(5.7, 2.2, 5, 1.65, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(255,170,230,.35)';
  c.lineWidth = 0.05;
  for (const r of [0.5, 1.05]) { c.beginPath(); c.ellipse(5.7, 2.2, 5, r, 0, 0, TAU); c.stroke(); }
  c.fillStyle = '#1c0a38';
  c.fillRect(4.5, 3.75, 2.5, 0.6);
  for (let x = 4.65; x < 6.8; x += 0.4) { c.fillStyle = '#ffc98a'; c.fillRect(x, 3.9, 0.24, 0.2); }
  c.fillStyle = '#1a0834';
  c.fillRect(3.3, 1.55, 4.9, 1.3);
  c.strokeStyle = '#ffb46b';
  c.lineWidth = 0.06;
  c.strokeRect(3.3, 1.55, 4.9, 1.3);
  c.setTransform(1, 0, 0, 1, c.getTransform().e, c.getTransform().f);
  neonText(c, 'WYŻEJ!', 5.75 * u, 2.24 * u, 1.15 * u, '#ff8ad0', 0.35 * u);
}
