import type { Drawing } from './atlas';
import type { Ctx } from './paint';

/**
 * The buttons: lenses of dark glass with a thin neon rim. Baked as bright as they get when pressed, at rest the overlay shows
 * them paler. The sign and the knob are pictures of their own, turned and moved over the glass.
 */
export type PadPart = 'glass' | 'glass-jump' | 'sign' | 'knob';
/** Sizes in radii of a button. */
export const PAD_SIZE: Readonly<Record<PadPart, number>> = { glass: 2.12, 'glass-jump': 2.12, sign: 1, knob: 0.96 };
const VIOLET = ['#b796ff', '#ff6fd0'] as const, LIME = ['#d4ff5a', '#7bd64a'] as const, INK = '#fbf6ff';

const disc = (c: Ctx, r: number): void => { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); };

/** The middle is 0,0 and the radius of the button 1. `px`: pixels in it, for shadows. `strong`: high contrast. */
export function drawPadPart(c: Ctx, px: number, part: PadPart, strong: boolean): void {
  if (part === 'sign') {
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = strong ? 0.18 : 0.14;
    c.shadowColor = strong ? '#05040f' : 'rgba(40,16,80,.9)';
    c.shadowBlur = 0.1 * px;
    c.beginPath(); c.moveTo(-0.13, -0.33); c.lineTo(0.2, 0); c.lineTo(-0.13, 0.33); c.stroke();
    return;
  }
  if (part === 'knob') {
    const ball = c.createRadialGradient(-0.12, -0.16, 0.02, 0, 0, 0.42);
    for (const [at, color] of [[0, '#ffffff'], [0.35, '#eccbff'], [1, '#a45cf0']] as const) ball.addColorStop(at, strong ? '#ffffff' : color);
    c.fillStyle = ball; disc(c, 0.4); c.fill();
    c.strokeStyle = '#f3e6ff'; c.lineWidth = 0.03; c.stroke();
    return;
  }
  const [a, b] = part === 'glass' ? VIOLET : LIME, body = c.createRadialGradient(0, 0.5, 0.1, 0, 0, 0.94);
  body.addColorStop(0, strong ? 'rgba(5,4,15,.4)' : 'rgba(70,44,130,.03)');
  body.addColorStop(1, strong ? 'rgba(5,4,15,.4)' : 'rgba(10,6,30,.12)');
  c.fillStyle = body; disc(c, 0.94); c.fill();
  const edge = c.createLinearGradient(-0.6, -0.9, 0.6, 0.9);
  edge.addColorStop(0, strong ? '#ffffff' : a); edge.addColorStop(1, strong ? '#ffffff' : b);
  c.save();
  c.strokeStyle = edge; c.lineWidth = strong ? 0.08 : 0.045; c.shadowColor = b; c.shadowBlur = strong ? 0 : 0.08 * px;
  disc(c, 0.94); c.stroke();
  c.restore();
  // Light on the upper edge.
  c.globalAlpha = 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = 0.035; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, 0.82, Math.PI * 1.2, Math.PI * 1.62); c.stroke();
}
export const padDrawings = (radius: number, strong: boolean): Drawing[] => (Object.keys(PAD_SIZE) as PadPart[]).map((part) => {
  const size = PAD_SIZE[part] * radius;
  return { name: `pad-${part}`, width: size, height: size, draw: (c) => { c.translate(size / 2, size / 2); c.scale(radius, radius); drawPadPart(c, radius, part, strong); } };
});
