import { STREET } from '../palette';

type Ctx = CanvasRenderingContext2D;
export type SignPart = 'off' | 'name' | 'tower' | 'frame';
/** Size of the sign textures in tower units, glow margin included. */
export const SIGN = { width: 11.6, height: 7.6 } as const;

/** Safari 15 has no roundRect. */
function roundedBox(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function tube(c: Ctx, u: number, color: string, lit: boolean, draw: () => void): void {
  c.save();
  if (!lit) {
    c.fillStyle = c.strokeStyle = '#4a3868';
    draw();
  } else {
    // Glow is baked here once, so the phone never blurs anything while playing.
    c.fillStyle = c.strokeStyle = color;
    c.shadowColor = color;
    for (const [blur, alpha] of [[1.5, 0.5], [0.7, 0.7], [0.25, 1]] as const) {
      c.shadowBlur = blur * u;
      c.globalAlpha = alpha;
      draw();
    }
    c.shadowBlur = 0;
    c.globalAlpha = 0.34;
    c.fillStyle = c.strokeStyle = '#fff6ee';
    draw();
  }
  c.restore();
}

function fitFont(c: Ctx, text: string, width: number, max: number): void {
  c.font = `400 100px 'Tilt Neon'`;
  c.font = `400 ${Math.min(max, (width / c.measureText(text).width) * 100)}px 'Tilt Neon'`;
}

/** The title sign. Unlit tubes share one texture; each lit part has its own. */
export function drawSign(c: Ctx, u: number, part: SignPart): void {
  const cx = (SIGN.width * u) / 2;
  const left = u, right = (SIGN.width - 1) * u, top = u, bottom = (SIGN.height - 1) * u;

  if (part === 'off') {
    c.fillStyle = '#0a081d';
    c.strokeStyle = '#30234f';
    c.lineWidth = u * 0.07;
    roundedBox(c, left - u * 0.3, top - u * 0.3, right - left + u * 0.6, bottom - top + u * 0.6, u * 0.5);
    c.globalAlpha = 0.94;
    c.fill();
    c.globalAlpha = 1;
    c.stroke();
  }
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';

  if (part === 'off' || part === 'name') tube(c, u, STREET.accent, part === 'name', () => {
    fitFont(c, 'Damianowa', 7.2 * u, 1.75 * u);
    c.fillText('Damianowa', cx, top + 1.72 * u);
  });
  if (part === 'off' || part === 'tower') tube(c, u, STREET.main, part === 'tower', () => {
    fitFont(c, 'Wieża', 8.2 * u, 3.5 * u);
    c.fillText('Wieża', cx, top + 4.68 * u);
  });
  if (part === 'off' || part === 'frame') tube(c, u, STREET.main, part === 'frame', () => {
    c.lineWidth = u * 0.1;
    roundedBox(c, left, top, right - left, bottom - top, u * 0.35);
    c.stroke();
  });
}
