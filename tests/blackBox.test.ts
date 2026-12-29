import { describe, expect, it } from 'vitest';
import { readBench, writeBench } from '../src/meta/bench';
import { BlackBox, type State } from '../src/meta/blackBox';
import { Updates, mayReload, REST_MS, type Moment } from '../src/view/updates';

function memory() {
  const data = new Map<string, string>(), counter = { writes: 0 };
  const s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { counter.writes++; data.set(k, v); } };
  return { store: () => s, data, counter };
}
const state = (more: Partial<State> = {}): State => ({ version: 'v0.6.6 · Etap 6', phase: 'over', floor: 1061, level: 'high', pictures: 10, ...more });
const KEY = 'damianowa-wieza-skrzynka';

describe('black box', () => {
  const page = (m: ReturnType<typeof memory>) => { const time = { now: 0 }; return { time, box: new BlackBox(m.store, () => state(), () => time.now) }; };

  it('tells how the page before ended', () => {
    const m = memory();
    expect(page(m).box.end).toBe('none');
    const ends: [string, (b: BlackBox) => void][] = [
      ['sudden', () => undefined], ['normal', (b) => b.leave('normal')], ['asleep', (b) => b.leave('asleep')],
      // iOS says both when a page is closed, and a page that loads itself again says all three.
      ['normal', (b) => { b.leave('normal'); b.leave('asleep'); }], ['update', (b) => { b.leave('update'); b.leave('normal'); b.leave('asleep'); }], ['graphics', (b) => { b.leave('graphics'); b.leave('normal'); }],
      ['sudden', (b) => { b.leave('asleep'); b.back(); }], ['error', (b) => b.note('error x is not a function')],
    ];
    for (const [end, act] of ends) {
      const { box } = page(m);
      box.note('fall @1061');
      act(box);
      expect(page(m).box.end, end).toBe(end);
    }
  });
  it('a mistake long before the end did not end it', () => {
    const m = memory(), { box, time } = page(m);
    box.note('error');
    time.now = 60000;
    box.note('fall @1061');
    const next = page(m).box;
    expect(next.end).toBe('sudden');
    expect(next.report()).toBe('prev: SUDDEN v0.6.6 over @1061 high, pictures 10\n  open 1:00, played 0:00\n  -60s error, -0s fall @1061');
  });
  it('stays small, whatever happens, and never writes in every frame', () => {
    const m = memory(), { box, time } = page(m);
    for (let i = 0; i < 500; i++) { time.now += 1000; box.note(`error ${i} ${'long '.repeat(100)}`); }
    expect(m.data.get(KEY)!.length).toBeLessThan(2000);
    expect(JSON.parse(m.data.get(KEY)!).events).toHaveLength(12);
    m.counter.writes = 0;
    // A minute at 120 Hz.
    for (let i = 0; i < 7200; i++) { time.now += 1000 / 120; box.climbing(1000 / 120); }
    expect(m.counter.writes).toBeLessThanOrEqual(6);
    m.counter.writes = 0;
    for (let i = 0; i < 60; i++) { time.now += 16; box.note('error the same'); }
    expect(m.counter.writes).toBeLessThanOrEqual(2);
  });
  it('survives nonsense and missing storage', () => {
    const m = memory();
    for (const bad of ['{', '7', '[]', '{"events":4}']) { m.data.set(KEY, bad); expect(page(m).box.end).toBe('none'); }
    m.data.set(KEY, '{"events":[1,[2],["x",{"a":1}]],"floor":"high","bye":"never"}');
    expect(page(m).box.end).toBe('sudden');
    const none = new BlackBox(() => { throw new Error('blocked'); }, () => state(), () => 0);
    none.note('open');
    expect([none.end, none.report()]).toEqual(['none', 'prev: none']);
  });
});

describe('diagnostics and test mode after the page was loaded again', () => {
  it('come back with what was worn, until the player closes them', () => {
    const { store, data } = memory();
    expect(readBench(store).open).toBe(false);
    writeBench(store, { open: true, trial: 'all', skin: 'dragon', dressed: { dragon: 'fossil' }, trail: 'stars' });
    expect(readBench(store)).toEqual({ open: true, trial: 'all', skin: 'dragon', dressed: { dragon: 'fossil' }, trail: 'stars' });
    writeBench(store, { open: true, trial: 'off', skin: null, dressed: {}, trail: null });
    expect(readBench(store)).toEqual({ open: true, trial: 'off', skin: null, dressed: {}, trail: null });
    data.set('damianowa-wieza-panel', '{"open":true,"trial":"god","skin":"unicorn","dressed":{"owl":"fossil","cat":7}}');
    expect(readBench(store)).toEqual({ open: true, trial: 'off', skin: null, dressed: {}, trail: null });
    writeBench(store, { open: false, trial: 'all', skin: null, dressed: {}, trail: null });
    expect(readBench(store)).toEqual({ open: false, trial: 'off', skin: null, dressed: {}, trail: null });
    expect(readBench(() => { throw new Error('blocked'); }).open).toBe(false);
  });
});

describe('when a new version may come in', () => {
  const quiet: Moment = { menu: true, covered: false, graphicsLost: false, testing: false, rested: Infinity };
  it('only in a quiet menu: not in a test, not right after a climb', () => {
    expect(mayReload(quiet)).toBe(true);
    for (const more of [{ testing: true }, { rested: 0 }, { rested: REST_MS - 1 }, { menu: false }, { covered: true }, { graphicsLost: true }]) expect(mayReload({ ...quiet, ...more }), JSON.stringify(more)).toBe(false);
    expect(mayReload({ ...quiet, rested: REST_MS })).toBe(true);
  });
  it('in a test it waits for the button', () => {
    const log: string[] = [], u = new Updates({ free: () => mayReload({ ...quiet, testing: true }), reload: () => log.push('reload') });
    let news = 0;
    u.onNews = () => { news++; };
    expect(u.ready).toBe(false);
    u.found({ postMessage: (t) => log.push(t) });
    u.look();
    expect([u.ready, news, log]).toEqual([true, 1, []]);
    u.now();
    u.tookOver();
    expect(log).toEqual(['take-over', 'reload']);
  });
});
