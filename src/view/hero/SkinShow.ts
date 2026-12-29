import Phaser from 'phaser';
import type { Look } from '../../meta/looks';
import { isPainted, showOf, type ShowFrame } from '../art/shows';
import { ShowModel, type Body } from './showModel';

type Image = Phaser.GameObjects.Image;
/** Steps between two copies of the body, and how many steps back the last one is. */
const ECHO_EVERY = 3, MEMORY = 16;

const blendOf = (frame: ShowFrame): Phaser.BlendModes => (isPainted(frame) ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD);

/** Draws the light of a skin around the climber: one part behind him and one in front. */
export class SkinShow {
  private readonly model: ShowModel | null;
  private readonly behind: Image[] = [];
  private readonly before: Image[] = [];
  private readonly echoes: Image[] = [];
  /** x, y, angle, facing, frame, speed. */
  private readonly path = new Float64Array(MEMORY * 6);
  private head = 0;

  constructor(scene: Phaser.Scene, private readonly unit: number, calm: boolean, particles: number, skin: Look, private readonly atlas = '') {
    const look = showOf(skin);
    this.model = look && new ShowModel(look, calm, particles);
    if (!look || !this.model) return;
    const light = (frame: ShowFrame): Image => scene.add.image(0, 0, `${atlas}light`, frame).setBlendMode(blendOf(frame)).setVisible(false);
    for (const g of this.model.glows) this.behind.push(light(g.frame));
    if (look.echo && !calm) for (const colour of look.echo) this.echoes.push(scene.add.image(0, 0, `${atlas}base`, 'echo-run').setTint(colour).setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
  }
  /** After the climber: whatever goes around him needs a second picture in front. */
  buildFront(scene: Phaser.Scene): void {
    if (!this.model) return;
    for (let i = 0; i < this.model.fronts; i++) this.before.push(scene.add.image(0, 0, `${this.atlas}light`, 'glow').setBlendMode(blendOf(this.model.frontFrame)).setVisible(false));
  }

  reset(b: Body): void {
    this.model?.reset(b);
    for (let i = 0; i < MEMORY; i++) this.path.set([b.x, b.y, 0, b.facing, 0, 0], i * 6);
  }
  jumped(b: Body): void { this.model?.jumped(b); }
  landed(b: Body): void { this.model?.landed(b); }
  strike(): void { this.model?.strike(); }
  get rim(): number | null { return this.model?.rim ?? null; }
  step(b: Body): void {
    if (!this.model) return;
    this.model.step(b);
    this.head = (this.head + 1) % MEMORY;
    this.path.set([b.x, b.y, b.angle, b.facing, b.ground > 0.5 ? 0 : b.vy > 0 ? 1 : 2, Math.min(1, (Math.abs(b.vx) + Math.abs(b.vy)) / 12)], this.head * 6);
  }

  /** `sx`, `sy`: how far the drawn climber is from his last step. */
  draw(sx: number, sy: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { model, unit } = this;
    if (!model) return;
    let front = 0;
    model.glows.forEach((g, i) => {
      const back = this.behind[i]!, ahead = g.on && g.front ? this.before[front] : undefined, image = ahead ?? back;
      if (ahead) front++;
      back.setVisible(g.on && image === back);
      if (!g.on) return;
      if (image.frame.name !== g.frame) image.setFrame(g.frame).setBlendMode(blendOf(g.frame));
      image.setVisible(true).setPosition(toX(g.x + (g.held ? sx : 0)), toY(g.y + (g.held ? sy : 0))).setRotation(g.turn).setFlipX(g.flip)
        .setDisplaySize(g.width * unit, g.height * unit).setAlpha(g.alpha).setTint(g.colour);
    });
    for (let i = front; i < this.before.length; i++) this.before[i]!.setVisible(false);
    this.echoes.forEach((image, i) => {
      const at = ((this.head - (i + 1) * ECHO_EVERY + MEMORY) % MEMORY) * 6, p = this.path, strength = p[at + 5]! * (0.85 - i * 0.2);
      image.setVisible(strength > 0.05);
      if (strength <= 0.05) return;
      const frame = p[at + 4] === 0 ? 'echo-run' : p[at + 4] === 1 ? 'echo-rise' : 'echo-fall';
      if (image.frame.name !== frame) image.setFrame(frame);
      image.setPosition(toX(p[at]!), toY(p[at + 1]! + 0.625)).setRotation(p[at + 2]!).setFlipX(p[at + 3]! < 0).setAlpha(strength);
    });
  }
}
