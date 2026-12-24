import type { Rng } from '../../core/rng';
import { css, glow, gradient, line, neonText, TAU, wrapped, type Ctx } from './paint';
import { STREET } from '../palette';

/** Height of the pavement in the picture of the ground, from its lower edge, tower units. */
export const GROUND_LINE = 6.5;
const WARM = '255,196,107', CORAL = '255,84,112';
const { main, accent } = STREET;

interface Row { base: number; min: number; max: number; color: string; lit: number; window: string; size: number }

/** Houses far away. Higher towards the sides, so the middle stays calm. */
function skyline(c: Ctx, w: number, u: number, rng: Rng, o: Row): void {
  let x = -u * rng.float();
  while (x < w) {
    const bw = u * o.size * (0.8 + rng.float() * 1.1), edge = Math.min(1, Math.abs((x + bw / 2 - w / 2) / (6 * u)));
    const bh = u * (o.min + (o.max - o.min) * (0.5 * rng.float() + 0.5 * edge));
    c.fillStyle = o.color;
    c.fillRect(x, o.base - bh, bw + 1, bh + 6 * u);
    if (rng.int(3) === 0) c.fillRect(x + bw * 0.4, o.base - bh - u * 0.9, Math.max(1, u * 0.05), u);
    c.fillStyle = o.window;
    const s = u * 0.27;
    for (let y = o.base - bh + s; y < o.base; y += s * 1.6)
      for (let wx = x + s * 0.7; wx < x + bw - s; wx += s * 1.4)
        if (rng.float() < o.lit) c.fillRect(wx, y, s * 0.6, s * 0.75);
    x += bw + u * 0.08;
  }
}

/** Low clouds lit by the city, two rows of far houses. */
export function drawStreetSky(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  c.fillStyle = gradient(c, 0, 0, 0, h, [[0, '#0d0a26'], [0.3, '#1f1344'], [0.55, '#4a1f66'], [0.74, '#8a2f6a'], [0.86, '#a83f66'], [1, '#2a1440']]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const y = h * (0.05 + 0.6 * rng.float()), r = u * (2 + rng.float() * 3.5);
    c.save();
    c.translate(rng.float() * w, y);
    c.scale(1, 0.24);
    glow(c, 0, 0, r, y > h * 0.38 ? '190,70,130' : '96,70,170', 0.1);
    c.restore();
  }
  glow(c, w / 2, h - 7 * u, 10 * u, '255,110,120', 0.4);
  skyline(c, w, u, rng, { base: h - 5 * u, min: 5, max: 15, color: '#2c1752', lit: 0.16, window: 'rgba(255,170,190,.5)', size: 1.1 });
  skyline(c, w, u, rng, { base: h - 4 * u, min: 2, max: 9.5, color: '#190f38', lit: 0.24, window: 'rgba(255,196,107,.62)', size: 1.5 });
}

/** Blocks of flats on both sides, close enough to look into the windows. Repeats upwards. */
export function drawBlocks(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const mid = w / 2, storey = h / 16;
  for (const side of [-1, 1]) {
    // Two walls, the further one darker and reaching deeper into the street.
    for (const [reach, color, lit] of [[3.1, '#2a0f34', 0.3], [4.3, '#451a44', 0.42]] as const) {
      const edge = mid + side * reach * u, out = side < 0 ? 0 : w;
      c.fillStyle = color;
      c.fillRect(Math.min(edge, out), 0, Math.abs(out - edge), h);
      c.fillStyle = 'rgba(255,120,150,.13)';
      c.fillRect(edge - (side > 0 ? 0 : 0.07 * u), 0, 0.07 * u, h);
      for (let r = 0; r < 16; r++) {
        const y = r * storey;
        c.fillStyle = 'rgba(5,3,18,.4)';
        c.fillRect(Math.min(edge, out), y, Math.abs(out - edge), 0.06 * u);
        for (let i = 0, x = reach + 0.45; mid + side * x * u > -u && mid + side * x * u < w + u; i++, x += 0.95) {
          const px = mid + side * x * u - 0.28 * u, py = y + storey * 0.26, on = rng.float() < lit;
          const tone = rng.int(5);
          c.fillStyle = !on ? 'rgba(120,100,190,.12)' : tone === 0 ? 'rgba(255,100,140,.7)' : tone === 1 ? 'rgba(200,110,220,.5)' : 'rgba(255,180,95,.72)';
          c.fillRect(px, py, 0.56 * u, storey * 0.5);
          if (!on) continue;
          // Curtains, a plant or somebody at the window.
          c.fillStyle = 'rgba(20,10,40,.55)';
          const what = rng.int(4);
          if (what === 0) c.fillRect(px, py, 0.16 * u, storey * 0.5);
          else if (what === 1) { c.beginPath(); c.arc(px + 0.3 * u, py + storey * 0.3, 0.09 * u, 0, TAU); c.fill(); c.fillRect(px + 0.18 * u, py + storey * 0.37, 0.24 * u, storey * 0.13); }
          else c.fillRect(px + 0.26 * u, py, 0.04 * u, storey * 0.5);
        }
      }
    }
  }
}

function lamp(c: Ctx, x: number, ground: number, u: number, side: number): void {
  const top = ground - 5.6 * u, head = x + side * 1.1 * u;
  line(c, 0.13 * u, '#0c0820', x, ground, x, top + 0.4 * u, x + side * 0.4 * u, top, head, top);
  glow(c, head, top + 0.15 * u, 2.6 * u, WARM, 0.34);
  c.fillStyle = gradient(c, 0, top, 0, ground, [[0, `rgba(${WARM},.17)`], [1, `rgba(${WARM},0)`]]);
  c.beginPath();
  c.moveTo(head - 0.2 * u, top + 0.1 * u);
  c.lineTo(head + 0.2 * u, top + 0.1 * u);
  c.lineTo(head + 1.7 * u, ground);
  c.lineTo(head - 1.7 * u, ground);
  c.fill();
  c.fillStyle = '#ffd9a0';
  c.fillRect(head - 0.26 * u, top, 0.52 * u, 0.12 * u);
}

/** The street the climb starts from: shops, lamps, wet asphalt that mirrors them. */
export function drawGround(c: Ctx, w: number, h: number, u: number, rng: Rng, ground = h - GROUND_LINE * u): void {
  const mid = w / 2;
  const shops = () => {
    for (const side of [-1, 1]) {
      const x = mid + side * 4.4 * u;
      c.fillStyle = '#0e0925';
      c.fillRect(side < 0 ? 0 : x - 1.6 * u, ground - 3.4 * u, side < 0 ? x + 1.6 * u : w - x + 1.6 * u, 3.4 * u);
      c.fillStyle = gradient(c, 0, ground - 2.5 * u, 0, ground, [[0, side < 0 ? 'rgba(255,190,110,.55)' : 'rgba(255,110,150,.5)'], [1, 'rgba(120,50,90,.35)']]);
      for (const dx of [-1.25, 0.15]) c.fillRect(x + dx * u, ground - 2.3 * u, 1.15 * u, 1.75 * u);
      c.fillStyle = side < 0 ? 'rgba(255,84,112,.6)' : 'rgba(255,196,107,.55)';
      for (let i = 0; i < 6; i += 2) c.fillRect(x + (-1.5 + i * 0.5) * u, ground - 2.7 * u, 0.5 * u, 0.32 * u);
      neonText(c, side < 0 ? 'BAR' : '24H', x, ground - 3.15 * u, 0.85 * u, side < 0 ? main : accent, 0.4 * u, 0.85);
    }
    lamp(c, mid - 2.5 * u, ground, u, 1);
    lamp(c, mid + 2.5 * u, ground, u, -1);
  };
  shops();
  c.save();
  c.translate(0, 2 * ground);
  c.scale(1, -1);
  c.beginPath();
  c.rect(0, 0, w, ground);
  c.clip();
  c.globalAlpha = 0.6;
  shops();
  c.restore();
  c.fillStyle = gradient(c, 0, ground, 0, h, [[0, 'rgba(33,20,62,.5)'], [0.4, 'rgba(16,10,38,.66)'], [1, 'rgba(8,5,22,.96)']]);
  c.fillRect(0, ground, w, h - ground);
  c.fillStyle = 'rgba(200,170,255,.3)';
  c.fillRect(0, ground, w, 0.05 * u);
  for (let i = 0; i < 110; i++) {
    const k = rng.float(), long = u * (0.3 + rng.float() * 1.7) * (0.5 + k);
    c.fillStyle = rng.int(3) === 0 ? accent : rng.int(2) ? main : '#a48ae8';
    c.globalAlpha = 0.05 + 0.13 * rng.float();
    c.fillRect(rng.float() * w - long / 2, ground + (h - ground) * k * k, long, Math.max(1, 0.05 * u * (0.5 + k)));
  }
  c.globalAlpha = 1;
}

/** Letters one under another on a box fixed to the wall. */
function tallSign(c: Ctx, x: number, y: number, u: number, side: number, word: string, color: string, rgb: string): void {
  const tall = (word.length * 1.0 + 0.5) * u;
  glow(c, x, y + tall / 2, tall * 0.95, rgb, 0.3);
  line(c, 0.08 * u, '#0a0620', x, y + 0.6 * u, x + side * 2 * u, y + 0.6 * u);
  line(c, 0.08 * u, '#0a0620', x, y + tall - 0.6 * u, x + side * 2 * u, y + tall - 0.6 * u);
  c.fillStyle = '#0d0824';
  c.fillRect(x - 0.65 * u, y, 1.3 * u, tall);
  c.globalAlpha = 0.6;
  c.strokeStyle = color;
  c.lineWidth = 0.07 * u;
  c.strokeRect(x - 0.55 * u, y + 0.1 * u, 1.1 * u, tall - 0.2 * u);
  c.globalAlpha = 1;
  [...word].forEach((letter, i) => neonText(c, letter, x, y + (0.77 + i) * u, 0.95 * u, color, 0.4 * u, 0.85));
}

export function drawSigns(c: Ctx, w: number, h: number, u: number): void {
  const mid = w / 2;
  wrapped(c, h, () => {
    for (const [y, sag] of [[3, 1.1], [15.2, 0.8]] as const) {
      c.strokeStyle = 'rgba(8,5,24,.9)';
      c.lineWidth = 0.06 * u;
      for (const d of [0, 0.5]) { c.beginPath(); c.moveTo(0, (y + d) * u); c.quadraticCurveTo(mid, (y + d + sag * 2) * u, w, (y + d * 2.4) * u); c.stroke(); }
    }
    tallSign(c, mid - 4.35 * u, 1 * u, u, -1, 'HOTEL', main, CORAL);
    tallSign(c, mid + 4.4 * u, 7 * u, u, 1, 'KINO', accent, WARM);
    tallSign(c, mid - 4.4 * u, 13.5 * u, u, -1, 'JAZZ', '#ff7ab8', '255,122,184');
    tallSign(c, mid + 4.35 * u, 18 * u, u, 1, 'TAXI', main, CORAL);
  });
}

/** Strings of bulbs from wall to wall. */
export function drawGarlands(c: Ctx, w: number, h: number, u: number): void {
  wrapped(c, h, () => {
    for (const [from, to, sag, color, rgb] of [[2, 5, 2.4, accent, WARM], [10, 7.5, 2.2, main, CORAL], [15, 18.5, 2.6, accent, WARM], [21, 19.6, 1.8, '#ff7ab8', '255,122,184']] as const) {
      const at = (k: number): number => (from + (to - from) * k + 4 * sag * k * (1 - k) * 0.6) * u;
      c.strokeStyle = 'rgba(10,6,28,.95)';
      c.lineWidth = 0.05 * u;
      c.beginPath();
      for (let k = 0; k <= 1.001; k += 0.05) c.lineTo(k * w, at(k));
      c.stroke();
      const count = Math.round(w / (0.95 * u));
      for (let i = 0; i < count; i++) {
        const k = (i + 0.5) / count, x = k * w, y = at(k) + 0.14 * u;
        glow(c, x, y, 0.95 * u, rgb, 0.5);
        c.globalAlpha = 0.85;
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, 0.1 * u, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    }
  });
}

export function drawRain(c: Ctx, w: number, h: number, u: number, rng: Rng): void {
  const count = Math.round((w / u) * 3.4);
  const drops = Array.from({ length: count }, () => [rng.float() * w, rng.float() * h, 0.6 + rng.float() * 1.3, 0.1 + rng.float() * 0.42] as const);
  wrapped(c, h, () => {
    for (const [x, y, long, a] of drops) {
      c.strokeStyle = gradient(c, x, y, x - 0.1 * long * u, y + long * u, [[0, 'rgba(205,190,255,0)'], [1, `rgba(222,208,255,${a.toFixed(2)})`]]);
      c.lineWidth = Math.max(1, 0.045 * u);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - 0.1 * long * u, y + long * u);
      c.stroke();
    }
  });
}

/** Steel frame of the tower. Dark glass in it keeps every background dimmer than the platforms. */
export function drawStreetWall(c: Ctx, w: number, h: number, u: number): void {
  c.fillStyle = 'rgba(12,6,26,.3)';
  c.fillRect(0, 0, w, h);
  const bays = 4;
  for (let i = 0; i <= bays; i++) {
    c.fillStyle = 'rgba(160,130,225,.1)';
    c.fillRect((i * w) / bays - 0.07 * u, 0, 0.14 * u, h);
  }
  c.fillStyle = 'rgba(160,130,225,.06)';
  for (let r = 0; r < 4; r++) c.fillRect(0, ((r + 0.55) * h) / 4, w, 0.1 * u);
  // Some panes are lit from inside: they show how fast the tower moves.
  for (const [i, r] of [[0, 0], [2, 1], [3, 2], [1, 3]] as const) {
    c.fillStyle = css(0xb090ff);
    c.globalAlpha = 0.075;
    c.fillRect((i * w) / bays + 0.35 * u, ((r + 0.62) * h) / 4 - 0.3 * u + 0.4 * u, w / bays - 0.7 * u, h / 4 - 0.55 * u);
  }
  c.globalAlpha = 1;
}

/** A night train on the elevated line: long, warm, full of people. Drawn going right. */
export function drawTrain(c: Ctx, w: number, _h: number, u: number, rng: Rng): void {
  const rail = 2.75 * u, cars = 4, long = (w - 2.4 * u) / cars;
  glow(c, w - 1.4 * u, 1.9 * u, 1.4 * u, '255,225,170', 0.9);
  for (let i = 0; i < cars; i++) {
    const x = i * long;
    c.fillStyle = gradient(c, 0, 0.6 * u, 0, rail, [[0, '#8a3054'], [0.6, '#4a1a44'], [1, '#210c2c']]);
    c.beginPath();
    c.moveTo(x + 0.15 * u, 0.7 * u);
    c.lineTo(x + long - (i === cars - 1 ? 0.7 : 0.05) * u, 0.7 * u);
    c.lineTo(x + long - 0.05 * u + (i === cars - 1 ? 0.5 * u : 0), rail - 0.2 * u);
    c.lineTo(x + 0.15 * u, rail - 0.2 * u);
    c.fill();
    for (let wx = 0.5; wx < long / u - 0.9; wx += 0.92) {
      c.fillStyle = gradient(c, 0, u, 0, 1.8 * u, [[0, '#ffd894'], [1, '#e88a4a']]);
      c.fillRect(x + wx * u, 1 * u, 0.74 * u, 0.8 * u);
      if (rng.int(3)) { c.fillStyle = 'rgba(50,14,40,.8)'; c.beginPath(); c.arc(x + (wx + 0.36) * u, 1.4 * u, 0.13 * u, 0, TAU); c.fill(); c.fillRect(x + (wx + 0.17) * u, 1.53 * u, 0.38 * u, 0.27 * u); }
    }
    c.fillStyle = main;
    c.fillRect(x + 0.15 * u, 2.05 * u, long - 0.2 * u, 0.09 * u);
  }
  c.fillStyle = '#1a0b26';
  c.fillRect(0, rail, w, 0.12 * u);
}

/** A hologram carp swimming between the houses, an advertisement for nobody knows what. Swims right. */
export function drawKoi(c: Ctx, w: number, h: number, u: number): void {
  const my = h / 2;
  glow(c, w * 0.55, my, 4.2 * u, CORAL, 0.35);
  c.scale(u, u);
  const y = my / u;
  const body = () => { c.beginPath(); c.moveTo(9.2, y); c.bezierCurveTo(8.2, y - 1.5, 5.2, y - 1.6, 2.8, y - 0.2); c.bezierCurveTo(5.2, y + 1.3, 8.2, y + 1.3, 9.2, y); c.closePath(); };
  body();
  c.fillStyle = gradient(c, 2.8, 0, 9.2, 0, [[0, 'rgba(255,84,112,.25)'], [1, 'rgba(255,196,107,.55)']]);
  c.fill();
  c.save();
  body();
  c.clip();
  c.fillStyle = 'rgba(255,90,90,.75)';
  for (const [x, dy, r] of [[7.1, -0.75, 0.75], [5.2, -0.5, 0.7], [3.9, 0.1, 0.42], [6.2, 0.75, 0.5]] as const) { c.beginPath(); c.arc(x, y + dy, r, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(255,220,170,.4)';
  c.lineWidth = 0.05;
  for (let x = 3.4; x < 7.6; x += 0.42) for (let d = -1.2; d < 1.2; d += 0.42) { c.beginPath(); c.arc(x, y + d, 0.24, -1.2, 1.2); c.stroke(); }
  c.restore();
  c.shadowColor = main;
  c.shadowBlur = 0.4 * u;
  c.strokeStyle = '#ffb46b';
  c.lineWidth = 0.09;
  body();
  c.stroke();
  // Tail and fins like silk.
  for (const [fill, p] of [['rgba(255,110,130,.45)', [2.9, -0.2, 1.4, -2, 0.3, -1.7, 1.6, -0.2, 0.2, 1.5, 1.5, 1.7]], ['rgba(255,170,110,.4)', [6.4, 1, 5.6, 2.3, 4.7, 2.2, 5.4, 0.9]], ['rgba(255,170,110,.4)', [6.8, -1.2, 5.6, -2.2, 4.4, -1.9, 5, -1]]] as const) {
    c.beginPath();
    c.moveTo(p[0]!, y + p[1]!);
    for (let i = 2; i < p.length; i += 2) { const n = (i + 2) % p.length; c.quadraticCurveTo(p[i]!, y + p[i + 1]!, (p[i]! + p[n]!) / 2, y + (p[i + 1]! + p[n + 1]!) / 2); }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#fff0d0';
  c.beginPath();
  c.arc(8.35, y - 0.3, 0.13, 0, TAU);
  c.fill();
}
