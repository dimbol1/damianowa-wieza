import type { Mix } from '../scenery/zones';

/** The music as data: a key, a tempo and four chords for every song. Everything else is composed by `loops.ts`. */
export type Voice = keyof Mix;
export type Song = 'street' | 'roofs';
export const VOICES: readonly Voice[] = ['pad', 'beat', 'bass', 'arp', 'lead'];

export const BPM = 118;
export const BARS = 8;
export const BAR_S = (60 / BPM) * 4;
export const LOOP_S = BAR_S * BARS;

/** Semitones above A. Both songs share the scale of A minor, so they can fade into each other. */
interface Harmony { root: number; notes: readonly number[] }
const Am: Harmony = { root: 0, notes: [0, 3, 7, 10] };
const F: Harmony = { root: -4, notes: [-4, 0, 3, 7] };
const C: Harmony = { root: 3, notes: [-2, 3, 7, 10] };
const G: Harmony = { root: -2, notes: [-2, 2, 5, 10] };
const Dm: Harmony = { root: 5, notes: [-4, 0, 5, 8] };
const Em: Harmony = { root: -5, notes: [-5, -2, 2, 7] };

/** One chord for every bar. */
export const HARMONY: Readonly<Record<Song, readonly Harmony[]>> = {
  street: [Am, Am, F, F, Dm, Dm, Em, Em],
  roofs: [F, F, G, Am, F, C, G, Em],
};

/** [step in sixteenths of a two-bar phrase, step of the scale, length in sixteenths] */
export const MELODY: Readonly<Record<Song, readonly (readonly [number, number, number])[]>> = {
  street: [[0, 4, 3], [3, 3, 3], [6, 2, 4], [12, 0, 4], [16, 2, 3], [19, 3, 3], [22, 4, 6]],
  roofs: [[0, 7, 4], [4, 6, 2], [6, 7, 4], [12, 4, 4], [16, 5, 3], [19, 6, 3], [22, 4, 8]],
};
/** A minor pentatonic: any of these notes fits any chord above. */
export const PENTATONIC = [0, 3, 5, 7, 10] as const;

export const note = (semitones: number, octave = 0): number => 220 * 2 ** (semitones / 12 + octave);
/** The n-th step of the pentatonic scale, any number of octaves up. */
export const scaleNote = (n: number, octave = 0): number =>
  note(PENTATONIC[((n % 5) + 5) % 5]!, octave + Math.floor(n / 5));
