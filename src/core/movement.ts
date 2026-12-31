import { comboTier, countDown, finishCombo, landedOn } from './combo';
import { BODY, BOOST, CAMERA, COMBO, CRUMBLE, DEEP, ICE, MOVE, SCROLL, SPRING, STEP_HZ, STEP_S, TOWER, WALL_KICK } from './config';
import { boostReached, boostTicks, Boost, fallMost, hazardStarts, hazardStep, isCounted, isFrozen, pushAt, shiftNow } from './events';
import { isGone, Kind, offsetAt } from './elements';
import { Button } from './input';
import { comboTicks, livesOf, PERK, perkLevel, RESCUE_SPEED, wallsLit } from './perks';
import { DRAGON, GOLEM, is, masters, NIGHT, OWL, PAPER, recalls, talentOf } from './powers';
import type { PlayerState } from './simulation';
import { floorY, platformAt, zoneStart } from './tower';

const ticks = (seconds: number): number => Math.floor(seconds * STEP_HZ + 0.5);
const COYOTE = ticks(MOVE.coyoteS);
const BUFFER = ticks(MOVE.jumpBufferS);
export const WALL_GRACE = ticks(MOVE.wallGraceS);
/** Value of `floor` while in the air. */
export const AIR = -1;

/** A long combo lifts higher, but only a running player: standing still gains nothing. */
export const jumpSpeed = (vx: number, tier = 0): number =>
  MOVE.jumpBase + Math.abs(vx) * (MOVE.jumpPerSpeed + COMBO.jumpBonus[tier]! / MOVE.maxSpeed);

/** A long combo also shortens the run-up. In the air nothing changes, so landings stay as precise as before. */
export const runAcceleration = (tier: number): number => MOVE.acceleration + COMBO.runBonus[tier]!;

/** Can a press of jump right now push the player off the wall? */
export const canKick = (p: PlayerState): boolean =>
  p.floor === AIR && p.wallTicks > 0 && p.kicked === 0 && wallsLit(p.perks, p.comboFloors);

/** `tick`: the step after which the platforms are where they are now looked at. `beside`: how far from the edge the feet still count. */
function supports(p: PlayerState, seed: number, floor: number, tick: number, x = p.x, beside = 0): boolean {
  if (isGone(floor, p.crackFloor, p.crackTicks)) return false;
  const f = platformAt(seed, floor), moved = offsetAt(f, tick) + shiftNow(p, seed, floor, f);
  if (f.kind === Kind.Gap) return false;
  return x + BODY.half + beside > f.left + moved && x - BODY.half - beside < f.right + moved;
}
/** How far beside a platform a falling climber is still caught. */
const reachOf = (p: PlayerState): number => (p.boost === Boost.Magnet ? BOOST.magnetReach : 0);
/** Whoever was caught beside the platform stands on its edge and does not run off it. */
function pulledOn(p: PlayerState, seed: number, floor: number, tick: number): void {
  const f = platformAt(seed, floor), moved = offsetAt(f, tick) + shiftNow(p, seed, floor, f), hold = BODY.half - BOOST.magnetHold;
  const x = Math.max(f.left + moved - hold, Math.min(f.right + moved + hold, p.x));
  if ((p.x - x) * p.vx > 0) p.vx = 0;
  p.x = Math.max(BODY.half, Math.min(TOWER.width - BODY.half, x));
}

/** Is there still a beat of the wings for this flight? */
const hasBeat = (p: PlayerState): boolean => is(p, 'dragon') && p.floor === AIR && p.power < (p.comboFloors >= DRAGON.twiceFrom ? 2 : 1);
export const canBeat = (p: PlayerState): boolean => hasBeat(p) && p.vy < DRAGON.below;
/** Rising too fast for the wings: a press is kept until they can beat. Without that it was lost for up to 0.6 s in a long combo. */
export const keepsPress = (p: PlayerState): boolean =>
  p.buffer > 0 && recalls(p) && (hasBeat(p) && p.vy >= DRAGON.below || p.boost === Boost.Dust && p.floor === AIR && p.vy >= BOOST.dustBelow);
/** A press in the air that nothing can answer: both beats are used, and no landing is near. */
export const wingsSpent = (p: PlayerState, seed: number, tick: number): boolean =>
  is(p, 'dragon') && p.floor === AIR && p.buffer > 0 && !hasBeat(p) && p.boost !== Boost.Dust && !landsSoon(p, seed, tick);

/** Is there a jump from the stardust? Wings and lit walls go first, because they come back. */
const canDust = (p: PlayerState): boolean => p.boost === Boost.Dust && p.floor === AIR && p.vy < BOOST.dustBelow;

/** Will the feet touch a platform while the press is remembered? Then it was meant for the jump after the landing. */
function landsSoon(p: PlayerState, seed: number, tick: number): boolean {
  if (p.vy >= 0) return false;
  let y = p.y, vy = p.vy;
  for (let i = 1; i <= p.buffer; i++) {
    const before = y;
    y += vy * STEP_S;
    vy = Math.max(-fallMost(p), vy - MOVE.gravity * STEP_S);
    for (let f = Math.floor(before / TOWER.floorGap); f >= 0 && floorY(f) >= y; f--) if (supports(p, seed, f, tick + i, p.x + p.vx * i * STEP_S, reachOf(p))) return true;
  }
  return false;
}

/** The clock strikes with every so many jumps of a combo. */
export const strikeEvery = (p: PlayerState): number => (masters(p, 'owl') ? OWL.masterEvery : OWL.every);
/** Will the next jump off a platform be the one with which the clock strikes? A combo that ends sets the hand back to 0. */
export const strikesNext = (p: PlayerState): boolean => {
  const every = strikeEvery(p);
  return is(p, 'owl') && p.comboJumps % every === every - 1;
};

/** Distance the platform under the feet moves in this step. */
function carried(p: PlayerState, seed: number, tick: number): number {
  if (p.floor === AIR) return 0;
  const f = platformAt(seed, p.floor);
  return offsetAt(f, tick + 1) - offsetAt(f, tick);
}

/** Origami spreads his wings: falling with a held jump. */
export const glides = (p: PlayerState): boolean => (p.buttons & Button.Jump) !== 0 && p.vy < 0 && is(p, 'paper');

function groundRate(p: PlayerState, turning: boolean, ice: boolean): number {
  if (turning) return ice ? ICE.turn : MOVE.groundTurn;
  return runAcceleration(comboTier(p.comboFloors)) + (p.boost === Boost.Espresso ? BOOST.espressoRun : 0) + PERK.run[perkLevel(p.perks, 'run')]! + talentOf(p.perks).run;
}
/** In the air the steering is quickest while falling: then there is a platform to hit. */
function airRate(p: PlayerState, turning: boolean): number {
  const falling = p.vy < 0;
  if (turning) { const by = is(p, 'paper') ? PAPER : is(p, 'dragon') ? DRAGON : MOVE; return falling ? by.fallTurn : by.airTurn; }
  if (is(p, 'dragon')) return falling ? DRAGON.fall : DRAGON.air;
  return falling ? MOVE.fallAcceleration : MOVE.airAcceleration;
}

function steer(p: PlayerState, seed: number): void {
  let dir = ((p.buttons & Button.Right) !== 0 ? 1 : 0) - ((p.buttons & Button.Left) !== 0 ? 1 : 0);
  const grounded = p.floor !== AIR;
  const ice = grounded && !is(p, 'golem') && (platformAt(seed, p.floor).kind === Kind.Ice || isFrozen(p, seed, p.floor));
  let brake: number = !grounded ? MOVE.airBrake : ice ? ICE.brake : MOVE.groundBrake;
  if (p.wallTicks > 0) {
    p.wallTicks--;
    // Moving away from the wall while still holding towards it.
    if (dir * p.vx < 0) { dir = 0; brake = 0; }
  }
  if (dir === 0) {
    // "+ 0" turns -0 into 0: JSON drops the sign, and the checksum would notice.
    p.vx = Math.sign(p.vx) * Math.max(0, Math.abs(p.vx) - brake * STEP_S) + 0;
    return;
  }
  const rate = grounded ? groundRate(p, dir * p.vx < 0, ice) : airRate(p, dir * p.vx < 0);
  p.vx = Math.max(-MOVE.maxSpeed, Math.min(MOVE.maxSpeed, p.vx + dir * rate * STEP_S));
}

function moveSideways(p: PlayerState, before: number, carry: number): void {
  p.x += ((before + p.vx) / 2) * STEP_S + carry;
  const min = BODY.half, max = TOWER.width - BODY.half;
  if (p.x > min && p.x < max) return;
  const side = p.x <= min ? -1 : 1;
  p.x = side < 0 ? min : max;
  if (p.vx * side <= 0) return;
  if (Math.abs(p.vx) < MOVE.wallMinSpeed) { p.vx = 0; return; }
  p.vx = -p.vx * (is(p, 'golem') ? GOLEM.wallKeep : is(p, 'dragon') ? DRAGON.wallKeep : MOVE.wallKeep);
  p.wallTicks = WALL_GRACE;
}

function moveUpDown(p: PlayerState, seed: number, tick: number): void {
  if (p.floor !== AIR) {
    if (supports(p, seed, p.floor, tick + 1)) return;
    p.floor = AIR;
    p.coyote = is(p, 'paper') ? PAPER.coyote : COYOTE;
    return;
  }
  const before = p.y;
  // Exact for constant gravity, so jump heights do not depend on the step length.
  p.y += p.vy * STEP_S - (MOVE.gravity * STEP_S * STEP_S) / 2;
  p.vy = Math.max(-fallMost(p), p.vy - MOVE.gravity * STEP_S);
  if ((p.buttons & Button.Jump) !== 0 && is(p, 'paper')) p.vy = Math.max(-PAPER.glide, p.vy);
  if (p.y >= before) return;
  // One-way platforms: only a top edge crossed downwards in this step can catch the feet.
  for (let f = Math.floor(before / TOWER.floorGap); f >= 0 && floorY(f) >= p.y; f--) {
    if (!supports(p, seed, f, tick + 1)) {
      if (!supports(p, seed, f, tick + 1, p.x, reachOf(p))) continue;
      pulledOn(p, seed, f, tick + 1);
    }
    p.y = floorY(f);
    p.vy = 0;
    p.floor = f;
    p.coyote = 0;
    p.kicked = 0;
    if (is(p, 'dragon') || is(p, 'owl') || is(p, 'paper')) p.power = 0;
    // Landing again on a platform that is already breaking does not make it new.
    if (f !== p.crackFloor && platformAt(seed, f).kind === Kind.Crumble && !is(p, 'golem')) { p.crackFloor = f; p.crackTicks = 0; }
    hazardStarts(p, seed, p.topFloor, f);
    p.topFloor = Math.max(p.topFloor, f);
    landedOn(p, f);
    return;
  }
}

/** How fast the camera climbs by itself at this height. */
export function scrollSpeed(floor: number): number {
  const full = SCROLL.start + (SCROLL.gain * floor) / (floor + SCROLL.half) + DEEP.scroll * Math.max(0, floor - DEEP.from);
  const zone = zoneStart(floor), inside = floor - zone;
  if (zone === 0 || inside >= SCROLL.breathFloors) return full;
  return full * (SCROLL.breathShare + ((1 - SCROLL.breathShare) * inside) / SCROLL.breathFloors);
}

function moveCamera(p: PlayerState, tick: number): void {
  const wanted = p.y - (p.floor === AIR ? CAMERA.airborne : CAMERA.rest);
  const gap = Math.max(0, wanted - p.cameraY);
  p.cameraV = Math.max(0, p.cameraV + (gap * CAMERA.stiffness - p.cameraV * CAMERA.damping) * STEP_S);
  if (p.topFloor >= SCROLL.fromFloor || tick >= SCROLL.idleS * STEP_HZ) {
    const target = scrollSpeed(p.topFloor), change = SCROLL.ramp * STEP_S;
    p.scrollV = Math.max(p.scrollV - 2 * change, Math.min(p.scrollV + change, target));
  }
  // Whichever is faster: following the player or climbing by itself.
  p.cameraY += Math.max(p.cameraV, p.scrollV) * STEP_S;
}

function endBoost(p: PlayerState): void { p.boost = p.boostLeft = 0; }

/** Whatever is touched starts at once and takes the place of the one before. */
function takeBoost(p: PlayerState, seed: number, tick: number): void {
  const f = boostReached(p, seed, tick);
  if (f < 0) return;
  // It waits beside whatever else is at work. A second one changes nothing.
  if (platformAt(seed, f).boost === Boost.Undo) { p.undo = 1; p.boostFloor = f; return; }
  p.boost = platformAt(seed, f).boost;
  p.boostLeft = boostTicks(p.boost);
  p.boostFloor = f;
  if (p.boost !== Boost.Chimney) return;
  // Just enough to pass the edge so many floors higher, whether the climber stood there or flew by. A quicker flight goes on.
  const rise = floorY(f + BOOST.chimneyFloors) + BOOST.chimneySpare - p.y;
  p.vy = Math.min(SPRING.most, Math.max(p.vy, Math.sqrt(2 * MOVE.gravity * rise)));
  p.floor = AIR;
  p.coyote = p.buffer = 0;
}

/** One fixed step of one player. */
export function stepPlayer(p: PlayerState, buttons: number, seed: number, tick: number): void {
  if (p.alive === 0) return;
  const pressed = (buttons & Button.Jump) !== 0 && (p.buttons & Button.Jump) === 0;
  p.buttons = buttons;
  if (pressed) p.buffer = BUFFER;

  const before = p.vx;
  if (p.crackFloor !== AIR && ++p.crackTicks >= CRUMBLE.backS * STEP_HZ) { p.crackFloor = AIR; p.crackTicks = 0; }
  if (p.boost !== 0 && !isCounted(p.boost) && --p.boostLeft <= 0) endBoost(p);
  steer(p, seed);
  const wind = pushAt(p, seed);
  if (wind !== 0) p.vx = Math.max(-MOVE.maxSpeed, Math.min(MOVE.maxSpeed, p.vx + wind * STEP_S));
  let carry = carried(p, seed, tick);
  if (p.buffer > 0 && (p.floor !== AIR || p.coyote > 0)) {
    const charged = p.boost === Boost.Charge ? 1 : 0;
    p.vy = jumpSpeed(p.vx, Math.min(COMBO.tiers.length, comboTier(p.comboFloors) + charged + (masters(p, null) ? NIGHT.ahead : 0)));
    if (charged && --p.boostLeft <= 0) endBoost(p);
    if (p.perks > 0) p.vy = Math.min(SPRING.most, p.vy + PERK.jump[perkLevel(p.perks, 'jump')]! + talentOf(p.perks).jump);
    if (is(p, 'owl')) p.vy = Math.max(OWL.jump, p.vy);
    if (is(p, 'dragon')) p.vy = Math.max(DRAGON.jump, p.vy);
    if (strikesNext(p)) { p.vy = Math.max(OWL.strike, p.vy); p.power = 1; }
    // The last floor stood on: also right for a late jump after leaving an edge.
    if (platformAt(seed, p.lastFloor).kind === Kind.Spring) p.vy = Math.min(SPRING.most, p.vy + SPRING.add);
    // Somebody standing on a moving platform keeps moving with it in the air. A runner feels nothing.
    p.vx += carry * STEP_HZ * (1 - Math.abs(p.vx) / MOVE.maxSpeed);
    carry = 0;
    p.floor = AIR;
    p.buffer = 0;
    p.coyote = 0;
  } else if (p.buffer > 0 && canKick(p)) {
    p.vy = Math.max(WALL_KICK.least, p.vy + WALL_KICK.add);
    // The kick gives back the speed lost in the bounce.
    p.vx = Math.sign(p.vx) * Math.min(MOVE.maxSpeed, Math.abs(p.vx) / MOVE.wallKeep);
    p.kicked = 1;
    p.buffer = 0;
  } else if (p.buffer > 0 && canBeat(p) && !landsSoon(p, seed, tick)) {
    p.vy = masters(p, 'dragon') ? DRAGON.masterBeat : DRAGON.beat;
    p.power++;
    p.buffer = 0;
    if (p.comboTicks > 0) p.comboTicks = comboTicks(p.perks);
  } else if (p.buffer > 0 && canDust(p) && !landsSoon(p, seed, tick)) {
    p.vy = BOOST.dustJump;
    p.buffer = 0;
    endBoost(p);
  }
  // The wings of a master catch the wind. A press just before the landing stays the next jump.
  if (glides(p) && p.floor === AIR && p.power === 0 && masters(p, 'paper') && !landsSoon(p, seed, tick)) { p.vy = PAPER.masterLift; p.power = 1; p.buffer = 0; }
  if (p.buffer > 0 && !keepsPress(p)) p.buffer--;
  if (p.coyote > 0) p.coyote--;
  if (p.boost !== Boost.Glow) countDown(p, tick);
  moveSideways(p, before, carry);
  moveUpDown(p, seed, tick);
  hazardStep(p, seed);
  takeBoost(p, seed, tick + 1);
  moveCamera(p, tick);
  if (p.y + BODY.height >= p.cameraY) return;
  if (p.undo > 0 || p.rescues < livesOf(p.perks)) {
    // The rope throws the player up from the lower edge, and the camera takes a breath.
    // The first Second Chance of a climb also saves the combo, with a full bar. Every other fall ends it.
    const keeps = p.undo === 0 && p.rescues === 0;
    if (p.undo > 0) p.undo = 0; else p.rescues++;
    p.y = p.cameraY - BODY.height;
    p.vy = RESCUE_SPEED;
    p.floor = AIR;
    p.kicked = p.scrollV = p.coyote = 0;
    // The way up is a gift, so the landing after it neither adds to the combo nor begins a new one.
    if (!keeps) finishCombo(p); else if (p.comboFloors > 0) p.comboTicks = comboTicks(p.perks);
    p.lastFloor = AIR;
    return;
  }
  p.alive = 0;
  finishCombo(p);
}
