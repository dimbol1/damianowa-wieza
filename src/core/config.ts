/** All gameplay tuning lives here. Units: j. (tower units), seconds. */
export const RULES_VERSION = 18;
export const STEP_HZ = 60;
export const STEP_S = 1 / STEP_HZ;
/** Longer gaps pause the game instead of being caught up. */
export const MAX_GAP_MS = 250;

export const TOWER = { width: 11, floorGap: 2.25 } as const;

/** Collision box of a player. The position is the middle of the feet. */
export const BODY = { half: 0.35, height: 1.25 } as const;

/** Speeds in j./s, accelerations in j./s². */
export const MOVE = {
  maxSpeed: 12,
  acceleration: 12,
  /** Speeding up in the air: on the way up, and while falling, when there is a platform to hit. */
  airAcceleration: 15,
  fallAcceleration: 18,
  /** Slowing down with no direction held. In the air momentum is mostly kept. */
  groundBrake: 20,
  airBrake: 3,
  /** Holding the opposite direction. */
  groundTurn: 32,
  airTurn: 36,
  fallTurn: 42,
  gravity: 40,
  maxFall: 36,
  /** Five floors need 99% of the top speed, six are out of reach. */
  jumpBase: 14,
  jumpPerSpeed: 1.35,
  wallKeep: 0.9,
  /** Slower contact with a wall just stops the player. */
  wallMinSpeed: 2,
  /** After a bounce the thumb may still point at the wall for this long without braking. */
  wallGraceS: 0.15,
  coyoteS: 0.08,
  jumpBufferS: 0.13,
} as const;

/** Every screen shows at least this slice, 9:16, and the tower takes 93% of its width. Taller screens show more floors above. */
export const VIEW_WIDTH = TOWER.width / 0.93;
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

/** From some height on the camera also climbs by itself. Speeds in j./s. */
export const SCROLL = {
  fromFloor: 5,
  /** Waiting at the bottom does not last forever either. */
  idleS: 30,
  /** Speed = start + gain * floor / (floor + half): quick to grow at first, never without a limit. */
  start: 1,
  gain: 5.4,
  half: 350,
  /** How fast the camera changes its own speed, j./s². */
  ramp: 0.8,
  /** Entering a zone slows it down to this share, back to normal after so many floors. */
  breathShare: 0.55,
  breathFloors: 12,
} as const;

/** First floor of every zone, from the street to infinity. */
export const ZONES = [0, 50, 120, 200, 300, 450, 650, 900, 1500, 2500] as const;

/** From here on the tower gets harder without a limit, so nobody climbs forever. Below, nothing of it is felt. */
export const DEEP = {
  from: 1500,
  /** Added to the speed of the camera for every floor, j./s. */
  scroll: 0.0012,
  /** After so many floors every platform is one unit narrower, then two, down to the narrowest that is fair. */
  narrowFloors: 2000,
  narrowest: 2,
} as const;

export const COMBO = {
  /** A jump must gain this many floors to start or continue a combo. */
  minFloors: 2,
  timeS: 3,
  /** Shorter combos give nothing. */
  minJumps: 2,
  tiers: [10, 20, 35, 50, 75, 100, 150, 200],
  /** Extra take-off speed at full running speed, below the first threshold and then for each one. */
  jumpBonus: [0, 1, 2.2, 3.4, 4.4, 5.3, 6, 8, 11],
  /** Extra acceleration when running on a platform, j./s²: high platforms are too short for a normal run-up. */
  runBonus: [0, 1, 2, 4, 6, 8, 10, 11, 12],
} as const;

/** A jump off the wall in the air. Once per flight, only while a combo of the first threshold lights the walls. */
export const WALL_KICK = {
  fromTier: 1,
  /** Upward speed is raised by `add`, and to `least` when it was low or falling. */
  least: 20,
  add: 4,
} as const;

/** Special platforms: moving, falling apart, springs, ice. Below this floor the tower has only plain ones. */
export const ELEMENTS_FROM = 120;
/** The middles of two neighbouring platforms are never further apart than this, not even for a moment. */
export const SHIFT_MOST = 6.5;

export const CRUMBLE = {
  /** A platform stands so long after the first landing. It must be a whole number of steps. */
  holdS: 0.75,
  /** Then it is gone, and comes back so long after that landing. */
  backS: 3.25,
} as const;

export const SPRING = {
  /** Added to the take-off speed: from a standstill 3 floors instead of 1. */
  add: 9.5,
  /** No jump is ever faster than a full run in the longest combo, so the picture always has room for it. */
  most: 41.2,
} as const;

/** Boosts lie on platforms and work when touched. One at a time, for everybody. */
export const BOOST = {
  /** Espresso: seconds, and extra acceleration of a run on a platform, j./s². The top speed stays. */
  espressoS: 6,
  espressoRun: 10,
  /** Chimney: warm air lifts so many floors above its own, and a little more, so the feet clear the edge. */
  chimneyFloors: 4,
  chimneySpare: 0.35,
  /** Feather: seconds, and the quickest fall, j./s. */
  featherS: 5,
  featherFall: 9,
  /** Charge: so many jumps as if the combo stood one threshold higher. */
  chargeJumps: 3,
  /** Glow: seconds in which the combo bar stands still. */
  glowS: 4,
  /** Magnet: seconds, how far beside a platform the feet are still caught, and how much of them then stands on it, tower units. */
  magnetS: 6,
  magnetReach: 0.7,
  magnetHold: 0.2,
  /** Stardust: upward speed of one more jump in the air, j./s, only while the climber rises slower than `dustBelow`. */
  dustJump: 20,
  dustBelow: 12,
  /** Supernova: so many jumps count so many times for the combo. */
  novaJumps: 3,
  novaTimes: 2,
  /** Ctrl+Z lies only in every so many-th wave of the glitch, or nobody would ever fall there. Between them come boosts of earlier zones. */
  undoWaves: 4,
  /** Half of the width in which it is touched, and its height above the platform, tower units. */
  half: 0.5,
  height: 1.2,
} as const;

/** Hazards start when somebody first lands on their floor or above it. None of them ends a run by itself. */
export const HAZARD = {
  /** No hazard on the first floors of a zone. */
  quietFloors: 6,
  /** Gust: warning, wind, and its push in the air, j./s². */
  gustWarnS: 1.2,
  gustS: 2,
  gustPush: 8,
  /** Bolt: warning, how long the platform is dangerous, and the share of the combo bar that stays. */
  boltWarnS: 1.2,
  boltS: 0.25,
  boltKeeps: 0.5,
  /** Frost: standing so long on a marked platform turns it into ice, until somebody lands elsewhere. */
  frostS: 0.6,
  /** Meteor: warning, flight from wall to wall, its size, and where its line starts and ends, floors above its own. */
  meteorWarnS: 1.4,
  meteorS: 0.7,
  meteorHalf: 0.6,
  meteorFrom: 5.5,
  meteorTo: 2.5,
  /** Black hole: warning, pull, its push in the air, j./s², how far it is from the middle (always 2 from a wall), how many floors above its own, and how far up and down it reaches. */
  holeWarnS: 1.2,
  holeS: 2.5,
  holePull: 9,
  holeOff: TOWER.width / 2 - 2,
  holeUp: 4,
  holeReach: 7,
  /** Bug: warning, then the platform is elsewhere. The shortest and the longest jump, and how far it may then be from its neighbours, tower units. */
  bugWarnS: 1.2,
  bugLeast: 2,
  bugMost: 4,
  bugReach: 5.5,
  /** Eclipse: only the edges of the platforms are seen. It changes nothing else. */
  eclipseS: 3,
  /** Floors from one to the next: at least, and up to so many more. */
  gustEvery: 11,
  gustMore: 6,
  boltEvery: 8,
  boltMore: 6,
  frostEvery: 6,
  frostMore: 4,
  meteorEvery: 10,
  meteorMore: 5,
  holeEvery: 11,
  holeMore: 6,
  bugEvery: 10,
  bugMore: 5,
  eclipseEvery: 16,
  eclipseMore: 6,
  /** Share of the groups of three platforms on the roofs that miss their middle one. */
  gapShare: 0.35,
  /** The same for the pairs of the nebula: how many of them have a missing floor behind them. */
  pairGapShare: 0.2,
  /** The platform before a missing one is at least so wide. */
  gapBefore: 5,
} as const;

/** Ice takes away stopping and turning, not the run-up. */
export const ICE = { brake: 3, turn: 11 } as const;

export const POINTS_PER_FLOOR = 10;
