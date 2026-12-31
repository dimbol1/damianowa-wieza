import Phaser from 'phaser';
import { comboTier } from '../../core/combo';
import { DEEP, COMBO, CRUMBLE, MOVE, STEP_HZ, TOWER } from '../../core/config';
import { Button } from '../../core/input';
import { AIR, keepsPress, strikeEvery, wingsSpent } from '../../core/movement';
import { wallsLit } from '../../core/perks';
import { heroOf, is, isMaster } from '../../core/powers';
import type { PlayerState, SimState } from '../../core/simulation';
import { Boost, BOLT_WARN, boltFloor, BUG_WARN, bugFloor, FROST, GUST_WARN, Hazard, hazardNow, HOLE_WARN, isFrozen, METEOR_END, METEOR_WARN, shiftNow } from '../../core/events';
import { Kind, moves, offsetAt, type Platform } from '../../core/elements';
import { floorY, platformAt, zoneIndex, zoneStart } from '../../core/tower';
import { isBest } from '../../meta/looks';
import { ghostFor } from '../../meta/plans';
import { Ghost } from '../hero/Ghost';
import { Hero } from '../hero/Hero';
import { TIER_COLORS, ZONE_LIGHT } from '../palette';
import { Director, swell } from '../scenery/director';
import { FlashGuard } from '../scenery/flash';
import { ZONE_SPECS, type Mix } from '../scenery/zones';
import { Announcer } from './Announcer';
import { BaseScene } from './BaseScene';
import { ComboFx } from './ComboFx';
import { ControlsOverlay } from './ControlsOverlay';
import { bakeAtlases, bigFont, smallFont } from './atlases';
import { EventView } from './EventView';
import { Glyphs } from './Glyphs';
import { Hints } from './Hints';
import { Numbers } from './Numbers';
import { LABEL_EVERY, labelsFor, slotsFor } from '../layout';
import { Overdrive } from './Overdrive';
import { PlatformLights } from './PlatformLights';
import { Scenery } from './Scenery';
import { Track } from './Track';
import { ZoneGate } from './ZoneGate';

/** Middle of a floor number below the edge, under the deepest platform. */
/** Below the rows and crystals of the two highest zones. */
const LABEL_UNDER_DEEP = 1.62;
const LABEL_UNDER = 1.22;
/** The same below the rail of a moving platform. */
const LABEL_UNDER_RAIL = 1.56;
/** How dark the background is behind the bar of gestures. */
const FOOT_DARK = 0.55;
const RESTART_FADE_MS = 160;
const TOP_TIER = COMBO.tiers[COMBO.tiers.length - 1]!;
/** Above the last threshold its title comes back every so many floors. */
const TOP_AGAIN = 50;
/** Steps a crumbling platform holds. */
/** So many jumps before the strike the clock starts to tick. */
const TICKS = 3;
const HOLD = CRUMBLE.holdS * STEP_HZ;
/** What plays while the game waits. */
const QUIET: Mix = { pad: 0.7, beat: 0, bass: 0, arp: 0, lead: 0 };
/** The music follows the director every so many steps. */
const MIX_EVERY = 10;
/** During a climb the next zone gets one portion of work every so many frames. */
const LOAD_EVERY = 4;
/** While nobody climbs, a missing sky is made every so many frames. */
const SKY_EVERY = 10;
/** After a gate the old zone is still on its way out: frames until its pictures are given back. */
const RESTOCK = 330;

/** Runs the simulation and draws it. Everything on screen is read from the core state. */
export class GameScene extends BaseScene {
  private sim!: SimState;
  private hero!: Hero;
  private fx!: ComboFx;
  private controls!: ControlsOverlay;
  private readonly look = new Director();
  private readonly flash = new FlashGuard();
  private scenery!: Scenery;
  private track!: Track;
  private labels: { floor: number; text: Glyphs; shade: Phaser.GameObjects.Image }[] = [];
  private news!: Announcer;
  private gate!: ZoneGate;
  private path!: PlatformLights;
  private overdrive!: Overdrive;
  private numbers!: Numbers;
  private extras!: EventView;
  private ghost!: Ghost;
  private hints!: Hints;
  private shownTier = 0;
  private slots = 0;
  private frame = 0;
  /** The zone whose neighbours are being made, and frames until the stock changes. */
  private stocked = -1;
  private restock = 0;
  /** State before the last step, for interpolation. */
  private readonly old = { x: 0, y: 0, cameraY: 0 };
  private cameraY = 0;
  private drop = 0;
  private dropV = 0;

  constructor() { super('game'); }

  override create(): void {
    this.sim = this.app.runs.sim!;
    this.remember();
    this.look.reset(this.player.topFloor);
    this.drop = this.dropV = 0;
    super.create();
    this.app.describeView = () => `${ZONE_SPECS[this.look.zone]!.id}/${this.look.beat}  layers ${this.look.active}  lights ${this.countLights()}`;
  }

  /** The best climb on this tower comes along, if there is one. */
  private chase(): void { this.ghost.follow(ghostFor(this.app.runs.plan, this.app.saved), this.sim.tick); }
  private get player(): PlayerState { return this.sim.players[0]!; }
  private readonly toX = (x: number): number => this.app.view.layout.tower.x + x * this.app.view.layout.unit;
  private readonly toY = (y: number): number => {
    const { play, unit } = this.app.view.layout;
    return play.y + play.height - (y - this.cameraY) * unit;
  };

  protected build(): void {
    const { layout: l, width, height } = this.app.view;
    const { unit: u, play, foot } = l, { calm, flashes, shake, contrast } = this.app.look, { layers, particles } = this.app.quality, { stock } = this.app;
    this.look.limit = layers;
    this.slots = slotsFor(l.tall);
    this.look.reset(this.player.topFloor);
    this.flash.enabled = flashes;

    const small = smallFont(u), big = bigFont(u);
    bakeAtlases(this, this.app, this.app.climber);
    this.stocked = zoneIndex(this.player.topFloor);
    // After a fall the picture may be drawn anew piece by piece: all at once took 0.3 s and half as much memory again.
    if (this.app.session.phase === 'over') stock.later(this.stocked); else stock.ready(this.stocked);
    this.restock = 0;

    this.scenery = new Scenery(this, l, width, height, this.look, calm, this.app.quality, { store: stock.pictures, skies: stock.skies, guard: this.flash });
    this.track = new Track(this, l, height, this.slots, calm, particles, contrast);
    // Everything so far goes on behind the bar of gestures.
    const behind = this.children.list.slice();
    this.overdrive = new Overdrive(this, l, calm, particles);
    // Behind the platforms: the letters may be huge and still never hide a place to land.
    this.gate = new ZoneGate(this, l, this.app.texts, calm, this.flash, particles, stock.painter);
    this.gate.reset(this.player.y);
    this.news = new Announcer(this, l, this.app.texts, big, calm, shake);
    this.path = new PlatformLights(this, this.slots, u, calm);

    // Both behind the platforms, so they never hide an edge.
    this.hints = new Hints(this, this.app);
    this.ghost = new Ghost(this);
    this.chase();
    this.extras = new EventView(this, l, calm, contrast, this.flash);
    this.extras.moved = (plat) => this.movedAt(plat);
    this.track.buildPlatforms(this);
    this.track.reset(this.player.y);
    this.labels = [];
    const shades = Array.from({ length: labelsFor(this.slots) }, () => this.add.image(0, 0, 'base', 'shade').setVisible(false));
    for (const shade of shades) this.labels.push({ floor: -1, text: new Glyphs(this, small, 5), shade });
    this.extras.buildFront(this, this.slots);
    this.fx = new ComboFx(this, l, height, calm, this.flash, particles);

    this.overdrive.buildAura(this);
    this.shownTier = 0;
    this.hero = new Hero(this, u, calm, this.app.climber, particles);
    this.hero.reset(this.player, this.sim.tick === 0);
    this.hero.onRelease = () => this.app.audio.zap();

    // The view gets darker at its upper and lower edge.
    const fog = 1.1 * u, bottom = play.height;
    const dark = (frame: string, x: number, y: number, w: number, h: number) => this.add.image(x, y, 'base', frame).setOrigin(0).setDisplaySize(w, h);
    dark('fog', 0, 0, width, fog);
    dark('fog', 0, bottom - fog, width, fog).setFlipY(true).setAlpha(foot > 0 ? FOOT_DARK : 1);

    this.controls = new ControlsOverlay(this, this.app);
    this.numbers = new Numbers(this, this.app.view);
    if (foot > 0) {
      // A window of its own onto the same scenery: the tower goes on behind the bar, platforms end at the line of no return.
      const shade = dark('solid', 0, bottom, width, foot).setAlpha(FOOT_DARK), seen = new Set<unknown>([...behind, ...this.fx.walls, this.extras.dark, shade]);
      this.cameras.main.setSize(width, bottom);
      this.cameras.add(0, bottom, width, foot).setScroll(0, bottom).ignore(this.children.list.filter((o) => !seen.has(o)));
    }
    this.draw();
  }

  override update(): void {
    if (this.sim !== this.app.runs.sim) this.restart();
    this.frame++;
    this.stockUp();
    const { phase } = this.app.session, { music } = this.app.audio, { song } = ZONE_SPECS[this.look.zone]!;
    // While the game waits, the street and the climber still live.
    if (phase === 'countdown' || phase === 'over') {
      for (let i = this.app.idleSteps; i > 0; i--) { this.scenery.step(0); this.hero.step(this.player, this.sim.seed, 0); }
    }
    // The rules end at the lower edge. The picture lets the climber fall on.
    if (phase === 'over') for (let i = this.app.idleSteps; i > 0; i--) this.drop += (this.dropV += 0.6) / 60;
    if (phase !== 'running') music.play(song, QUIET);
    for (let i = this.app.stepsThisFrame; i > 0; i--) if (!this.stepOnce()) break;
    if (phase === 'running' && this.sim.tick % MIX_EVERY === 0) music.play(song, this.look.mix);
    this.draw();
  }

  /** Work for the next zone, in small portions. While nobody climbs there is more time for it. */
  private stockUp(): void {
    const { stock, session: { phase }, frameLog } = this.app, { zone } = this.look;
    if (phase !== 'running') {
      // Fewer frames than in a climb, so more in each of them.
      let left = false;
      for (let i = Math.max(1, this.app.idleSteps); i > 0; i--) left = stock.portion();
      if (!left && this.frame % SKY_EVERY === 0) stock.skies.prepareNext();
      return;
    }
    if (zone !== this.stocked && this.restock === 0) this.restock = RESTOCK;
    if (this.restock > 0 && --this.restock === 0) { this.stocked = zone; stock.want(zone, this.scenery.shows); }
    // Never two portions in one frame.
    if (this.frame % LOAD_EVERY === 0 && stock.portion() || this.frame % LOAD_EVERY === LOAD_EVERY / 2 && this.gate.portion()) frameLog.mark('load');
  }

  /** A new tower after "play again": the scene stays, only its contents change. */
  private restart(): void {
    this.sim = this.app.runs.sim!;
    this.remember();
    this.chase();
    this.hints.reset();
    this.look.reset(this.player.topFloor);
    this.drop = this.dropV = 0;
    this.scenery.reset();
    this.stocked = zoneIndex(this.player.topFloor);
    this.restock = 0;
    this.app.stock.ready(this.stocked);
    this.flash.reset();
    this.hero.reset(this.player, true);
    this.fx.reset();
    this.numbers.reset();
    this.extras.reset();
    this.track.reset(this.player.y);
    for (const s of this.labels) s.floor = -1;
    this.news.reset();
    this.gate.reset(this.player.y);
    this.path.reset();
    this.overdrive.reset();
    if (!this.app.look.calm) for (const c of this.cameras.cameras) c.fadeIn(RESTART_FADE_MS, 7, 6, 23);
  }

  /** Returns false when the run is over. */
  private stepOnce(): boolean {
    const { audio, input, runs, frameLog } = this.app;
    const p = this.player;
    this.remember();
    const { floor, vx, vy, wallTicks, comboFloors, bonus, kicked, crackFloor, crackTicks, lastFloor, rescues, undo, power, boost, boostFloor, hazardFloor, hazardTicks, buttons } = p;
    const target = boltFloor(p, this.sim.seed), hazard = hazardNow(p, this.sim.seed);
    runs.step(input.sample(this.sim.tick, 0));
    this.ghost.step(this.sim.tick);
    this.app.tips.step(p);
    if (p.alive === 0) {
      audio.over();
      this.dropV = -p.vy;
      this.app.runEnded();
      this.app.stock.want(zoneIndex(this.app.runs.startFloor), this.scenery.shows, true);
      return false;
    }
    const oldTier = comboTier(comboFloors);
    // Every press in the air gets an answer at once, also one that has to wait or comes too late.
    if ((p.buttons & ~buttons & Button.Jump) !== 0 && floor === AIR && p.floor === AIR) {
      if (keepsPress(p)) { audio.wingsReady(); this.hero.ready(); this.fx.wings(p.x, p.y, true); }
      else if (wingsSpent(p, this.sim.seed, this.sim.tick)) { audio.wingsSpent(); this.fx.wings(p.x, p.y, false); }
    }
    const used = p.power > power, taken = p.boostFloor > boostFloor;
    if (used && is(p, 'owl')) {
      audio.strike();
      this.track.jumped(lastFloor, p.x, platformAt(this.sim.seed, lastFloor).kind);
      this.hero.struck(p, oldTier);
      this.fx.rescue(p.x, p.y);
    } else if (used && (is(p, 'dragon') || is(p, 'paper'))) {
      audio.beat();
      this.hero.beat();
      this.fx.takeOff(oldTier + 1, p.x, p.y, p.vx);
    } else if (boost === Boost.Dust && p.boost === 0) {
      audio.beat();
      this.hero.jumped(p, oldTier);
      this.fx.takeOff(oldTier + 3, p.x, p.y, p.vx);
    } else if (taken && p.boost === Boost.Chimney) {
      audio.rescue();
      this.hero.jumped(p, oldTier);
      this.fx.rescue(p.x, p.y);
    } else if (p.rescues > rescues || p.undo < undo) {
      audio.rescue();
      this.hero.kicked(p);
      this.fx.rescue(p.x, p.y);
      // The first Second Chance keeps the combo: then there is nothing to mourn.
      if (comboFloors > 0 && p.comboFloors === 0) { audio.comboOver(); this.numbers.showOver(); }
    } else if (p.kicked > kicked) {
      audio.kick();
      this.hero.kicked(p);
      this.fx.kick(p.x, p.y, p.vx);
    } else if (floor !== AIR && p.floor === AIR && p.vy > 0 || p.vy > 0 && vy <= 0) {
      // Below 0 on the way up after a rescue: then only stars or a wall can throw him higher.
      const kind = lastFloor < 0 ? Kind.Plain : platformAt(this.sim.seed, lastFloor).kind;
      if (kind === Kind.Spring) audio.spring();
      this.track.jumped(lastFloor, p.x, kind);
      audio.jump(Math.abs(p.vx) / MOVE.maxSpeed, p.comboJumps);
      this.hero.jumped(p, oldTier);
      if (comboFloors > 0) this.fx.takeOff(oldTier, p.x, p.y, p.vx);
    } else if (p.floor !== AIR && floor === AIR) {
      audio.land(-vy, Math.abs(p.vx) > 7);
      this.hero.landed(-vy, p);
      this.track.land(p.floor, p.x, -vy);
      frameLog.mark('land');
      if (p.comboFloors > 0) this.path.land(p.floor);
      if (used) audio.stumble();
      // The clock is heard before it strikes: three jumps, each tick higher than the one before.
      const every = strikeEvery(p), left = every - (p.comboJumps % every);
      if (is(p, 'owl') && p.comboJumps > 0 && left <= TICKS) audio.tick(TICKS - left);
    }
    if (isMaster(p.perks)) {
      // The basic one has his power all the time: every fourth jump of a combo shows it.
      const basic = heroOf(p.perks) === null && floor !== AIR && p.floor === AIR && p.vy > 0 && comboFloors > 0 && p.comboJumps % 4 === 0;
      if (used || basic) this.fx.master(p.x, p.y, isBest(this.app.climber.skin));
    }
    if (taken) {
      if (p.boost !== Boost.Chimney) { audio.points(); this.fx.takeOff(4, p.x, p.y + 0.6, p.vx); }
      // It lies there for whoever comes by, and does not touch the boost at work.
      if (platformAt(this.sim.seed, p.boostFloor).boost === Boost.Undo) this.numbers.showUndo(); else this.numbers.showBoost();
    }
    this.hazardSounds(p, hazard, hazardFloor, hazardTicks + 1);
    if (target >= 0 && hazardTicks + 1 === BOLT_WARN) { this.extras.strike(target); audio.thunder(0.7); }
    if (target >= 0 && hazardTicks + 1 >= BOLT_WARN && p.floor === target && p.hazardFloor === AIR) { audio.stumble(); this.fx.kick(p.x, p.y, p.vx || 1); }
    if (p.wallTicks > wallTicks) {
      audio.bounce(Math.abs(vx) / MOVE.maxSpeed);
      this.hero.bounced();
    }
    if (p.bonus > bonus) {
      if (oldTier) this.news.points(p.bonus - bonus, oldTier);
      else this.numbers.showBonus(p.bonus - bonus);
      // After a rescue the points come with the sound of the end.
      if (p.lastFloor !== AIR || lastFloor === AIR) audio.points();
    }
    const tier = comboTier(p.comboFloors);
    const again = comboFloors >= TOP_TIER && Math.floor(p.comboFloors / TOP_AGAIN) > Math.floor(comboFloors / TOP_AGAIN);
    if (tier > oldTier || again) {
      this.news.combo(tier);
      if (this.fx.burst(tier, p.x, p.y)) this.path.wave(p.y);
      audio.tier(tier);
    }
    if (p.crackFloor !== AIR && p.crackFloor !== crackFloor) audio.crack();
    else if (p.crackFloor === crackFloor && crackTicks < HOLD && p.crackTicks >= HOLD) {
      const { left, right } = platformAt(this.sim.seed, crackFloor);
      this.track.collapsed(crackFloor, left, right);
      audio.collapse();
    }
    const letters = this.gate.step(p.x, p.y, this.news.titleOn);
    if (letters) {
      frameLog.mark('gate');
      audio.gate(letters);
      this.track.wake();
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
        const bright = this.flash.allow();
        if (bright) this.path.wave(p.cameraY, this.look.accent);
        if (this.look.bolts) this.scenery.strike(true, bright);
      }
    }
    if (this.scenery.struck) audio.thunder(this.scenery.struck);
    this.scenery.step(p.cameraY - this.old.cameraY);
    this.track.step(p.cameraY + this.app.view.layout.tall);
    this.flash.step();
    this.hero.step(p, this.sim.seed, tier);
    this.fx.step();
    this.extras.step(p, this.sim.seed);
    this.news.step();
    this.path.step(p.comboFloors > 0);
    this.overdrive.step(tier, p.cameraY - this.old.cameraY);
    return true;
  }

  /** `hazard`, `floor`: what was at work before this step, `ticks`: its time now. The lightning has its own lines above. */
  private hazardSounds(p: PlayerState, hazard: number, floor: number, ticks: number): void {
    const { audio } = this.app, now = hazardNow(p, this.sim.seed);
    // Frost makes no sound until it is ice.
    if (p.hazardFloor !== AIR && p.hazardFloor !== floor && now !== Hazard.Frost) audio.crack();
    if (hazard === Hazard.Frost && ticks === FROST && p.hazardTicks === FROST) audio.crack();
    if (hazard === Hazard.Gust && ticks === GUST_WARN || hazard === Hazard.Hole && ticks === HOLE_WARN || hazard === Hazard.Meteor && ticks === METEOR_WARN) audio.beat();
    if (hazard === Hazard.Bug && ticks === BUG_WARN) {
      const at = bugFloor(p, this.sim.seed), { left, right } = platformAt(this.sim.seed, at);
      audio.crack();
      this.track.collapsed(at, left, right);
    }
    if (hazard === Hazard.Meteor && now === 0 && ticks > METEOR_WARN && ticks < METEOR_END) { audio.stumble(); this.fx.kick(p.x, p.y + 0.8, p.vx || 1); }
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

    this.track.tone(this.look.night, this.look.main, this.look.accent);
    this.track.crash = swell(this.look.climax);
    this.extras.begin();
    const first = Math.max(0, Math.floor(this.cameraY / TOWER.floorGap));
    for (let floor = first; floor < first + this.slots; floor++) this.placePlatform(floor);
    // Before the climb starts, the lowest slots may still show floors from the previous run.
    for (const s of this.track.platforms) if (s.floor < first || s.floor >= first + this.slots) s.hide();

    const firstLabel = Math.max(1, Math.ceil(first / LABEL_EVERY));
    for (let n = firstLabel; n < firstLabel + this.labels.length; n++) {
      const slot = this.labels[n % this.labels.length]!, floor = n * LABEL_EVERY;
      const plat = platformAt(this.sim.seed, floor), moved = this.movedAt(plat) + shiftNow(p, this.sim.seed, floor, plat);
      // The first floor of a zone has its name there instead of a number.
      const gate = floor === zoneStart(floor);
      if (slot.floor !== floor) {
        slot.floor = floor;
        slot.text.set(String(floor));
      }
      const x = tower.x + ((plat.left + plat.right) / 2 + moved) * unit, y = this.toY(floorY(floor) - (moves(plat) ? LABEL_UNDER_RAIL : floor >= DEEP.from && plat.kind === Kind.Plain ? LABEL_UNDER_DEEP : LABEL_UNDER));
      slot.text.place(x, y, 1, gate ? 0 : 1);
      slot.shade.setVisible(!gate).setPosition(x, y).setDisplaySize(3 * unit, 1.5 * unit).setTint(this.look.night).setAlpha(0.55);
    }

    this.extras.draw(p, this.sim.seed, k, this.toX, this.toY);
    this.ghost.draw(k, this.toX, this.toY);
    this.hints.draw(this.app.tips, this.cameraY, this.toX, this.toY);
    const tier = comboTier(p.comboFloors);
    this.scenery.draw(this.cameraY, tier, k, this.toY);
    this.track.draw(this.cameraY, this.look.energy, this.toX, this.toY);
    this.fx.draw(tier, wallsLit(p.perks, p.comboFloors), this.look.main, this.toX, this.toY);
    if (tier && tier !== this.shownTier) {
      this.shownTier = tier;
      this.path.tint(TIER_COLORS[tier - 1]!);
      this.overdrive.tint(TIER_COLORS[tier - 1]!);
    }
    this.overdrive.draw(p, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k, this.toX, this.toY);
    this.news.draw();
    this.gate.draw(this.cameraY, this.toX, this.toY);
    if (this.app.session.phase === 'running') this.numbers.draw(p, tier);
    else this.numbers.hide();
    this.hero.draw(p, tier, old.x + (p.x - old.x) * k, old.y + (p.y - old.y) * k - this.drop, k, this.toX, this.toY);
    this.controls.draw(p.buttons);
  }

  /** Lights in use right now, for diagnostics. */
  private countLights(): number {
    return this.children.list.reduce((n, o) => n + (o instanceof Phaser.GameObjects.Image && o.visible && o.texture.key === 'light' ? 1 : 0), 0);
  }

  private placePlatform(floor: number): void {
    const p = this.player, plat = platformAt(this.sim.seed, floor), moved = this.movedAt(plat) + shiftNow(p, this.sim.seed, floor, plat), { tick } = this.sim;
    if (plat.kind === Kind.Gap) this.path.skip(floor);
    else this.path.draw(floor, floorY(floor), plat.left + moved, plat.right + moved, this.toX, this.toY);
    const way = moves(plat) ? offsetAt(plat, tick + 1) - offsetAt(plat, tick) : 0;
    this.track.drawPlatform(this.track.platforms[floor % this.slots]!, floor, plat, moved, way, isFrozen(p, this.sim.seed, floor), p.crackFloor, p.crackTicks, this.toX, this.toY);
    this.extras.platform(floor, plat, moved, p, this.sim.seed, this.toX, this.toY);
  }
  /** Between the last two steps, like the player who may be standing on it. */
  private movedAt(plat: Platform): number {
    if (!moves(plat)) return 0;
    const { tick } = this.sim, now = offsetAt(plat, tick);
    if (tick === 0) return now;
    const before = offsetAt(plat, tick - 1);
    return before + (now - before) * this.app.session.alpha;
  }
}
