import { expect, it } from 'vitest';
import { Session } from '../src/view/session';

const spin = (s: Session, ms: number) => { let n = 0; for (let t = 0; t < ms; t += 10) n += s.frame(10); return n; };

it('a climb from the menu runs at once, so the first touch already steers', () => {
  const s = new Session();
  s.begin();
  expect(s.phase).toBe('running');
  expect(s.frame(17)).toBe(1);
});
it('counts 3-2-1 when asked, then runs', () => {
  const s = new Session();
  s.begin(true);
  expect(spin(s, 2900)).toBe(0);
  expect(s.count).toBe(1);
  spin(s, 100);
  expect(s.phase).toBe('running');
  expect(spin(s, 1000)).toBeGreaterThanOrEqual(59);
});
it('pauses after a freeze and only resumes when not blocked', () => {
  const s = new Session();
  s.begin(true);
  spin(s, 3000);
  expect(s.frame(4000)).toBe(0);
  expect(s.phase).toBe('paused');
  s.blocked = true;
  s.resume();
  expect(s.phase).toBe('paused');
  s.blocked = false;
  s.resume();
  expect(s.phase).toBe('countdown');
  s.pause();
  expect(s.phase).toBe('paused');
});
it('a new run after a fall starts at once, without 3-2-1', () => {
  const s = new Session();
  s.begin(true);
  spin(s, 3000);
  s.end();
  expect(spin(s, 500)).toBe(0);
  s.pause();
  expect(s.phase).toBe('over');
  s.again();
  expect(s.phase).toBe('running');
  expect(s.frame(17)).toBe(1);
});
