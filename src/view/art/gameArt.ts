import { BODY } from '../../core/config';
import { STREET } from '../palette';

type Ctx = CanvasRenderingContext2D;

/** Space around a platform texture for its baked glow, in tower units. */
export const GLOW = 0.5;
export const PLATFORM_HEIGHT = 0.42;
export const HERO = { width: 2, height: 2.2 } as const;

/** The top edge is the brightest thing on screen besides the hero: that is where you land. */
export function drawPlatform(c: Ctx, u: number, width: number): void {
  const w = width * u, g = GLOW * u, h = PLATFORM_HEIGHT * u;
  const body = c.createLinearGradient(0, g, 0, g + h);
  body.addColorStop(0, '#6b3a6e');
  body.addColorStop(1, '#2a1a4d');
  c.fillStyle = body;
  c.fillRect(g, g, w, h);
  c.shadowColor = STREET.accent;
  c.shadowBlur = g * 0.8;
  c.fillStyle = '#ffe3b0';
  c.fillRect(g, g, w, Math.max(2, u * 0.13));
}

/** Quiet brickwork behind the platforms: it only shows how fast the tower moves. One tile is 4 floors high. */
export function drawWall(c: Ctx, w: number, h: number): void {
  c.fillStyle = '#100e2a';
  c.fillRect(0, 0, w, h);
  const cols = 5, rows = 4;
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < cols; i++) {
      const lit = (r * 3 + i * 2) % 7 === 0;
      c.fillStyle = lit ? 'rgba(150,130,215,.16)' : 'rgba(150,130,215,.055)';
      c.fillRect(((i + 0.3) * w) / cols, ((r + 0.2) * h) / rows, (0.4 * w) / cols, (0.6 * h) / rows);
    }
}

function capsule(c: Ctx, x: number, top: number, bottom: number, r: number): void {
  c.beginPath();
  c.arc(x, top + r, r, Math.PI, 0);
  c.lineTo(x + r, bottom - r * 0.45);
  c.arc(x + r * 0.55, bottom - r * 0.45, r * 0.45, 0, Math.PI / 2);
  c.lineTo(x - r * 0.55, bottom);
  c.arc(x - r * 0.55, bottom - r * 0.45, r * 0.45, Math.PI / 2, Math.PI);
  c.closePath();
}

/** TEMPORARY hero: a glowing capsule. The visor shows which way it faces. */
export function drawHero(c: Ctx, u: number, part: 'body' | 'visor' | 'ghost'): void {
  const x = (HERO.width / 2) * u, bottom = (HERO.height - 0.4) * u, top = bottom - BODY.height * u, r = 0.42 * u;
  if (part === 'visor') {
    c.fillStyle = '#1b0f33';
    c.fillRect(x - 0.12 * u, top + 0.3 * u, 0.5 * u, 0.24 * u);
    c.fillStyle = STREET.accent;
    c.fillRect(x + 0.02 * u, top + 0.37 * u, 0.36 * u, 0.1 * u);
    return;
  }
  capsule(c, x, top, bottom, r);
  if (part === 'ghost') {
    c.fillStyle = '#ffffff'; // tinted by the scene
    c.fill();
    return;
  }
  c.shadowColor = STREET.main;
  c.shadowBlur = 0.38 * u;
  c.fillStyle = '#fff6fb';
  c.fill();
  c.fill();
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
