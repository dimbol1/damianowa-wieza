import type Phaser from 'phaser';
import { shed } from '../art/bake';
import type { Shelf } from './store';

/** Finished pictures become textures of Phaser. Painted pixels go to the graphics card a few rows at a time. */
export function textureShelf(game: Phaser.Game, after: () => void = () => undefined): Shelf {
  return {
    put: (key, canvas) => { game.textures.addCanvas(key, canvas); shed(canvas); after(); },
    drop: (key) => { game.textures.remove(key); },
    open: (width, height) => {
      // The shelf may be older than the renderer. 0: soft, like all pictures.
      const renderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer, texture = renderer.createTextureFromSource(null as never, width, height, 0, true)!, { gl, glWrapper } = renderer;
      return {
        rows: (y, rows, data) => {
          renderer.glTextureUnits.bind(texture, 0);
          glWrapper.updateTexturing({ texturing: { flipY: false, premultiplyAlpha: false } } as never);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, rows, gl.RGBA, gl.UNSIGNED_BYTE, data);
        },
        done: (key) => { game.textures.addGLTexture(key, texture); },
        cancel: () => { renderer.deleteTexture(texture); },
      };
    },
  };
}
