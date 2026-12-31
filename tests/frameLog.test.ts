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
  expect(log.report()).toContain('late 20: land 333 touch 0');
  expect(log.report()).toContain('pairs 25+8: 20 of 20  8+25: 0');
  log.reset();
  // Whether our own work makes frames late is counted in all runs together. A usual frame must move the game by one step.
  log.add(25, 9);
  log.add(16.7, 9, 0);
  log.add(16.7, 5, 2);
  expect(log.report()).toContain('own ms: <4 20/1000=20  4-8 0/1=0  8+ 1/2=500');
  expect(log.report()).toContain('uneven 2');
  log.reset();
  expect(log.report()).toContain('late -');
});
it('counts a pair only when the two frames are neighbours, and every frame once', () => {
  const log = new FrameLog();
  for (const ms of [25, 16.7, 8.3, 16.7, 25, 8.3, 25, 8.3, 16.7, 8.3, 25, 33, 8.3]) log.add(ms);
  expect([log.pairs, log.turned]).toEqual([2, 1]);
});
it('tells a long evening in one short line, over all climbs', () => {
  const log = new FrameLog();
  const minutes = (n: number, ms: number, own: number) => { for (let t = 0; t < n * 60000; t += ms) log.add(ms, own); };
  expect(log.long()).toBe('5min fps/late/own -');
  minutes(5, 1000 / 120, 2);
  log.reset();
  minutes(5, 1000 / 60, 3);
  expect(log.long()).toBe('5min fps/late/own 120/0/2.0 60/0/3.0');
  // Three hours still fit: the first part and the last three.
  minutes(180, 1000 / 40, 2.5);
  expect(log.long()).toBe('5min fps/late/own 120/0/2.0 40/1000/2.5 40/1000/2.5 40/1000/2.5');
  // Such a line has room for 64 letters, and late frames are never that many.
  expect(log.long().replace(/1000/g, '9').length).toBeLessThanOrEqual(64);
});
it('tells what much work of our own belongs to', () => {
  const log = new FrameLog();
  log.add(16.7);
  log.mark('gate');
  log.add(16.7, 20);
  log.add(16.7, 9);
  log.mark('load');
  log.add(16.7, 2);
  expect(log.report()).toContain('own 8+ 2: land 0 touch 0 load 0 save 0 gate 1');
  log.reset();
  expect(log.report()).toContain('own 8+ 0:');
});
it('compares the ways to listen to fingers, every frame once', () => {
  const log = new FrameLog();
  log.finger('jump'); log.finger('other');
  log.add(25);
  for (let i = 0; i < 9; i++) log.add(16.7);
  log.way = 2;
  log.finger('hand');
  log.add(16.7);
  // All climbs together.
  log.reset();
  expect(log.report()).toContain('touch jump 1/3 hand 0/0 other 0/0 rest 0/7');
  expect(log.report()).toContain('point jump 0/0 hand 0/1 other 0/0 rest 0/0');
});
