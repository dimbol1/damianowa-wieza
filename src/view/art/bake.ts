import type Phaser from 'phaser';

/**
 * The graphics card has its own copy of the picture, so the canvas gives its memory back at once. An iPhone closes pages that hold
 * too much of it, and collects forgotten canvases late. After losing the graphics everything is drawn anew anyway.
 */
export function shed(canvas: HTMLCanvasElement): void { canvas.width = canvas.height = 1; }

/** Draws once into a canvas and registers it as a texture, replacing any older one of that name. `keep`: nobody draws it again after losing the graphics. */
export function bake(scene: Phaser.Scene, key: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void, keep = false): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const c = canvas.getContext('2d');
  if (!c) return;
  draw(c);
  scene.textures.addCanvas(key, canvas);
  if (!keep) shed(canvas);
}
