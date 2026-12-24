type Ctx = CanvasRenderingContext2D;

export const COMBO_TITLE = { width: 11, height: 6.4 } as const;
export const ZONE_PLATE = { width: 9, height: 2 } as const;
/** Zones speak in cold light. Combos never use it. */
export const ZONE_COLOR = '#7fe9ff';

const FILLS = [
  ['#ff9d86', '#ff7a5c'], ['#ff8fa3', '#ff3d63'], ['#ff9bd0', '#ff3f9e'],
  ['#e7a6ff', '#b14bff'], ['#fff0a8', '#ff9d2e'], ['#ffffff', '#ff5470'],
  ['#f2ffe0', '#2fe07a'], ['#ffffff', '#ffb400'],
] as const;

function neon(c: Ctx, text: string, x: number, y: number, size: number, most: number, fill: string | CanvasGradient, glow: string, blur: number): void {
  c.font = `400 ${Math.round(size)}px "Tilt Neon"`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const squeeze = Math.min(1, most / c.measureText(text).width);
  c.save();
  c.translate(x, y);
  c.scale(squeeze, squeeze);
  c.lineJoin = 'round';
  c.shadowColor = glow;
  c.shadowBlur = blur;
  c.strokeStyle = glow;
  c.lineWidth = size * 0.05;
  c.strokeText(text, 0, 0);
  c.fillStyle = fill;
  c.fillText(text, 0, 0);
  c.restore();
}

/** One title for every threshold. Each is bigger and glows more than the one before. */
export function drawComboTitle(c: Ctx, u: number, tier: number, text: string): void {
  const [light, deep] = FILLS[tier - 1]!;
  const w = COMBO_TITLE.width * u, h = COMBO_TITLE.height * u;
  const words = text.split(' ');
  const last = words.pop()!, first = words.join(' ');
  const g = c.createLinearGradient(0, -u, 0, u);
  g.addColorStop(0, light);
  g.addColorStop(1, deep);
  const blur = u * (0.35 + tier * 0.09), size = u * (1.9 + Math.min(6, tier) * 0.16);
  if (!first) { neon(c, last, w / 2, h / 2, u * 2.2, w * 0.86, g, deep, blur); return; }
  neon(c, first, w / 2, h * 0.33, size, w * 0.86, g, deep, blur);
  neon(c, last, w / 2, h * 0.69, size, w * 0.86, g, deep, blur);
}

/** A sign at the gate of a zone: thin frame, cold light, small number above the name. */
export function drawZonePlate(c: Ctx, u: number, small: string, name: string): void {
  const w = ZONE_PLATE.width * u, h = ZONE_PLATE.height * u, m = 0.15 * u;
  c.fillStyle = 'rgba(6,16,34,.6)';
  c.fillRect(m, m, w - 2 * m, h - 2 * m);
  c.shadowColor = ZONE_COLOR;
  c.shadowBlur = m;
  c.fillStyle = ZONE_COLOR;
  c.fillRect(m, m, 0.14 * u, h - 2 * m);
  c.fillRect(m, h - m - 0.05 * u, w - 2 * m, 0.05 * u);
  c.shadowColor = '#04101f';
  c.shadowBlur = 0.25 * u;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = `600 ${Math.round(0.5 * u)}px "Barlow SC"`;
  c.fillText(small, 0.65 * u, h * 0.27);
  c.font = `400 ${Math.round(0.95 * u)}px "Tilt Neon"`;
  c.fillStyle = '#eafcff';
  const most = w - 1.1 * u, squeeze = Math.min(1, most / c.measureText(name).width);
  c.translate(0.6 * u, h * 0.62);
  c.scale(squeeze, squeeze);
  c.fillText(name, 0, 0);
}

export function drawRays(c: Ctx, size: number): void {
  const m = size / 2;
  c.translate(m, m);
  for (let i = 0; i < 14; i++) {
    c.rotate((Math.PI * 2) / 14);
    const g = c.createLinearGradient(0, 0, m, 0);
    g.addColorStop(0.1, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(m, -m * 0.09);
    c.lineTo(m, m * 0.09);
    c.fill();
  }
}
