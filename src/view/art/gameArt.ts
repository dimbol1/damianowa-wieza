import { gradient, type Ctx } from './paint';
import { STREET } from '../palette';

/** Space around a platform texture for its baked glow, in tower units. */
export const GLOW = 0.5;
export const PLATFORM_HEIGHT = 0.42;

/** Body of a platform in every described zone: top and bottom colour. */
const BODIES = [['#7d3d68', '#2f1a50'], ['#6a3fa6', '#27124f']] as const;

/** The top edge is the brightest thing on screen besides the hero, the same in every zone: that is where you land. */
export function drawPlatform(c: Ctx, u: number, width: number, zone: number): void {
  const w = width * u, g = GLOW * u, h = PLATFORM_HEIGHT * u, [light, deep] = BODIES[zone]!;
  // A dark line around it cuts the platform out of any background.
  c.fillStyle = 'rgba(6,4,20,.7)';
  c.fillRect(g - 0.06 * u, g, w + 0.12 * u, h + 0.08 * u);
  c.fillStyle = gradient(c, 0, g, 0, g + h, [[0, light], [1, deep]]);
  c.fillRect(g, g, w, h);
  c.fillStyle = 'rgba(255,227,176,.16)';
  if (zone === 0) for (let x = 0.5; x < width; x += 1) c.fillRect(g + (x - 0.04) * u, g + 0.18 * u, 0.08 * u, h - 0.24 * u);
  else for (let x = 0.25; x < width; x += 0.5) c.fillRect(g + (x - 0.09) * u, g + 0.24 * u, 0.18 * u, 0.06 * u);
  c.shadowColor = STREET.accent;
  c.shadowBlur = g * 0.8;
  c.fillStyle = '#ffeac4';
  c.fillRect(g, g, w, Math.max(2, u * 0.14));
}

export type PadIcon = 'left' | 'right' | 'jump' | 'ring' | 'knob';

export function drawPad(c: Ctx, size: number, icon: PadIcon): void {
  const m = size / 2, r = m * 0.92;
  c.lineWidth = size * 0.03;
  c.strokeStyle = '#f4ecff';
  c.fillStyle = icon === 'knob' ? '#f4ecff' : 'rgba(143,123,234,.45)';
  c.beginPath();
  c.arc(m, m, icon === 'knob' ? r * 0.6 : r, 0, Math.PI * 2);
  c.fill();
  if (icon === 'knob') return;
  c.stroke();
  if (icon === 'ring') return;
  c.translate(m, m);
  c.rotate(icon === 'left' ? Math.PI : icon === 'jump' ? -Math.PI / 2 : 0);
  c.fillStyle = '#f4ecff';
  c.beginPath();
  c.moveTo(r * 0.45, 0);
  c.lineTo(-r * 0.25, -r * 0.42);
  c.lineTo(-r * 0.25, r * 0.42);
  c.fill();
}

/** Darkness that covers screen area outside the shared 9:16 slice. Solid at y = 0, clear at the end. */
export function drawFog(c: Ctx, w: number, h: number): void {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(7,6,23,1)');
  g.addColorStop(1, 'rgba(7,6,23,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
