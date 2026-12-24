import type Phaser from 'phaser';

/** Draws once into a canvas and registers it as a texture, replacing any older one of that name. */
export function bake(scene: Phaser.Scene, key: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const c = canvas.getContext('2d');
  if (!c) return;
  draw(c);
  scene.textures.addCanvas(key, canvas);
}
