import Phaser from 'phaser';
import { placeStars, starsSeen, type SkyNumbers } from '../sky/stars';

/** Share of the screen the stars sink for every tower unit climbed: nearly nothing, but the sky is alive. */
const SINK = 0.0012;

/** Sharp stars right in front of the sky. All of them come from one atlas, so they cost one draw call. */
export class Stars {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly data: Float64Array;

  constructor(scene: Phaser.Scene, count: number, private readonly width: number, private readonly height: number, private readonly unit: number) {
    this.data = placeStars(count);
    for (let i = 0; i < count; i++) this.images.push(scene.add.image(0, 0, 'light', 'star').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  hide(): void { for (const s of this.images) s.setVisible(false); }

  /** `age`: steps, 0 when nothing may twinkle. `color`: a few big ones have the colour of the zone. */
  draw(sky: string, numbers: SkyNumbers, start: number, fade: number, age: number, color: number): void {
    const { data, width: w, height: h, unit: u } = this;
    this.images.forEach((s, i) => {
      const x = data[i * 4]!, y = (data[i * 4 + 1]! + start * SINK) % 1, size = data[i * 4 + 2]!;
      const light = fade * starsSeen(sky, x - 0.5, ((0.5 - y) * h) / w, numbers);
      s.setVisible(light > 0.02);
      if (light <= 0.02) return;
      const breath = age ? 0.78 + 0.22 * Math.sin(age * 0.02 * data[i * 4 + 3]! + i * 2.4) : 0.9, wide = (0.16 + 0.62 * size) * u;
      s.setPosition(x * w, y * h).setDisplaySize(wide, wide).setTint(size > 0.3 && i % 2 ? color : 0xfff4ea).setAlpha(light * breath * (0.4 + 0.45 * size));
    });
  }
}
