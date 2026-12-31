import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { Diagnostics } from '../src/view/diagnostics';

it('never writes into the page during a climb', () => {
  let now = 0, climbs = true, written = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const on: Record<string, () => void> = {}, gl = { drawElements: () => 0, drawArrays: () => 0 };
  const out = { hidden: false, set textContent(_: string) { written++; } } as unknown as HTMLElement;
  new Diagnostics({ renderer: { gl }, events: { on: (name: string, f: () => void) => { on[name] = f; } } } as unknown as Phaser.Game, out, () => 'more', () => climbs);
  const seconds = (n: number) => { for (let i = 0; i < n * 60; i++) { on.prestep!(); now += 1000 / 60; on.postrender!(); } };
  seconds(10);
  expect(written).toBe(0);
  climbs = false;
  seconds(3);
  expect(written).toBeGreaterThan(0);
  vi.restoreAllMocks();
});
