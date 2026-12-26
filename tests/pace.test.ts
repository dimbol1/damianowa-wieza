import { expect, it } from 'vitest';
import { Pace } from '../src/view/pace';
import type { Phase } from '../src/view/session';

/** Pictures in the second after the first two, with times as uneven as those of a real browser. */
function rate(phase: Phase, hz: number, battery = false, fast = true): number {
  const pace = new Pace();
  let n = 0;
  for (let i = 0; i < hz * 3; i++) {
    const now = 5000 + (i * 1000) / hz + (i % 3) * 0.7;
    if (pace.due(phase, now, battery, fast) && i >= hz * 2) n++;
  }
  return n;
}

it('a climb takes every refresh of the screen, everything else is drawn less often', () => {
  for (const hz of [60, 90, 120]) {
    expect(rate('running', hz)).toBe(hz);
    expect(rate('countdown', hz)).toBe(hz);
    expect(rate('menu', hz)).toBe(30);
    expect(rate('over', hz)).toBe(30);
    expect(rate('paused', hz)).toBeLessThanOrEqual(3);
  }
});
it('saving the battery never goes below 60 in a climb', () => {
  for (const hz of [60, 90, 120]) expect(rate('running', hz, true), String(hz)).toBeGreaterThanOrEqual(60);
  expect(rate('running', 120, true)).toBe(60);
  expect(rate('running', 30, true)).toBe(30);
});
it('without 120 frames a climb takes 60 on every faster screen, and the menus stay as they are', () => {
  expect(rate('running', 120, false, false)).toBe(60);
  expect(rate('countdown', 120, false, false)).toBe(60);
  expect(rate('running', 60, false, false)).toBe(60);
  expect(rate('running', 30, false, false)).toBe(30);
  expect(rate('menu', 120, false, false)).toBe(30);
});
it('a change is drawn at once, and the fall itself is smooth', () => {
  const pace = new Pace();
  expect(pace.due('paused', 0, false)).toBe(true);
  for (let t = 8; t < 5000; t += 8) pace.due('paused', t, false);
  expect(pace.due('countdown', 5001, false)).toBe(true);
  for (let t = 0, n = 0; t < 800; t += 1000 / 120) { expect(pace.due('over', 6000 + t, false), String(n++)).toBe(true); }
  pace.due('paused', 9000, false);
  pace.due('paused', 12000, false);
  expect(pace.due('paused', 12100, false)).toBe(false);
  pace.wake(12100);
  expect(pace.due('paused', 12101, false)).toBe(true);
});
it('outside a climb everything moves equally fast on every screen', () => {
  for (const hz of [30, 60, 90, 120]) {
    const pace = new Pace();
    let steps = 0;
    for (let i = 0; i < hz * 10; i++) steps += pace.idle(1000 / hz);
    expect(Math.abs(steps - 600), String(hz)).toBeLessThanOrEqual(1);
  }
});
it('the start screen is smooth for 15 seconds after a touch, then it saves power', () => {
  for (const hz of [60, 120]) for (const battery of [false, true]) {
    const pace = new Pace();
    pace.lively = true;
    pace.due('menu', 0, battery);
    let early = 0, late = 0;
    for (let i = 1; i < hz * 20; i++) {
      const now = (i * 1000) / hz, drawn = pace.due('menu', now, battery);
      if (drawn && now >= 2000 && now < 3000) early++;
      if (drawn && now >= 17000 && now < 18000) late++;
    }
    expect([early, late], `${hz} ${battery}`).toEqual([battery ? 30 : 60, 30]);
    pace.wake(20000);
    let again = 0;
    for (let i = 0; i < hz; i++) if (pace.due('menu', 20000 + (i * 1000) / hz, battery)) again++;
    expect(again).toBe(battery ? 30 : 60);
  }
});
