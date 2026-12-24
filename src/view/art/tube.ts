import type { Ctx } from './paint';

export type Path = (c: Ctx) => void;

/** A neon tube in tower units: a wide soft halo, the coloured glass, a pale thread of gas inside. */
export function tube(c: Ctx, u: number, color: string, width: number, path: Path): void {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = c.shadowColor = color;
  for (const [blur, alpha] of [[0.45, 0.6], [0.16, 0.9]] as const) {
    c.shadowBlur = blur * u;
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.beginPath();
    path(c);
    c.stroke();
  }
  c.shadowBlur = 0;
  c.globalAlpha = 0.62;
  c.strokeStyle = '#fff4f0';
  c.lineWidth = width * 0.34;
  c.beginPath();
  path(c);
  c.stroke();
  c.restore();
}
