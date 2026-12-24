import Phaser from 'phaser';
import { comboTier } from '../../core/combo';
import { MOVE, TOWER, VIEW_HEIGHT } from '../../core/config';
import { AIR } from '../../core/movement';
import { stepSim, type PlayerState, type SimState } from '../../core/simulation';
import { floorY, GRID, platformAt } from '../../core/tower';
import { bake } from '../art/bake';
import { drawFog, drawPlatform, drawWall, GLOW, PLATFORM_HEIGHT } from '../art/gameArt';
import { BaseScene } from './BaseScene';
import { ComboFx } from './ComboFx';
import { ControlsOverlay } from './ControlsOverlay';
import { Hero } from './Hero';

/** Enough pooled platforms for one screen and a bit. */
const SLOTS = Math.ceil(VIEW_HEIGHT / TOWER.floorGap) + 2;
const LABEL_EVERY = 5;
const LABELS = 3;
const WALL_FLOORS = 4;
const RESTART_FADE_MS = 160;
/** Every further combo jump sounds a semitone higher, up to an octave. */
const SEMITONE = 2 ** (1 / 12);

/** Runs the simulation and draws it. Everything on screen is read from the core state. */
export class GameScene extends BaseScene {
  private sim!: SimState;
  private hero!: Hero;
  private fx!: ComboFx;
  private controls!: ControlsOverlay;
  private wall!: Phaser.GameObjects.TileSprite;
  private slots: { floor: number; image: Phaser.GameObjects.Image }[] = [];
  private labels: { floor: number; text: Phaser.GameObjects.Text }[] = [];
  /** State before the last step, for interpolation. */
  private readonly old = { x: 0, y: 0, cameraY: 0 };
  private cameraY = 0;

  constructor() { super('game'); }

  override create(): void {
    this.sim = this.app.runs.sim!;
    this.remember();
    this.app.ui.numbers.reset();
    super.create();
  }

  private get player(): PlayerState { return this.sim.players[0]!; }
  private readonly toX = (x: number): number => this.app.view.layout.tower.x + x * this.app.view.layout.unit;
  private readonly toY = (y: number): number => {
    const { play, unit } = this.app.view.layout;
    return play.y + play.height - (y - this.cameraY) * unit;
  };

  protected build(): void {
    const { layout: l, width, height } = this.app.view;
    const { unit: u, tower, play } = l;

    this.add.rectangle(0, 0, width, height, 0x070617).setOrigin(0);
    const tileHeight = WALL_FLOORS * TOWER.floorGap * u;
    bake(this, 'wall', tower.width, tileHeight, (c) => drawWall(c, Math.round(tower.width), Math.round(tileHeight)));
    this.wall = this.add.tileSprite(tower.x, 0, tower.width, height, 'wall').setOrigin(0);

    this.slots = [];
    for (let i = 0; i < SLOTS; i++) this.slots.push({ floor: -1, image: this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false) });
    this.labels = [];
    for (let i = 0; i < LABELS; i++)
      this.labels.push({
        floor: -1,
        text: this.add.text(0, 0, '', { fontFamily: "'Barlow SC'", fontStyle: '600', fontSize: `${Math.round(0.62 * u)}px`, color: '#c9b8ff' })
          .setOrigin(0.5, 0).setVisible(false),
      });
    // Widths repeat, so all of them are drawn once, before the climb.
    for (let w = GRID; w <= TOWER.width; w += GRID)
      bake(this, `platform-${w}`, (w + 2 * GLOW) * u, (PLATFORM_HEIGHT + 2 * GLOW) * u, (c) => drawPlatform(c, u, w));
    this.fx = new ComboFx(this, l, height, this.app.reducedMotion);

    this.hero = new Hero(this, u, this.app.reducedMotion);
    this.hero.reset(this.player);

    // Extra screen above and below the shared slice must not show more of the tower.
    const fog = 1.1 * u;
    bake(this, 'fog', 4, fog, (c) => drawFog(c, 4, Math.round(fog)));
    const bottom = play.y + play.height;
    if (play.y > 0) {
      this.add.rectangle(0, 0, width, play.y, 0x070617).setOrigin(0);
      this.add.image(0, play.y, 'fog').setOrigin(0).setDisplaySize(width, fog);
    }
    this.add.image(0, bottom - fog, 'fog').setOrigin(0).setFlipY(true).setDisplaySize(width, fog);
    this.add.rectangle(0, bottom, width, Math.max(1, height - bottom), 0x070617).setOrigin(0);

    this.controls = new ControlsOverlay(this, this.app);
    this.draw();
  }

  override update(): void {
    if (this.sim !== this.app.runs.sim) this.restart();
    for (let i = this.app.stepsThisFrame; i > 0; i--) if (!this.stepOnce()) break;
    this.draw();
  }

  /** A new tower after "play again": the scene stays, only its contents change. */
  private restart(): void {
    this.sim = this.app.runs.sim!;
    this.remember();
    this.hero.reset(this.player);
    this.fx.reset();
    this.app.ui.numbers.reset();
    for (const s of this.slots) s.floor = -1;
    for (const s of this.labels) { s.floor = -1; s.text.setVisible(false); }
    if (!this.app.reducedMotion) this.cameras.main.fadeIn(RESTART_FADE_MS, 7, 6, 23);
  }

  /** Returns false when the run is over. */
  private stepOnce(): boolean {
    const { audio, input, runs, ui } = this.app;
    const p = this.player;
    this.remember();
    const { floor, vx, vy, wallTicks, comboFloors, bonus, kicked } = p;
    const frame = input.sample(this.sim.tick, 0);
    runs.record(frame);
    stepSim(this.sim, [frame]);
    if (p.alive === 0) {
      audio.tone(220, 0.3, 'sawtooth', 60);
      this.app.runEnded();
      return false;
    }
    const oldTier = comboTier(comboFloors);
    if (p.kicked > kicked) {
      audio.tone(330, 0.2, 'square', 990);
      this.hero.kicked(p);
      this.fx.kick(p.x, p.y, p.vx);
    } else if (floor !== AIR && p.floor === AIR && p.vy > 0 || p.vy > 0 && vy <= 0) {
      const f = (260 + 30 * Math.abs(p.vx)) * SEMITONE ** Math.min(12, p.comboJumps);
      audio.tone(f, 0.14, 'triangle', f * 1.6);
      this.hero.jumped(p, oldTier);
      if (comboFloors > 0) this.fx.takeOff(oldTier, p.x, p.y, p.vx);
    } else if (p.floor !== AIR && floor === AIR) {
      audio.tone(130, 0.06, 'sine', 90);
      this.hero.landed(-vy, p);
    }
    if (p.wallTicks > wallTicks) {
      audio.tone(180 + 200 * (Math.abs(vx) / MOVE.maxSpeed), 0.07, 'square', 160);
      this.hero.bounced();
    }
    if (p.bonus > bonus) {
      ui.numbers.showBonus(p.bonus - bonus, oldTier);
      audio.tone(520, 0.2, 'sine', 780);
    }
    const tier = comboTier(p.comboFloors);
    if (tier > oldTier) {
      ui.numbers.showTier(tier);
      this.fx.burst(tier, p.x, p.y);
      audio.chord(tier);
      if (!this.app.reducedMotion) this.cameras.main.shake(180, 0.002 + tier * 0.0007);
    }
    this.hero.step(p);
    this.fx.step();
    return true;
  }

  private remember(): void {
    const { x, y, cameraY } = this.player;
    this.old.x = x;
    this.old.y = y;
    this.old.cameraY = cameraY;
  }

  private draw(): void {
    const p = this.player, { old } = this;
    const { unit, play, tower } = this.app.view.layout;
    const k = this.app.session.alpha;
    this.cameraY = old.cameraY + (p.cameraY - old.cameraY) * k;
    this.wall.tilePositionY = -(play.y + play.height + this.cameraY * unit) % this.wall.height;

    const first = Math.max(0, Math.floor(this.cameraY / TOWER.floorGap));
    for (let floor = first; floor < first + SLOTS; floor++) this.placePlatform(floor);
    // Before the climb starts, the lowest slots may still show floors from the previous run.
    for (const s of this.slots) if (s.floor < first || s.floor >= first + SLOTS) s.image.setVisible(false);

    const firstLabel = Math.max(1, Math.ceil(first / LABEL_EVERY));
    for (let n = firstLabel; n < firstLabel + LABELS; n++) {
      const slot = this.labels[n % LABELS]!, floor = n * LABEL_EVERY;
      const plat = platformAt(this.sim.seed, floor);
      if (slot.floor !== floor) { slot.floor = floor; slot.text.setText(String(floor)).setVisible(true); }
      slot.text.setPosition(tower.x + ((plat.left + plat.right) / 2) * unit, this.toY(floorY(floor) - PLATFORM_HEIGHT));
    }

    const tier = comboTier(p.comboFloors);
    this.fx.draw(tier, this.toX, this.toY);
    this.app.ui.numbers.draw(p, tier);
    this.hero.draw(p, tier, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k, this.toX, this.toY);
    this.controls.draw(p.buttons);
  }

  private placePlatform(floor: number): void {
    const slot = this.slots[floor % SLOTS]!;
    const { left, right } = platformAt(this.sim.seed, floor);
    if (slot.floor !== floor) {
      slot.floor = floor;
      slot.image.setTexture(`platform-${right - left}`);
    }
    slot.image.setVisible(true).setPosition(this.toX(left - GLOW), this.toY(floorY(floor) + GLOW));
  }
}
