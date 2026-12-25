export type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
/** Pixels in one unit, also when the drawing is turned. */
export const scaleOf = (c: Ctx): number => { const { a, b } = c.getTransform(); return Math.sqrt(a * a + b * b); };

/** `#rrggbb` from a number. */
export const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

export function gradient(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** A soft round light. `color` as 'r,g,b'. */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, strength: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${strength})`);
  g.addColorStop(0.4, `rgba(${color},${strength * 0.38})`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** For pictures that repeat upwards: whatever crosses an edge comes back at the other one. */
export function wrapped(c: Ctx, h: number, draw: () => void): void {
  for (const dy of [-h, 0, h]) {
    c.save();
    c.translate(0, dy);
    draw();
    c.restore();
  }
}

export function line(c: Ctx, width: number, color: string, ...points: number[]): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) if (i) c.lineTo(points[i]!, points[i + 1]!); else c.moveTo(points[i]!, points[i + 1]!);
  c.stroke();
}

/** Glass tube: a coloured glow, the tube, a pale core. */
export function neonText(c: Ctx, text: string, x: number, y: number, size: number, color: string, blur: number, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.font = `400 ${Math.max(4, Math.round(size))}px "Tilt Neon"`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = c.shadowColor = color;
  c.shadowBlur = blur;
  c.fillText(text, x, y);
  c.fillText(text, x, y);
  c.restore();
}
