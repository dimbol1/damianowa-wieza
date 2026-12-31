import { describe, expect, it } from 'vitest';
import { ZONES } from '../src/core/config';
import { PictureStore } from '../src/view/scenery/store';
import { zoneArts } from '../src/view/scenery/zones';

/** `cost`: ms that one row of a picture takes. */
function make(height = 500, cost = 0.0125) {
  let now = 0, rows = 0;
  const shelf = new Set<string>(), log: string[] = [], drawn: string[] = [];
  const c = { save: () => 0, restore: () => 0, beginPath: () => 0, clip: () => 0, setTransform: () => 0, getImageData: () => 0, rect: (_x: number, y: number, _w: number, h: number) => { log.push(`${y}+${h}`); rows = h; } };
  const store = new PictureStore(
    { put: (k) => { shelf.add(k); }, drop: (k) => { shelf.delete(k); } },
    (key) => ({ width: 10, height, draw: () => { drawn.push(key); now += rows * cost; } }),
    () => ({ width: 0, height: 0, getContext: () => c }) as unknown as HTMLCanvasElement, () => now);
  const all = () => { let n = 0; while (store.portion()) if (++n > 9999) throw new Error('never ends'); return n; };
  return { shelf, log, drawn, store, all };
}

describe('pictures made in the background', () => {
  it('paints every strip once and hands over only finished pictures', () => {
    const { shelf, log, store, all } = make(500);
    store.want(['a']);
    while (shelf.size === 0) { expect(store.has('a')).toBe(false); store.portion(); }
    expect(log).toEqual(['0+40', '40+80', '120+80', '200+80', '280+80', '360+80', '440+60']);
    expect(store.has('a')).toBe(true);
    expect(all()).toBe(0);
  });
  it('finishes a picture once, in a portion of its own, before it is handed over', () => {
    const { canvas } = { canvas: () => ({ width: 0, height: 0, getContext: () => ({ save: () => 0, restore: () => 0, beginPath: () => 0, clip: () => 0, setTransform: () => 0, getImageData: () => 0, rect: () => 0 }) }) as unknown as HTMLCanvasElement };
    const log: string[] = [];
    const store = new PictureStore({ put: (k) => { log.push(`put ${k}`); }, drop: () => undefined }, () => ({ width: 9, height: 30, draw: () => { log.push('draw'); }, finish: () => { log.push('finish'); } }), canvas, () => 0);
    store.want(['a']);
    const seen: number[] = [];
    while (store.portion()) seen.push(log.length);
    expect(log).toEqual(['draw', 'finish', 'put a']);
    // One thing at a time.
    expect(seen).toEqual([0, 1, 2, 3]);
    log.length = 0;
    store.want(['b']);
    store.finish(['b']);
    expect(log).toEqual(['draw', 'finish', 'put b']);
  });
  it('takes thinner strips of a picture that is slow to paint', () => {
    const { log, store, all } = make(200, 0.2);
    store.want(['a']);
    all();
    expect(log.slice(0, 3)).toEqual(['0+40', '40+20', '60+16']);
  });
  it('gives back what is left behind, but nothing that is still seen', () => {
    const { shelf, store, all } = make();
    store.want(['a', 'b', 'c']);
    all();
    store.want(['c', 'd'], (k) => k === 'b');
    expect([...shelf].sort()).toEqual(['b', 'c']);
    all();
    store.want(['c', 'd']);
    expect([...shelf].sort()).toEqual(['c', 'd']);
  });
  it('forgets a half-made picture that is not needed any more, and a new size starts anew', () => {
    const { shelf, store, all } = make();
    store.want(['a']);
    store.portion();
    store.want(['b']);
    all();
    expect([...shelf]).toEqual(['b']);
    store.restart((key) => ({ width: 5, height: 5, draw: () => void key }));
    expect(shelf.size).toBe(0);
    all();
    expect([...shelf]).toEqual(['b']);
  });
  it('can finish at once before a climb, also a picture already begun', () => {
    const { shelf, store } = make();
    store.want(['a', 'b']);
    store.portion(); store.portion();
    store.finish(['a', 'b']);
    expect([...shelf].sort()).toEqual(['a', 'b']);
  });
  it('a climb through all zones never holds more than two of them', () => {
    const { shelf, store, all } = make();
    ZONES.forEach((_, zone) => {
      store.want([...zoneArts(zone), ...zoneArts(zone + 1)]);
      all();
      expect(shelf.size).toBe(new Set([...zoneArts(zone), ...zoneArts(zone + 1)]).size);
      expect(shelf.size).toBeLessThanOrEqual(15);
    });
  });
});
