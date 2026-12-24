/** All gameplay tuning lives here. Units: j. (tower units), seconds. */
export const RULES_VERSION = 2;
export const STEP_HZ = 60;
export const STEP_S = 1 / STEP_HZ;
/** Longer gaps pause the game instead of being caught up. */
export const MAX_GAP_MS = 250;

export const TOWER = { width: 10, floorGap: 2 } as const;

/** Collision box of a player. The position is the middle of the feet. */
export const BODY = { half: 0.35, height: 1.25 } as const;

/** Speeds in j./s, accelerations in j./s². */
export const MOVE = {
  maxSpeed: 12,
  acceleration: 12,
  /** Slowing down with no direction held. In the air momentum is mostly kept. */
  groundBrake: 20,
  airBrake: 3,
  /** Holding the opposite direction. */
  groundTurn: 32,
  airTurn: 24,
  gravity: 40,
  maxFall: 36,
  /** Five floors need 88% of the top speed, six are out of reach. */
  jumpBase: 14,
  jumpPerSpeed: 1.35,
  wallKeep: 0.9,
  /** Slower contact with a wall just stops the player. */
  wallMinSpeed: 2,
  /** After a bounce the thumb may still point at the wall for this long without braking. */
  wallGraceS: 0.15,
  coyoteS: 0.08,
  jumpBufferS: 0.1,
} as const;

/** The visible slice is 9:16 and the tower takes 85% of its width. */
export const VIEW_WIDTH = TOWER.width / 0.85;
export const VIEW_HEIGHT = (VIEW_WIDTH * 16) / 9;

/** The camera only climbs. Its lower edge is also the line of no return, so it belongs to the rules. */
export const CAMERA = {
  /** Feet height above the lower edge when standing: above the thumbs. */
  rest: 6.5,
  /** In the air the feet may rise this far above the lower edge before the camera follows. */
  airborne: 13,
  /** Critically damped spring: damping = 2 * sqrt(stiffness). */
  stiffness: 49,
  damping: 14,
} as const;
