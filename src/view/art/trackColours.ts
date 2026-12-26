/** Colours of the climbing track in every zone, in the order of ZONES. No cold blue: it belongs to the gates. */
export interface TrackColours {
  /** Main and second tube. */
  readonly a: string;
  readonly b: string;
  /** Solid parts, from the top to the bottom. */
  readonly light: string;
  readonly deep: string;
  /** How bits of light behave after a landing: pull down (negative: they rise), speed, softness. */
  readonly gravity: number;
  readonly speed: number;
  readonly soft: boolean;
}

export const TRACKS: readonly TrackColours[] = [
  { a: '#ff4f6e', b: '#ffb84d', light: '#6d2440', deep: '#240c26', gravity: 22, speed: 5, soft: false },
  { a: '#a86bff', b: '#ff62b8', light: '#4a2a86', deep: '#1b0d3e', gravity: 16, speed: 4.5, soft: false },
  { a: '#cf95ff', b: '#ff9fce', light: '#7a5bb0', deep: '#35235f', gravity: -1, speed: 1.8, soft: true },
  { a: '#ffc02e', b: '#ff6a3d', light: '#40344f', deep: '#120c1e', gravity: 30, speed: 9, soft: false },
  { a: '#7dff6e', b: '#ff6bd6', light: '#2f6a50', deep: '#122c34', gravity: -5, speed: 2.6, soft: false },
  { a: '#ff8a3c', b: '#ffd98a', light: '#8a7690', deep: '#352a45', gravity: 0, speed: 3, soft: false },
  { a: '#ff5fd8', b: '#ffb05e', light: '#6a2590', deep: '#22093f', gravity: -2, speed: 3.4, soft: true },
  { a: '#ffe28a', b: '#ff7af2', light: '#7a4a9a', deep: '#1c0a30', gravity: -9, speed: 7, soft: false },
  // Glitch and infinity: colours for now, until they get a look of their own.
  { a: '#c6ff3d', b: '#ff3df0', light: '#4a5a2a', deep: '#1a1030', gravity: 12, speed: 6, soft: false },
  { a: '#fff3c4', b: '#c9a2ff', light: '#8a7ab8', deep: '#1a1236', gravity: -6, speed: 6, soft: false },
];
