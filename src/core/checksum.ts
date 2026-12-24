import type { SimState } from './simulation';

const view = new DataView(new ArrayBuffer(8));

function mix(hash: number, value: number): number {
  view.setFloat64(0, value, true);
  let h = hash;
  for (let i = 0; i < 8; i++) h = Math.imul(h ^ view.getUint8(i), 0x01000193);
  return h >>> 0;
}

/** FNV-1a over the exact bits of every number in the state. */
export function checksum(state: SimState): number {
  let h = 0x811c9dc5;
  h = mix(h, state.tick);
  h = mix(h, state.seed);
  h = mix(h, state.rng);
  for (const p of state.players) {
    h = mix(h, p.id);
    h = mix(h, p.buttons);
    h = mix(h, p.jumpPresses);
  }
  return h;
}
