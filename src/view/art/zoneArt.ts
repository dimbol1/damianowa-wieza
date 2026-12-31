import { TOWER } from '../../core/config';
import { tear } from './glitchArt';

/** Two gates look like their zones: a name cut into rows, and one folded from golden glass. */
export type GateStyle = 'plain' | 'torn' | 'glass';
export const gateStyle = (zone: number): GateStyle => (zone === 8 ? 'torn' : zone === 9 ? 'glass' : 'plain');

type Ctx = CanvasRenderingContext2D;

/** Wider and taller than the floor it fills, to leave space for the glow. */
export const ZONE_NAME = { width: TOWER.width + 1, height: 2.6 } as const;
/** Zones speak in cold light. Combos never use it. */
const COLD = '#7fe9ff';
/** Letters may be stretched this much, the rest of the width is filled by the space between them. */
const MOST_STRETCH = 1.45;

export const ZONE_TOWER = { width: TOWER.width, height: 18 } as const;

/** Part of the picture that belongs to one letter, in pixels. */
export interface LetterBox { left: number; width: number; middle: number }

/** Calls `draw` for every letter of a name stretched from wall to wall. The origin is the left side of the letter. */
function spread(c: Ctx, u: number, name: string, size: number, draw: (letter: string, x: number, stretch: number) => void): LetterBox[] {
  const letters = [...name.toUpperCase()], wide = (TOWER.width - 0.7) * u;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = `400 ${Math.round(size)}px "Tilt Neon"`;
  const widths = letters.map((l) => c.measureText(l).width), sum = widths.reduce((a, b) => a + b, 0);
  const stretch = Math.min(MOST_STRETCH, (wide * 0.96) / sum);
  const gap = (wide - sum * stretch) / Math.max(1, letters.length - 1);
  const boxes: LetterBox[] = [];
  let x = (ZONE_NAME.width * u - wide) / 2;
  letters.forEach((letter, i) => {
    const w = widths[i]! * stretch, side = Math.min(gap / 2 + 0.05 * u, 0.6 * u);
    if (letter !== ' ') {
      draw(letter, x, stretch);
      boxes.push({ left: Math.floor(x - side), width: Math.ceil(w + 2 * side), middle: x + w / 2 });
    }
    x += w + gap;
  });
  return boxes;
}

/** The name on the gate: white tubes with a cold glow. */
export function drawZoneName(c: Ctx, u: number, name: string, style: GateStyle = 'plain'): LetterBox[] {
  const boxes = drawName(c, u, name, style);
  if (style === 'torn') tear(c, ZONE_NAME.width * u, ZONE_NAME.height * u, 0.2 * u, 0.16 * u, Math.max(1, Math.round(0.06 * u)));
  return boxes;
}
/** Triangles of golden and violet glass, for letters filled with them. */
function facets(c: Ctx, size: number): CanvasPattern | string {
  const canvas = document.createElement('canvas'), q = canvas.getContext('2d')!, s = Math.max(4, Math.round(size)), colors = ['#fff3c4', '#ffd25e', '#ffffff', '#ffb0d8', '#d9c0ff', '#ffe9a8'];
  canvas.width = canvas.height = s * 2;
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let k = 0; k < 2; k++) {
    q.fillStyle = colors[(x * 3 + y * 2 + k * 3) % 6]!;
    q.beginPath();
    if ((x + y) % 2) { q.moveTo(x * s, y * s); q.lineTo((x + 1) * s, (y + 1) * s); q.lineTo((x + (k ? 1 : 0)) * s, (y + (k ? 0 : 1)) * s); }
    else { q.moveTo((x + 1) * s, y * s); q.lineTo(x * s, (y + 1) * s); q.lineTo((x + k) * s, (y + k) * s); }
    q.fill();
  }
  return c.createPattern(canvas, 'repeat') ?? '#fff3c4';
}
function drawName(c: Ctx, u: number, name: string, style: GateStyle): LetterBox[] {
  const size = 1.6 * u, y = ZONE_NAME.height * u * 0.52;
  const fill = c.createLinearGradient(0, -size / 2, 0, size / 2);
  fill.addColorStop(0.1, '#ffffff');
  fill.addColorStop(0.9, '#8fe6ff');
  const glass = style === 'glass';
  const each = (paint: (letter: string) => void) => spread(c, u, name, size, (letter, x, stretch) => {
    c.save();
    c.translate(x, y);
    c.scale(stretch, 1);
    paint(letter);
    c.restore();
  });
  each((letter) => {
    c.shadowColor = '#2fb8ff';
    c.shadowBlur = 0.42 * u;
    c.strokeStyle = glass ? '#ffd25e' : COLD;
    c.lineWidth = (glass ? 0.1 : 0.07) * u;
    c.strokeText(letter, 0, 0);
  });
  return each((letter) => { c.fillStyle = glass ? facets(c, 0.36 * u) : fill; c.fillText(letter, 0, 0); });
}

/** Two lines at most, as even as possible. */
function lines(name: string): string[] {
  const words = name.toUpperCase().split(' ');
  let best = [words.join(' ')], longest = words.length > 1 ? Infinity : 0;
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], long = Math.max(two[0]!.length, two[1]!.length);
    if (long < longest) { longest = long; best = two; }
  }
  return best;
}

/** The same name as a giant neon running up the tower, read from the bottom to the top. */
export function drawZoneTower(c: Ctx, u: number, name: string): void {
  const w = ZONE_TOWER.width * u, h = ZONE_TOWER.height * u, rows = lines(name), band = (w * 0.94) / rows.length, size = 4 * u;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = `400 ${Math.round(size)}px "Tilt Neon"`;
  const fill = c.createLinearGradient(-h / 2, 0, h / 2, 0);
  fill.addColorStop(0, 'rgba(90,200,255,.5)');
  fill.addColorStop(1, 'rgba(70,110,255,.22)');
  rows.forEach((text, i) => {
    // As big as the tower allows, without changing the shape of the letters too much.
    const along = (h * 0.95) / c.measureText(text).width, across = (band * 0.84) / (size * 0.72);
    c.save();
    c.translate(w * 0.03 + band * (i + 0.5), h / 2);
    c.rotate(-Math.PI / 2);
    c.scale(Math.min(along, across * 1.5), Math.min(across, along * 1.5));
    c.shadowColor = '#2fb8ff';
    c.shadowBlur = 0.5 * u;
    c.strokeStyle = COLD;
    c.lineWidth = 0.17 * u;
    c.strokeText(text, 0, size * 0.04);
    // The font draws a letter from overlapping parts: clear the inside, so only the outline stays.
    c.shadowBlur = 0;
    c.shadowColor = 'transparent';
    c.globalCompositeOperation = 'destination-out';
    c.fillText(text, 0, size * 0.04);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = fill;
    c.fillText(text, 0, size * 0.04);
    c.restore();
  });
}
/** What needs the whole name: torn rows, or pieces of glass. Null: nothing. */
export function finishZoneTower(u: number, style: GateStyle): ((c: Ctx) => void) | undefined {
  const w = ZONE_TOWER.width * u, h = ZONE_TOWER.height * u;
  if (style === 'torn') return (c) => tear(c, w, h, 0.8 * u, 1 * u, Math.max(1, Math.round(0.12 * u)));
  if (style !== 'glass') return undefined;
  return (c) => {
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.5;
    c.fillStyle = facets(c, 1.5 * u);
    c.fillRect(0, 0, w, h);
  };
}

export function drawSpark(c: Ctx, size: number): void {
  const m = size / 2, g = c.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(150,236,255,.8)');
  g.addColorStop(1, 'rgba(60,160,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
}

/** Light rising from the gate: strongest at the bottom, in soft vertical folds. */
export function drawCurtain(c: Ctx, w: number, h: number): void {
  const up = c.createLinearGradient(0, h, 0, 0);
  up.addColorStop(0, 'rgba(127,233,255,.95)');
  up.addColorStop(0.35, 'rgba(70,150,255,.4)');
  up.addColorStop(1, 'rgba(70,120,255,0)');
  c.fillStyle = up;
  for (let x = 0; x < w; x++) {
    c.globalAlpha = 0.6 + 0.25 * Math.sin(x * 0.55) + 0.15 * Math.sin(x * 1.3 + 1);
    c.fillRect(x, 0, 1, h);
  }
}

/** A thin line of light, soft above and below, fading towards its ends. */
export function drawBeam(c: Ctx, w: number, h: number): void {
  const across = c.createLinearGradient(0, 0, w, 0);
  for (const [at, a] of [[0, 0.25], [0.12, 1], [0.88, 1], [1, 0.25]] as const) across.addColorStop(at, `rgba(127,233,255,${a})`);
  c.fillStyle = across;
  for (let y = 0; y < h; y++) {
    const off = Math.abs(y - (h - 1) / 2) / (h / 2);
    c.globalAlpha = Math.max(off < 0.1 ? 1 : 0, 0.5 * (1 - off) ** 3);
    c.fillRect(0, y, w, 1);
  }
}
