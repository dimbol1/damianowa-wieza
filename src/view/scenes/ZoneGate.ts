import Phaser from 'phaser';
import { TOWER, ZONES } from '../../core/config';
import { floorY, zoneIndex } from '../../core/tower';
import type { Texts } from '../../locales/pl';
import { bake } from '../art/bake';
import { drawZoneName, gateStyle, ZONE_NAME, ZONE_TOWER, type GateStyle, type LetterBox } from '../art/zoneArt';
import type { Layout } from '../layout';
import type { FlashGuard } from '../scenery/flash';
import type { Painter } from '../scenery/painter';
import { pictureOf, type Order } from '../scenery/painting';
import { textureShelf } from '../scenery/shelf';
import { PictureStore } from '../scenery/store';

/** Steps: the whole show, one letter jumping into place, the giant name, the light on the walls. */
const SHOW = 190;
const SLAM = 13;
const GIANT_FROM = 14;
const GIANT_RISE = 42;
/** The giant name is soft light, so a smaller picture is enough. */
const GIANT_DETAIL = 0.7;
const RISE = 80;
/** Steps the wave of light needs for one tower unit. */
const WAVE = 2.6;
/** Middle of the name below the edge of its floor, in tower units. */
const UNDER = 1.21;
const UNLIT = 0.2;
const LIT = 0.5;
const SPARKS = 70;
const SPARK_LIFE = 55;

type Image = Phaser.GameObjects.Image;
const giantKey = (zone: number | string): string => `zone-tower-${zone}`;

/**
 * The gate of a zone: its name fills the whole floor under the first platform. The player breaks through it, and a wave
 * from that very place lights the letters one by one and sends the name up the tower as a giant neon.
 * Everything here is behind the platforms and in cold light, which combos never use.
 */
export class ZoneGate {
  private readonly letters: Image[] = [];
  private readonly flashes: Image[] = [];
  private readonly giant: Image;
  private readonly curtain: Image;
  private readonly beams: Image[] = [];
  private readonly pillars: Image[] = [];
  private readonly sparks: Image[] = [];
  /** x, y, vx, vy, steps left: tower units, from a fixed pool. */
  private readonly data = new Float64Array(SPARKS * 5);
  private readonly boxes: LetterBox[][] = [[]];
  /** The highest zone whose name is already lit. */
  private lit = 0;
  private shown = 0;
  /** The zone whose giant name is painted or being painted, 0: none. One is enough, all of them would take 15 MB. */
  private giantZone = 0;
  /** Painted beside the game: at once it cost up to 34 ms on an iPhone, shortly after every gate. */
  private readonly giants: PictureStore;
  private t = SHOW;
  private age = 0;
  /** Where the player broke through. */
  private hitX = TOWER.width / 2;
  /** Goes down softly while a combo title needs the middle of the screen. */
  private room = 1;
  private readonly count: number;
  /** 1 when this gate may flash, less when there were too many flashes or the player turned them off. */
  bright = 1;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, private readonly texts: Texts, private readonly calm: boolean, private readonly guard: FlashGuard, particles: number, painter: Painter) {
    this.count = Math.round(SPARKS * particles);
    // A gate of the scene before may have left its name behind.
    for (let i = 1; i < ZONES.length; i++) if (scene.textures.exists(giantKey(i))) scene.textures.remove(giantKey(i));
    const order = (key: string): Order => { const zone = Number(key.slice(giantKey('').length)); return { what: 'name', zone, name: texts.zones[zone]!, unit: layout.unit * GIANT_DETAIL }; };
    this.giants = new PictureStore(textureShelf(scene.game), (key) => pictureOf(order(key)), undefined, undefined, { painter, order });
    scene.events.once('shutdown', () => this.giants.leave());
    const { unit: u, tower } = layout, x = tower.x + tower.width / 2;
    for (let zone = 1; zone < ZONES.length; zone++) {
      const name = texts.zones[zone]!;
      let boxes: LetterBox[] = [];
      bake(scene, `zone-${zone}`, ZONE_NAME.width * u, ZONE_NAME.height * u, (c) => { boxes = drawZoneName(c, u, name, gateStyle(zone)); });
      // One picture, but every letter can move on its own.
      const texture = scene.textures.get(`zone-${zone}`);
      boxes.forEach((b, i) => texture.add(String(i), 0, b.left, 0, b.width, Math.round(ZONE_NAME.height * u)));
      this.boxes.push(boxes);
    }
    const light = (key: string, frame?: string): Image => scene.add.image(x, 0, key, frame).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.curtain = light('light', 'curtain').setOrigin(0.5, 1);
    // The light atlas until the first name is needed.
    this.giant = light('light', 'spark').setOrigin(0.5, 1).setScale(1 / GIANT_DETAIL);
    const most = Math.max(...this.boxes.map((b) => b.length));
    for (let i = 0; i < most; i++) this.letters.push(scene.add.image(x, 0, 'zone-1', '0').setVisible(false));
    for (let i = 0; i < most; i++) this.flashes.push(light('zone-1'));
    for (let i = 0; i < 2; i++) this.beams.push(light('light', 'cold-beam'));
    for (const edge of [tower.x, tower.x + tower.width]) this.pillars.push(light('light', 'cold-beam').setX(edge).setRotation(Math.PI / 2));
    for (let i = 0; i < this.count; i++) this.sparks.push(light('light', 'cold-spark'));
  }

  /** `y`: feet of the player. Gates below are already lit, for example after a training start. */
  reset(y: number): void {
    this.lit = zoneIndex(Math.floor(y / TOWER.floorGap));
    this.t = SHOW;
    this.data.fill(0);
    this.wantGiant(this.lit + 1);
    this.finishGiant();
  }
  /** Asks for the giant name of a zone and gives the one before back. */
  private wantGiant(zone: number): void {
    if (zone === this.giantZone || this.texts.zones[zone] === undefined) return;
    this.giant.setTexture('light', 'spark').setVisible(false);
    this.giants.want([giantKey(zone)]);
    this.giantZone = zone;
  }
  /** A little of the giant name for the next gate. False: nothing left to do. */
  portion(): boolean {
    if (!this.giants.portion()) return false;
    this.hangGiant();
    return true;
  }
  /** Outside a climb, or when somebody is at the gate before the name is ready. */
  private finishGiant(): void {
    if (this.giantZone) this.giants.finish([giantKey(this.giantZone)]);
    this.hangGiant();
  }
  private hangGiant(): void {
    const key = giantKey(this.giantZone);
    if (this.giants.has(key) && this.giant.texture.key !== key) this.giant.setTexture(key).setCrop();
  }
  /** Once per simulation step. Returns the number of letters in the step in which a gate lights up, otherwise 0. `titleOn`: a combo title is on screen. */
  step(x: number, y: number, titleOn: boolean): number {
    this.age++;
    this.room += ((titleOn ? 0.3 : 1) - this.room) * 0.1;
    if (this.t < SHOW) this.t++;
    this.stepSparks();
    const next = ZONES[this.lit + 1];
    if (next === undefined || y < floorY(next)) return 0;
    this.show(++this.lit);
    if (this.giantZone === this.lit) this.finishGiant();
    this.t = 0;
    this.hitX = x;
    // The wave and the light on the walls are one flash.
    this.bright = this.guard.allow() ? 1 : 0.25;
    if (!this.calm) this.burst(floorY(next) - 0.5);
    return this.boxes[this.lit]!.length;
  }

  draw(cameraY: number, toX: (x: number) => number, toY: (y: number) => number): void {
    this.drawSparks(toX, toY);
    this.drawGiant(cameraY, toY);
    const zone = this.inView(cameraY);
    this.curtain.setVisible(false);
    for (const list of [this.letters, this.flashes, this.beams, this.pillars]) for (const i of list) i.setVisible(false);
    if (!zone) return;
    this.show(zone);
    const y = toY(floorY(ZONES[zone]!) - UNDER);
    if (this.t < SHOW && zone === this.lit) this.play(y, toX);
    else this.rest(y, zone <= this.lit);
  }

  /** Before the show the letters smoulder, each at its own pace. After it a slow shine runs through them. */
  private rest(y: number, lit: boolean): void {
    this.boxes[this.shown]!.forEach((_, i) => {
      const wave = this.calm ? 0 : Math.sin(this.age * (lit ? 0.07 : 0.05 + (i % 3) * 0.02) - i * (lit ? 0.7 : 2.1));
      const image = this.letter(this.letters[i]!, i, y).setAlpha(lit ? LIT + wave * 0.08 : UNLIT + wave * 0.07);
      // Torn letters slide a little beside their place and back, one after another.
      if (this.style === 'torn' && !this.calm) image.x += Math.max(0, Math.sin(this.age * 0.045 - i * 1.3) - 0.7) * (i % 2 ? 1 : -1) * 0.7 * this.layout.unit;
    });
  }

  private play(y: number, toX: (x: number) => number): void {
    const { t, calm } = this, { unit: u, play, tower } = this.layout;
    // Bright at the entrance, then dimmer than the edges to land on.
    const settle = Math.min(1, Math.max(0, (t - 80) / 40)), alpha = 1 - (1 - LIT) * settle;
    const boxes = this.boxes[this.shown]!;
    if (calm) { boxes.forEach((_, i) => this.letter(this.letters[i]!, i, y).setAlpha(alpha * Math.min(1, t / 20))); return; }

    boxes.forEach((b, i) => {
      const at = t - Math.abs(b.middle / u - (ZONE_NAME.width - TOWER.width) / 2 - this.hitX) * WAVE;
      const image = this.letter(this.letters[i]!, i, y);
      if (at < 0) { image.setAlpha(UNLIT); return; }
      // Every letter jumps out of the tower and falls into its place, a little too deep at first.
      const k = Math.min(1, at / SLAM), size = 1 + 1.7 * (1 - k) ** 3 - 0.16 * Math.sin(Math.PI * k) * k;
      const swing = (i % 2 ? 1 : -1) * 0.3 * (1 - k) ** 2;
      if (this.style === 'torn') {
        // They come from the sides, every second one from the other wall, and overshoot.
        const from = (i % 2 ? 1 : -1) * ((1 - k) ** 2 * 5 - Math.sin(Math.PI * k) * k * 0.4) * u;
        image.setAlpha(alpha * k).x += from;
        const light = Math.max(0, 1 - at / 34);
        if (light > 0) this.letter(this.flashes[i]!, i, y).setAlpha(light * 0.8 * this.bright).x += from * 1.5;
        return;
      }
      if (this.style === 'glass') {
        // They unfold like pieces of a kaleidoscope.
        const open = Math.min(1, at / (SLAM * 2)), wide = Math.sin((open * Math.PI) / 2) * Math.cos((1 - open) * Math.PI * 1.5);
        image.setAlpha(alpha).setScale(wide || 0.01, 1 + 0.5 * (1 - open) ** 2);
        const light = Math.max(0, 1 - at / 44);
        if (light > 0) this.letter(this.flashes[i]!, i, y).setAlpha(light * 0.8 * this.bright).setScale((wide || 0.01) * (1 + (1 - light) * 0.12), 1 + (1 - light) * 0.12);
        return;
      }
      image.setAlpha(alpha).setScale(size).setRotation(swing);
      const flash = Math.max(0, 1 - at / 34);
      if (flash > 0) this.letter(this.flashes[i]!, i, y).setAlpha(flash * 0.9 * this.bright).setScale(size * (1 + (1 - flash) * 0.18)).setRotation(swing);
    });

    // The wave: two lines of light run from the place of the hit to both walls, then stay as a frame.
    const reach = (t / WAVE) * u, hit = toX(this.hitX);
    const from = Math.max(tower.x, hit - reach), to = Math.min(tower.x + tower.width, hit + reach);
    this.beams.forEach((beam, i) => beam.setVisible(true).setPosition((from + to) / 2, y + (i ? 0.76 : -0.76) * u)
      .setDisplaySize(Math.max(1, to - from), (1.5 - 1.15 * settle) * u).setAlpha((1 - 0.65 * settle) * Math.min(1, (SHOW - t) / 30)));

    const bottom = y + 0.76 * u, room = bottom - play.y + u;
    if (t < RISE) {
      const k = t / RISE, up = 1 - (1 - k) ** 3;
      this.curtain.setVisible(true).setY(bottom).setDisplaySize(tower.width, Math.max(1, room * up)).setAlpha((1 - k) * this.bright);
      for (const p of this.pillars) p.setVisible(true).setY(bottom - (room * up) / 2).setDisplaySize(Math.max(1, room * up), 2.2 * u).setAlpha((1 - k) * 0.95 * this.bright);
    }
  }

  /** The giant neon belongs to the tower, so the player flies up through its letters. It lights up from the bottom. */
  private drawGiant(cameraY: number, toY: (y: number) => number): void {
    const bottom = floorY(ZONES[this.lit]!) + 0.3, t = this.t - GIANT_FROM;
    const visible = this.lit > 0 && t > 0 && bottom + ZONE_TOWER.height > cameraY;
    this.giant.setVisible(visible && this.giantZone === this.lit);
    // When the name has left the screen, there is time for the next one.
    if (!visible && this.t >= SHOW) this.wantGiant(this.lit + 1);
    if (!this.giant.visible) return;
    const { width, height } = this.giant.frame, up = this.calm ? 1 : Math.min(1, t / GIANT_RISE);
    const settle = Math.min(1, Math.max(0, (t - GIANT_RISE) / 50)), breath = this.calm ? 0 : Math.sin(this.age * 0.05) * 0.04;
    this.giant.setCrop(0, height * (1 - up), width, height * up).setY(toY(bottom))
      .setAlpha(Math.min(1, t / 12) * (this.calm ? 0.3 : 0.85 - 0.5 * settle + breath) * this.room);
  }

  private get style(): GateStyle { return gateStyle(this.shown); }
  private letter(image: Image, i: number, y: number): Image {
    const { tower, unit } = this.layout, box = this.boxes[this.shown]![i]!;
    return image.setVisible(true).setScale(1).setRotation(0)
      .setPosition(tower.x + tower.width / 2 + box.left + box.width / 2 - (ZONE_NAME.width * unit) / 2, y);
  }
  private show(zone: number): void {
    if (zone === this.shown) return;
    this.shown = zone;
    this.boxes[zone]!.forEach((_, i) => { for (const list of [this.letters, this.flashes]) list[i]!.setTexture(`zone-${zone}`, String(i)); });
  }
  private inView(cameraY: number): number {
    for (let i = 1; i < ZONES.length; i++) {
      const y = floorY(ZONES[i]!);
      if (y > cameraY - 1 && y < cameraY + this.layout.tall + 4) return i;
    }
    return 0;
  }

  /** Splinters of light: most fly up from the hit, the rest all along the gate. */
  private burst(y: number): void {
    const count = Math.min(this.count, 34 + this.lit * 5);
    for (let i = 0; i < count; i++) {
      const near = i % 3 !== 0, side = Math.random() * 2 - 1;
      this.data.set([near ? this.hitX + side : Math.random() * TOWER.width, y, side * (near ? 11 : 3), 8 + Math.random() * 15, SPARK_LIFE * (0.6 + Math.random() * 0.4)], i * 5);
    }
  }
  private stepSparks(): void {
    const d = this.data;
    for (let i = 0; i < d.length; i += 5) {
      if (d[i + 4]! <= 0) continue;
      d[i + 4]!--;
      d[i]! += d[i + 2]! / 60;
      d[i + 1]! += d[i + 3]! / 60;
      d[i + 3]! -= 16 / 60;
      if (d[i]! < 0 || d[i]! > TOWER.width) d[i + 2]! *= -0.6;
    }
  }
  private drawSparks(toX: (x: number) => number, toY: (y: number) => number): void {
    for (let i = 0; i < this.count; i++) {
      const left = this.data[i * 5 + 4]!, spark = this.sparks[i]!.setVisible(left > 0);
      if (left > 0) spark.setPosition(toX(this.data[i * 5]!), toY(this.data[i * 5 + 1]!)).setAlpha(left / SPARK_LIFE).setScale(0.6 + (left / SPARK_LIFE) * 0.7);
    }
  }
}
