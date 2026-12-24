import type { Layout } from './layout';

export interface Spot { x: number; y: number }
export interface Pads { radius: number; left: Spot; right: Spot; jump: Spot }

/** Where the on-screen controls sit, in render pixels. The hit areas are the whole screen halves. */
export function padLayout(view: { dpr: number; layout: Layout }, leftHanded: boolean): Pads {
  const { play } = view.layout;
  const radius = Math.min(42 * view.dpr, play.width * 0.11);
  const y = play.y + play.height - radius * 1.9;
  const at = (share: number): Spot => ({ x: play.x + play.width * (leftHanded ? 1 - share : share), y });
  const near = at(0.13), far = at(0.37);
  return { radius, left: leftHanded ? far : near, right: leftHanded ? near : far, jump: at(0.82) };
}
