import { describe, expect, it } from 'vitest';
import { Updates } from '../src/view/updates';

function setup(free = true) {
  const log: string[] = [], world = { free, reload: () => log.push('reload') };
  const u = new Updates({ free: () => world.free, reload: world.reload });
  return { log, world, u, worker: { postMessage: (t: string) => log.push(t) } };
}

describe('a new version', () => {
  it('takes over at once in the menu, and only once', () => {
    const { log, u, worker } = setup();
    u.found(worker);
    u.look();
    u.tookOver();
    u.look();
    expect(log).toEqual(['take-over', 'reload']);
  });
  it('waits for the end of a climb', () => {
    const { log, world, u, worker } = setup(false);
    u.found(worker);
    u.look();
    expect(log).toEqual([]);
    world.free = true;
    u.look();
    // Somebody starts to play before the answer comes.
    world.free = false;
    u.tookOver();
    expect(log).toEqual(['take-over']);
    world.free = true;
    u.look();
    expect(log).toEqual(['take-over', 'reload']);
  });
  it('the first visit never loads the page twice', () => {
    const { log, u } = setup();
    u.tookOver();
    u.look();
    expect(log).toEqual([]);
  });
});
