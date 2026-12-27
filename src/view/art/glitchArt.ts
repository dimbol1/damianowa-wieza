import { Rng } from '../../core/rng';
import { shed } from './bake';
import { tinted } from './deepPlatforms';
import type { Ctx } from './paint';

type Draw = (c: Ctx, w: number, h: number, u: number, rng: Rng) => void;

/** One row of the old picture. It is kept, because the next strip of the new picture often needs the same row. */
let bench: { canvas: HTMLCanvasElement; key: string } | null = null;
export function dropBench(): void { if (bench) shed(bench.canvas); bench = null; }

/**
 * A picture of an earlier zone, cut into rows that slid aside, with its colours coming apart. The old drawing is used again,
 * so it needs no picture of its own. Only the rows asked for are drawn: the zone is made during a climb.
 * `most`: the furthest a row slides, tower units. `width`: of the old picture, when the new one has room at both sides.
 */
export const torn = (draw: Draw, seed: number, most: number, width = 0) => (c: Ctx, w: number, h: number, u: number, _rng: Rng, from = 0, to = h): void => {
  const rng = new Rng(seed), wide = width ? Math.round(width * u) : w, left = (w - wide) / 2;
  for (let y = 0; y < h; ) {
    const tall = Math.min(h - y, Math.max(4, Math.round((0.3 + rng.float() * 0.8) * u))), far = rng.float() < 0.45, off = (rng.float() - 0.5) * (far ? 2 * most : 0.35), lost = rng.float() < 0.07;
    if (!lost && y < to && y + tall > from) {
      const key = `${seed} ${y} ${wide} ${u}`;
      if (bench?.key !== key) {
        const canvas = bench?.canvas ?? document.createElement('canvas'), b = canvas.getContext('2d')!;
        canvas.width = wide;
        canvas.height = tall;
        b.translate(0, -y);
        draw(b, wide, h, u, new Rng(2024));
        bench = { canvas, key };
      }
      const x = left + Math.round(off * u), by = Math.max(1, Math.round(0.14 * u));
      c.globalAlpha = 0.4;
      c.drawImage(tinted(bench.canvas, wide, tall, '#c6ff3d'), x - by, y);
      c.drawImage(tinted(bench.canvas, wide, tall, '#ff3df0'), x + by, y);
      c.globalAlpha = 1;
      c.drawImage(bench.canvas, x, y);
    }
    y += tall;
  }
};

/** Cuts a finished picture into rows and moves them aside, at most `most` pixels. For names on the gate. */
export function tear(c: Ctx, w: number, h: number, row: number, most: number, fringe: number): void {
  const width = Math.round(w), height = Math.round(h), copy = document.createElement('canvas'), q = copy.getContext('2d')!, rng = new Rng(77);
  copy.width = width;
  copy.height = height;
  q.drawImage(c.canvas, 0, 0);
  c.clearRect(0, 0, w, h);
  const rows: [y: number, tall: number, off: number][] = [];
  for (let y = 0, i = 0; y < height; i++) { const tall = Math.max(2, Math.round(row * (0.6 + rng.float() * 0.8))); rows.push([y, tall, Math.round((i % 2 ? 1 : -1) * rng.float() * most)]); y += tall; }
  const all = (picture: HTMLCanvasElement, by: number): void => { for (const [y, tall, off] of rows) c.drawImage(picture, 0, y, width, Math.min(tall, height - y), off + by, y, width, Math.min(tall, height - y)); };
  c.globalAlpha = 0.6;
  all(tinted(copy, width, height, '#c6ff3d'), -fringe);
  all(tinted(copy, width, height, '#ff3df0'), fringe);
  c.globalAlpha = 1;
  all(copy, 0);
  shed(copy);
}
