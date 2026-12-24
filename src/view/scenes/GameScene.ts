import Phaser from 'phaser';
import { comboTier } from '../../core/combo';
import { COMBO, MOVE, TOWER, VIEW_HEIGHT } from '../../core/config';
import { AIR } from '../../core/movement';
import { stepSim, type PlayerState, type SimState } from '../../core/simulation';
import { floorY, platformAt, zoneStart } from '../../core/tower';
import { bakeBase } from '../art/baseArt';
import { PlatformView } from '../art/platformArt';
import { bakeLights } from '../art/lightArt';
import { Hero } from '../hero/Hero';
import { padLayout } from '../padLayout';
import { TIER_COLORS, ZONE_LIGHT } from '../palette';
import { Director } from '../scenery/director';
import { FlashGuard } from '../scenery/flash';
import { ZONE_SPECS, type Mix } from '../scenery/zones';
import { Announcer } from './Announcer';
import { BaseScene } from './BaseScene';
import { ComboFx } from './ComboFx';
import { ControlsOverlay } from './ControlsOverlay';
import { Glyphs, type GlyphFont } from './Glyphs';
import { Overdrive } from './Overdrive';
import { PlatformLights } from './PlatformLights';
import { Scenery } from './Scenery';
import { START_TEXTURES } from './StartScene';
import { ZoneGate } from './ZoneGate';

/** Enough pooled platforms for one screen and a bit. */
const SLOTS = Math.ceil(VIEW_HEIGHT / TOWER.floorGap) + 2;
const LABEL_EVERY = 5;
const LABELS = 3;
/** Middle of a floor number below the edge, under the deepest platform. */
const LABEL_UNDER = 1.22;
const RESTART_FADE_MS = 160;
const TOP_TIER = COMBO.tiers[COMBO.tiers.length - 1]!;
/** Above the last threshold its title comes back every so many floors. */
const TOP_AGAIN = 50;
/** What plays while the game waits. */
const QUIET: Mix = { pad: 0.7, beat: 0, bass: 0, arp: 0, lead: 0 };
/** The music follows the director every so many steps. */
const MIX_EVERY = 10;

/** Runs the simulation and draws it. Everything on screen is read from the core state. */
export class GameScene extends BaseScene {
  private sim!: SimState;
  private hero!: Hero;
  private fx!: ComboFx;
  private controls!: ControlsOverlay;
  private readonly look = new Director();
  private readonly flash = new FlashGuard();
  private scenery!: Scenery;
  private slots: PlatformView[] = [];
  private labels: { floor: number; text: Glyphs }[] = [];
  private news!: Announcer;
  private gate!: ZoneGate;
  private path!: PlatformLights;
  private overdrive!: Overdrive;
  private shownTier = 0;
  /** State before the last step, for interpolation. */
  private readonly old = { x: 0, y: 0, cameraY: 0 };
  private cameraY = 0;
  private drop = 0;
  private dropV = 0;

  constructor() { super('game'); }

  override create(): void {
    for (const key of START_TEXTURES) if (this.textures.exists(key)) this.textures.remove(key);
    this.sim = this.app.runs.sim!;
    this.remember();
    this.look.reset(this.player.topFloor);
    this.drop = this.dropV = 0;
    this.app.ui.numbers.reset();
    super.create();
    this.app.describeView = () => `zone ${ZONE_SPECS[this.look.zone]!.id}/${this.look.beat}  layers ${this.look.active}  lights ${this.countLights()}`;
  }

  private get player(): PlayerState { return this.sim.players[0]!; }
  private readonly toX = (x: number): number => this.app.view.layout.tower.x + x * this.app.view.layout.unit;
  private readonly toY = (y: number): number => {
    const { play, unit } = this.app.view.layout;
    return play.y + play.height - (y - this.cameraY) * unit;
  };

  protected build(): void {
    const { layout: l, width, height } = this.app.view;
    const { unit: u, tower, play } = l, { calm, flashes, shake } = this.app.look, { layers, particles } = this.app.quality;
    this.look.limit = layers;
    this.look.reset(this.player.topFloor);
    this.flash.enabled = flashes;

    const small: GlyphFont = { key: 'small-', css: '600 $px "Barlow SC"', size: 0.62 * u, color: '#cbbcff', glow: 0 };
    const big: GlyphFont = { key: 'big-', css: '400 $px "Tilt Neon"', size: 1.7 * u, color: '#ffffff', glow: 0.3 * u };
    bakeLights(this, u);
    bakeBase(this, u, padLayout(this.app.view, false).radius * 2, [small, big]);

    this.scenery = new Scenery(this, l, width, height, this.look, calm, particles);
    this.overdrive = new Overdrive(this, l, calm, particles);
    // Behind the platforms: the letters may be huge and still never hide a place to land.
    this.gate = new ZoneGate(this, l, this.app.texts, calm, this.flash, particles);
    this.gate.reset(this.player.y);
    this.news = new Announcer(this, l, this.app.texts, big, calm, shake);
    this.path = new PlatformLights(this, SLOTS, u, calm);

    this.slots = [];
    const under = Array.from({ length: SLOTS }, () => this.add.image(0, 0, 'light', 'lit').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    for (const light of under) this.slots.push(new PlatformView(this, light, u));
    this.labels = [];
    for (let i = 0; i < LABELS; i++) this.labels.push({ floor: -1, text: new Glyphs(this, small, 5) });
    this.fx = new ComboFx(this, l, height, calm, this.flash, particles);

    this.overdrive.buildAura(this);
    this.shownTier = 0;
    this.hero = new Hero(this, u, calm);
    this.hero.reset(this.player, this.sim.tick === 0);

    // Extra screen above and below the shared slice must not show more of the tower. The city beside it may go on.
    const fog = 1.1 * u, bottom = play.y + play.height, side = 0.45 * u;
    const dark = (frame: string, x: number, y: number, w: number, h: number) => this.add.image(x, y, 'base', frame).setOrigin(0).setDisplaySize(w, h);
    if (play.y > 0) {
      dark('solid', tower.x - side, 0, tower.width + 2 * side, play.y);
      dark('fog', 0, 0, width, play.y + fog).setAlpha(0.7);
    }
    dark('fog', tower.x - side, play.y, tower.width + 2 * side, fog);
    dark('fog', 0, bottom - fog, width, fog).setFlipY(true);
    dark('solid', 0, bottom, width, Math.max(1, height - bottom));

    this.controls = new ControlsOverlay(this, this.app);
    this.draw();
  }

  override update(): void {
    if (this.sim !== this.app.runs.sim) this.restart();
    const { phase } = this.app.session, { music } = this.app.audio, { song } = ZONE_SPECS[this.look.zone]!;
    // While the game waits, the street and the climber still live.
    if (phase === 'countdown' || phase === 'over') {
      this.scenery.step(0);
      this.hero.step(this.player, this.sim.seed, 0);
    }
    // The rules end at the lower edge. The picture lets the climber fall on.
    if (phase === 'over') this.drop += (this.dropV += 0.6) / 60;
    if (phase !== 'running') music.play(song, QUIET);
    for (let i = this.app.stepsThisFrame; i > 0; i--) if (!this.stepOnce()) break;
    if (phase === 'running' && this.sim.tick % MIX_EVERY === 0) music.play(song, this.look.mix);
    this.draw();
  }

  /** A new tower after "play again": the scene stays, only its contents change. */
  private restart(): void {
    this.sim = this.app.runs.sim!;
    this.remember();
    this.look.reset(this.player.topFloor);
    this.drop = this.dropV = 0;
    this.scenery.reset();
    this.flash.reset();
    this.hero.reset(this.player, true);
    this.fx.reset();
    this.app.ui.numbers.reset();
    for (const s of this.slots) s.floor = -1;
    for (const s of this.labels) s.floor = -1;
    this.news.reset();
    this.gate.reset(this.player.y);
    this.path.reset();
    this.overdrive.reset();
    if (!this.app.look.calm) this.cameras.main.fadeIn(RESTART_FADE_MS, 7, 6, 23);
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
      audio.over();
      this.dropV = -p.vy;
      this.app.runEnded();
      return false;
    }
    const oldTier = comboTier(comboFloors);
    if (p.kicked > kicked) {
      audio.kick();
      this.hero.kicked(p);
      this.fx.kick(p.x, p.y, p.vx);
    } else if (floor !== AIR && p.floor === AIR && p.vy > 0 || p.vy > 0 && vy <= 0) {
      audio.jump(Math.abs(p.vx) / MOVE.maxSpeed, p.comboJumps);
      this.hero.jumped(p, oldTier);
      if (comboFloors > 0) this.fx.takeOff(oldTier, p.x, p.y, p.vx);
    } else if (p.floor !== AIR && floor === AIR) {
      audio.land(-vy, Math.abs(p.vx) > 7);
      this.hero.landed(-vy, p);
      if (p.comboFloors > 0) this.path.land(p.floor);
    }
    if (p.wallTicks > wallTicks) {
      audio.bounce(Math.abs(vx) / MOVE.maxSpeed);
      this.hero.bounced();
    }
    if (p.bonus > bonus) {
      if (oldTier) this.news.points(p.bonus - bonus, oldTier);
      else ui.numbers.showBonus(p.bonus - bonus);
      audio.points();
    }
    const tier = comboTier(p.comboFloors);
    const again = comboFloors >= TOP_TIER && Math.floor(p.comboFloors / TOP_AGAIN) > Math.floor(comboFloors / TOP_AGAIN);
    if (tier > oldTier || again) {
      this.news.combo(tier);
      if (this.fx.burst(tier, p.x, p.y)) this.path.wave(p.y);
      audio.tier(tier);
    }
    const letters = this.gate.step(p.x, p.y, this.news.titleOn);
    if (letters) {
      audio.gate(letters);
      if (this.gate.bright === 1) this.path.wave(p.y, ZONE_LIGHT);
      if (this.app.look.shake && !this.app.look.calm) this.scenery.shake();
    }
    // A quicker run-up must be seen: sparks fly from under the feet.
    if (tier && p.floor !== AIR && Math.abs(p.vx) > Math.abs(vx)) this.fx.runUp(tier, this.sim.tick, p.x, p.y, p.vx);
    this.look.step(Math.max(p.topFloor, Math.floor(p.y / TOWER.floorGap)), tier);
    if (this.look.climaxNow) {
      if (this.look.zone === 0) audio.buzz();
      else {
        audio.climax();
        if (this.flash.allow()) this.path.wave(p.cameraY, this.look.accent);
      }
    }
    this.scenery.step(p.cameraY - this.old.cameraY);
    this.flash.step();
    this.hero.step(p, this.sim.seed, tier);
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
    const { unit, tower } = this.app.view.layout;
    const k = this.app.session.alpha;
    this.cameraY = old.cameraY + (p.cameraY - old.cameraY) * k;

    const first = Math.max(0, Math.floor(this.cameraY / TOWER.floorGap));
    for (let floor = first; floor < first + SLOTS; floor++) this.placePlatform(floor);
    // Before the climb starts, the lowest slots may still show floors from the previous run.
    for (const s of this.slots) if (s.floor < first || s.floor >= first + SLOTS) s.hide();

    const firstLabel = Math.max(1, Math.ceil(first / LABEL_EVERY));
    for (let n = firstLabel; n < firstLabel + LABELS; n++) {
      const slot = this.labels[n % LABELS]!, floor = n * LABEL_EVERY;
      const plat = platformAt(this.sim.seed, floor);
      // The first floor of a zone has its name there instead of a number.
      const gate = floor === zoneStart(floor);
      if (slot.floor !== floor) {
        slot.floor = floor;
        slot.text.set(String(floor));
      }
      const x = tower.x + ((plat.left + plat.right) / 2) * unit, y = this.toY(floorY(floor) - LABEL_UNDER);
      slot.text.place(x, y, 1, gate ? 0 : 1);
    }

    const tier = comboTier(p.comboFloors);
    this.scenery.draw(this.cameraY, tier, k, this.toY);
    this.fx.draw(tier, this.look.main, this.toX, this.toY);
    if (tier && tier !== this.shownTier) {
      this.shownTier = tier;
      this.path.tint(TIER_COLORS[tier - 1]!);
      this.overdrive.tint(TIER_COLORS[tier - 1]!);
    }
    this.overdrive.draw(p, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k, this.toX, this.toY);
    this.news.draw();
    this.gate.draw(this.cameraY, this.toX, this.toY);
    this.app.ui.numbers.draw(p, tier);
    this.hero.draw(p, tier, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k - this.drop, k, this.toX, this.toY);
    this.controls.draw(p.buttons);
  }

  /** Lights in use right now, for diagnostics. */
  private countLights(): number {
    return this.children.list.reduce((n, o) => n + (o instanceof Phaser.GameObjects.Image && o.visible && o.texture.key === 'light' ? 1 : 0), 0);
  }

  private placePlatform(floor: number): void {
    const slot = this.slots[floor % SLOTS]!;
    const { left, right } = platformAt(this.sim.seed, floor);
    if (slot.floor !== floor) {
      slot.dress(floor, right - left, floor > 0 && floor === zoneStart(floor));
    }
    this.path.draw(floor, floorY(floor), left, right, this.toX, this.toY);
    slot.place(this.toX(left), this.toX((left + right) / 2), this.toY(floorY(floor)), this.app.look.calm ? 1 : 0.5 + 0.5 * Math.sin(this.sim.tick * 0.06 + floor));
  }
}
