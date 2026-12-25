import type Phaser from 'phaser';
import { glyphDrawings, type GlyphFont } from '../scenes/Glyphs';
import { bakeAtlas, type Drawing } from './atlas';
import { drawPad, type PadIcon } from './gameArt';
import { moverDrawings } from './elementArt';
import { eventDrawings } from './eventArt';
import { cutPlatforms, markDrawings, platformDrawings } from './platformArt';
import { heroDrawings } from './heroArt';
import { echoDrawings, ghostDrawings } from './heroPicture';
import type { Skin, TrailLook } from '../../meta/looks';
import { pillarDrawings } from './trackArt';
import { drawSatellite } from './orbitArt';
import { gradient, TAU } from './paint';

export const PADS: readonly PadIcon[] = ['ring', 'left', 'right', 'jump', 'knob'];
/** Darkness outside the shared 9:16 slice. */
export const DARK = '7,6,23';

/** What the climber wears. */
export interface Dress { skin: Skin; trail: TrailLook }

/** Everything solid in front of the scenery, in one texture. */
export function bakeBase(scene: Phaser.Scene, u: number, dress: Dress, padSize: number, fonts: readonly GlyphFont[], more: readonly Drawing[] = []): void {
  const list: Drawing[] = [...heroDrawings(u, dress.skin, dress.trail), ...ghostDrawings(u), ...echoDrawings(u, dress.skin), ...fonts.flatMap(glyphDrawings), ...more];
  list.push(...platformDrawings(u), ...markDrawings(u), ...moverDrawings(u), ...eventDrawings(u), ...pillarDrawings(u));
  for (const icon of PADS) list.push({ name: `pad-${icon}`, width: padSize, height: padSize, draw: (c) => drawPad(c, padSize, icon) });
  list.push({ name: 'solid', width: 8, height: 8, inset: 2, draw: (c) => { c.fillStyle = `rgb(${DARK})`; c.fillRect(0, 0, 8, 8); } });
  list.push({ name: 'white', width: 8, height: 8, inset: 2, draw: (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 8, 8); } });
  list.push({ name: 'fog', width: 8, height: 64, inset: 1, draw: (c) => { c.fillStyle = gradient(c, 0, 0, 0, 64, [[0, `rgba(${DARK},1)`], [1, `rgba(${DARK},0)`]]); c.fillRect(0, 0, 8, 64); } });
  // Soft darkness behind a platform, white because it takes the colour of the night of the zone.
  list.push({ name: 'shade', width: 96, height: 96, draw: (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [at, a] of [[0, 1], [0.45, 0.72], [0.75, 0.24], [1, 0]] as const) g.addColorStop(at, `rgba(255,255,255,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  } });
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
  list.push({ name: 'satellite', width: 2.2 * u, height: u, draw: (c) => drawSatellite(c, u) });
  if (bakeAtlas(scene, 'base', list, `${dress.skin} ${dress.trail}`)) cutPlatforms(scene, u, 'base');
}
