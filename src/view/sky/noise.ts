import { Rng } from '../../core/rng';

export const NOISE_SIZE = 256;

/** Soft clouds that repeat without a seam, values 0-1: several grids of random numbers, each finer and weaker. */
function clouds(rng: Rng, first: number, octaves: number): Float32Array {
  const n = NOISE_SIZE, out = new Float32Array(n * n);
  let weight = 1, sum = 0;
  for (let o = 0, cells = first; o < octaves; o++, cells *= 2, weight *= 0.52) {
    const grid = Float32Array.from({ length: cells * cells }, () => rng.float());
    sum += weight;
    for (let y = 0; y < n; y++) {
      const gy = (y * cells) / n, y0 = Math.floor(gy), ty = gy - y0, sy = ty * ty * (3 - 2 * ty), r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < n; x++) {
        const gx = (x * cells) / n, x0 = Math.floor(gx), tx = gx - x0, sx = tx * tx * (3 - 2 * tx), c0 = x0 % cells, c1 = (x0 + 1) % cells;
        const a = grid[r0 + c0]! + (grid[r0 + c1]! - grid[r0 + c0]!) * sx, b = grid[r1 + c0]! + (grid[r1 + c1]! - grid[r1 + c0]!) * sx;
        out[y * n + x]! += (a + (b - a) * sy) * weight;
      }
    }
  }
  let low = Infinity, high = -Infinity;
  for (const v of out) { low = Math.min(low, v / sum); high = Math.max(high, v / sum); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i]! / sum - low) / (high - low);
  return out;
}

/** One small picture with three kinds of noise in its three colours. All skies are made of it. */
export function drawNoise(c: CanvasRenderingContext2D): void {
  const rng = new Rng(77), image = c.createImageData(NOISE_SIZE, NOISE_SIZE);
  const soft = clouds(rng, 4, 5), other = clouds(rng, 8, 4), fine = clouds(rng, 32, 3);
  for (let i = 0; i < soft.length; i++) image.data.set([soft[i]! * 255, other[i]! * 255, fine[i]! * 255, 255], i * 4);
  c.putImageData(image, 0, 0);
}
