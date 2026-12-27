import type { Mix } from '../scenery/zones';

/** The music as data: a key, a tempo and four chords for every song. Everything else is composed by `loops.ts`. */
export type Voice = keyof Mix;
export type Song = 'street' | 'roofs' | 'clouds' | 'storm' | 'aurora' | 'orbit' | 'nebula' | 'beyond' | 'glitch' | 'infinity';
export const VOICES: readonly Voice[] = ['pad', 'beat', 'bass', 'arp', 'lead'];

export const BPM = 118;
export const BARS = 8;
export const BAR_S = (60 / BPM) * 4;
export const LOOP_S = BAR_S * BARS;

/** Semitones above A. */
interface Harmony { root: number; notes: readonly number[] }
const Am: Harmony = { root: 0, notes: [0, 3, 7, 10] };
const F: Harmony = { root: -4, notes: [-4, 0, 3, 7] };
const C: Harmony = { root: 3, notes: [-2, 3, 7, 10] };
const G: Harmony = { root: -2, notes: [-2, 2, 5, 10] };
const Dm: Harmony = { root: 5, notes: [-4, 0, 5, 8] };
const Em: Harmony = { root: -5, notes: [-5, -2, 2, 7] };

type Note = readonly [number, number, number];
/** Everything that makes one song different from another. */
export interface Score {
  /** One chord for every bar. */
  readonly harmony: readonly Harmony[];
  /** [step in sixteenths of a two-bar phrase, step of the scale, length in sixteenths] */
  readonly melody: readonly Note[];
  /** Instead of one melody that answers itself: one for every two bars. */
  readonly phrases?: readonly (readonly Note[])[];
  /** Sixteenths of a bar with a bass note. */
  readonly bass: readonly number[];
  /** Order in which the arpeggio walks over the chord, and how many sixteenths lie between two notes. */
  readonly arp: readonly number[];
  readonly every: number;
  /** Octaves of the arpeggio above the chord. */
  readonly high: number;
  /** How bright the pad is, Hz, and its sound. */
  readonly pad: number;
  readonly wave: OscillatorType;
  readonly leadWave: OscillatorType;
  /** Sixteenths with a deep drum and with a snare. `fill`: one more deep drum at the end of every second bar. */
  readonly kick: readonly number[];
  readonly snare: readonly number[];
  readonly fill: boolean;
  /** Sixteenths in which the pad is cut off, in every second bar, like a tape that skips. */
  readonly chop?: readonly number[];
  /** Bars that end with the snare caught in a loop. */
  readonly roll?: readonly number[];
}
const FOUR = [0, 4, 8, 12], BACK = [4, 12];
const make = (harmony: readonly Harmony[], melody: readonly Note[], more: Partial<Score>): Score => ({
  harmony, melody, bass: [0, 2, 3, 6, 8, 10, 11, 14], arp: [0, 1, 2, 3, 2, 1], every: 1, high: 1, pad: 1050, wave: 'sawtooth', leadWave: 'sawtooth', kick: FOUR, snare: BACK, fill: false, ...more,
});

/** Every zone has its song. All of them share the scale, the tempo and the length, so any two can fade into each other. */
export const SCORES: Readonly<Record<Song, Score>> = {
  street: make([Am, Am, F, F, Dm, Dm, Em, Em], [[0, 4, 3], [3, 3, 3], [6, 2, 4], [12, 0, 4], [16, 2, 3], [19, 3, 3], [22, 4, 6]], { bass: [0, 3, 6, 8, 11, 14], arp: [0, 2, 1, 3], every: 2, pad: 620 }),
  roofs: make([F, F, G, Am, F, C, G, Em], [[0, 7, 4], [4, 6, 2], [6, 7, 4], [12, 4, 4], [16, 5, 3], [19, 6, 3], [22, 4, 8]], { fill: true }),
  // Wide and light: hardly any ground under the feet.
  clouds: make([F, C, G, Am, F, C, Dm, G], [[0, 9, 8], [8, 7, 6], [16, 8, 8], [24, 5, 7]], { bass: [0, 6, 8], arp: [3, 1, 2, 0], every: 2, high: 2, pad: 1500, wave: 'triangle', leadWave: 'triangle', kick: [0, 8], snare: [12] }),
  // Restless: bass and drums run against each other.
  storm: make([Am, Am, Dm, Dm, F, F, Em, Em], [[0, 5, 2], [2, 5, 2], [6, 4, 3], [10, 3, 5], [16, 7, 2], [18, 6, 2], [22, 5, 3], [26, 2, 5]], { bass: [0, 1, 3, 4, 6, 8, 9, 11, 12, 14], arp: [0, 3, 1, 3], pad: 800, kick: [0, 3, 6, 8, 11, 14], fill: true }),
  // Dances slowly in long bows.
  aurora: make([Am, F, C, G, Am, F, C, Em], [[0, 7, 6], [6, 8, 4], [10, 9, 6], [16, 11, 6], [22, 9, 4], [26, 8, 6]], { bass: [0, 3, 8, 11], arp: [0, 1, 2, 3], every: 1, high: 2, pad: 1700, kick: [0, 6, 8, 14], snare: [4, 12] }),
  // Steady like an engine, with much space above.
  orbit: make([F, F, C, C, G, G, Am, Am], [[0, 5, 12], [12, 7, 4], [16, 9, 10], [26, 8, 6]], { bass: [0, 2, 4, 6, 8, 10, 12, 14], arp: [0, 2, 3, 2], every: 2, high: 2, pad: 1250, leadWave: 'square' }),
  // Everything at once, always rising.
  nebula: make([Dm, F, G, Am, Dm, F, C, G], [[0, 7, 3], [3, 8, 3], [6, 9, 4], [10, 10, 6], [16, 12, 6], [22, 10, 4], [26, 9, 6]], { bass: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14], arp: [0, 2, 1, 3, 2, 3], high: 2, pad: 1900, fill: true }),
  // The melody of the street, twice as high and turned around: the way comes back to its beginning.
  beyond: make([Am, G, F, Em, Dm, Em, F, G], [[0, 9, 6], [6, 8, 3], [9, 7, 3], [12, 5, 4], [16, 7, 4], [20, 8, 3], [23, 9, 9]], { bass: [0, 3, 6, 9, 12, 14], arp: [3, 2, 1, 0, 1, 2], high: 2, pad: 2200, kick: [0, 3, 6, 9, 12], fill: true }),
  // The first bars of the street, the storm, the aurora and the nebula, each caught in a loop before it can go on.
  glitch: make([Am, Am, Dm, Dm, F, C, Em, Em], [], {
    phrases: [
      [[0, 4, 2], [2, 3, 2], [4, 4, 2], [6, 3, 2], [8, 4, 1], [9, 4, 1], [10, 4, 1], [11, 4, 1], [16, 4, 3], [19, 3, 3], [22, 2, 4], [28, 0, 4]],
      [[0, 5, 2], [2, 5, 2], [4, 5, 2], [6, 4, 3], [12, 5, 1], [13, 5, 1], [14, 5, 1], [16, 5, 2], [18, 5, 2], [22, 4, 3], [26, 3, 6]],
      [[0, 7, 6], [6, 8, 2], [8, 7, 6], [14, 8, 2], [16, 7, 3], [19, 8, 1], [20, 7, 1], [21, 8, 1], [22, 9, 4], [26, 11, 6]],
      [[0, 7, 3], [3, 8, 3], [6, 9, 2], [8, 9, 2], [10, 9, 1], [11, 9, 1], [12, 9, 1], [13, 9, 1], [16, 12, 6], [24, 2, 2], [26, 2, 2], [28, 2, 4]],
    ],
    bass: [0, 1, 2, 6, 8, 9, 10, 14], arp: [0, 0, 3, 3, 1, 1, 2, 2], high: 2, pad: 950, leadWave: 'square', kick: [0, 2, 8, 10], fill: true, chop: [3, 6, 7, 11, 13, 14], roll: [3, 7],
  }),
  // A hymn: long notes over chords that only turn home at the very end, so the loop does not feel like one.
  infinity: make([F, G, Am, C, Dm, F, G, Am], [], {
    phrases: [
      [[0, 7, 8], [8, 9, 8], [16, 10, 12]],
      [[0, 9, 6], [6, 10, 6], [12, 12, 10], [24, 10, 8]],
      [[0, 7, 12], [14, 8, 4], [18, 9, 12]],
      [[0, 12, 8], [8, 10, 4], [12, 9, 6], [20, 7, 12]],
    ],
    bass: [0, 6, 8, 14], arp: [0, 2, 1, 3, 2, 3, 1, 2], high: 2, pad: 2100, wave: 'triangle', leadWave: 'triangle', kick: [0, 8], snare: [12], fill: true,
  }),
};
/** A minor pentatonic: any of these notes fits any chord above. */
export const PENTATONIC = [0, 3, 5, 7, 10] as const;

export const note = (semitones: number, octave = 0): number => 220 * 2 ** (semitones / 12 + octave);
/** The n-th step of the pentatonic scale, any number of octaves up. */
export const scaleNote = (n: number, octave = 0): number =>
  note(PENTATONIC[((n % 5) + 5) % 5]!, octave + Math.floor(n / 5));
