import { STREET } from '../palette';

type Ctx = CanvasRenderingContext2D;
export type SignPart = 'off' | 'name' | 'tower' | 'frame';
/** Size of the sign textures in tower units, glow margin included. */
export const SIGN = { width: 11.6, height: 10.4 } as const;
/** Upper edge of the board. The spire stands on it. */
const BOARD_TOP = 3.7;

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

/** The spire over the board: the tower itself, with its platforms. */
function spire(c: Ctx, u: number, cx: number, board: number): void {
  const top = 1.15 * u;
  c.lineWidth = 0.1 * u;
  c.beginPath();
  c.moveTo(cx - 1.25 * u, board - 0.35 * u);
  c.lineTo(cx - 0.62 * u, top + 0.65 * u);
  c.lineTo(cx, top);
  c.lineTo(cx + 0.62 * u, top + 0.65 * u);
  c.lineTo(cx + 1.25 * u, board - 0.35 * u);
  c.stroke();
}
function ledges(c: Ctx, u: number, cx: number): void {
  c.lineWidth = 0.13 * u;
  for (const [y, from, to] of [[1.98, -0.3, 0.32], [2.42, -0.5, 0.12], [2.86, -0.22, 0.68]] as const) {
    c.beginPath();
    c.moveTo(cx + from * u, y * u);
    c.lineTo(cx + to * u, y * u);
    c.stroke();
  }
}
/** Arrows on both sides of the spire: the only way is up. */
function arrows(c: Ctx, u: number, cx: number): void {
  c.lineWidth = 0.1 * u;
  for (const side of [-1, 1])
    for (const [i, x] of [2.1, 3.1, 4.1].entries()) {
      const m = cx + side * x * u, y = (2.62 + i * 0.12) * u, r = (0.36 - i * 0.05) * u;
      c.beginPath();
      c.moveTo(m - r, y + r * 0.7);
      c.lineTo(m, y - r * 0.4);
      c.lineTo(m + r, y + r * 0.7);
      c.stroke();
    }
}

/** The board: a steel box on a frame, with the holders of the tubes. */
function board(c: Ctx, u: number, cx: number, left: number, right: number, top: number, bottom: number): void {
  c.strokeStyle = '#1d1238';
  c.lineWidth = 0.16 * u;
  for (const x of [left + 1.3 * u, right - 1.3 * u]) { c.beginPath(); c.moveTo(x, top); c.lineTo(cx + (x - cx) * 0.28, 1.2 * u); c.moveTo(x, bottom); c.lineTo(x, bottom + 0.75 * u); c.stroke(); }
  const pad = 0.34 * u;
  roundedBox(c, left - pad, top - pad, right - left + 2 * pad, bottom - top + 2 * pad, 0.5 * u);
  const metal = c.createLinearGradient(0, top - pad, 0, bottom + pad);
  metal.addColorStop(0, '#1b1136');
  metal.addColorStop(0.5, '#0c0822');
  metal.addColorStop(1, '#140c2c');
  c.fillStyle = metal;
  c.fill();
  c.strokeStyle = '#4a3578';
  c.lineWidth = 0.06 * u;
  c.stroke();
  c.fillStyle = 'rgba(160,130,225,.06)';
  for (let y = top + 0.2 * u; y < bottom; y += 0.42 * u) c.fillRect(left, y, right - left, 0.05 * u);
  c.fillStyle = '#6a559c';
  for (const x of [left - 0.08 * u, right + 0.08 * u]) for (const y of [top - 0.08 * u, bottom + 0.08 * u]) { c.beginPath(); c.arc(x, y, 0.08 * u, 0, Math.PI * 2); c.fill(); }
}

/** The title sign. Unlit tubes share one texture; each lit part has its own. */
export function drawSign(c: Ctx, u: number, part: SignPart): void {
  const cx = (SIGN.width * u) / 2, left = u, right = (SIGN.width - 1) * u, top = BOARD_TOP * u, bottom = (SIGN.height - 1) * u, off = part === 'off';
  if (off) board(c, u, cx, left, right, top, bottom);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = c.lineCap = 'round';

  if (off || part === 'name') {
    tube(c, u, STREET.accent, !off, () => { fitFont(c, 'Damianowa', 7.4 * u, 1.75 * u); c.fillText('Damianowa', cx, top + 1.68 * u); });
    tube(c, u, STREET.accent, !off, () => ledges(c, u, cx));
  }
  if (off || part === 'tower') {
    tube(c, u, STREET.main, !off, () => { fitFont(c, 'Wieża', 8.6 * u, 3.6 * u); c.fillText('Wieża', cx, top + 4.72 * u); });
    tube(c, u, STREET.main, !off, () => spire(c, u, cx, top));
  }
  if (off || part === 'frame') {
    tube(c, u, '#b26bff', !off, () => { c.lineWidth = 0.11 * u; roundedBox(c, left, top, right - left, bottom - top, 0.38 * u); c.stroke(); });
    tube(c, u, STREET.accent, !off, () => arrows(c, u, cx));
  }
}
