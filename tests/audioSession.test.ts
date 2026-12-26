import { afterEach, expect, it, vi } from 'vitest';
import { chooseSession, hasSession } from '../src/view/audio/audioSession';

afterEach(() => { vi.unstubAllGlobals(); });

it('only sound that should be heard in silent mode takes over from other apps', () => {
  const audioSession = { type: 'auto' };
  vi.stubGlobal('navigator', { audioSession });
  expect(hasSession()).toBe(true);
  const type = (music: boolean, effects: boolean, silent: boolean): string => { chooseSession({ music, effects, silent }); return audioSession.type; };
  expect(type(true, true, false)).toBe('ambient');
  expect(type(true, true, true)).toBe('playback');
  expect(type(false, true, true)).toBe('playback');
  expect(type(false, false, true)).toBe('ambient');
});
it('a browser without it keeps its usual sound', () => {
  vi.stubGlobal('navigator', {});
  expect(hasSession()).toBe(false);
  expect(() => chooseSession({ music: true, effects: true, silent: true })).not.toThrow();
});
