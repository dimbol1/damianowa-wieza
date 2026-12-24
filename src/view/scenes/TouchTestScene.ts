import Phaser from 'phaser';
import { STEP_HZ, TOWER } from '../../core/config';
import { Button } from '../../core/input';
import { stepSim, type SimState } from '../../core/simulation';
import { bake } from '../art/bake';
import { STREET } from '../palette';
import { BaseScene } from './BaseScene';

const FINGERS = 5;
const LAP = 120; // steps for the runner to cross the tower

/** Position 0..1 of the runner: there and back, driven only by simulation steps. */
function runnerAt(tick: number): number {
  const k = (tick / LAP) % 2;
  return k <= 1 ? k : 2 - k;
}

/** TEMPORARY: proves touch, sound, pause and steady game time. Replaced by the real game in stage 1. */
export class TouchTestScene extends BaseScene {
  private sim!: SimState;
  private zones: Phaser.GameObjects.Rectangle[] = [];
  private dots: Phaser.GameObjects.Image[] = [];
  private runner!: Phaser.GameObjects.Image;
  private clock!: Phaser.GameObjects.Text;
  private shownTenths = -1;

  constructor() { super('touch-test'); }

  override create(): void {
    this.sim = this.app.openRun();
    super.create();
  }

  protected build(): void {
    const { layout: l, width, height } = this.app.view;
    const t = this.app.texts;
    const u = l.unit;
    const { tower, play } = l;

    bake(this, 'glow', u * 3, u * 3, (c) => {
      const g = c.createRadialGradient(u * 1.5, u * 1.5, u * 0.25, u * 1.5, u * 1.5, u * 1.5);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.18, STREET.accent);
      g.addColorStop(0.3, 'rgba(255,196,107,.35)');
      g.addColorStop(1, 'rgba(255,196,107,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, u * 3, u * 3);
    });

    const zoneTop = play.y + play.height * 0.52;
    this.zones = [
      this.add.rectangle(0, zoneTop, width / 2, height - zoneTop, 0x8f7bea).setOrigin(0),
      this.add.rectangle(width / 2, zoneTop, width / 2, height - zoneTop, 0xff5470).setOrigin(0),
    ];
    for (const x of [tower.x, tower.x + tower.width])
      this.add.rectangle(x, height / 2, Math.max(2, u * 0.08), height, 0x8f7bea).setAlpha(0.8);
    const floorY = play.y + 8 * u;
    this.add.rectangle(tower.x, floorY, tower.width, Math.max(2, u * 0.14), 0xffe3b0).setOrigin(0);

    const text = (x: number, y: number, s: string, size: number) =>
      this.add.text(x, y, s, { fontFamily: "'Barlow SC'", fontStyle: '600', fontSize: `${Math.round(size * u)}px`, color: '#f4ecff' }).setOrigin(0.5);
    this.add.text(width / 2, play.y + 2.8 * u, t.testTitle, { fontFamily: "'Tilt Neon'", fontSize: `${Math.round(1.3 * u)}px`, color: STREET.accent }).setOrigin(0.5);
    text(width / 2, play.y + 4.4 * u, t.testHint, 0.55);
    text(width / 4, play.y + play.height * 0.86, t.move, 0.8);
    text((width * 3) / 4, play.y + play.height * 0.86, t.jump, 0.8);
    this.clock = text(width / 2, floorY + 1 * u, '', 0.65);
    this.shownTenths = -1;

    this.runner = this.add.image(0, floorY - 0.45 * u, 'glow').setBlendMode(Phaser.BlendModes.ADD);
    this.dots = [];
    for (let i = 0; i < FINGERS; i++)
      this.dots.push(this.add.image(0, 0, 'glow').setScale(1.3).setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    this.draw();
  }

  override update(): void {
    const player = this.sim.players[0]!;
    for (let i = this.app.stepsThisFrame; i > 0; i--) {
      const before = player.jumpPresses;
      stepSim(this.sim, [this.app.input.sample(this.sim.tick, 0)]);
      if (player.jumpPresses !== before) {
        const f = 330 + (player.jumpPresses % 8) * 45;
        this.app.audio.tone(f, 0.16, 'triangle', f * 1.6);
      }
    }
    this.draw();
  }

  private draw(): void {
    const { layout: l, dpr } = this.app.view;
    const { tower, unit: u } = l;
    const buttons = this.sim.players[0]!.buttons;
    const from = runnerAt(Math.max(0, this.sim.tick - 1));
    const k = from + (runnerAt(this.sim.tick) - from) * this.app.session.alpha;
    this.runner.x = tower.x + u * (0.5 + k * (TOWER.width - 1));

    const fingers = this.app.input.fingers;
    let left = (buttons & (Button.Left | Button.Right)) !== 0;
    for (let i = 0; i < FINGERS; i++) {
      const f = fingers[i];
      const dot = this.dots[i]!;
      dot.setVisible(!!f);
      if (!f) continue;
      dot.setPosition(f.x * dpr, f.y * dpr);
      if (f.side === 'left') left = true;
    }
    this.zones[0]!.setAlpha(left ? 0.42 : 0.12);
    this.zones[1]!.setAlpha((buttons & Button.Jump) !== 0 ? 0.5 : 0.12);

    const tenths = Math.floor((this.sim.tick * 10) / STEP_HZ);
    if (tenths !== this.shownTenths) {
      this.shownTenths = tenths;
      this.clock.setText(`${this.app.texts.steps}: ${(tenths / 10).toFixed(1)} s`);
    }
  }
}
