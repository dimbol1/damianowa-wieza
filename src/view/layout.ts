import { TOWER } from '../core/config';

export interface Insets { top: number; right: number; bottom: number; left: number }
export interface Box { x: number; y: number; width: number; height: number }
export interface Layout {
  /** Pixels per tower unit. */
  unit: number;
  /** The same 9:16 slice of the world on every device. */
  play: Box;
  tower: Box;
}

/** The tower takes 85% of the play width; the rest is left for scenery. */
export const VIEW_WIDTH = TOWER.width / 0.85;
export const VIEW_HEIGHT = (VIEW_WIDTH * 16) / 9;

/** Fits the play area inside the safe area. Extra screen is only ever background. */
export function computeLayout(width: number, height: number, safe: Insets): Layout {
  const w = width - safe.left - safe.right;
  const h = height - safe.top - safe.bottom;
  const unit = Math.min(w / VIEW_WIDTH, h / VIEW_HEIGHT);
  const play = { width: VIEW_WIDTH * unit, height: VIEW_HEIGHT * unit, x: 0, y: 0 };
  play.x = safe.left + (w - play.width) / 2;
  play.y = safe.top + (h - play.height) / 2;
  const towerWidth = TOWER.width * unit;
  return { unit, play, tower: { x: play.x + (play.width - towerWidth) / 2, y: play.y, width: towerWidth, height: play.height } };
}
