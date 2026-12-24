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
  // Landings are also counted in all runs together: one has too few of them.
  log.mark('mute');
  log.add(16.7);
  expect(log.report()).toContain('sound 20 of 60 = 333  mute 0 of 1 = 0');
  log.reset();
  expect(log.report()).toContain('all -');
});
it('counts a pair only when the two frames are neighbours, and every frame once', () => {
  const log = new FrameLog();
  for (const ms of [25, 16.7, 8.3, 16.7, 25, 8.3, 25, 8.3, 16.7, 8.3, 25, 33, 8.3]) log.add(ms);
  expect([log.pairs, log.turned]).toEqual([2, 1]);
});
