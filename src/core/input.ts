export const Button = { Left: 1, Right: 2, Jump: 4 } as const;

/** One player's input for one simulation step. Its origin is unknown to core. */
export interface InputFrame {
  readonly tick: number;
  readonly playerId: number;
  readonly buttons: number;
}

/** Screen, keyboard, replay or network: anything that can answer "what is held at this tick". */
export interface InputSource {
  sample(tick: number, playerId: number): InputFrame;
}
