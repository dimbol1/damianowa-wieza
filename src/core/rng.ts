/** Seeded 32-bit integer generator (mulberry32). The state is a single uint32. */
export function nextRandom(state: number): { state: number; value: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { state: next, value: (t ^ (t >>> 14)) >>> 0 };
}

export class Rng {
  constructor(public state: number) {
    this.state = state >>> 0;
  }
  uint32(): number {
    const r = nextRandom(this.state);
    this.state = r.state;
    return r.value;
  }
  /** Integer in [0, max). */
  int(max: number): number {
    return this.uint32() % max;
  }
  /** Float in [0, 1). Division by a power of two is exact. */
  float(): number {
    return this.uint32() / 4294967296;
  }
}
