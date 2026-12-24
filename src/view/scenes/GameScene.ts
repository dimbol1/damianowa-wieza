import Phaser from 'phaser';
import { comboTier } from '../../core/combo';
import { COMBO, MOVE, TOWER, VIEW_HEIGHT, ZONES } from '../../core/config';
import { AIR } from '../../core/movement';
import { stepSim, type PlayerState, type SimState } from '../../core/simulation';
import { floorY, GRID, platformAt, zoneIndex } from '../../core/tower';
import { bake } from '../art/bake';
import { drawFog, drawPlatform, drawWall, GLOW, PLATFORM_HEIGHT } from '../art/gameArt';
import { ZONE_PLATE } from '../art/titleArt';
import { Announcer } from './Announcer';
import { TIER_COLORS } from '../palette';
import { BaseScene } from './BaseScene';
import { ComboFx } from './ComboFx';
import { ControlsOverlay } from './ControlsOverlay';
import { bakeGlyphs, Glyphs, type GlyphFont } from './Glyphs';
import { Hero } from './Hero';
import { Overdrive } from './Overdrive';
import { PlatformLights } from './PlatformLights';

/** Enough pooled platforms for one screen and a bit. */
const SLOTS = Math.ceil(VIEW_HEIGHT / TOWER.floorGap) + 2;
const LABEL_EVERY = 5;
const LABELS = 3;
const WALL_FLOORS = 4;
const RESTART_FADE_MS = 160;
/** From here on, reaching a threshold slows time down for a moment. */
const SLOW_FROM_TIER = 6;
const TOP_TIER = COMBO.tiers[COMBO.tiers.length - 1]!;
/** Above the last threshold its title comes back every so many floors. */
const TOP_AGAIN = 50;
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
  private labels: { floor: number; text: Glyphs; gate: Phaser.GameObjects.Image }[] = [];
  private news!: Announcer;
  private path!: PlatformLights;
  private overdrive!: Overdrive;
  private shownTier = 0;
  /** State before the last step, for interpolation. */
  private readonly old = { x: 0, y: 0, cameraY: 0 };
  private cameraY = 0;
  /** Height of one wall picture. Wrapping by anything else makes the wall jump. */
  private wallTile = 1;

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
    const tileHeight = Math.round(WALL_FLOORS * TOWER.floorGap * u);
    this.wallTile = tileHeight;
    bake(this, 'wall', tower.width, tileHeight, (c) => drawWall(c, Math.round(tower.width), tileHeight));
    this.wall = this.add.tileSprite(tower.x, 0, tower.width, height, 'wall').setOrigin(0);

    this.overdrive = new Overdrive(this, l, this.app.reducedMotion);
    // Behind the platforms: the letters may be huge and still never hide a place to land.
    this.news = new Announcer(this, l, this.app.texts, this.app.reducedMotion);

    this.path = new PlatformLights(this, SLOTS, u, this.app.reducedMotion);

    this.slots = [];
    for (let i = 0; i < SLOTS; i++) this.slots.push({ floor: -1, image: this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false) });
    this.labels = [];
    const font: GlyphFont = { key: 'small-', css: '600 $px "Barlow SC"', size: 0.62 * u, color: '#c9b8ff', glow: 0 };
    bakeGlyphs(this, font);
    for (let i = 0; i < LABELS; i++)
      this.labels.push({
        floor: -1, text: new Glyphs(this, font, 5),
        gate: this.add.image(0, 0, 'zone-1').setOrigin(0.5, 0).setScale(0.62).setVisible(false),
      });
    // Widths repeat, so all of them are drawn once, before the climb.
    for (let w = GRID; w <= TOWER.width; w += GRID)
      bake(this, `platform-${w}`, (w + 2 * GLOW) * u, (PLATFORM_HEIGHT + 2 * GLOW) * u, (c) => drawPlatform(c, u, w));
    this.news.buildFront(this);
    this.fx = new ComboFx(this, l, height, this.app.reducedMotion);

    this.overdrive.buildAura(this);
    this.shownTier = 0;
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
    for (const s of this.labels) s.floor = -1;
    this.news.reset();
    this.path.reset();
    this.overdrive.reset();
    if (!this.app.reducedMotion) this.cameras.main.fadeIn(RESTART_FADE_MS, 7, 6, 23);
  }

  /** Returns false when the run is over. */
  private stepOnce(): boolean {
    const { audio, input, runs, ui } = this.app;
    const p = this.player;
    this.remember();
    const { floor, vx, vy, wallTicks, comboFloors, bonus, kicked, topFloor } = p;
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
      if (p.comboFloors > 0) this.path.land(p.floor);
    }
    if (p.wallTicks > wallTicks) {
      audio.tone(180 + 200 * (Math.abs(vx) / MOVE.maxSpeed), 0.07, 'square', 160);
      this.hero.bounced();
    }
    if (p.bonus > bonus) {
      if (oldTier) this.news.points(p.bonus - bonus, oldTier);
      else ui.numbers.showBonus(p.bonus - bonus);
      audio.tone(520, 0.2, 'sine', 780);
    }
    const tier = comboTier(p.comboFloors);
    const again = comboFloors >= TOP_TIER && Math.floor(p.comboFloors / TOP_AGAIN) > Math.floor(comboFloors / TOP_AGAIN);
    if (tier > oldTier || again) {
      this.news.combo(tier);
      this.path.wave(p.y);
      if (tier >= SLOW_FROM_TIER) this.app.slowMotion();
      this.fx.burst(tier, p.x, p.y);
      audio.chord(tier);
    }
    if (zoneIndex(p.topFloor) > zoneIndex(topFloor)) {
      this.news.zone(zoneIndex(p.topFloor));
      audio.gate();
    }
    this.hero.step(p);
    this.fx.step();
    this.news.step();
    this.path.step(p.comboFloors > 0);
    this.overdrive.step(tier, p.cameraY - this.old.cameraY);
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
    this.wall.tilePositionY = -(play.y + play.height + this.cameraY * unit) % this.wallTile;

    const first = Math.max(0, Math.floor(this.cameraY / TOWER.floorGap));
    for (let floor = first; floor < first + SLOTS; floor++) this.placePlatform(floor);
    // Before the climb starts, the lowest slots may still show floors from the previous run.
    for (const s of this.slots) if (s.floor < first || s.floor >= first + SLOTS) s.image.setVisible(false);

    const firstLabel = Math.max(1, Math.ceil(first / LABEL_EVERY));
    for (let n = firstLabel; n < firstLabel + LABELS; n++) {
      const slot = this.labels[n % LABELS]!, floor = n * LABEL_EVERY;
      const plat = platformAt(this.sim.seed, floor);
      const zone = zoneIndex(floor), gate = ZONES[zone] === floor;
      if (slot.floor !== floor) {
        slot.floor = floor;
        slot.text.set(String(floor));
        slot.gate.setVisible(gate);
        if (gate) slot.gate.setTexture(`zone-${zone}`);
      }
      const x = tower.x + ((plat.left + plat.right) / 2) * unit, y = this.toY(floorY(floor) - PLATFORM_HEIGHT);
      if (gate) slot.gate.setPosition(x, y);
      slot.text.place(gate ? x + ZONE_PLATE.width * 0.38 * unit : x, y + 0.42 * unit);
    }

    const tier = comboTier(p.comboFloors);
    this.fx.draw(tier, this.toX, this.toY);
    if (tier && tier !== this.shownTier) {
      this.shownTier = tier;
      this.path.tint(TIER_COLORS[tier - 1]!);
      this.overdrive.tint(TIER_COLORS[tier - 1]!);
    }
    this.overdrive.draw(p, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k, this.toX, this.toY);
    this.news.draw();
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
    this.path.draw(floor, floorY(floor), left, right, this.toX, this.toY);
    slot.image.setVisible(true).setPosition(this.toX(left - GLOW), this.toY(floorY(floor) + GLOW));
  }
}
