import Phaser from 'phaser';
import { BODY, COMBO, MOVE } from '../../core/config';
import { AIR, glides, strikeEvery } from '../../core/movement';
import { is } from '../../core/powers';
import type { PlayerState } from '../../core/simulation';
import { platformAt } from '../../core/tower';
import type { Dress } from '../art/baseArt';
import { BONES, bodyOrigins, limbOrigin, limbRadius, rimOrigin, type Limb } from '../art/heroArt';
import { heroOfLook } from '../../meta/looks';
import { showOf } from '../art/shows';
import { copyPose, CROUCH, BITTEN, FALL, flailPose, hipHeight, J, JOINTS, PUSH, RELEASE, RISE, runPose, STAND, teeterPose, TOSS_BACK, TOSS_FRONT, type Pose } from './poses';
import type { Body } from './showModel';
import { SkinShow } from './SkinShow';
import { Spark } from './Spark';
import { Spin } from './Spin';
import { Trail } from './Trail';

/** The picture turns around the middle of the body, not around the feet. */
const MIDDLE = BODY.height / 2;
/** Running faster than this ends a flight with a roll on the ground. */
const ROLL_SPEED = 7;
/** Slower take-offs show a pirouette instead of a flip. */
const FLIP_SPEED = 2.5;
/** Falling faster than this below the highest floor looks like a fall and not like a landing. */
const FLAIL_SPEED = 19;
const CROUCH_STEPS = 9;
const PUSH_STEPS = 9;
const RELEASE_STEPS = 12;
/** Radians of the running step per tower unit. */
const CADENCE = 2.35;
/** Threshold of a combo from which somebody with wings makes a flip. */
const WINGED_FLIP = 6;
/** Half of the height of a curled body. */
const BALL = 0.46;
const HEAD_SCALE = 0.87;
/** The narrowest the climber gets in a twist. */
const CARD = 0.34;

type Image = Phaser.GameObjects.Image;

/** The night climber: a small skeleton posed by what the player state says. Visual only. */
export class Hero {
  private readonly root: Phaser.GameObjects.Container;
  private readonly parts = {} as Record<'torso' | 'head' | `${Limb}${'' | '-back'}`, Image>;
  /** The neon line of every part, behind all of them. */
  private readonly rims: Image[] = [];
  private readonly lined: Image[];
  private readonly show: SkinShow;
  private readonly body: Body = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, angle: 0, ground: 1, energy: 0 };
  private readonly trail: Trail;
  private readonly spark: Spark;
  private readonly winged: boolean;
  private readonly spin = new Spin();
  /** Angles shown now and wanted. */
  private readonly now: number[] = [...STAND];
  private readonly want: number[] = [...STAND];
  /** Vertical stretch around 1 and its speed: a small spring. */
  private stretch = 1;
  private stretchV = 0;
  private facing = 1;
  private face = 1;
  private phase = 0;
  private crouch = 0;
  private push = 0;
  private release = 0;
  /** 0-1: the point of the hood stands on end. */
  private shock = 0;
  /** 1 on the ground, 0 in the air: how firmly the feet hold the floor. */
  private ground = 1;
  private age = 0;
  private oldAngle = 0;
  /** Neck, front hand in the space of the body, tower units, y down. */
  private readonly neck = { x: 0, y: 0 };
  private readonly hand = { x: 0, y: 0 };
  private readonly backHand = { x: 0, y: 0 };
  private readonly point = { x: 0, y: 0 };
  private readonly otherPoint = { x: 0, y: 0 };
  private x = 0;
  private y = 0;
  /** The spark has just been let go. */
  onRelease: () => void = () => undefined;

  constructor(scene: Phaser.Scene, private readonly unit: number, private readonly calm: boolean, { skin, trail }: Dress, particles: number, atlas = '') {
    this.winged = !!showOf(skin)?.wings?.frame;
    this.show = new SkinShow(scene, unit, calm, particles, skin, atlas);
    this.trail = new Trail(scene, unit, calm, trail, atlas);
    this.trail.buildScarf(scene);
    const part = (name: string, ox: number, oy: number): Image => scene.add.image(0, 0, `${atlas}base`, name).setOrigin(ox, oy);
    const origins = bodyOrigins(skin);
    const limb = (name: Limb, back: boolean): void => {
      const r = limbRadius(name, skin), key = `${name}${back ? '-back' : ''}` as const;
      this.parts[key] = part(key, 0.5, limbOrigin(r, BONES[name]));
    };
    for (const back of [true, false]) for (const name of ['thigh', 'shin', 'arm', 'forearm'] as const) limb(name, back);
    this.parts.torso = part('torso', ...origins.torso);
    this.parts.head = part('head', ...origins.head);
    // Drawn a little too big for an adult, so the visor stays sharp.
    this.parts.head.setScale(HEAD_SCALE);
    const p = this.parts;
    const order = [p['arm-back'], p['forearm-back'], p['shin-back'], p['thigh-back'], p.shin, p.thigh, p.torso, p.head, p.arm, p.forearm];
    if (showOf(skin)) for (const o of order) this.rims.push(part(`${o.frame.name}-rim`, rimOrigin(o.originX, o.width, unit), rimOrigin(o.originY, o.height, unit)).setScale(o.scaleX));
    this.lined = order;
    this.root = scene.add.container(0, 0, [...this.rims, ...order]);
    this.show.buildFront(scene);
    this.spark = new Spark(scene, atlas, calm, heroOfLook(skin) === 'dragon');
  }

  /** `fresh`: a new climb, so there is time to play with a spark until the first move. */
  reset(p: PlayerState, fresh: boolean): void {
    this.spin.reset();
    this.stretch = 1;
    this.stretchV = this.crouch = this.push = this.release = this.shock = 0;
    this.facing = this.face = 1;
    this.ground = p.floor === AIR ? 0 : 1;
    this.x = p.x;
    this.y = p.y;
    this.spark.reset(fresh);
    copyPose(this.now, fresh ? TOSS_FRONT : STAND);
    this.trail.reset(p.x, p.y + 1.2);
    this.show.reset(this.bodyOf(p, 0));
  }
  private bodyOf(p: PlayerState, tier: number): Body {
    const { body } = this;
    body.x = p.x; body.y = p.y; body.vx = p.vx; body.vy = p.vy;
    body.facing = this.facing; body.angle = this.spin.angle; body.ground = this.ground;
    // What only characters do.
    body.gliding = glides(p);
    // During the strike itself the hand stays at the top.
    body.strike = !is(p, 'owl') ? 0 : p.power ? 1 : (p.comboJumps % strikeEvery(p)) / strikeEvery(p);
    body.energy += (tier / COMBO.tiers.length - body.energy) * 0.08;
    return body;
  }
  /** The higher the jump, the more flips. They end just after the top, where a landing is likely. */
  jumped(p: PlayerState, tier: number): void {
    this.stretchV = 5;
    this.crouch = 0;
    this.show.jumped(this.body);
    if (this.calm) return;
    const speed = Math.abs(p.vx), seconds = (p.vy / MOVE.gravity) * 1.18;
    // Whoever has wings flies. A flip is left for long combos.
    if (this.winged && tier < WINGED_FLIP) { this.spin.settle(); return; }
    if (speed < FLIP_SPEED) { this.spin.pirouette(seconds); return; }
    const flips = this.winged ? 1 : (speed > 10 ? 2 : 1) + (tier >= 7 ? 3 : tier >= 5 ? 2 : tier >= 2 ? 1 : 0);
    this.spin.flip(Math.sign(p.vx) * flips, seconds, speed > 6 ? 1 + tier : 0);
  }
  /** A backflip away from the wall. */
  kicked(p: PlayerState): void {
    this.stretchV = 6;
    this.push = PUSH_STEPS;
    this.show.jumped(this.body);
    if (!this.calm && !this.winged) this.spin.flip(-Math.sign(p.vx) * 2, (p.vy / MOVE.gravity) * 1.2, 3);
  }
  /** Wings instead of legs: he stays upright and rises. */
  beat(): void { this.stretchV = 4; this.show.jumped(this.body); }
  /** The press is noted, the wings beat in a moment. */
  ready(): void { this.stretchV = 2.5; }
  /** The clock strikes and throws him up: one long flight with all the light of the face. */
  struck(p: PlayerState, tier: number): void { this.jumped(p, tier); this.stretchV = 7; this.show.strike(); }
  landed(fall: number, p: PlayerState): void {
    this.stretchV = -Math.min(6, 1.5 + fall * 0.17);
    this.crouch = CROUCH_STEPS;
    this.body.x = p.x; this.body.y = p.y;
    this.show.landed(this.body);
    if (this.calm) return;
    if (Math.abs(p.vx) > ROLL_SPEED && !this.winged) { this.crouch = 0; this.spin.rollOver(Math.sign(p.vx), 0.36); }
    else this.spin.settle();
  }
  /** On the start screen: he plays with his spark until the next `buttons`. */
  rest(): void { this.spark.reset(true); }
  fade(alpha: number): void { this.root.setAlpha(alpha); this.spark.reset(false); }
  bounced(): void { this.stretchV = 3.5; this.push = PUSH_STEPS; }

  /** Once per simulation step, and also while the count-down runs. */
  step(p: PlayerState, seed: number, tier: number): void {
    this.age++;
    this.oldAngle = this.spin.angle;
    this.spin.step();
    this.stretchV += ((1 - this.stretch) * 320 - this.stretchV * 20) / 60;
    this.stretch = Math.max(0.7, Math.min(1.3, this.stretch + this.stretchV / 60));
    if (p.buttons && this.spark.playing) {
      this.place();
      this.toWorld(this.hand);
      if (this.spark.release(this.point)) this.onRelease();
      this.release = RELEASE_STEPS;
    }
    this.shock += ((this.spark.biting ? 1 : 0) - this.shock) * 0.3;
    if (p.vx > 0.3) this.facing = 1;
    else if (p.vx < -0.3) this.facing = -1;
    this.face += (this.facing - this.face) * 0.35;
    this.ground += ((p.floor === AIR ? 0 : 1) - this.ground) * (p.floor === AIR ? 0.3 : 0.6);
    this.x = p.x;
    this.y = p.y;

    const ease = this.choose(p, seed);
    for (let i = 0; i < JOINTS; i++) {
      const bent = this.want[i]! + (this.spin.shape[i]! - this.want[i]!) * this.spin.tuck;
      this.now[i]! += (bent - this.now[i]!) * Math.max(ease, this.spin.tuck * 0.5);
    }
    this.crouch = Math.max(0, this.crouch - 1);
    this.push = Math.max(0, this.push - 1);
    this.release = Math.max(0, this.release - 1);

    this.place();
    this.toWorld(this.neck);
    const { x, y } = this.point;
    // A run gives a straight line of light, only a flip in the air draws loops.
    const steady = this.ground, tx = x + (p.x - this.facing * 0.1 - x) * steady, ty = y + (p.y + 1.15 - y) * steady;
    this.trail.step(x, y, tx, ty, 2 * p.x - tx, 2 * (p.y + MIDDLE) - ty, this.facing, tier, this.age);
    this.show.step(this.bodyOf(p, tier));
    this.spark.step();
  }

  /** Picks the pose. Returns how quickly the body takes it. */
  private choose(p: PlayerState, seed: number): number {
    const { want } = this, speed = Math.abs(p.vx) / MOVE.maxSpeed, set = (pose: Pose, ease: number): number => { copyPose(want, pose); return ease; };
    if (this.calm && p.floor !== AIR && speed < 0.03) return set(this.spark.playing ? TOSS_FRONT : STAND, 0.2);
    if (p.floor === AIR) {
      if (this.push > 0) return set(PUSH, 0.5);
      if (p.vy < -FLAIL_SPEED && !this.spin.active) { flailPose(want, this.calm ? 0 : this.age); return 0.3; }
      return p.vy > 3 ? set(RISE, 0.35) : set(FALL, 0.16);
    }
    if (speed > 0.04) {
      this.phase += (Math.abs(p.vx) * CADENCE) / 60;
      runPose(want, this.phase, speed);
      return 0.55;
    }
    if (this.crouch > 0) return set(CROUCH, 0.5);
    if (this.release > 0) return set(RELEASE, 0.5);
    if (this.spark.biting) return set(BITTEN, 0.45);
    if (this.spark.playing) return set(this.spark.hand ? TOSS_FRONT : TOSS_BACK, 0.2);
    const { left, right } = platformAt(seed, p.floor);
    if (p.x < left + 0.12 || p.x > right - 0.12) {
      // Facing the drop.
      this.facing = p.x > (left + right) / 2 ? 1 : -1;
      teeterPose(want, this.age);
      return 0.35;
    }
    copyPose(want, STAND);
    want[J.Torso]! += Math.sin(this.age * 0.05) * 0.03;
    want[J.ArmF]! += Math.sin(this.age * 0.05) * 0.06;
    return 0.25;
  }

  /** Puts every part in its place around the middle of the body. */
  private place(): void {
    const a = this.now, u = this.unit, { parts, spin } = this;
    // On the ground the lower foot decides where the hip is. In the air the hip stays near the middle.
    const inAir = 0.02 + 0.1 * spin.tuck, onGround = spin.roll ? MIDDLE - BALL + 0.1 : MIDDLE - hipHeight(a);
    const hipY = inAir + (onGround - inAir) * this.ground, hipX = -0.04 - 0.1 * spin.tuck;
    const limb = (upper: Image, lower: Image, x: number, y: number, first: number, second: number, long: number): void => {
      upper.setPosition(x * u, y * u).setRotation(-first);
      lower.setPosition((x + long * Math.sin(first)) * u, (y + long * Math.cos(first)) * u).setRotation(-second);
    };
    limb(parts.thigh, parts.shin, hipX + 0.03, hipY, a[J.LegF]!, a[J.LegF]! - a[J.KneeF]!, BONES.thigh);
    limb(parts['thigh-back'], parts['shin-back'], hipX - 0.03, hipY, a[J.LegB]!, a[J.LegB]! - a[J.KneeB]!, BONES.thigh);
    const lean = a[J.Torso]!, sin = Math.sin(lean), cos = Math.cos(lean);
    parts.torso.setPosition(hipX * u, hipY * u).setRotation(lean);
    const nx = hipX + (BONES.torso + BONES.neck) * sin, ny = hipY - (BONES.torso + BONES.neck) * cos;
    parts.head.setPosition(nx * u, ny * u).setRotation(lean + a[J.Head]!);
    const sx = hipX + BONES.torso * 0.84 * sin, sy = hipY - BONES.torso * 0.84 * cos;
    // Arms hang from the shoulders, so they follow the lean of the body.
    const f = a[J.ArmF]! - lean * 0.5, b = a[J.ArmB]! - lean * 0.5, fore = f + a[J.ElbowF]!;
    limb(parts.arm, parts.forearm, sx, sy, f, fore, BONES.arm);
    limb(parts['arm-back'], parts['forearm-back'], sx + 0.02, sy, b, b + a[J.ElbowB]!, BONES.arm);
    this.neck.x = nx - 0.08; this.neck.y = ny + 0.02;
    this.hand.x = sx + BONES.arm * Math.sin(f) + BONES.forearm * Math.sin(fore);
    this.hand.y = sy + BONES.arm * Math.cos(f) + BONES.forearm * Math.cos(fore);
    const rear = b + a[J.ElbowB]!;
    this.backHand.x = sx + 0.02 + BONES.arm * Math.sin(b) + BONES.forearm * Math.sin(rear);
    this.backHand.y = sy + BONES.arm * Math.cos(b) + BONES.forearm * Math.cos(rear);
    parts.head.setScale(HEAD_SCALE * (1 - 0.08 * this.shock), HEAD_SCALE * (1 + 0.36 * this.shock));
  }
  /** From the space of the body to the tower. The result is in `point`. */
  private toWorld(v: { x: number; y: number }): void {
    const { angle } = this.spin, x = v.x * this.facing, sin = Math.sin(angle), cos = Math.cos(angle);
    this.point.x = this.x + x * cos - v.y * sin;
    this.point.y = this.y + MIDDLE - (x * sin + v.y * cos);
  }

  /** x, y: interpolated feet in tower units; toX, toY convert to the screen. */
  draw(p: PlayerState, tier: number, x: number, y: number, k: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { spin, unit: u } = this;
    const sy = this.calm ? 1 : this.stretch, turned = Math.cos(spin.twist);
    // Never thinner than a card, so the climber does not vanish in the middle of a turn.
    const flat = this.face * turned, sx = (Math.abs(flat) < CARD ? CARD * (Math.sign(flat) || 1) : flat) / Math.sqrt(sy);
    const jump = spin.angle - this.oldAngle, angle = Math.abs(jump) > 2 ? spin.angle : this.oldAngle + jump * k;
    const lift = this.spark.lift;
    this.root.setPosition(toX(x), toY(y + MIDDLE * sy + lift)).setScale(sx, sy).setRotation(angle);
    const speed = Math.min(1, (Math.abs(p.vx) + Math.abs(p.vy) * 0.5) / MOVE.maxSpeed);
    for (let i = 0; i < this.rims.length; i++) { const o = this.lined[i]!; this.rims[i]!.setPosition(o.x, o.y).setRotation(o.rotation).setScale(o.scaleX, o.scaleY); }
    const line = this.show.rim;
    if (line !== null) for (const rim of this.rims) rim.setTint(line);
    this.show.draw(x - this.x, y - this.y + lift, toX, toY);
    this.trail.draw(tier, speed, x - this.x, y - this.y + lift, toX, toY);
    for (const [hand, at] of [[this.hand, this.point], [this.backHand, this.otherPoint]] as const) {
      at.x = toX(x + (hand.x + 0.1) * this.facing);
      at.y = toY(y + MIDDLE - hand.y + 0.14 + lift);
    }
    this.spark.draw(this.point, this.otherPoint, u, toX, toY);
  }
}
