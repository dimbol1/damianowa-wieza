import { PLAYER_KEYS, type SimState } from './simulation';

const view = new DataView(new ArrayBuffer(8));

function mix(hash: number, value: number): number {
  view.setFloat64(0, value, true);
  let h = hash;
  for (let i = 0; i < 8; i++) h = Math.imul(h ^ view.getUint8(i), 0x01000193);
  return h >>> 0;
}

/** FNV-1a over the exact bits of every number in the state. A clean run gives the same sum as before there were abilities. */
export function checksum(state: SimState): number {
  let h = 0x811c9dc5;
  h = mix(h, state.tick);
  h = mix(h, state.seed);
  h = mix(h, state.rng);
  for (const p of state.players) {
    // A field newer than the recorded climbs counts only when it is used.
    for (const key of PLAYER_KEYS) if (key === 'undo' ? p.undo > 0 : p.perks > 0 || (key !== 'perks' && key !== 'rescues' && key !== 'power')) h = mix(h, p[key]);
  }
  return h;
}
