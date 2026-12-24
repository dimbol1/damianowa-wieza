type Ctx = CanvasRenderingContext2D;

/** Wider and taller than the floor it fills, to leave space for the glow. */
export const ZONE_NAME = { width: 11, height: 2.6 } as const;
/** Zones speak in cold light. Combos never use it. */
const COLD = '#7fe9ff';
/** Letters may be stretched this much, the rest of the width is filled by the space between them. */
const MOST_STRETCH = 1.45;

/** The name stretched from wall to wall. */
export function drawZoneName(c: Ctx, u: number, name: string): void {
  const letters = [...name.toUpperCase()], middle = ZONE_NAME.width * u / 2;
  const size = 1.6 * u, wide = 9.3 * u, y = ZONE_NAME.height * u * 0.52;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = `400 ${Math.round(size)}px "Tilt Neon"`;
  const widths = letters.map((l) => c.measureText(l).width), sum = widths.reduce((a, b) => a + b, 0);
  const stretch = Math.min(MOST_STRETCH, (wide * 0.96) / sum);
  const gap = (wide - sum * stretch) / Math.max(1, letters.length - 1);
  const fill = c.createLinearGradient(0, -size / 2, 0, size / 2);
  fill.addColorStop(0.1, '#ffffff');
  fill.addColorStop(0.9, '#8fe6ff');
  for (const glow of [true, false]) {
    let x = middle - wide / 2;
    letters.forEach((letter, i) => {
      c.save();
      c.translate(x, y);
      c.scale(stretch, 1);
      if (glow) {
        c.shadowColor = '#2fb8ff';
        c.shadowBlur = 0.42 * u;
        c.strokeStyle = COLD;
        c.lineWidth = 0.07 * u;
        c.strokeText(letter, 0, 0);
      } else {
        c.fillStyle = fill;
        c.fillText(letter, 0, 0);
      }
      c.restore();
      x += widths[i]! * stretch + gap;
    });
  }
}

/** Light rising from the gate: strongest at the bottom, in soft vertical folds. */
export function drawCurtain(c: Ctx, w: number, h: number): void {
  const up = c.createLinearGradient(0, h, 0, 0);
  up.addColorStop(0, 'rgba(127,233,255,.95)');
  up.addColorStop(0.35, 'rgba(70,150,255,.4)');
  up.addColorStop(1, 'rgba(70,120,255,0)');
  c.fillStyle = up;
  for (let x = 0; x < w; x++) {
    c.globalAlpha = 0.6 + 0.25 * Math.sin(x * 0.55) + 0.15 * Math.sin(x * 1.3 + 1);
    c.fillRect(x, 0, 1, h);
  }
}

/** A thin line of light, soft above and below, fading towards its ends. */
export function drawBeam(c: Ctx, w: number, h: number): void {
  const across = c.createLinearGradient(0, 0, w, 0);
  for (const [at, a] of [[0, 0.25], [0.12, 1], [0.88, 1], [1, 0.25]] as const) across.addColorStop(at, `rgba(127,233,255,${a})`);
  c.fillStyle = across;
  for (let y = 0; y < h; y++) {
    const off = Math.abs(y - (h - 1) / 2) / (h / 2);
    c.globalAlpha = Math.max(off < 0.1 ? 1 : 0, 0.5 * (1 - off) ** 3);
    c.fillRect(0, y, w, 1);
  }
}
