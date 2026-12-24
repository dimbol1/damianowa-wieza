import Phaser from 'phaser';
import { STEP_HZ, TOWER, ZONES } from '../../core/config';
import { floorY, zoneIndex } from '../../core/tower';
import { bake } from '../art/bake';
import { PlatformView } from '../art/platformArt';
import { drawGlass, PIECE, PILLAR, PILLAR_GLOW } from '../art/trackArt';
import { TRACKS } from '../art/trackColours';
import type { Layout } from '../layout';

type Image = Phaser.GameObjects.Image;

const BITS = 36;
const BIT_LIFE = 45;
/** A gate wakes the tower: this many tower units per step. */
const WAKE_SPEED = 0.42;
/** Tubes of a zone nobody has entered yet. */
const ASLEEP = 0.16;
const FLARE_STEPS = 32;

const zoneAt = (y: number): number => zoneIndex(Math.floor(y / TOWER.floorGap));

/**
 * The track itself: glass, pillars and platforms, each with the look of its own zone, so the border between two zones
 * is a real place in the tower. A zone sleeps with dark tubes until its gate is broken, then it lights up from the bottom.
 */
export class Track {
  readonly platforms: PlatformView[] = [];
  private readonly glass: Image[] = [];
  private readonly pillars: Image[] = [];
  private readonly tubes: Image[] = [];
  private readonly bits: Image[] = [];
  /** x, y, vx, vy, steps left, zone. */
  private readonly data = new Float64Array(BITS * 6);
  private next = 0;
  private readonly count: number;
  /** The highest zone that is awake, and how high its light has climbed. */
  private awake = 0;
  private front = Infinity;
  private age = 0;
  /** Steps since the last landing on every platform of the pool. */
  private readonly touched: Float64Array;
  private readonly touchedFloor: Int32Array;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, private readonly height: number, private readonly slots: number,
    private readonly calm: boolean, particles: number) {
    const { unit: u, tower } = layout;
    this.count = Math.round(BITS * particles);
    this.touched = new Float64Array(slots).fill(FLARE_STEPS);
    this.touchedFloor = new Int32Array(slots).fill(-1);
    ZONES.forEach((_, zone) => bake(scene, `glass-${zone}`, tower.width, PIECE * u, (c) => drawGlass(c, Math.round(tower.width), Math.round(PIECE * u), u, zone)));
    const pieces = Math.ceil(height / (PIECE * u)) + 1;
    for (let i = 0; i < pieces; i++) this.glass.push(scene.add.image(tower.x, 0, 'glass-0').setOrigin(0, 1).setDisplaySize(tower.width, PIECE * u + 0.5));
    for (let i = 0; i < pieces * 2; i++) this.pillars.push(scene.add.image(0, 0, 'base', 'pillar-0').setOrigin(0, 1).setFlipX(i % 2 === 1));
    for (let i = 0; i < pieces * 2; i++) this.tubes.push(scene.add.image(0, 0, 'light', 'pillar-neon-0').setOrigin(0, 1).setFlipX(i % 2 === 1).setBlendMode(Phaser.BlendModes.ADD));
  }
  /** Later than the glass, because the names of combos and zones hang between them. */
  buildPlatforms(scene: Phaser.Scene): void {
    const { unit } = this.layout, light = (frame: string) => scene.add.image(0, 0, 'light', frame).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    const pair = (make: () => Image): Image[] => [make().setOrigin(0), make().setOrigin(0).setFlipX(true)];
    const under = Array.from({ length: this.slots }, () => light('lit'));
    const solid = Array.from({ length: this.slots }, () => pair(() => scene.add.image(0, 0, 'base', 'solid').setVisible(false)));
    const neon = Array.from({ length: this.slots }, () => pair(() => light('spark')));
    for (let i = 0; i < this.slots; i++) this.platforms.push(new PlatformView(solid[i]!, neon[i]!, under[i]!, unit));
    for (let i = 0; i < this.count; i++) this.bits.push(light('spark'));
  }

  reset(y: number): void {
    this.awake = zoneAt(y);
    this.front = Infinity;
    this.touched.fill(FLARE_STEPS);
    this.touchedFloor.fill(-1);
    this.data.fill(0);
    for (const p of this.platforms) p.floor = -1;
  }

  /** A gate broke: the new zone wakes up. */
  wake(): void {
    this.awake = Math.min(ZONES.length - 1, this.awake + 1);
    this.front = floorY(ZONES[this.awake]!) - 2;
  }
  /** Any landing makes the tubes flare and throws bits of light, each zone in its own way. */
  land(floor: number, x: number, fall: number): void {
    const i = floor % this.slots, zone = zoneIndex(floor);
    this.touched[i] = 0;
    this.touchedFloor[i] = floor;
    if (this.calm) return;
    const { speed } = TRACKS[zone]!, y = floorY(floor), many = 4 + Math.min(6, Math.floor(fall / 4));
    for (let n = 0; n < many; n++) this.bit(x, y + 0.05, (n / (many - 1) - 0.5) * 2 * speed * (0.6 + Math.random() * 0.7), speed * (0.25 + Math.random() * 0.6), zone);
  }
  private bit(x: number, y: number, vx: number, vy: number, zone: number): void {
    if (!this.count) return;
    this.data.set([x, y, vx, vy, BIT_LIFE * (0.6 + Math.random() * 0.4), zone], this.next * 6);
    this.next = (this.next + 1) % this.count;
  }

  /** Once per simulation step. `top`: upper edge of the view. */
  step(top: number): void {
    this.age++;
    for (let i = 0; i < this.slots; i++) if (this.touched[i]! < FLARE_STEPS) this.touched[i]!++;
    if (this.front < Infinity) {
      this.front += WAKE_SPEED;
      // The light throws sparks from both pillars where it is just climbing.
      if (!this.calm && this.age % 2 === 0 && this.front < top) for (const side of [0, 1])
        this.bit(side * TOWER.width, this.front, (side ? -1 : 1) * (3 + Math.random() * 7), 3 + Math.random() * 5, this.awake);
      if (this.front > top + 40) this.front = Infinity;
    }
    const d = this.data;
    for (let i = 0; i < d.length; i += 6) {
      if (d[i + 4]! <= 0) continue;
      d[i + 4]!--;
      d[i]! += d[i + 2]! / STEP_HZ;
      d[i + 1]! += d[i + 3]! / STEP_HZ;
      d[i + 2]! *= 0.97;
      d[i + 3]! -= TRACKS[d[i + 5]!]!.gravity / STEP_HZ;
    }
  }

  /** Light of the tubes at this height: 0 dark, 1 usual, more where the zone is waking up. */
  private lightAt(y: number, zone: number): number {
    const breath = this.calm ? 1 : 0.88 + 0.12 * Math.sin(this.age * 0.05 - y * 0.28);
    if (zone > this.awake) return ASLEEP;
    if (zone < this.awake || this.front === Infinity) return breath;
    const behind = this.front - y;
    if (behind < 0) return ASLEEP;
    return breath + (this.calm ? 0 : 0.75 * Math.max(0, 1 - behind / 9));
  }

  drawPlatform(view: PlatformView, floor: number, left: number, right: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const y = floorY(floor), i = floor % this.slots;
    if (view.floor !== floor) view.dress(floor, right - left, zoneIndex(floor), floor > 0 && ZONES.includes(floor as never));
    const flare = this.touchedFloor[i] === floor ? 1 - this.touched[i]! / FLARE_STEPS : 0;
    view.place(toX(left), toX((left + right) / 2), toY(y), this.lightAt(y, view.zone) + flare * 0.7);
  }

  /** `energy`: 0-1, a long combo makes the pillars shine more. */
  draw(cameraY: number, energy: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { unit: u, tower } = this.layout, first = Math.floor((cameraY - (this.height - toY(cameraY)) / u) / PIECE);
    this.glass.forEach((g, n) => {
      const piece = first + n, bottom = piece * PIECE, zone = zoneAt(Math.max(0, bottom)), y = toY(bottom);
      const key = `glass-${zone}`;
      if (g.texture.key !== key) g.setTexture(key).setDisplaySize(tower.width, PIECE * u + 0.5);
      g.setY(y);
      const light = Math.min(1, this.lightAt(bottom + PIECE / 2, zone) * (0.62 + 0.38 * energy));
      for (const side of [0, 1]) {
        this.pillars[n * 2 + side]!.setFrame(`pillar-${zone}`).setDisplaySize(PILLAR * u, PIECE * u + 0.5).setPosition(side ? toX(TOWER.width) : toX(-PILLAR), y);
        this.tubes[n * 2 + side]!.setFrame(`pillar-neon-${zone}`).setPosition(side ? toX(TOWER.width - PILLAR_GLOW) : toX(-PILLAR - PILLAR_GLOW), y).setAlpha(light);
      }
    });
    this.bits.forEach((b, i) => {
      const at = i * 6, left = this.data[at + 4]!;
      b.setVisible(left > 0);
      if (left <= 0) return;
      const t = TRACKS[this.data[at + 5]!]!, k = left / BIT_LIFE;
      b.setPosition(toX(this.data[at]!), toY(this.data[at + 1]!)).setTint(parseInt((i % 2 ? t.a : t.b).slice(1), 16)).setAlpha(k * (t.soft ? 0.5 : 0.9)).setScale(t.soft ? 1.7 - k * 0.7 : 0.3 + k * 0.5);
    });
  }
}
