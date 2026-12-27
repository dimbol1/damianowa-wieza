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

/** Times of a real browser: rounded, uneven, sometimes a refresh is lost. The same every time. */
function* screen(hz: number, uneven: number, lost = 0): Generator<number> {
  let s = 7;
  const chance = (): number => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; };
  for (let i = 0; ; i++) if (chance() >= lost) yield 5000 + (i * 1000) / hz + (chance() - 0.5) * 2 * uneven;
}
/** Refreshes of the screen between two pictures, after the first half second. */
function gaps(hz: number, uneven: number, lost = 0, fast = false): number[] {
  const pace = new Pace(), out: number[] = [];
  let last = 0, n = 0;
  for (const now of screen(hz, uneven, lost)) {
    if (++n > hz * 20) break;
    if (!pace.due('running', now, false, fast)) continue;
    if (last && now > 5500) out.push(Math.round(((now - last) * hz) / 1000));
    last = now;
  }
  return out;
}
it.each([[60, 1], [90, 1], [120, 2]])('with 60 pictures a screen of %i Hz shows them in one rhythm, however uneven its times are', (hz, every) => {
  for (const uneven of [0, 0.7, 2]) {
    const all = gaps(hz, uneven);
    expect(all.length).toBeGreaterThan(1000);
    expect(all.filter((g) => g !== every), `${uneven} ms`).toEqual([]);
  }
});
it('a lost refresh costs one late picture and never a too early one', () => {
  const all = gaps(120, 1, 0.02), odd = all.filter((g) => g !== 2);
  expect(odd.length).toBeLessThan(all.length * 0.03);
  expect(odd.every((g) => g === 3)).toBe(true);
});
it('follows a phone that changes the rate of its screen', () => {
  const pace = new Pace(), drawn: number[] = [];
  let now = 1000;
  for (const [ms, n] of [[1000 / 120, 600], [1000 / 80, 400], [1000 / 60, 300], [1000 / 120, 600]] as const) {
    let pictures = 0;
    for (let i = 0; i < n; i++) if (pace.due('running', (now += ms), false, false) && i >= n / 2) pictures++;
    drawn.push(Math.round((pictures * 1000) / ((n / 2) * ms)));
  }
  expect(drawn).toEqual([60, 80, 60, 60]);
});
it('all 120 are drawn when they are wanted, also with uneven times', () => {
  expect(gaps(120, 2, 0, true).every((g) => g === 1)).toBe(true);
});

/** Like the iPhone of the author: every time is 2 ms off on average, and one refresh of thirty is lost. */
function phone(fast: boolean): { early: number; wrong: number; drift: number; hz: number } {
  let s = 99, last = 0, all = 0, early = 0, wrong = 0, drift = 0;
  const chance = (): number => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; };
  const pace = new Pace(), ms = 1000 / 120;
  for (let i = 0; i < 120 * 200; i++) {
    if (chance() < 0.035) continue;
    const noise = Math.sqrt(-2 * Math.log(chance() + 1e-9)) * Math.cos(2 * Math.PI * chance()) * 2;
    if (!pace.due('running', 5000 + i * ms + noise, false, fast)) continue;
    if (last && i > 120) {
      const real = (i - last) * ms;
      all++;
      if (i - last < (fast ? 1 : 2)) early++;
      if (Math.abs(pace.span - real) > 2) wrong++;
      drift += pace.span - real;
    }
    last = i;
  }
  return { early: early / all, wrong: wrong / all, drift, hz: 1000 / pace.refresh.ms };
}
it.each([[true], [false]])('with the times of a real iPhone the game moves as far as the screen shows, 120 pictures: %s', (fast) => {
  const { early, wrong, drift, hz } = phone(fast);
  expect(hz).toBeCloseTo(120);
  expect(early).toBeLessThan(0.015);
  // Counting by time alone a quarter of the pictures was wrong with 60, and a third with 120.
  expect(wrong).toBeLessThan(0.04);
  expect(Math.abs(drift)).toBeLessThan(200);
});
