import { TOWER, VIEW_HEIGHT, VIEW_WIDTH } from '../core/config';

export interface Insets { top: number; right: number; bottom: number; left: number }
export interface Box { x: number; y: number; width: number; height: number }
export interface Layout {
  /** Pixels per tower unit. */
  unit: number;
  /**
   * The part of the screen where the tower can be climbed: from the very top to the bar of gestures. Its lower edge is the line of
   * no return on every device. A taller screen only shows more of the tower above.
   */
  play: Box;
  tower: Box;
  /** Height of `play` in tower units. */
  tall: number;
  /** First row of pixels below the notch: whatever must be read starts here. */
  top: number;
  /** Rows of pixels under `play`, behind the bar of gestures: only background. */
  foot: number;
}

/** At least VIEW_WIDTH × VIEW_HEIGHT tower units are always inside the safe area. */
export function computeLayout(width: number, height: number, safe: Insets): Layout {
  const w = width - safe.left - safe.right;
  const unit = Math.min(w / VIEW_WIDTH, (height - safe.top - safe.bottom) / VIEW_HEIGHT);
  const foot = Math.round(safe.bottom), play = { width: VIEW_WIDTH * unit, height: height - foot, x: 0, y: 0 };
  play.x = safe.left + (w - play.width) / 2;
  const towerWidth = TOWER.width * unit;
  return { unit, play, tower: { x: play.x + (play.width - towerWidth) / 2, y: play.y, width: towerWidth, height: play.height }, tall: play.height / unit, top: safe.top, foot };
}

/** The most that hangs below the edge of a platform, tower units: its number, or the sign of the frost. */
const HANGS = 2.1;
/** Floors that must be ready for a view this tall, so nothing appears inside it. */
export const slotsFor = (tall: number): number => Math.ceil((tall + HANGS) / TOWER.floorGap) + 2;
/** A number under every so many floors, and how many of them so many floors may need. */
export const LABEL_EVERY = 5;
export const labelsFor = (slots: number): number => Math.ceil(slots / LABEL_EVERY);
