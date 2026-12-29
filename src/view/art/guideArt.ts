import { TOWER } from '../../core/config';
import { Kind } from '../../core/elements';
import { Hazard } from '../../core/events';
import type { Drawing } from './atlas';
import { BUG_COLOR, EDGE_COLOR, eventDrawings } from './eventArt';
import { GLOW } from './gameArt';
import { css, TAU, type Ctx } from './paint';
import { markDrawings, neonDrawings, platformDrawings } from './platformArt';

/** Pictures of the guide, made by the drawings of the game on canvases of the page: nothing of it goes into the memory of the graphics. */
const NAMES: Readonly<Record<number, string>> = { [Hazard.Gust]: 'gust', [Hazard.Bolt]: 'bolt-sign', [Hazard.Frost]: 'frost-sign', [Hazard.Meteor]: 'meteor', [Hazard.Hole]: 'hole' };

/** Draws one picture of the atlas in the middle of a square. */
function put(c: Ctx, px: number, name: string): void {
  const { width, height } = eventDrawings(1).find((d) => d.name === name)!, u = px / Math.max(width, height);
  c.save();
  c.translate((px - width * u) / 2, (px - height * u) / 2);
  eventDrawings(u).find((d) => d.name === name)!.draw(c);
  c.restore();
}
/** A short platform like in the tower: the left half and its mirror image. `x`, `y`: middle of the landing edge, tower units. */
function platform(c: Ctx, u: number, zone: number, kind: number, x: number, y: number, width: number): void {
  const find = (list: Drawing[], name: string): Drawing[] => list.filter((d) => d.name === name);
  const parts = kind === Kind.Gap ? [] : [...find(platformDrawings(u), `platform-${zone}`), ...find(neonDrawings(u), `neon-${zone}-0`)];
  parts.push(...find(markDrawings(u), `mark-${kind}`));
  for (const side of [1, -1]) {
    c.save();
    c.translate(x * u, (y - GLOW) * u);
    c.scale(side, 1);
    c.beginPath();
    c.rect(-(width / 2 + GLOW) * u, 0, (width / 2 + GLOW) * u, 3 * u);
    c.clip();
    c.translate(-(width / 2 + GLOW) * u, 0);
    for (const d of parts) d.draw(c);
    c.restore();
  }
}

export const drawBoost = (c: Ctx, px: number, boost: number): void => put(c, px, `boost-${boost}`);
export function drawHazard(c: Ctx, px: number, hazard: number, zone: number): void {
  const name = NAMES[hazard];
  if (name) { put(c, px, name); return; }
  const wide = 3.4, u = px / wide;
  if (hazard === Hazard.Bug) {
    // The marked platform, and the frame where it is going to be.
    platform(c, u, zone, Kind.Plain, 1.25, 0.8, 1.5);
    c.strokeStyle = css(BUG_COLOR);
    c.lineWidth = 0.09 * u;
    c.globalAlpha = 0.55; c.strokeRect(0.5 * u, 0.8 * u, 1.5 * u, 0.62 * u);
    c.globalAlpha = 1; c.strokeRect(1.5 * u, 2.2 * u, 1.5 * u, 0.62 * u);
    return;
  }
  // Eclipse: only the edges to land on are left.
  c.fillStyle = '#05030c';
  c.beginPath(); c.arc(px / 2, px / 2, px * 0.47, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,226,122,.75)'; c.lineWidth = 0.07 * u; c.stroke();
  c.fillStyle = css(EDGE_COLOR);
  for (const [x, y, w] of [[1.2, 0.95, 1.2], [0.7, 1.65, 1.3], [1.5, 2.35, 1.1]] as const) c.fillRect(x * u, y * u, w * u, 0.13 * u);
}
/** A special platform in the look of the zone, as wide as the square. */
export function drawKind(c: Ctx, px: number, kind: number, zone: number): void {
  const width = Math.min(2.6, TOWER.width), u = px / (width + 0.7);
  platform(c, u, zone, kind, (width + 0.7) / 2, 1.35, width);
}
