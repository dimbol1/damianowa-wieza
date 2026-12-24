import { expect, it } from 'vitest';
import { FixedStep } from '../src/core/fixedStep';
import { FrameTime } from '../src/view/frameTime';

it.each([[60, 1.5], [59.94, 1], [120, 1], [30, 2]])('evens out trembling frame times at %i Hz without losing time', (hz, noise) => {
  const f = new FrameTime(), ms = 1000 / hz;
  let real = 0, given = 0, last = 0, most = 0;
  for (let i = 1; i <= 6000; i++) {
    const at = i * ms + (i % 3 - 1) * noise;
    const step = f.next(at - last);
    real = at;
    given += step;
    last = at;
    if (i > 5) most = Math.max(most, Math.abs(step - ms));
  }
  expect(most).toBeLessThan(0.45);
  expect(Math.abs(given - real)).toBeLessThan(10);
});
it('passes a real freeze on unchanged', () => {
  const f = new FrameTime();
  f.next(16);
  expect([f.next(400), f.next(50)]).toEqual([400, 50]);
});

const USUAL = 1000 / 60, SHIFT = 1000 / 120;
/** Runs the times through and says how uneven the result is and how much time was lost at the end. */
function run(times: number[], pairs = true, from = 60) {
  const f = new FrameTime();
  f.pairs = pairs;
  let real = 0, given = 0, uneven = 0, behind = 0;
  times.forEach((ms, i) => {
    const t = f.next(ms);
    real += ms; given += t;
    if (i >= from) { uneven = Math.max(uneven, Math.abs(t - USUAL)); behind = Math.max(behind, Math.abs(real - given)); }
  });
  return { uneven, behind, lost: Math.abs(real - given) };
}
const steady = (n: number) => new Array<number>(n).fill(USUAL);

it.each([['late first', [25.2, 8.1]], ['early first', [8.2, 25.1]]])('a shifted pair becomes two usual frames, %s', (_, pair) => {
  const times = [...steady(100), ...Array.from({ length: 60 }, () => [...pair, ...steady(14)]).flat()];
  const { uneven, behind, lost } = run(times);
  expect(uneven).toBeLessThan(0.45);
  // Never further from the real time than the one refresh it borrowed.
  expect(behind).toBeLessThan(SHIFT + 1);
  expect(lost).toBeLessThan(0.5);
  // Without it the same frames go on as uneven as they came.
  expect(run(times, false).uneven).toBeGreaterThan(8);
});
it('a late frame without its other half is paid back, so no time is lost', () => {
  const { uneven, lost } = run([...steady(100), 25, ...steady(300)]);
  expect(uneven).toBeLessThan(0.45);
  expect(lost).toBeLessThan(0.5);
});
it('a game that really runs at 40 or 120 Hz keeps its own times', () => {
  const even = (ms: number) => { const f = new FrameTime(); let last = 0; for (let i = 0; i < 300; i++) last = f.next(ms); return last; };
  expect(even(25)).toBeCloseTo(25, 1);
  expect(even(SHIFT)).toBeCloseTo(SHIFT, 1);
  // Also when it slows down in the middle of a run.
  const slow = [...steady(200), ...new Array<number>(400).fill(25)];
  expect(run(slow).lost).toBeLessThan(0.5);
  const fast = [...steady(200), ...new Array<number>(400).fill(SHIFT)];
  expect(run(fast).lost).toBeLessThan(0.5);
});
it('with pairs of an iPhone the game makes exactly one step in every frame', () => {
  const f = new FrameTime(), clock = new FixedStep(), times = [...steady(100), ...Array.from({ length: 80 }, () => [25, 8.34, ...steady(20)]).flat()];
  let real = 0, steps = 0;
  const uneven = times.filter((ms) => { real += ms; const n = clock.advance(f.next(ms)); steps += n; return n !== 1; }).length;
  expect(uneven).toBeLessThanOrEqual(2);
  expect(Math.abs(steps - real / USUAL)).toBeLessThanOrEqual(1.5);
});
