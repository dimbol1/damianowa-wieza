import type { Ctx } from './paint';

/** Space around a platform texture for its baked glow, in tower units. */
export const GLOW = 0.5;

/** Darkness that covers screen area outside the shared 9:16 slice. Solid at y = 0, clear at the end. */
export function drawFog(c: Ctx, w: number, h: number): void {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(7,6,23,1)');
  g.addColorStop(1, 'rgba(7,6,23,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
