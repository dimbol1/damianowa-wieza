import { comboTier, countDown, finishCombo, landedOn } from './combo';
import { BODY, CAMERA, COMBO, CRUMBLE, ICE, MOVE, SCROLL, SPRING, STEP_HZ, STEP_S, TOWER, WALL_KICK } from './config';
import { isGone, Kind, offsetAt } from './elements';
import { Button } from './input';
import { PERK, perkLevel, RESCUE_SPEED, wallsLit } from './perks';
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

/** `tick`: the step after which the platforms are where they are now looked at. */
function supports(p: PlayerState, seed: number, floor: number, tick: number): boolean {
  if (isGone(floor, p.crackFloor, p.crackTicks)) return false;
  const f = platformAt(seed, floor), moved = offsetAt(f, tick);
  return p.x + BODY.half > f.left + moved && p.x - BODY.half < f.right + moved;
}

/** Distance the platform under the feet moves in this step. */
function carried(p: PlayerState, seed: number, tick: number): number {
  if (p.floor === AIR) return 0;
  const f = platformAt(seed, p.floor);
  return offsetAt(f, tick + 1) - offsetAt(f, tick);
}

function steer(p: PlayerState, seed: number): void {
  let dir = ((p.buttons & Button.Right) !== 0 ? 1 : 0) - ((p.buttons & Button.Left) !== 0 ? 1 : 0);
  const grounded = p.floor !== AIR;
  const ice = grounded && platformAt(seed, p.floor).kind === Kind.Ice;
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
  const turning = dir * p.vx < 0;
  const rate = turning ? (!grounded ? MOVE.airTurn : ice ? ICE.turn : MOVE.groundTurn) : grounded ? runAcceleration(comboTier(p.comboFloors)) + PERK.run[perkLevel(p.perks, 'run')]! : MOVE.acceleration;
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
  p.vx = -p.vx * MOVE.wallKeep;
  p.wallTicks = WALL_GRACE;
}

function moveUpDown(p: PlayerState, seed: number, tick: number): void {
  if (p.floor !== AIR) {
    if (supports(p, seed, p.floor, tick + 1)) return;
    p.floor = AIR;
    p.coyote = COYOTE;
    return;
  }
  const before = p.y;
  // Exact for constant gravity, so jump heights do not depend on the step length.
  p.y += p.vy * STEP_S - (MOVE.gravity * STEP_S * STEP_S) / 2;
  p.vy = Math.max(-MOVE.maxFall, p.vy - MOVE.gravity * STEP_S);
  if (p.y >= before) return;
  // One-way platforms: only a top edge crossed downwards in this step can catch the feet.
  for (let f = Math.floor(before / TOWER.floorGap); f >= 0 && floorY(f) >= p.y; f--) {
    if (!supports(p, seed, f, tick + 1)) continue;
    p.y = floorY(f);
    p.vy = 0;
    p.floor = f;
    p.coyote = 0;
    p.kicked = 0;
    // Landing again on a platform that is already breaking does not make it new.
    if (f !== p.crackFloor && platformAt(seed, f).kind === Kind.Crumble) { p.crackFloor = f; p.crackTicks = 0; }
    if (f > p.topFloor) p.topFloor = f;
    landedOn(p, f);
    return;
  }
}

/** How fast the camera climbs by itself at this height. */
export function scrollSpeed(floor: number): number {
  const full = SCROLL.start + (SCROLL.gain * floor) / (floor + SCROLL.half);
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

/** One fixed step of one player. */
export function stepPlayer(p: PlayerState, buttons: number, seed: number, tick: number): void {
  if (p.alive === 0) return;
  const pressed = (buttons & Button.Jump) !== 0 && (p.buttons & Button.Jump) === 0;
  p.buttons = buttons;
  if (pressed) p.buffer = BUFFER;

  const before = p.vx;
  if (p.crackFloor !== AIR && ++p.crackTicks >= CRUMBLE.backS * STEP_HZ) { p.crackFloor = AIR; p.crackTicks = 0; }
  steer(p, seed);
  let carry = carried(p, seed, tick);
  if (p.buffer > 0 && (p.floor !== AIR || p.coyote > 0)) {
    p.vy = jumpSpeed(p.vx, comboTier(p.comboFloors));
    if (p.perks > 0) p.vy = Math.min(SPRING.most, p.vy + PERK.jump[perkLevel(p.perks, 'jump')]!);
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
  }
  if (p.buffer > 0) p.buffer--;
  if (p.coyote > 0) p.coyote--;
  countDown(p);
  moveSideways(p, before, carry);
  moveUpDown(p, seed, tick);
  moveCamera(p, tick);
  if (p.y + BODY.height >= p.cameraY) return;
  if (p.rescues < PERK.rescue[perkLevel(p.perks, 'rescue')]!) {
    // The rope throws the player up from the lower edge, and the camera takes a breath.
    p.rescues++;
    p.y = p.cameraY - BODY.height;
    p.vy = RESCUE_SPEED;
    p.floor = AIR;
    p.kicked = p.scrollV = 0;
    return;
  }
  p.alive = 0;
  finishCombo(p);
}
