import type Phaser from 'phaser';
import { shed } from './bake';

export interface Drawing { name: string; width: number; height: number; draw: (c: CanvasRenderingContext2D) => void;
  /** Pixels cut from every side of the frame: pictures that get stretched must not fade at their edges. */
  inset?: number }
interface Placed extends Drawing { x: number; y: number }

/** Free pixels around every picture, so smooth scaling never picks up its neighbour. */
const GAP = 2;
const WIDEST = 2048;

/** Puts pictures in rows, the tallest first. */
export function pack(items: readonly Drawing[]): { width: number; height: number; placed: Placed[] } {
  const sorted = items.map((d) => ({ ...d, width: Math.max(1, Math.round(d.width)), height: Math.max(1, Math.round(d.height)) }))
    .sort((a, b) => b.height - a.height);
  const area = sorted.reduce((sum, d) => sum + (d.width + GAP) * (d.height + GAP), 0);
  const limit = Math.min(WIDEST, Math.max(Math.ceil(Math.sqrt(area) * 1.1), ...sorted.map((d) => d.width + 2 * GAP)));
  const placed: Placed[] = [];
  let x = GAP, y = GAP, row = 0, width = 0;
  for (const d of sorted) {
    if (x + d.width + GAP > limit && x > GAP) { x = GAP; y += row + GAP; row = 0; }
    placed.push({ ...d, x, y });
    x += d.width + GAP;
    row = Math.max(row, d.height);
    width = Math.max(width, x);
  }
  return { width, height: y + row + GAP, placed };
}

/** What every atlas was made of last time. The same again is not worth the time. */
const made = new Map<string, string>();
/** After losing the graphics everything must be drawn anew. */
export const forgetAtlases = (): void => made.clear();

/** Many pictures in one texture: phones draw everything from one texture in a single call.
 * Returns false when the same atlas is already there. `mark`: what the names and sizes do not say, for example the language. */
export function bakeAtlas(scene: Phaser.Scene, key: string, items: readonly Drawing[], mark = ''): boolean {
  const signature = `${mark}|${items.map((d) => `${d.name}:${d.width.toFixed(1)}`).join()}`;
  if (scene.textures.exists(key)) {
    if (made.get(key) === signature) return false;
    scene.textures.remove(key);
  }
  made.set(key, signature);
  const { width, height, placed } = pack(items);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (!c) return false;
  for (const d of placed) {
    c.save();
    c.beginPath();
    c.rect(d.x, d.y, d.width, d.height);
    c.clip();
    c.translate(d.x, d.y);
    d.draw(c);
    c.restore();
  }
  const texture = scene.textures.addCanvas(key, canvas);
  for (const d of placed) {
    const i = d.inset ?? 0;
    texture?.add(d.name, 0, d.x + i, d.y + i, d.width - 2 * i, d.height - 2 * i);
  }
  shed(canvas);
  return true;
}
