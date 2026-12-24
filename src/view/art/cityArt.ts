import type { Rng } from '../../core/rng';
import type { Layout } from '../layout';
import { STREET } from '../palette';

/** Height of the street line, measured from the bottom of the play area, in tower units. */
export const STREET_UNITS = 5.2;

type Ctx = CanvasRenderingContext2D;
interface Row { min: number; max: number; color: string; lit: number; window: string }

function skyline(c: Ctx, w: number, base: number, u: number, rng: Rng, o: Row): void {
  let x = -u * rng.float();
  while (x < w) {
    const bw = u * (1.1 + rng.float() * 1.5);
    const edge = Math.abs((x + bw / 2) / w - 0.5) * 2; // higher towards the sides, so the tower stays clear
    const bh = u * (o.min + (o.max - o.min) * (0.35 * rng.float() + 0.65 * edge));
    c.fillStyle = o.color;
    c.fillRect(x, base - bh, bw + 1, bh);
    if (rng.int(3) === 0) c.fillRect(x + bw * 0.4, base - bh - u * 0.8, Math.max(1, u * 0.05), u * 0.8);
    c.fillStyle = o.window;
    const s = u * 0.3;
    for (let wy = base - bh + s; wy < base - s; wy += s * 1.5)
      for (let wx = x + s * 0.7; wx < x + bw - s; wx += s * 1.35)
        if (rng.float() < o.lit) c.fillRect(wx, wy, s * 0.55, s * 0.7);
    x += bw + u * 0.06;
  }
}

/** Sky, skyline and the tower seen from the wet street, baked into one texture. */
export function drawCity(c: Ctx, w: number, h: number, l: Layout, rng: Rng): void {
  const u = l.unit;
  const street = l.play.y + l.play.height - STREET_UNITS * u;
  const cx = w / 2;

  const sky = c.createLinearGradient(0, 0, 0, street);
  sky.addColorStop(0, '#070617');
  sky.addColorStop(0.55, STREET.night);
  sky.addColorStop(1, STREET.dusk);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  c.fillStyle = '#b9b4e6';
  for (let i = 0; i < 70; i++) {
    c.globalAlpha = 0.12 + rng.float() * 0.35;
    const s = Math.max(1, u * 0.05 * (0.5 + rng.float()));
    c.fillRect(rng.float() * w, rng.float() * street * 0.55, s, s);
  }
  c.globalAlpha = 1;

  skyline(c, w, street, u, rng, { min: 3, max: 12, color: '#17123a', lit: 0.1, window: 'rgba(150,130,215,.35)' });
  skyline(c, w, street, u, rng, { min: 1.5, max: 6.5, color: '#0e0b27', lit: 0.2, window: 'rgba(255,196,107,.34)' });

  // The tower: a slab narrowing into the night.
  const topY = Math.min(0, l.play.y);
  const half = (y: number) => u * (1.25 + 2.9 * ((y - topY) / (street - topY)));
  const slab = c.createLinearGradient(0, topY, 0, street);
  slab.addColorStop(0, '#0d0b25');
  slab.addColorStop(1, '#211745');
  c.fillStyle = slab;
  c.beginPath();
  c.moveTo(cx - half(topY), topY);
  c.lineTo(cx + half(topY), topY);
  c.lineTo(cx + half(street), street);
  c.lineTo(cx - half(street), street);
  c.fill();

  // Ledges get denser and dimmer with height: a promise of the climb.
  let y = street - u * 1.5;
  for (let i = 0; y > topY; i++) {
    const depth = (y - topY) / (street - topY);
    const hw = half(y);
    const len = hw * (0.55 + 0.25 * rng.float());
    c.globalAlpha = 0.14 + 0.5 * depth;
    c.fillStyle = STREET.accent;
    c.fillRect(i % 2 === 0 ? cx - hw : cx + hw - len, y, len, Math.max(1, u * 0.08 * (0.4 + depth)));
    y -= u * (0.4 + 1.25 * depth);
  }
  c.globalAlpha = 1;

  const asphalt = c.createLinearGradient(0, street, 0, h);
  asphalt.addColorStop(0, '#1b1338');
  asphalt.addColorStop(0.35, '#0c0a20');
  asphalt.addColorStop(1, '#060512');
  c.fillStyle = asphalt;
  c.fillRect(0, street, w, h - street);
  c.fillStyle = 'rgba(190,170,255,.4)';
  c.fillRect(0, street, w, Math.max(1, u * 0.04));
  // Broken highlights on wet asphalt.
  for (let i = 0; i < 90; i++) {
    const k = rng.float();
    const sw = u * (0.3 + rng.float() * 1.8) * (0.5 + k);
    c.fillStyle = rng.int(4) === 0 ? STREET.accent : '#9c86e0';
    c.globalAlpha = 0.05 + 0.1 * rng.float();
    c.fillRect(rng.float() * w - sw / 2, street + (h - street) * k * k, sw, Math.max(1, u * 0.05 * (0.5 + k)));
  }
  c.globalAlpha = 1;
}
