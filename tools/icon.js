/** The icon of the app: the charged bolt from the logo in front of the moon. Open tools/icon.html with `npm run dev` to draw it again. */
import { BOLT, fork, outline } from '../src/view/art/logoArt.ts';
import { Rng } from '../src/core/rng.ts';

const CYAN = '#00f5e9', LIME = '#b6ff00', MAGENTA = '#ff00a8', DARK = '#050818';

/** `scale` below 1 leaves the edge free: Android cuts maskable icons into circles and other shapes. */
export function drawIcon(c, size, scale = 1) {
  const px = size / 1000;
  c.setTransform(px, 0, 0, px, 0, 0);
  const night = c.createLinearGradient(0, 0, 0, 1000);
  night.addColorStop(0, '#050a26'); night.addColorStop(0.55, '#0a2a72'); night.addColorStop(1, '#050820');
  c.fillStyle = night; c.fillRect(0, 0, 1000, 1000);
  c.translate(500, 500); c.scale(scale, scale); c.translate(-500, -500);
  // The O of VOLT: a ring of light that is also the moon.
  const moon = c.createLinearGradient(0, 180, 0, 820);
  moon.addColorStop(0, '#1b6fd0'); moon.addColorStop(1, '#0b2f86');
  c.fillStyle = moon; c.beginPath(); c.arc(500, 490, 330, 0, 7); c.fill();
  c.lineWidth = 62;
  for (const [blur, alpha] of [[80, 0.6], [30, 0.9], [0, 1]]) { c.shadowColor = c.strokeStyle = CYAN; c.shadowBlur = blur * px; c.globalAlpha = alpha; c.beginPath(); c.arc(500, 490, 330, 0, 7); c.stroke(); }
  c.shadowBlur = 0; c.globalAlpha = 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.beginPath(); c.arc(500, 490, 330, 0, 7); c.stroke();
  c.globalAlpha = 1;
  // A step under it: the way up.
  c.lineCap = 'round'; c.strokeStyle = c.shadowColor = MAGENTA; c.shadowBlur = 50 * px; c.lineWidth = 44; c.beginPath(); c.moveTo(250, 912); c.lineTo(750, 912); c.stroke();
  c.shadowBlur = 0; c.strokeStyle = '#ffe6f6'; c.lineWidth = 12; c.beginPath(); c.moveTo(250, 912); c.lineTo(750, 912); c.stroke();
  const h = 510, at = ([u, v]) => [495 + u * h, 510 + v * h], bolt = BOLT.map(at);
  c.lineJoin = 'round';
  outline(c, bolt); c.strokeStyle = DARK; c.lineWidth = 96; c.stroke();
  c.shadowColor = c.fillStyle = LIME; c.shadowBlur = 110 * px; c.fill(); c.shadowBlur = 0;
  const g = c.createLinearGradient(0, 80, 0, 870);
  g.addColorStop(0, '#fbffe0'); g.addColorStop(0.45, '#d2ff4a'); g.addColorStop(1, '#9be800');
  outline(c, bolt); c.fillStyle = c.strokeStyle = g; c.lineWidth = 22; c.fill(); c.stroke();
  // Current inside, only where there are enough pixels to see it.
  if (size < 150) return;
  c.save(); outline(c, bolt); c.clip();
  const rng = new Rng(41);
  for (const [a, b] of [[[0.17, -0.72], [-0.08, -0.1]], [[-0.08, -0.1], [0.08, -0.06]], [[0.08, -0.06], [-0.22, 0.48]], [[-0.22, 0.48], [0.42, 0.5]]]) fork(c, px, rng, at(a), at(b), 20, '#ffffff', 0.14, 1);
  c.restore();
}
