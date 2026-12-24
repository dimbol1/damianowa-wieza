/** All gameplay tuning lives here. Units: j. (tower units), seconds. */
export const RULES_VERSION = 1;
export const STEP_HZ = 60;
export const STEP_S = 1 / STEP_HZ;
/** Longer gaps pause the game instead of being caught up. */
export const MAX_GAP_MS = 250;

export const TOWER = { width: 10, floorGap: 2 } as const;

export const MOVE = {
  maxSpeed: 12,
  acceleration: 12,
  gravity: 40,
  jumpBase: 14,
  jumpPerSpeed: 1.2,
  wallKeep: 0.9,
  coyoteS: 0.08,
  jumpBufferS: 0.1,
} as const;
