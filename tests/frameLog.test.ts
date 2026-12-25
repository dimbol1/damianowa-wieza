import { expect, it } from 'vitest';
import { FrameLog } from '../src/view/frameLog';

it('groups the frames and finds what happens before the late ones', () => {
  const log = new FrameLog();
  for (let i = 0; i < 1000; i++) {
    if (i % 50 === 0) log.mark('land');
    if (i % 50 === 25) log.mark('touch');
    log.add(i % 50 === 1 ? 25 : i % 50 === 2 ? 8.4 : 16.7);
  }
  expect([...log.groups]).toEqual([20, 960, 20, 0, 0]);
  expect(log.late).toBe(20);
  // One of the three frames after a landing is late, none after a touch.
  expect(log.report()).toContain('all 20: land 333 touch 0');
  expect(log.report()).toContain('pairs 25+8: 20 of 20  8+25: 0');
  log.reset();
  // Whether our own work makes frames late is counted in all runs together. A usual frame must move the game by one step.
  log.add(25, 9);
  log.add(16.7, 9, 0);
  log.add(16.7, 5, 2);
  expect(log.report()).toContain('own ms: <4 20 of 1000 = 20  4-8 0 of 1 = 0  8+ 1 of 2 = 500');
  expect(log.report()).toContain('uneven 2');
  log.reset();
  expect(log.report()).toContain('all -');
});
it('counts a pair only when the two frames are neighbours, and every frame once', () => {
  const log = new FrameLog();
  for (const ms of [25, 16.7, 8.3, 16.7, 25, 8.3, 25, 8.3, 16.7, 8.3, 25, 33, 8.3]) log.add(ms);
  expect([log.pairs, log.turned]).toEqual([2, 1]);
});
