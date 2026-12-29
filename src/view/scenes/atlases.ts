import type Phaser from 'phaser';
import type { App } from '../app';
import { bakeBase, type Dress } from '../art/baseArt';
import { bakeLights } from '../art/lightArt';
import { padLayout } from '../padLayout';
import type { GlyphFont } from './Glyphs';
import { numberDrawings } from './Numbers';

export const smallFont = (u: number): GlyphFont => ({ key: 'small-', css: '600 $px "Barlow SC"', size: 0.62 * u, color: '#cbbcff', glow: 0 });
export const bigFont = (u: number): GlyphFont => ({ key: 'big-', css: '400 $px "Tilt Neon"', size: 1.7 * u, color: '#ffffff', glow: 0.3 * u });

/** Both atlases for the climb. The start screen above a high zone uses the same ones, so then they are ready before the game. */
export function bakeAtlases(scene: Phaser.Scene, app: App, dress: Dress = app.dress): void {
  const { view, texts } = app, u = view.layout.unit;
  bakeLights(scene, u, true, dress.skin);
  bakeBase(scene, u, dress, padLayout(view, false).radius, app.look.contrast, [smallFont(u), bigFont(u)], numberDrawings(view.dpr, texts));
}
