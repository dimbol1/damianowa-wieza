import { VIEW_HEIGHT } from '../../core/config';
import type { Rng } from '../../core/rng';
import type { Layout } from '../layout';
import { STREET } from '../palette';
import { glow, gradient, type Ctx } from './paint';
import { drawGround, drawStreetSky } from './streetArt';

/** Height of the street line, measured from the bottom of the play area, in tower units. */
const STREET_UNITS = 5.8;
/** Where the street line is, pixels. On a tall screen it is a little higher, so the climber stands above the buttons. */
export const streetLine = (l: Layout): number => l.play.height - (STREET_UNITS + Math.min(1, (l.tall - VIEW_HEIGHT) / 3)) * l.unit;

/** The tower seen from the wet street, baked into one texture. The same street the climb starts from. */
export function drawCity(c: Ctx, w: number, h: number, l: Layout, rng: Rng): void {
  const u = l.unit, street = streetLine(l), cx = w / 2;
  drawStreetSky(c, w, street + 4.5 * u, u, rng);

  // The tower: a slab narrowing into the night.
  const topY = 0, half = (y: number) => u * (1.25 + 2.7 * ((y - topY) / (street - topY)));
  glow(c, cx, street - 2 * u, 9 * u, '255,120,140', 0.2);
  c.fillStyle = gradient(c, 0, topY, 0, street, [[0, '#0f0b2a'], [0.6, '#1a1040'], [1, '#2a1750']]);
  c.beginPath();
  c.moveTo(cx - half(topY), topY);
  c.lineTo(cx + half(topY), topY);
  c.lineTo(cx + half(street), street);
  c.lineTo(cx - half(street), street);
  c.fill();
  for (const side of [-1, 1]) {
    c.strokeStyle = 'rgba(255,84,112,.5)';
    c.lineWidth = 0.07 * u;
    c.beginPath();
    c.moveTo(cx + side * half(topY), topY);
    c.lineTo(cx + side * half(street), street);
    c.stroke();
  }
  // Ledges get denser and dimmer with height: a promise of the climb.
  let y = street - u * 1.5;
  for (let i = 0; y > topY; i++) {
    const depth = (y - topY) / (street - topY), hw = half(y), long = hw * (0.55 + 0.25 * rng.float());
    c.globalAlpha = 0.14 + 0.5 * depth;
    c.fillStyle = STREET.accent;
    c.fillRect(i % 2 === 0 ? cx - hw : cx + hw - long, y, long, Math.max(1, u * 0.08 * (0.4 + depth)));
    y -= u * (0.4 + 1.25 * depth);
  }
  c.globalAlpha = 1;
  drawGround(c, w, h, u, rng, street);
}
