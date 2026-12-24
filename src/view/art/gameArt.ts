import type { Ctx } from './paint';

/** Space around a platform texture for its baked glow, in tower units. */
export const GLOW = 0.5;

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
