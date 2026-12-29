import Phaser from 'phaser';
import { MOVE } from '../../core/config';
import { Button } from '../../core/input';
import { AIR } from '../../core/movement';
import { Rng } from '../../core/rng';
import { createSim } from '../../core/simulation';
import { heroOfLook, type Skin } from '../../meta/looks';
import { bakeAtlas, type Drawing } from '../art/atlas';
import { bake } from '../art/bake';
import { heroDrawings } from '../art/heroArt';
import { echoDrawings } from '../art/heroPicture';
import { basicLights } from '../art/lightArt';
import { CHARGE, CREEPS, drawCreep, drawLogo, drawStrike, fork, LOGO, STRIKES, TIP } from '../art/logoArt';
import { showDrawings } from '../art/shows';
import { drawStage, stageOf, type Stage } from '../art/startArt';
import { Hero } from '../hero/Hero';
import { NEON } from '../palette';
import { FlashGuard, SIGN_FLICKER } from '../scenery/flash';
import type { Mix } from '../scenery/zones';
import { ZONE_SPECS } from '../scenery/zones';
import { bakeAtlases } from './atlases';
import { BaseScene } from './BaseScene';
import { ZoneShow } from './ZoneShow';

/** Only needed here: given back when the climb begins. */
export const START_TEXTURES = ['start-stage', 'start-logo', 'start-fx', 'start-base', 'start-light'] as const;
/** One tower unit of the climber, in units of the stage: twice as big as in the tower. */
const BODY = 66;
/** Lights of the button and of the logo are as big as if they belonged to somebody of this size. */
const LIGHT = 102;
/** Characters are wider than the night climber. They get smaller, so wings do not hide the logo. */
const SMALLER: Partial<Record<Skin, number>> = { paper: 0.9, golem: 0.9, owl: 0.88, dragon: 0.8 };
/** Steps of one jump from step to step and of the breath after it. */
const JUMP = 44, BREATH = 13;
/** How long he plays with the spark after every round: all tosses and one bite. */
const PLAY = 214;
/** Jumps here are slower than in the tower. This is what the poses get, so they look the same. */
const QUICKER = 4;
/** From the tap to the tower, where 3-2-1 is already counting. */
const LEAVE_MS = 380;
/** His trail is as bright as in a combo of this threshold. */
const SHINE = 5;
const GLOW_STEPS = 120;
/** Steps between two discharges of the logo, and how long one of them fades. */
const STRIKE_EVERY = [130, 250] as const, STRIKE = 22;
const CREEP = 9;
const MENU_MUSIC: Mix = { pad: 0.75, beat: 0, bass: 0, arp: 0.25, lead: 0 };
/** On this screen the climber of the night wears the colours of the logo. */
const MIDNIGHT = { boot: NEON.magenta, sole: '#ffd0f0', bootBack: '#a8006f', soleBack: '#c98fb4', belt: NEON.magenta, visor: [NEON.lime, NEON.lime, '#fbffe0'] } as const;
const BLAST = { width: 70, height: 200 } as const;

type Image = Phaser.GameObjects.Image;
const ADD = Phaser.BlendModes.ADD;

export class StartScene extends BaseScene {
  private shownAt = 0;
  /** Only the gallery shows a zone. Null: the start screen, or a zone still hidden there. */
  private show: ZoneShow | null = null;
  private frame = 0;
  private age = 0;
  private stage!: Stage;
  /** Picture pixels in a unit of the stage. */
  private px = 1;
  /** `BODY` of whoever is climbing. */
  private body: number = BODY;
  private back!: Image;
  private logo!: Image;
  private creeps: Image[] = [];
  private strikes: Image[] = [];
  private bloom!: Image;
  private blast!: Image;
  private button!: Image;
  private ring!: Image;
  private hero!: Hero;
  private guard = new FlashGuard();
  private readonly rng = new Rng(11);
  private strikeIn = 90;
  private strikeLeft = 0;
  private struck = 0;
  private landed = 0;
  /** The step he stands on or jumps from, and time in the jump (below 0: still standing). */
  private at = 0;
  private t = -30;
  /** Somebody who only stands: the climber waits for the player. */
  private idle = createSim(0, [0]);
  private leftAt = 0;

  constructor() { super('start'); }

  override create(): void {
    this.shownAt = performance.now();
    this.leftAt = 0;
    super.create();
    this.events.once('shutdown', () => {
      this.children.removeAll(true);
      for (const key of START_TEXTURES) if (this.textures.exists(key)) this.textures.remove(key);
    });
  }

  private get gallery(): number | null { return this.app.showcase; }

  protected build(): void {
    this.frame = 0;
    this.show = null;
    const { app } = this, zone = this.gallery;
    app.stock.menu(zone ?? app.highestZone);
    if (zone !== null) {
      if (zone >= 0) this.show = new ZoneShow(this, app, zone, false);
      return;
    }
    const { width, height, dpr, layout, safe } = app.view, { calm, flashes } = app.look, px = this.px = app.menuUnit * dpr;
    const s = this.stage = stageOf(width / px, height / px, safe.top / px, layout.foot / px);
    this.guard = new FlashGuard(flashes);
    this.age = this.landed = this.strikeLeft = 0;
    this.strikeIn = 90;
    // What the climb needs is ready before the button is pressed.
    bakeAtlases(this, app);
    bake(this, 'start-stage', width, height, (c) => drawStage(c, px, s, app.highestZone, new Rng(2024)));
    bake(this, 'start-logo', LOGO.width * px, LOGO.height * px, (c) => drawLogo(c, px));
    const box = { width: CHARGE.width * px, height: CHARGE.height * px }, sparks: Drawing[] = [];
    for (let i = 0; i < CREEPS; i++) sparks.push({ name: `creep-${i}`, ...box, draw: (c) => drawCreep(c, px, i) });
    for (let i = 0; i < STRIKES; i++) sparks.push({ name: `strike-${i}`, ...box, draw: (c) => drawStrike(c, px, i) });
    sparks.push({ name: 'blast', width: BLAST.width * px, height: BLAST.height * px, draw: (c) => { c.scale(px, px); fork(c, px, new Rng(5), [35, 4], [35, 196], 5, NEON.lime, 0.16, 3); } });
    bakeAtlas(this, 'start-fx', sparks);
    const { skin, trail } = app.dress, u = (this.body = BODY * (SMALLER[heroOfLook(skin) ?? 'night'] ?? 1)) * px;
    bakeAtlas(this, 'start-light', [...basicLights(u), ...showDrawings(u, skin)], skin);
    bakeAtlas(this, 'start-base', [...heroDrawings(u, skin, trail, skin === 'night' ? MIDNIGHT : undefined), ...echoDrawings(u, skin)], `${skin} ${trail}`);

    const light = (color: string): Image => this.add.image(0, 0, 'start-light', 'glow').setBlendMode(ADD).setTint(parseInt(color.slice(1), 16)).setAlpha(0);
    this.back = this.add.image(0, 0, 'start-stage').setOrigin(0);
    this.button = light(NEON.lime).setPosition(s.play[0] * px, s.play[1] * px).setScale((1.12 * LIGHT) / this.body);
    this.ring = light(NEON.cyan).setScale(0.7, 0.22);
    const lx = s.logo[0] * px, ly = s.logo[1] * px;
    this.bloom = light(NEON.lime).setPosition(lx + (CHARGE.x + CHARGE.width / 2) * px, ly + (CHARGE.y + CHARGE.height / 2) * px).setScale((1.05 * LIGHT) / this.body);
    this.logo = this.add.image(lx, ly, 'start-logo').setOrigin(0);
    const over = (name: string): Image => this.add.image(lx + CHARGE.x * px, ly + CHARGE.y * px, 'start-fx', name).setOrigin(0).setBlendMode(ADD).setAlpha(0);
    this.creeps = Array.from({ length: CREEPS }, (_, i) => over(`creep-${i}`));
    this.strikes = Array.from({ length: STRIKES }, (_, i) => over(`strike-${i}`));
    this.blast = this.add.image(0, 0, 'start-fx', 'blast').setOrigin(0.5, 0).setBlendMode(ADD).setVisible(false);
    this.idle = createSim(0, [0]);
    this.at = 0;
    this.t = -30;
    this.stand();
    this.hero = new Hero(this, u, calm, app.dress, app.quality.particles, 'start-');
    this.hero.reset(this.idle.players[0]!, calm);
    this.glimmer(0);
  }

  private readonly toX = (x: number): number => x * this.body * this.px;
  private readonly toY = (y: number): number => (this.stage.floor - y * this.body) * this.px;
  /** Where his feet stand on a step, tower units of his own. */
  private place(i: number): readonly [number, number] {
    const { x, y, wide } = this.stage.steps[i]!;
    return [(x + wide / 2) / this.body, (this.stage.floor - y) / this.body];
  }
  private stand(): void {
    const p = this.idle.players[0]!;
    [p.x, p.y] = this.place(this.at);
    p.vx = p.vy = 0;
    p.floor = 0;
  }

  override update(): void {
    const { app } = this, { stock, audio } = app;
    if (this.leftAt) { this.goAway(); return; }
    const zone = Math.max(0, this.gallery ?? app.highestZone), steps = app.idleSteps;
    // Nothing moves fast here, so the next pictures and skies may take a little of every frame.
    this.frame++;
    for (let i = Math.max(1, steps); i > 0; i--) stock.portion();
    if (this.frame === 2 && this.show) for (const l of ZONE_SPECS[zone]!.beats[0]!.layers) if (l?.mode === 'sky') stock.skies.prepare(l.art);
    if (this.frame > 45 && this.frame % 10 === 0) stock.skies.prepareNext();
    if (this.frame === 30) stock.menuMusic(zone);
    audio.music.play(ZONE_SPECS[zone]!.song, MENU_MUSIC);
    if (this.show) { this.show.update(steps); return; }
    if (this.gallery !== null) return;
    for (let i = steps; i > 0; i--) this.stepOnce();
    const p = this.idle.players[0]!;
    this.hero.draw(p, app.look.calm ? 0 : SHINE, p.x, p.y, 1, this.toX, this.toY);
    this.glimmer(performance.now() - this.shownAt);
  }

  /** One step of 60 Hz. */
  private stepOnce(): void {
    const p = this.idle.players[0]!, { calm } = this.app.look;
    this.age++;
    this.guard.step();
    if (this.landed > 0) this.landed--;
    p.buttons = 0;
    if (!calm) this.leap();
    this.hero.step(p, 0, p.floor === AIR ? SHINE : 0);
    if (this.strikeLeft > 0) this.strikeLeft--;
    if (calm || --this.strikeIn > 0) return;
    this.strikeIn = STRIKE_EVERY[0] + this.rng.int(STRIKE_EVERY[1] - STRIKE_EVERY[0]);
    if (this.guard.allow()) { this.struck = this.rng.int(STRIKES); this.strikeLeft = STRIKE; }
  }

  /** Round and round over the steps, with a break for the spark. */
  private leap(): void {
    const p = this.idle.players[0]!, count = this.stage.steps.length;
    if (++this.t < 0) return;
    const next = (this.at + 1) % count, [x0, y0] = this.place(this.at), [x1, y1] = this.place(next);
    if (this.t === 0) {
      p.vx = ((x1 - x0) / JUMP) * 60 * QUICKER;
      p.vy = 0.5 * MOVE.gravity;
      p.floor = AIR;
      // Whatever he was playing with flies away.
      p.buttons = Button.Jump;
      this.hero.jumped(p, 0);
      return;
    }
    if (this.t >= JUMP) {
      this.at = next;
      this.stand();
      this.hero.landed(9, p);
      this.landed = 18;
      this.ring.setPosition(this.toX(p.x), this.toY(p.y));
      if (next === 0) this.hero.rest();
      this.t = next === 0 ? -PLAY : -BREATH;
      return;
    }
    const k = this.t / JUMP, high = 0.55 + Math.max(0, y1 - y0) * 0.25;
    p.x = x0 + (x1 - x0) * k;
    p.y = y0 + (y1 - y0) * k + 4 * high * k * (1 - k);
    p.vy = ((y1 - y0 + 4 * high * (1 - 2 * k)) / JUMP) * 60 * QUICKER;
  }

  /** All the light that moves. `ms` since the screen appeared. */
  private glimmer(ms: number): void {
    const { calm } = this.app.look;
    let on = Math.min(1, ms / 500);
    if (!calm && this.app.look.flashes) { on = 0; for (const [at, level] of SIGN_FLICKER.name) if (ms >= at) on = level; }
    this.logo.setAlpha(0.25 + 0.75 * on);
    // Two pictures of the current at a time: one comes as the other goes, so it creeps and never flashes.
    const beat = this.age / CREEP, now = Math.floor(beat) % CREEPS, k = beat % 1;
    this.creeps.forEach((c, i) => c.setAlpha(on * (calm ? (i ? 0 : 0.6) : i === now ? 0.9 * (1 - k) + 0.1 : i === (now + 1) % CREEPS ? 0.9 * k : 0)));
    const s = this.strikeLeft / STRIKE;
    this.strikes.forEach((c, i) => c.setAlpha(on * (i === this.struck ? s * (2 - s) : 0)));
    this.bloom.setAlpha(on * (0.2 + (calm ? 0 : 0.05 * Math.sin(this.age * 0.07)) + 0.16 * s));
    this.button.setAlpha(calm ? 0.55 : 0.5 + 0.28 * Math.sin((this.age / GLOW_STEPS) * Math.PI * 2));
    this.ring.setAlpha((this.landed / 18) * 0.8);
  }

  /** The button was pressed: lightning strikes the climber, he shoots up, and the picture sinks off the tower that is already there below. */
  leave(): void {
    if (this.gallery !== null || !this.stage || !this.hero) { this.scene.stop(); return; }
    this.leftAt = performance.now();
    const p = this.idle.players[0]!;
    this.t = p.y;
    p.vx = 0; p.vy = 20;
    p.floor = AIR;
    p.buttons = Button.Jump;
    if (!this.app.look.calm) {
      const { logo } = this.stage, x = (logo[0] + TIP.x) * this.px, y = (logo[1] + TIP.y) * this.px, tx = this.toX(p.x), ty = this.toY(p.y + 1.1), long = Math.hypot(tx - x, ty - y);
      this.blast.setVisible(this.guard.allow()).setPosition(x, y).setRotation(Math.atan2(ty - y, tx - x) - Math.PI / 2).setDisplaySize(BLAST.width * this.px, Math.max(1, long));
    }
  }
  private goAway(): void {
    const p = this.idle.players[0]!, { calm } = this.app.look, k = Math.min(1, (performance.now() - this.leftAt) / LEAVE_MS), { height } = this.app.view;
    if (k >= 1) { this.scene.stop(); return; }
    const sunk = calm ? 0 : k * k * height * 0.55, alpha = 1 - k * k * (3 - 2 * k);
    this.back.setY(sunk).setAlpha(alpha);
    this.logo.setAlpha(alpha).setY(this.stage.logo[1] * this.px + sunk);
    for (const c of [...this.creeps, ...this.strikes, this.bloom, this.button, this.ring]) c.setAlpha(0);
    this.blast.setAlpha(Math.max(0, 1 - k * 2.6));
    if (calm) { this.hero.fade(alpha); return; }
    this.hero.step(p, 0, 2);
    p.buttons = 0;
    p.y = this.t + 9 * k * k + 1.4 * k;
    this.hero.draw(p, 3, p.x, p.y, 1, this.toX, this.toY);
  }
}
