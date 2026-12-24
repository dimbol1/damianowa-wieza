import Phaser from 'phaser';
import { MOVE, TOWER, VIEW_HEIGHT } from '../../core/config';
import { AIR } from '../../core/movement';
import { stepSim, type PlayerState, type SimState } from '../../core/simulation';
import { floorY, platformAt } from '../../core/tower';
import { bake } from '../art/bake';
import { drawFog, drawPlatform, drawWall, GLOW, PLATFORM_HEIGHT } from '../art/gameArt';
import { BaseScene } from './BaseScene';
import { ControlsOverlay } from './ControlsOverlay';
import { Hero } from './Hero';

/** Enough pooled platforms for one screen and a bit. */
const SLOTS = Math.ceil(VIEW_HEIGHT / TOWER.floorGap) + 2;
const LABEL_EVERY = 5;
const LABELS = 3;
const WALL_FLOORS = 4;
const RESTART_FADE_MS = 160;

/** Runs the simulation and draws it. Everything on screen is read from the core state. */
export class GameScene extends BaseScene {
  private sim!: SimState;
  private hero!: Hero;
  private controls!: ControlsOverlay;
  private wall!: Phaser.GameObjects.TileSprite;
  private slots: { floor: number; image: Phaser.GameObjects.Image }[] = [];
  private labels: { floor: number; text: Phaser.GameObjects.Text }[] = [];
  /** State before the last step, for interpolation. */
  private readonly old = { x: 0, y: 0, cameraY: 0 };
  private cameraY = 0;

  constructor() { super('game'); }

  override create(): void {
    this.sim = this.app.openRun();
    this.remember();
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
    for (const x of [tower.x, tower.x + tower.width])
      this.add.rectangle(x, height / 2, Math.max(2, u * 0.08), height, 0x8f7bea).setAlpha(0.8);

    this.slots = [];
    for (let i = 0; i < SLOTS; i++) this.slots.push({ floor: -1, image: this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false) });
    this.labels = [];
    for (let i = 0; i < LABELS; i++)
      this.labels.push({
        floor: -1,
        text: this.add.text(0, 0, '', { fontFamily: "'Barlow SC'", fontStyle: '600', fontSize: `${Math.round(0.62 * u)}px`, color: '#c9b8ff' })
          .setOrigin(0.5, 0).setVisible(false),
      });
    // Widths repeat, so each one is drawn only once.
    for (const key of this.textures.getTextureKeys()) if (key.startsWith('platform-')) this.textures.remove(key);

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
    for (let i = this.app.stepsThisFrame; i > 0; i--) if (!this.stepOnce()) break;
    this.draw();
  }

  /** Returns false when the run has just started again. */
  private stepOnce(): boolean {
    const { audio, input } = this.app;
    const p = this.player;
    this.remember();
    const { floor, vx, vy, wallTicks } = p;
    stepSim(this.sim, [input.sample(this.sim.tick, 0)]);
    if (p.alive === 0) {
      audio.tone(220, 0.3, 'sawtooth', 60);
      this.sim = this.app.restartRun();
      this.remember();
      this.hero.reset(this.player);
      if (!this.app.reducedMotion) this.cameras.main.fadeIn(RESTART_FADE_MS, 7, 6, 23);
      return false;
    }
    if (p.vy > 0 && vy <= 0) {
      const f = 260 + 30 * Math.abs(p.vx);
      audio.tone(f, 0.14, 'triangle', f * 1.6);
      this.hero.jumped();
    } else if (p.floor !== AIR && floor === AIR) {
      audio.tone(130, 0.06, 'sine', 90);
      this.hero.landed(-vy);
    }
    if (p.wallTicks > wallTicks) {
      audio.tone(180 + 200 * (Math.abs(vx) / MOVE.maxSpeed), 0.07, 'square', 160);
      this.hero.bounced();
    }
    this.hero.step(p);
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
    for (let floor = first; floor < first + SLOTS; floor++) this.placePlatform(floor, unit);
    // Before the climb starts, the lowest slots may still show floors from the previous run.
    for (const s of this.slots) if (s.floor < first || s.floor >= first + SLOTS) s.image.setVisible(false);

    const firstLabel = Math.max(1, Math.ceil(first / LABEL_EVERY));
    for (let n = firstLabel; n < firstLabel + LABELS; n++) {
      const slot = this.labels[n % LABELS]!, floor = n * LABEL_EVERY;
      const plat = platformAt(this.sim.seed, floor);
      if (slot.floor !== floor) { slot.floor = floor; slot.text.setText(String(floor)).setVisible(true); }
      slot.text.setPosition(tower.x + ((plat.left + plat.right) / 2) * unit, this.toY(floorY(floor) - PLATFORM_HEIGHT));
    }

    this.hero.draw(p, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k, this.toX, this.toY);
    this.controls.draw(p.buttons);
  }

  private placePlatform(floor: number, u: number): void {
    const slot = this.slots[floor % SLOTS]!;
    const { left, right } = platformAt(this.sim.seed, floor);
    if (slot.floor !== floor) {
      const width = right - left, key = `platform-${width}`;
      if (!this.textures.exists(key))
        bake(this, key, (width + 2 * GLOW) * u, (PLATFORM_HEIGHT + 2 * GLOW) * u, (c) => drawPlatform(c, u, width));
      slot.floor = floor;
      slot.image.setTexture(key);
    }
    slot.image.setVisible(true).setPosition(this.toX(left - GLOW), this.toY(floorY(floor) + GLOW));
  }
}
