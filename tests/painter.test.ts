import { describe, expect, it } from 'vitest';
import { Painter, type Hand } from '../src/view/scenery/painter';
import { forCard, type Ask, type Answer } from '../src/view/scenery/painting';
import { PictureStore, type Shelf } from '../src/view/scenery/store';

function make(able = true) {
  let now = 0;
  const asks: Ask[] = [], log: string[] = [];
  const hand: Hand = { postMessage: (a) => { asks.push(a); }, onmessage: null, onerror: null, terminate: () => { log.push('sent away'); } };
  const say = (data: Answer) => hand.onmessage!({ data } as MessageEvent<Answer>);
  const painter = new Painter(() => hand, () => now);
  if (able) say({ ready: true });
  const shelf: Shelf = {
    put: (k) => { log.push(`put ${k}`); }, drop: (k) => { log.push(`drop ${k}`); },
    open: (w, h) => { log.push(`open ${w}x${h}`); return { rows: (y, n, d) => { log.push(`${y}+${n} ${d.length}`); }, done: (k) => { log.push(`done ${k}`); }, cancel: () => { log.push('cancel'); } }; },
  };
  const c = { save: () => 0, restore: () => 0, beginPath: () => 0, clip: () => 0, setTransform: () => 0, getImageData: () => 0, rect: () => 0 };
  const store = new PictureStore(shelf, () => ({ width: 9, height: 9, draw: () => { log.push('draw'); } }), () => ({ width: 0, height: 0, getContext: () => c }) as unknown as HTMLCanvasElement, () => now,
    { painter, order: (key) => ({ what: 'scenery', art: key, stage: { width: 1, unit: 1, tall: 1, foot: 0 } }) });
  const answer = (width = 512, height = 300) => { const { id } = asks[asks.length - 1]!; say({ id, width, height, data: new Uint8Array(width * height * 4) }); };
  return { asks, log, painter, store, say, answer, hand, wait: (ms: number) => { now += ms; } };
}

describe('pictures painted beside the game', () => {
  it('never paints on the page and hands over a few rows at a time', () => {
    const { store, log, answer, asks } = make();
    store.want(['a']);
    expect(store.portion()).toBe(false);
    expect(store.portion()).toBe(false);
    expect(asks.length).toBe(1);
    answer();
    while (store.portion());
    expect(log).toEqual(['open 512x300', '0+128 262144', '128+128 262144', '256+44 90112', 'done a']);
    expect(store.has('a')).toBe(true);
  });
  it('drops what nobody wants any more', () => {
    const { store, log, answer } = make();
    store.want(['a']);
    store.portion();
    answer();
    store.portion();
    store.want(['b']);
    expect(log[log.length - 1]).toBe('cancel');
    store.portion();
    answer();
    while (store.portion());
    expect(log[log.length - 1]).toBe('done b');
    expect(store.has('a')).toBe(false);
  });
  it('paints itself when there is no time, no helper, or no answer', () => {
    const one = make();
    one.store.want(['a']);
    one.store.portion();
    one.store.finish(['a']);
    one.answer();
    expect(one.log).toEqual(['draw', 'put a']);
    expect(one.store.portion()).toBe(false);
    const two = make(false);
    two.store.want(['a']);
    while (two.store.portion());
    expect(two.log).toEqual(['draw', 'put a']);
    const three = make();
    three.store.want(['a']);
    three.store.portion();
    // A night in the pocket is not the fault of the painter.
    three.wait(1e7);
    three.store.portion();
    expect(three.painter.state).toBe('on');
    for (let i = 0; i < 100; i++) { three.wait(100); three.store.portion(); }
    expect(three.painter.state).toBe('off, slow');
    expect(three.log).toEqual(['sent away', 'draw', 'put a']);
  });
  it('gives pixels as the graphics card wants them', () => {
    const data = new Uint8ClampedArray([200, 100, 50, 255, 200, 100, 50, 51]);
    expect([...forCard(data, 1)]).toEqual([40, 20, 10, 51, 200, 100, 50, 255]);
  });
});
