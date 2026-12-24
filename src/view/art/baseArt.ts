import type Phaser from 'phaser';
import { TOWER } from '../../core/config';
import { GRID } from '../../core/tower';
import { glyphDrawings, type GlyphFont } from '../scenes/Glyphs';
import { bakeAtlas, type Drawing } from './atlas';
import { drawPad, drawPlatform, GLOW, PLATFORM_HEIGHT, type PadIcon } from './gameArt';
import { heroDrawings } from './heroArt';
import { gradient, TAU } from './paint';

export const PADS: readonly PadIcon[] = ['ring', 'left', 'right', 'jump', 'knob'];
/** Darkness outside the shared 9:16 slice. */
export const DARK = '7,6,23';

/** Everything solid in front of the scenery, in one texture. */
export function bakeBase(scene: Phaser.Scene, u: number, padSize: number, zones: number, fonts: readonly GlyphFont[]): void {
  const list: Drawing[] = [...heroDrawings(u), ...fonts.flatMap(glyphDrawings)];
  // The narrowest platform of the generator is 2.5, the widest 7, and full floors are 10.
  for (let zone = 0; zone < zones; zone++)
    for (let w = 2.5; w <= TOWER.width; w += GRID)
      if (w <= 7 || w === TOWER.width)
        list.push({ name: `platform-${zone}-${w}`, width: (w + 2 * GLOW) * u, height: (PLATFORM_HEIGHT + 2 * GLOW) * u, draw: (c) => drawPlatform(c, u, w, zone) });
  for (const icon of PADS) list.push({ name: `pad-${icon}`, width: padSize, height: padSize, draw: (c) => drawPad(c, padSize, icon) });
  list.push({ name: 'solid', width: 8, height: 8, inset: 2, draw: (c) => { c.fillStyle = `rgb(${DARK})`; c.fillRect(0, 0, 8, 8); } });
  list.push({ name: 'fog', width: 8, height: 64, inset: 1, draw: (c) => { c.fillStyle = gradient(c, 0, 0, 0, 64, [[0, `rgba(${DARK},1)`], [1, `rgba(${DARK},0)`]]); c.fillRect(0, 0, 8, 64); } });
  list.push({ name: 'drone', width: 1.5 * u, height: 0.8 * u, draw: (c) => {
    c.scale(u, u);
    c.fillStyle = '#3c2470';
    c.fillRect(0.2, 0.3, 1.1, 0.08);
    c.fillRect(0.5, 0.26, 0.5, 0.26);
    c.fillStyle = 'rgba(200,170,255,.35)';
    c.fillRect(0.02, 0.18, 0.5, 0.05);
    c.fillRect(0.98, 0.18, 0.5, 0.05);
    for (const [x, color] of [[0.24, '#ff7ad1'], [1.26, '#ff7ad1'], [0.75, '#ffd08a']] as const) { c.fillStyle = color; c.beginPath(); c.arc(x, x === 0.75 ? 0.52 : 0.38, 0.07, 0, TAU); c.fill(); }
  } });
  bakeAtlas(scene, 'base', list);
}
