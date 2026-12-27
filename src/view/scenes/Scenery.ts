import Phaser from 'phaser';
import { CAMERA, STEP_HZ, TOWER, ZONES } from '../../core/config';
import { floorY } from '../../core/tower';
import { bake } from '../art/bake';
import { SOFT, GLOW_SIZE } from '../art/lightArt';
import { artHeight, SCENERY_ARTS, type Stage } from '../art/sceneryArt';
import { drawCreep, drawLogo, CHARGE, LOGO } from '../art/logoArt';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import type { Quality } from '../quality';
import { MAX_LAYERS, swell, type Director } from '../scenery/director';
import { SIGN_FLICKER, type FlashGuard } from '../scenery/flash';
import type { PictureStore } from '../scenery/store';
import type { LayerSpec } from '../scenery/zones';
import { Stars } from './Stars';
import { RISE_MOST, SkyState, type SkyPainter } from '../sky/SkyPainter';

type Image = Phaser.GameObjects.Image;

const DRONES = 5;
const FIREWORKS = 6;
/** Steps between two shows of one firework, and how long it lives. */
const FIRE_ROUND = 200, FIRE_LIFE = 95;
/** Warm lights only: cold ones belong to the gates. */
const FIRE_COLORS = [0xffc46b, 0xff5fc0, 0xffffff, 0xff7a5c, 0xc46bff, 0xffe27a];
const METEORS = 5;
/** Steps between two falls of one star, and how long it is seen. */
const METEOR_ROUND = 260, METEOR_LIFE = 46;
/** Floors until the computed sky has sunk as far as it goes, roughly. */
const RISE_SOFT = 90;
/** Lightning gets weaker by this share in every step: one flash, never a flicker. */
const BOLT_FADE = 0.93;
const DUST = 12;
/** A still picture may sink this far at most, so the sky never ends. Nearer ones may leave the screen. */
const SKY_ROOM = 6;
const SKY_DEPTH = 0.1;
const SIGN_WIDTH = 8.4;
/** Middle of the sign of the game above the street, tower units. */
const SIGN_Y = 10.2;
const { ADD, NORMAL } = Phaser.BlendModes;

interface SlotView { images: Image[]; shown: LayerSpec | null; fallen: number; /** Below 1 only when a picture came late. */ grown: number }

/** Things that outlive a scene. */
export interface Backstage { store: PictureStore; skies: SkyPainter; guard: FlashGuard }

/** Draws what the director decides: up to four layers, specks of light, the glow of the combo. */
export class Scenery {
  private readonly slots: SlotView[] = [];
  private readonly size: Stage;
  private readonly drones: Image[] = [];
  private readonly beams: Image[] = [];
  private readonly fireworks: Image[] = [];
  private readonly meteors: Image[] = [];
  private readonly sky = new SkyState();
  private readonly stars: Stars;
  private nextBolt = 120;
  /** Strength of the lightning that struck in this step, otherwise 0. */
  struck = 0;
  private readonly dust: Image[] = [];
  /** x, y in tower units, own speed. */
  private readonly specks = new Float64Array(DUST * 3);
  private readonly sides: Image[] = [];
  private readonly bloom: Image;
  private readonly sign: Image;
  private readonly dustCount: number;
  private age = 0;
  /** Steps so far, for the sky. */
  private steps = 0;
  private signT = Infinity;
  private thump = 0;

  constructor(
    scene: Phaser.Scene, private readonly layout: Layout, private readonly width: number, private readonly height: number,
    private readonly look: Director, private readonly calm: boolean, private readonly quality: Quality, private readonly stage: Backstage,
  ) {
    const u = layout.unit, { particles } = quality;
    this.size = { width, unit: u, tall: layout.tall, foot: layout.foot };
    const px = (SIGN_WIDTH * u) / LOGO.width;
    bake(scene, 'game-sign', LOGO.width * px, LOGO.height * px, (c) => { drawLogo(c, px); c.translate(CHARGE.x * px, CHARGE.y * px); drawCreep(c, px, 0); });

    for (let i = 0; i < MAX_LAYERS; i++) {
      // The sign of the game hangs between the houses and the street.
      const images: Image[] = [];
      for (let n = 0; n < Math.ceil(height / (12 * u)) + 1; n++) images.push(scene.add.image(0, 0, 'light', 'spark').setOrigin(0, 1).setVisible(false));
      this.slots.push({ images, shown: null, fallen: 0, grown: 1 });
      if (i === 0) this.stars = new Stars(scene, quality.stars, width, height, u);
      if (i === 1) this.sign = scene.add.image(width / 2, 0, 'game-sign').setVisible(false);
    }
    this.stars ??= new Stars(scene, 0, width, height, u);
    this.sign ??= scene.add.image(width / 2, 0, 'game-sign');
    for (let i = 0; i < 2; i++) this.beams.push(scene.add.image(0, 0, 'light', 'beam').setOrigin(0.5, 0.97).setBlendMode(ADD).setVisible(false));
    for (const color of FIRE_COLORS) this.fireworks.push(scene.add.image(0, 0, 'light', 'firework').setBlendMode(ADD).setTint(color).setVisible(false));
    for (let i = 0; i < METEORS; i++) this.meteors.push(scene.add.image(0, 0, 'light', 'streak').setBlendMode(ADD).setVisible(false));
    for (let i = 0; i < DRONES; i++) this.drones.push(scene.add.image(0, 0, 'base', 'drone').setVisible(false));

    this.bloom = scene.add.image(width / 2, 0, 'light', 'glow').setBlendMode(ADD).setVisible(false);
    for (const side of [0, 1]) this.sides.push(scene.add.image(side * width, 0, 'light', 'side').setOrigin(0).setBlendMode(ADD).setDisplaySize((side ? -1 : 1) * 2.6 * u, height).setVisible(false));
    this.dustCount = Math.round(DUST * particles);
    for (let i = 0; i < DUST; i++) {
      this.dust.push(scene.add.image(0, 0, 'light', 'spark').setBlendMode(ADD).setVisible(false));
      this.specks.set([((i * 0.618) % 1) * TOWER.width, ((i * 0.377) % 1) * layout.tall, 0.4 + ((i * 0.271) % 1) * 0.8], i * 3);
    }
    this.reset();
  }

  reset(): void {
    this.thump = 0;
    this.signT = Infinity;
    this.sky.flash[0] = 0;
    this.nextBolt = 120;
  }
  /** The background jumps when a gate breaks. Platforms never do. */
  shake(): void { this.thump = 1; }

  /** Is this picture on the screen right now? Such ones must not be given back. */
  readonly shows = (art: string): boolean => this.slots.some((s) => s.shown?.art === art);

  /** `bright`: it may light up the sky. Without it only a faint line is drawn. */
  strike(great: boolean, bright: boolean): void {
    const { flash } = this.sky;
    flash[0] = bright ? (great ? 1 : 0.55 + Math.random() * 0.35) : 0.2;
    flash[1] = Math.random() * 7;
    flash[2] = great ? 0 : (Math.random() - 0.5) * 0.8;
    flash[3] = bright ? (great ? 1 : 0.55) : 0;
    this.struck = great ? 1 : 0.6;
    this.nextBolt = (this.look.bolts * (0.6 + Math.random() * 0.8)) * STEP_HZ;
  }
  private stepBolts(): void {
    this.struck = 0;
    this.sky.flash[0]! *= BOLT_FADE;
    if (!this.look.bolts || this.calm || --this.nextBolt > 0) return;
    this.strike(false, this.stage.guard.allow());
  }

  /** Once per simulation step. `rise`: how far the camera climbed in it. */
  step(rise: number): void {
    const { look } = this;
    this.age += look.pace;
    this.steps++;
    this.stepBolts();
    if (look.climaxNow) this.signT = 0;
    else if (this.signT < 1e6) this.signT += 1000 / STEP_HZ;
    this.thump *= 0.9;
    for (const s of this.slots) if (s.shown?.speed && !this.calm) s.fallen += (s.shown.speed * look.pace) / STEP_HZ;
    for (let i = 0; i < this.dustCount * 3; i += 3) {
      this.specks[i + 1]! += (this.specks[i + 2]! * look.pace) / STEP_HZ - rise * 0.55;
      if (this.specks[i + 1]! < -1) this.specks[i + 1]! += this.layout.tall + 2;
      else if (this.specks[i + 1]! > this.layout.tall + 1) this.specks[i + 1]! -= this.layout.tall + 2;
    }
  }

  /** `k`: share of the next step already passed. `lane`: lowest and highest middle of what passes by, tower units above the lower edge. */
  draw(cameraY: number, tier: number, k: number, toY: (y: number) => number, lane?: readonly [number, number]): void {
    const { look, layout: l } = this, u = l.unit, base = l.play.y + l.play.height;
    const shift = this.thump > 0.02 ? Math.sin(this.age * 0.9) * this.thump * 0.35 * u : 0;
    const start = Math.max(0, cameraY + CAMERA.rest - floorY(ZONES[look.zone]!));
    let beams: LayerSpec | null = null, drones: LayerSpec | null = null, beamFade = 0, droneFade = 0, fireFade = 0, starFade = 0;

    let starry = false;
    look.slots.forEach(({ layer, fade }, i) => {
      const slot = this.slots[i]!;
      if (slot.shown !== layer) this.dress(slot, layer);
      if (slot.grown < 1) slot.grown = Math.min(1, slot.grown + 0.03);
      if (layer?.mode === 'beams') { beams = layer; beamFade = fade; }
      if (layer?.mode === 'drones') { drones = layer; droneFade = fade; }
      if (layer?.mode === 'fireworks') fireFade = fade;
      if (layer?.mode === 'meteors') starFade = fade * layer.alpha;
      const art = layer && SCENERY_ARTS[layer.art], on = !!art && fade > 0 && slot.shown === layer;
      for (const image of slot.images) image.setVisible(false);
      if (layer?.mode === 'sky' && fade > 0) {
        starry = true;
        this.drawSky(slot.images[0]!, layer.art, start, fade, shift);
        this.stars.draw(layer.art, this.sky, start, fade, this.calm ? 0 : this.age, look.accent);
      }
      if (!on) return;
      const tall = artHeight(art, this.size), alpha = fade * layer.alpha * slot.grown, turn = (layer.tilt ?? 0) + (this.calm ? 0 : (layer.spin ?? 0) * this.age);
      if (layer.mode === 'hang') {
        const [x, y] = layer.at ?? [0, 0], sway = this.calm ? 0 : Math.sin(this.age * 0.012) * 0.12;
        slot.images[0]!.setVisible(true).setPosition(this.width / 2 + x * u, l.top + (y + Math.min(9, start * layer.depth) + sway) * u + shift).setRotation(turn).setAlpha(alpha);
        return;
      }
      if (layer.mode === 'ceiling') {
        const sway = this.calm ? 0 : Math.sin(this.age * 0.009);
        slot.images[0]!.setVisible(true).setY(l.play.y + tall - (0.5 - 0.5 * sway) * u + shift).setAlpha(alpha);
        return;
      }
      if (layer.mode === 'cross') {
        const wide = art.width ?? 0, way = this.width / u + wide + 3, room = l.tall + tall / u + 1;
        const x = this.calm ? (this.width / u - wide) / 2 : (slot.fallen % way) - wide;
        let up = (((l.tall * 0.62 - cameraY * layer.depth) % room) + room) % room - tall / u;
        if (lane) up = Math.max(lane[0], Math.min(lane[1], up + art.height / 2)) - art.height / 2;
        const sway = this.calm || (layer.speed ?? 0) > 5 ? 0 : Math.sin(this.age * 0.035);
        // What is tilted also rises on its way.
        const rise = layer.tilt ? (x + wide / 2 - this.width / u / 2) * Math.tan(-layer.tilt) : 0;
        slot.images[0]!.setVisible(true).setPosition((x + wide / 2) * u, base - (up + art.height / 2 + rise + sway * 0.35) * u + shift).setRotation(turn + (layer.spin ? 0 : sway * 0.03)).setAlpha(alpha);
        return;
      }
      if (layer.mode === 'still') {
        // Pictures of a zone wait below its first floor and sink from there.
        const sunk = layer.depth < SKY_DEPTH ? Math.min(SKY_ROOM, start * layer.depth) : start * layer.depth;
        const y = base + l.foot + sunk * u + shift;
        slot.images[0]!.setVisible(y - tall < this.height).setY(y).setAlpha(alpha);
        return;
      }
      const moved = (cameraY * layer.depth + slot.fallen + ((this.calm ? 0 : layer.speed ?? 0) * look.pace * k) / STEP_HZ) * u + shift;
      let y = (((this.height + moved) % tall) + tall) % tall;
      for (const image of slot.images) {
        image.setVisible(y - tall < this.height).setY(y).setAlpha(alpha);
        y += tall;
      }
    });
    if (!starry) this.stars.hide();
    this.drawFireworks(fireFade);
    this.drawMeteors(starFade);
    this.drawBeams(beams, beamFade);
    this.drawDrones(drones, droneFade, cameraY);
    this.drawSign(cameraY, start);

    this.drawLight(tier, toY, cameraY);
  }

  private dress(slot: SlotView, layer: LayerSpec | null): void {
    // A picture that is not ready yet stays out and fades in when it comes.
    const waits = !!layer && !!SCENERY_ARTS[layer.art] && !this.stage.store.has(layer.art);
    if (waits) { slot.grown = 0; return; }
    slot.shown = layer;
    // Something that passes by is already on its way when it is lit.
    slot.fallen = layer?.mode === 'cross' ? 5 : 0;
    const art = layer && SCENERY_ARTS[layer.art];
    // Nothing may hold a texture that could be given back.
    if (!art) { for (const image of slot.images) image.setTexture('light', 'spark').setVisible(false); return; }
    const middle = layer.mode === 'hang' || layer.mode === 'cross';
    for (const image of slot.images) image.setTexture(layer.art).setX(0).setOrigin(middle ? 0.5 : 0, middle ? 0.5 : 1).setRotation(0).setBlendMode(layer.glow ? ADD : NORMAL).setDisplaySize(art.width ? art.width * this.layout.unit : this.width, artHeight(art, this.size));
  }

  /** The computed sky: a small texture stretched over the screen. */
  private drawSky(image: Image, name: string, start: number, fade: number, shift: number): void {
    const { look, sky, stage: { skies } } = this;
    if (!skies.has(name)) return;
    sky.time = (this.calm || !this.quality.live ? 30 : this.age / STEP_HZ) % 4000;
    sky.rise = RISE_MOST * (1 - RISE_SOFT / (RISE_SOFT + start / TOWER.floorGap));
    sky.energy = look.energy;
    // What moves the picture, and not only its light, begins softly, and not at all for those who want it calm.
    const deep = name === 'sky-glitch' || name === 'sky-infinity';
    sky.climax = !deep ? look.climax : this.calm ? 0 : swell(look.climax);
    sky.main = look.main;
    sky.accent = look.accent;
    sky.night = look.night;
    for (let i = 0; i < 4; i++) sky.params[i] = look.sky[i]!;
    skies.paint(name, sky, !this.quality.live, this.steps);
    if (image.texture.key !== name) image.setTexture(name);
    // A little taller than the screen, so a shaking picture shows no edge.
    image.setVisible(true).setOrigin(0, 1).setRotation(0).setBlendMode(NORMAL).setDisplaySize(this.width, this.height * 1.03).setPosition(0, this.height * 1.015 + shift).setAlpha(fade);
  }

  private drawMeteors(fade: number): void {
    const { top, unit: u } = this.layout;
    this.meteors.forEach((m, i) => {
      const at = this.age + (i * METEOR_ROUND) / METEORS + (i % 2) * 31, t = at % METEOR_ROUND, on = fade > 0 && !this.calm && t < METEOR_LIFE;
      m.setVisible(on);
      if (!on) return;
      const round = Math.floor(at / METEOR_ROUND), k = t / METEOR_LIFE, way = 9 * k;
      m.setPosition((((round * 5 + i * 7) % 11) + 2 - way * 0.72) * u, top + (((round * 3 + i * 4) % 9) + way * 0.7) * u)
        .setDisplaySize(0.2 * u, (2.4 + (i % 3)) * u).setRotation(0.8).setTint(this.look.accent).setAlpha(fade * Math.sin(k * Math.PI));
    });
  }

  /** Every one opens softly and fades slowly, so nothing flashes. */
  private drawFireworks(fade: number): void {
    const { top, unit: u } = this.layout;
    this.fireworks.forEach((f, i) => {
      const t = (this.age + (i * FIRE_ROUND) / FIREWORKS) % FIRE_ROUND, on = fade > 0 && !this.calm && t < FIRE_LIFE;
      f.setVisible(on);
      if (!on) return;
      const round = Math.floor((this.age + (i * FIRE_ROUND) / FIREWORKS) / FIRE_ROUND), k = t / FIRE_LIFE, open = 1 - (1 - k) ** 3;
      f.setPosition(this.width / 2 + ((((round * 7 + i * 5) % 11) / 10) * 10 - 5) * u, top + (3 + ((round * 5 + i * 3) % 8) + k * k * 1.2) * u)
        .setDisplaySize((1 + open * (5.5 + (i % 3) * 1.4)) * u, (1 + open * (5.5 + (i % 3) * 1.4)) * u).setAlpha(fade * Math.min(1, t / 14) * (1 - k) ** 1.2 * 0.8);
    });
  }

  private drawBeams(layer: LayerSpec | null, fade: number): void {
    const { play, unit: u } = this.layout;
    this.beams.forEach((b, i) => {
      b.setVisible(!!layer && fade > 0);
      if (!layer || fade <= 0) return;
      const side = i ? 1 : -1, swing = this.calm ? 0 : Math.sin(this.age * 0.012 + i * 2.1) * 0.28;
      b.setPosition(this.width / 2 + side * 4.2 * u, play.y + play.height + u).setDisplaySize(7 * u, 27 * u)
        .setRotation(-side * 0.2 + swing).setTint(this.look.accent).setAlpha(fade * layer.alpha * 0.62);
    });
  }

  private drawDrones(layer: LayerSpec | null, fade: number, cameraY: number): void {
    const { play, unit: u } = this.layout, wide = this.width / u + 3, room = this.layout.tall + 3;
    this.drones.forEach((d, i) => {
      d.setVisible(!!layer && fade > 0);
      if (layer && d.frame.name !== layer.art) d.setFrame(layer.art);
      if (!layer || fade <= 0) return;
      const way = i % 2 ? 1 : -1, t = this.calm ? 0 : this.age, x = (((way * t * (0.018 + i * 0.004) + i * 4.3) % wide) + wide) % wide - 1.5;
      const y = ((i * 5.1 - cameraY * layer.depth + Math.sin(t * 0.03 + i) * 0.3) % room + room) % room - 1.5;
      d.setPosition(x * u, play.y + play.height - y * u).setScale(0.75 + (i % 3) * 0.25).setRotation(way * 0.12).setAlpha(fade * 0.85);
    });
  }

  /** The sign from the start screen hangs over the street and lights up when the climb begins. */
  private drawSign(cameraY: number, start: number): void {
    const { layout: l, look } = this, y = l.play.y + l.play.height - (CAMERA.rest + SIGN_Y) * l.unit + start * 0.8 * l.unit;
    const on = look.zone === 0 && cameraY < 24 && y < this.height + 4 * l.unit;
    this.sign.setVisible(on);
    if (!on) return;
    let level: number = 1;
    if (this.signT < 1500 && !this.calm) { level = 0; for (const [at, v] of SIGN_FLICKER.name) if (this.signT >= at) level = v; }
    this.sign.setY(y).setAlpha(0.14 + 0.52 * level);
  }

  private drawLight(tier: number, toY: (y: number) => number, cameraY: number): void {
    const { look, layout: { unit: u } } = this;
    // The combo glows at the sides, in slow waves, never between the platforms.
    const wave = this.calm ? 1 : 0.86 + 0.14 * Math.sin(this.age * 0.05), side = look.energy * 0.75 * wave;
    for (const s of this.sides) { s.setVisible(side > 0.01).setAlpha(side); if (tier) s.setTint(TIER_COLORS[tier - 1]!); }
    // The big moment: light swells from below.
    const c = look.zone > 0 ? look.climax : 0;
    this.bloom.setVisible(c > 0.01);
    if (c > 0.01) this.bloom.setY(toY(cameraY)).setTint(look.accent).setScale((1.5 + (1 - c) * 3.2) / SOFT * (4 / GLOW_SIZE)).setAlpha(c * 0.6);
    for (let i = 0; i < DUST; i++) {
      const d = this.dust[i]!, on = i < this.dustCount && look.dust > 0.03 && !this.calm;
      d.setVisible(on);
      if (on) d.setPosition(this.layout.tower.x + (this.specks[i * 3]! + Math.sin(this.age * 0.02 + i) * 0.3) * u, toY(cameraY + this.specks[i * 3 + 1]!))
        .setTint(look.accent).setScale(0.35 + (i % 3) * 0.12).setAlpha(look.dust * 0.4);
    }
  }
}
