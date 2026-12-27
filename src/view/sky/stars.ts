/**
 * Stars above the computed skies. The skies are drawn small and stretched, so a star in them would be a square.
 * These are points of light in the full resolution instead. Here is only where they are and how bright. No Phaser, so it can be tested.
 */

/** Four numbers of the zone, as in the shaders, and how far the climber has risen. */
export interface SkyNumbers { readonly params: ArrayLike<number>; readonly rise: number }
/** 0-1: how well stars are seen at a place. x: -0.5 to 0.5 across the screen, y: up from its middle, the same scale. */
type Seen = (x: number, y: number, s: SkyNumbers) => number;

const smooth = (from: number, to: number, v: number): number => { const k = Math.max(0, Math.min(1, (v - from) / (to - from))); return k * k * (3 - 2 * k); };

/** The same shapes as in `shaders.ts`: nothing may shine through clouds, the planet or the black hole. */
const SEEN: Readonly<Record<string, Seen>> = {
  'sky-clouds': (_x, y, { params: p, rise }) => smooth(0.12, 0.6, (y - (0.05 - p[0]! * 0.32 - rise * 0.02)) * 1.05) * (1 - Math.min(1, p[1]! * 1.2)),
  'sky-aurora': () => 0.9,
  'sky-orbit': (x, y, { params: p, rise }) => {
    const turn = p[3]! * 0.5, c = Math.cos(turn), s = Math.sin(turn), top = -0.42 + p[1]! * 0.5 - rise * 0.006;
    return smooth(0.01, 0.09, Math.hypot(c * x + s * y, c * y - s * x - top + 1.15) - 1.15);
  },
  'sky-nebula': () => 0.85,
  'sky-beyond': (x, y, { params: p, rise }) => smooth(p[1]! * 0.75, p[1]! * 1.5, Math.hypot(x, (y - 0.24 + rise * 0.003) * 1.8)),
  'sky-glitch': (x, y, { params: p, rise }) => 0.6 * smooth(0.12 + p[0]! * 0.05, 0.3, Math.hypot(x - 0.05, y - 0.13 + rise * 0.006)),
  'sky-infinity': () => 0.8,
};
export const starsSeen = (sky: string, x: number, y: number, s: SkyNumbers): number => SEEN[sky]?.(x, y, s) ?? 0;

/** x (0-1), y (0-1), size (0-1), own pace, for every star. The big ones are few. */
export function placeStars(count: number): Float64Array {
  const d = new Float64Array(count * 4);
  for (let i = 0; i < count; i++) d.set([(i * 0.7548776662 + 0.13) % 1, (i * 0.5698402910 + 0.37) % 1, ((i * 0.381966) % 1) ** 3, 0.5 + ((i * 0.271) % 1)], i * 4);
  return d;
}
