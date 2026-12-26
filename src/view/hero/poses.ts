import { BONES } from '../art/heroArt';

/**
 * Joint angles in radians. Limbs: 0 hangs straight down, positive points forward. Elbows bend forward, knees backward.
 * F is the limb closer to the player, B the one behind the body.
 */
export const enum J { Torso, Head, ArmF, ElbowF, ArmB, ElbowB, LegF, KneeF, LegB, KneeB }
export const JOINTS = 10;
export type Pose = readonly number[];

/** Height of the hip and of the sole below the ankle, tower units. */
const SOLE = 0.09;

export const STAND: Pose = [0.02, 0, -0.12, 0.25, 0.14, 0.25, 0.1, 0.06, -0.12, 0.05];
/** Playing with the spark: each hand throws in turn. */
export const TOSS_FRONT: Pose = [-0.03, 0.1, 0.42, 1.75, 0.12, 1.45, 0.16, 0.04, -0.12, 0.06];
export const TOSS_BACK: Pose = [0.02, 0.1, 0.24, 1.35, 0.3, 1.85, 0.16, 0.04, -0.12, 0.06];
/** The spark has bitten: arms and legs fly apart. */
export const BITTEN: Pose = [-0.14, -0.3, 1.9, 0.35, -1.7, 0.4, 0.75, 0.5, -0.65, 0.5];
export const RELEASE: Pose = [0.12, 0.05, 1.5, 0.15, -0.4, 0.4, 0.3, 0.2, -0.3, 0.2];
/** Straight up like a spring, one fist first. */
export const RISE: Pose = [0.1, -0.15, 2.75, 0.2, -0.7, 0.5, 1.25, 1.6, -0.25, 0.35];
export const FALL: Pose = [0.12, 0.2, 2.1, 0.5, -1.9, 0.5, 0.75, 0.9, -0.35, 0.8];
export const TUCK: Pose = [0.75, 0.45, 1.15, 1.0, 0.95, 1.1, 2.15, 2.35, 2.0, 2.3];
/** An open flip: a star with long legs. */
export const STAR: Pose = [-0.12, -0.2, 2.2, 0.1, -2.2, 0.1, 0.85, 0.1, -0.85, 0.1];
/** A folded flip: hands reach for straight legs. */
export const PIKE: Pose = [0.95, 0.35, 1.5, 0.1, 1.35, 0.1, 1.75, 0.12, 1.6, 0.12];
export const CROUCH: Pose = [0.55, -0.25, -0.7, 0.6, -0.9, 0.7, 1.2, 1.75, 0.75, 1.65];
/** Off the wall: both feet push. */
export const PUSH: Pose = [-0.35, -0.3, 2.4, 0.3, 1.9, 0.3, -0.6, 0.2, -0.9, 0.3];

const { sin, cos, max, min } = Math;

/** `phase`: radians, two steps in a full turn. `speed` 0-1. */
export function runPose(out: number[], phase: number, speed: number): void {
  const reach = 0.45 + 0.6 * speed, s = sin(phase), c = cos(phase);
  out[J.Torso] = 0.1 + 0.3 * speed;
  out[J.Head] = -0.08 - 0.16 * speed;
  out[J.LegF] = 0.12 + reach * s;
  out[J.KneeF] = 0.18 + (0.7 + 0.9 * speed) * max(0, c);
  out[J.LegB] = 0.12 - reach * s;
  out[J.KneeB] = 0.18 + (0.7 + 0.9 * speed) * max(0, -c);
  out[J.ArmF] = -(0.35 + 0.8 * speed) * s;
  out[J.ElbowF] = 0.7 + 0.8 * speed;
  out[J.ArmB] = (0.35 + 0.8 * speed) * s;
  out[J.ElbowB] = 0.7 + 0.8 * speed;
}

/** Losing balance at the very edge. */
export function teeterPose(out: number[], t: number): void {
  const w = sin(t * 0.23);
  out[J.Torso] = 0.2 + 0.24 * w;
  out[J.Head] = -0.2 * w;
  out[J.ArmF] = 1.7 + 0.9 * sin(t * 0.46);
  out[J.ElbowF] = 0.25;
  out[J.ArmB] = -1.7 + 0.9 * sin(t * 0.46 + 1.2);
  out[J.ElbowB] = 0.25;
  out[J.LegF] = 0.55 + 0.25 * w;
  out[J.KneeF] = 0.45 - 0.2 * w;
  out[J.LegB] = -0.08 - 0.1 * w;
  out[J.KneeB] = 0.12;
}

/** A long fall: arms and legs look for something to hold. */
export function flailPose(out: number[], t: number): void {
  out[J.Torso] = -0.25 + 0.12 * sin(t * 0.2);
  out[J.Head] = 0.3;
  out[J.ArmF] = 2.3 + 0.7 * sin(t * 0.42);
  out[J.ElbowF] = 0.4;
  out[J.ArmB] = -2.2 + 0.7 * sin(t * 0.42 + 2);
  out[J.ElbowB] = 0.4;
  out[J.LegF] = 0.6 + 0.6 * sin(t * 0.36);
  out[J.KneeF] = 0.8;
  out[J.LegB] = -0.2 - 0.6 * sin(t * 0.36);
  out[J.KneeB] = 0.9;
}

export function copyPose(out: number[], pose: Pose): void { for (let i = 0; i < JOINTS; i++) out[i] = pose[i]!; }

/** How far the lower foot hangs below the hip: the hip is lifted by this much, so the feet always touch the ground. */
export function hipHeight(a: readonly number[]): number {
  const foot = (hip: number, knee: number) => BONES.thigh * cos(hip) + BONES.shin * cos(hip - knee) + SOLE * max(0.4, cos(hip - knee));
  return max(foot(a[J.LegF]!, a[J.KneeF]!), foot(a[J.LegB]!, a[J.KneeB]!));
}

export const clamp01 = (v: number): number => min(1, max(0, v));
