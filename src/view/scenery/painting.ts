import { drawZoneTower, finishZoneTower, gateStyle, ZONE_TOWER } from '../art/zoneArt';
import { describeFor, type Stage } from '../art/sceneryArt';
import type { Picture } from './store';

/** What to paint, as plain data, so another thread can be asked for it. */
export type Order =
  | { what: 'scenery'; art: string; stage: Stage }
  | { what: 'name'; zone: number; name: string; unit: number };

export function pictureOf(order: Order): Picture {
  if (order.what === 'scenery') return describeFor(order.stage)(order.art);
  const { zone, name, unit: u } = order;
  return { width: ZONE_TOWER.width * u, height: ZONE_TOWER.height * u, draw: (c) => drawZoneTower(c, u, name), finish: finishZoneTower(u, gateStyle(zone)) };
}

/** Pixels as the graphics card wants them: the lowest row first, colours already multiplied by their alpha. Done in place. */
export function forCard(data: Uint8ClampedArray, width: number): Uint8Array {
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]!;
    if (a === 255) continue;
    data[i] = (data[i]! * a) / 255;
    data[i + 1] = (data[i + 1]! * a) / 255;
    data[i + 2] = (data[i + 2]! * a) / 255;
  }
  const line = width * 4, spare = new Uint8ClampedArray(line);
  for (let top = 0, low = data.length - line; top < low; top += line, low -= line) {
    spare.set(data.subarray(top, top + line));
    data.copyWithin(top, low, low + line);
    data.set(spare, low);
  }
  return new Uint8Array(data.buffer, data.byteOffset, data.length);
}

export interface Ask { id: number; order: Order }
/** `ready`: it can paint. `failed`: it never will. */
export type Answer = { ready: true } | { failed: string } | { id: number; width: number; height: number; data: Uint8Array };
