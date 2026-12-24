import { expect, it } from 'vitest';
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
