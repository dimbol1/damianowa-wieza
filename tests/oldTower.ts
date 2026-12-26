import { scrollSpeed } from '../src/core/movement';
import { platformAt } from '../src/core/tower';

/** The fields a platform had in v0.7.1. */
const FIELDS = ['left', 'right', 'kind', 'lo', 'hi', 'period', 'phase', 'boost', 'boostX', 'hazard', 'aim'] as const;
const SEEDS = 60;

/** One number for each hundred floors below 1500, over many towers. Everything that could change a climb goes into it. */
export function oldTower(): number[] {
  const sums: number[] = [];
  const bytes = new DataView(new ArrayBuffer(8));
  for (let hundred = 0; hundred < 15; hundred++) {
    let sum = 0x811c9dc5;
    const add = (v: number): void => { bytes.setFloat64(0, v); for (let i = 0; i < 8; i++) sum = Math.imul(sum ^ bytes.getUint8(i), 0x01000193); };
    for (let f = hundred * 100; f < hundred * 100 + 100; f++) add(scrollSpeed(f));
    for (let s = 0; s < SEEDS; s++) for (let f = hundred * 100; f < hundred * 100 + 100; f++) { const p = platformAt(Math.imul(s, 0x9e3779b1) >>> 0, f); for (const k of FIELDS) add(p[k]); }
    sums.push(sum >>> 0);
  }
  return sums;
}

/** Written by the code of v0.7.1, before it knew anything above floor 1500. Never write it anew from a later one. */
export const TOWER_V071 = [1299857778, 2979704913, 3692848838, 3581489270, 561803148, 3579771063, 3212730497, 2353641625, 1163702026, 4201600824, 1292504768, 1678663926, 1239503601, 285551480, 3481985399];
