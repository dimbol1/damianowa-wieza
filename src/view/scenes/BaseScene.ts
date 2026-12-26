import Phaser from 'phaser';
import type { App } from '../app';

/** A scene that draws itself for the current layout and redraws when the screen changes. */
export abstract class BaseScene extends Phaser.Scene {
  protected get app(): App {
    return this.registry.get('app') as App;
  }
  create(): void {
    this.rebuild();
    this.app.onLayout = () => this.rebuild();
  }
  private rebuild(): void {
    this.children.removeAll(true);
    for (const extra of this.cameras.cameras.slice(1)) this.cameras.remove(extra);
    this.cameras.main.setSize(this.app.view.width, this.app.view.height);
    this.build();
  }
  protected abstract build(): void;
}
