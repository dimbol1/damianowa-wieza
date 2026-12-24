import Phaser from 'phaser';
import { bake } from '../art/bake';

const SIGNS = '0123456789+';

export interface GlyphFont { key: string; css: string; size: number; color: string; glow: number }

/** Draws every sign once. Writing a number later only moves ready pictures, so it never causes a hitch. */
export function bakeGlyphs(scene: Phaser.Scene, font: GlyphFont): void {
  for (const sign of SIGNS) {
    const pad = font.size * 0.35, w = font.size * 0.62 + pad * 2, h = font.size * 1.1 + pad * 2;
    bake(scene, `${font.key}${sign}`, w, h, (c) => {
      c.font = font.css.replace('$', String(Math.round(font.size)));
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = font.color;
      if (font.glow) { c.shadowColor = '#ffffff'; c.shadowBlur = font.glow; }
      c.fillText(sign, w / 2, h / 2);
    });
  }
}

export class Glyphs {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private length = 0;

  constructor(scene: Phaser.Scene, private readonly font: GlyphFont, longest: number) {
    for (let i = 0; i < longest; i++) this.images.push(scene.add.image(0, 0, `${font.key}0`).setVisible(false));
  }
  set(text: string): void {
    this.length = Math.min(text.length, this.images.length);
    for (let i = 0; i < this.length; i++) this.images[i]!.setTexture(`${this.font.key}${text[i]}`);
  }
  tint(color: number): void { for (const i of this.images) i.setTint(color); }
  place(x: number, y: number, scale = 1, alpha = 1): void {
    const step = this.font.size * 0.56 * scale;
    for (let i = 0; i < this.images.length; i++) {
      const image = this.images[i]!;
      image.setVisible(i < this.length && alpha > 0);
      if (i < this.length) image.setPosition(x + (i - (this.length - 1) / 2) * step, y).setScale(scale).setAlpha(alpha);
    }
  }
  hide(): void { for (const i of this.images) i.setVisible(false); }
}
