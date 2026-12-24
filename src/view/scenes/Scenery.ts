import Phaser from 'phaser';
import { CAMERA, STEP_HZ, TOWER, VIEW_HEIGHT, ZONES } from '../../core/config';
import { Rng } from '../../core/rng';
import { floorY } from '../../core/tower';
import { bake } from '../art/bake';
import { SOFT, GLOW_SIZE } from '../art/lightArt';
import { SCENERY_ARTS, WALL_ARTS, WALL_HEIGHT } from '../art/sceneryArt';
import { drawSign, SIGN } from '../art/signArt';
import type { Layout } from '../layout';
import { TIER_COLORS } from '../palette';
import { MAX_LAYERS, type Director } from '../scenery/director';
import { SIGN_FLICKER } from '../scenery/flash';
import type { LayerSpec } from '../scenery/zones';

type Image = Phaser.GameObjects.Image;

const DRONES = 5;
const FIREWORKS = 6;
/** Steps between two shows of one firework, and how long it lives. */
const FIRE_ROUND = 200, FIRE_LIFE = 95;
/** Warm lights only: cold ones belong to the gates. */
const FIRE_COLORS = [0xffc46b, 0xff5fc0, 0xffffff, 0xff7a5c, 0xc46bff, 0xffe27a];
const DUST = 12;
/** A still picture may sink this far at most, so the sky never ends. Nearer ones may leave the screen. */
const SKY_ROOM = 6;
const SKY_DEPTH = 0.1;
const SIGN_SCALE = 0.7;
/** Middle of the sign of the game above the street, tower units. */
const SIGN_Y = 10.2;
const { ADD, NORMAL } = Phaser.BlendModes;

interface SlotView { images: Image[]; shown: LayerSpec | null; fallen: number }

/** Draws what the director decides: up to four layers, the frame of the tower, specks of light, the glow of the combo. */
export class Scenery {
  private readonly slots: SlotView[] = [];
  private readonly walls: { images: Image[]; share: number }[] = [];
  private readonly drones: Image[] = [];
  private readonly beams: Image[] = [];
  private readonly fireworks: Image[] = [];
  private readonly dust: Image[] = [];
  /** x, y in tower units, own speed. */
  private readonly specks = new Float64Array(DUST * 3);
  private readonly sides: Image[] = [];
  private readonly bloom: Image;
  private readonly sign: Image;
  private readonly dustCount: number;
  private age = 0;
  private signT = Infinity;
  private thump = 0;

  constructor(
    scene: Phaser.Scene, private readonly layout: Layout, private readonly width: number, private readonly height: number,
    private readonly look: Director, private readonly calm: boolean, particles: number,
  ) {
    const u = layout.unit, { tower } = layout;
    for (const [key, art] of Object.entries(SCENERY_ARTS)) {
      const s = art.detail;
      const wide = art.width ? art.width * u : width;
      bake(scene, key, wide * s, art.height * u * s, (c) => art.draw(c, Math.round(wide * s), Math.round(art.height * u * s), u * s, new Rng(2024)));
    }
    WALL_ARTS.forEach((draw, i) => bake(scene, `wall-${i}`, tower.width, WALL_HEIGHT * u, (c) => draw(c, Math.round(tower.width), Math.round(WALL_HEIGHT * u), u)));
    bake(scene, 'game-sign', SIGN.width * u * SIGN_SCALE, SIGN.height * u * SIGN_SCALE, (c) => {
      for (const part of ['off', 'name', 'tower', 'frame'] as const) drawSign(c, u * SIGN_SCALE, part);
    });

    for (let i = 0; i < MAX_LAYERS; i++) {
      // The sign of the game hangs between the houses and the street.
      const images: Image[] = [];
      for (let n = 0; n < Math.ceil(height / (12 * u)) + 1; n++) images.push(scene.add.image(0, 0, 'rain').setOrigin(0, 1).setVisible(false));
      this.slots.push({ images, shown: null, fallen: 0 });
      if (i === 1) this.sign = scene.add.image(width / 2, 0, 'game-sign').setVisible(false);
    }
    this.sign ??= scene.add.image(width / 2, 0, 'game-sign');
    for (let i = 0; i < 2; i++) this.beams.push(scene.add.image(0, 0, 'light', 'beam').setOrigin(0.5, 0.97).setBlendMode(ADD).setVisible(false));
    for (const color of FIRE_COLORS) this.fireworks.push(scene.add.image(0, 0, 'light', 'firework').setBlendMode(ADD).setTint(color).setVisible(false));
    for (let i = 0; i < DRONES; i++) this.drones.push(scene.add.image(0, 0, 'base', 'drone').setVisible(false));

    WALL_ARTS.forEach((_, i) => {
      const images: Image[] = [];
      for (let n = 0; n < Math.ceil(height / (WALL_HEIGHT * u)) + 1; n++) images.push(scene.add.image(tower.x, 0, `wall-${i}`).setOrigin(0, 1));
      this.walls.push({ images, share: 0 });
    });

    this.bloom = scene.add.image(width / 2, 0, 'light', 'glow').setBlendMode(ADD).setVisible(false);
    for (const side of [0, 1]) this.sides.push(scene.add.image(side * width, 0, 'light', 'side').setOrigin(0).setBlendMode(ADD).setDisplaySize((side ? -1 : 1) * 2.6 * u, height).setVisible(false));
    this.dustCount = Math.round(DUST * particles);
    for (let i = 0; i < DUST; i++) {
      this.dust.push(scene.add.image(0, 0, 'light', 'spark').setBlendMode(ADD).setVisible(false));
      this.specks.set([((i * 0.618) % 1) * TOWER.width, ((i * 0.377) % 1) * VIEW_HEIGHT, 0.4 + ((i * 0.271) % 1) * 0.8], i * 3);
    }
    this.reset();
  }

  reset(): void {
    this.walls.forEach((w, i) => { w.share = i === this.look.zone ? 1 : 0; });
    this.thump = 0;
    this.signT = Infinity;
  }
  /** The background jumps when a gate breaks. Platforms never do. */
  shake(): void { this.thump = 1; }

  /** Once per simulation step. `rise`: how far the camera climbed in it. */
  step(rise: number): void {
    const { look } = this;
    this.age += look.pace;
    if (look.climaxNow) this.signT = 0;
    else if (this.signT < 1e6) this.signT += 1000 / STEP_HZ;
    this.thump *= 0.9;
    for (const s of this.slots) if (s.shown?.speed && !this.calm) s.fallen += (s.shown.speed * look.pace) / STEP_HZ;
    this.walls.forEach((w, i) => { w.share += Math.max(-1 / 150, Math.min(1 / 150, (i === look.zone ? 1 : 0) - w.share)); });
    for (let i = 0; i < this.dustCount * 3; i += 3) {
      this.specks[i + 1]! += (this.specks[i + 2]! * look.pace) / STEP_HZ - rise * 0.55;
      if (this.specks[i + 1]! < -1) this.specks[i + 1]! += VIEW_HEIGHT + 2;
      else if (this.specks[i + 1]! > VIEW_HEIGHT + 1) this.specks[i + 1]! -= VIEW_HEIGHT + 2;
    }
  }

  /** `k`: share of the next step already passed. */
  draw(cameraY: number, tier: number, k: number, toY: (y: number) => number): void {
    const { look, layout: l } = this, u = l.unit, base = l.play.y + l.play.height;
    const shift = this.thump > 0.02 ? Math.sin(this.age * 0.9) * this.thump * 0.35 * u : 0;
    const start = Math.max(0, cameraY + CAMERA.rest - floorY(ZONES[look.zone]!));
    let beams: LayerSpec | null = null, drones: LayerSpec | null = null, beamFade = 0, droneFade = 0, fireFade = 0;

    look.slots.forEach(({ layer, fade }, i) => {
      const slot = this.slots[i]!;
      if (slot.shown !== layer) this.dress(slot, layer);
      if (layer?.mode === 'beams') { beams = layer; beamFade = fade; }
      if (layer?.mode === 'drones') { drones = layer; droneFade = fade; }
      if (layer?.mode === 'fireworks') fireFade = fade;
      const art = layer && SCENERY_ARTS[layer.art], on = !!art && fade > 0;
      for (const image of slot.images) image.setVisible(false);
      if (!on) return;
      const tall = art.height * u, alpha = fade * layer.alpha;
      if (layer.mode === 'cross') {
        const wide = art.width ?? 0, way = this.width / u + wide + 3, room = VIEW_HEIGHT + tall / u + 1;
        const x = this.calm ? (this.width / u - wide) / 2 : (slot.fallen % way) - wide;
        const up = (((VIEW_HEIGHT * 0.62 - cameraY * layer.depth) % room) + room) % room - tall / u;
        const sway = this.calm || (layer.speed ?? 0) > 5 ? 0 : Math.sin(this.age * 0.035);
        slot.images[0]!.setVisible(true).setPosition(x * u, base - (up + sway * 0.35) * u + shift).setRotation(sway * 0.03).setAlpha(alpha);
        return;
      }
      if (layer.mode === 'still') {
        // Pictures of a zone wait below its first floor and sink from there.
        const sunk = layer.depth < SKY_DEPTH ? Math.min(SKY_ROOM, start * layer.depth) : start * layer.depth;
        const y = base + sunk * u + shift;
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
    this.drawFireworks(fireFade);
    this.drawBeams(beams, beamFade);
    this.drawDrones(drones, droneFade, cameraY);
    this.drawSign(cameraY, start);

    const wall = WALL_HEIGHT * u, from = ((base + cameraY * u) % wall + wall) % wall;
    for (const { images, share } of this.walls)
      images.forEach((image, n) => { const y = from + n * wall; image.setVisible(share > 0 && y - wall < this.height).setY(y).setAlpha(share); });
    this.drawLight(tier, toY, cameraY);
  }

  private dress(slot: SlotView, layer: LayerSpec | null): void {
    slot.shown = layer;
    // Something that passes by is already on its way when it is lit.
    slot.fallen = layer?.mode === 'cross' ? 5 : 0;
    const art = layer && SCENERY_ARTS[layer.art];
    if (!art) return;
    for (const image of slot.images) image.setTexture(layer.art).setX(0).setRotation(0).setBlendMode(layer.glow ? ADD : NORMAL).setDisplaySize(art.width ? art.width * this.layout.unit : this.width, art.height * this.layout.unit);
  }

  /** Every one opens softly and fades slowly, so nothing flashes. */
  private drawFireworks(fade: number): void {
    const { play, unit: u } = this.layout;
    this.fireworks.forEach((f, i) => {
      const t = (this.age + (i * FIRE_ROUND) / FIREWORKS) % FIRE_ROUND, on = fade > 0 && !this.calm && t < FIRE_LIFE;
      f.setVisible(on);
      if (!on) return;
      const round = Math.floor((this.age + (i * FIRE_ROUND) / FIREWORKS) / FIRE_ROUND), k = t / FIRE_LIFE, open = 1 - (1 - k) ** 3;
      f.setPosition(this.width / 2 + ((((round * 7 + i * 5) % 11) / 10) * 10 - 5) * u, play.y + (3 + ((round * 5 + i * 3) % 8) + k * k * 1.2) * u)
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
    const { play, unit: u } = this.layout, wide = this.width / u + 3, room = VIEW_HEIGHT + 3;
    this.drones.forEach((d, i) => {
      d.setVisible(!!layer && fade > 0);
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
