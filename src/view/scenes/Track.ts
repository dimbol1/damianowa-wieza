import Phaser from 'phaser';
import { CRUMBLE, STEP_HZ, TOWER, ZONES } from '../../core/config';
import { isGone, Kind, moves, type Platform } from '../../core/elements';
import { floorY, zoneIndex } from '../../core/tower';
import { bake } from '../art/bake';
import { ROW_COUNT } from '../art/deepPlatforms';
import { PlatformView, PUSH_STEPS } from '../art/platformArt';
import { CLEAR_FROM, drawGlass, drawWallLight, PIECE, PILLAR, PILLAR_GLOW, WALL_LIGHT } from '../art/trackArt';
import { TRACKS } from '../art/trackColours';
import type { Layout } from '../layout';
import { mixed } from '../palette';

type Image = Phaser.GameObjects.Image;

const BITS = 36;
const BIT_LIFE = 45;
/** A gate wakes the tower: this many tower units per step. */
const WAKE_SPEED = 0.42;
/** Tubes of a zone nobody has entered yet. */
const ASLEEP = 0.16;
const FLARE_STEPS = 32;

const zoneAt = (y: number): number => zoneIndex(Math.floor(y / TOWER.floorGap));

/** Pictures for `count` platforms, all of one kind behind all of the next, so they are drawn in few calls. */
export function makePlatforms(scene: Phaser.Scene, count: number, unit: number, contrast = false): PlatformView[] {
  const light = (frame: string) => scene.add.image(0, 0, 'light', frame).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  const part = (frame: string): Image => scene.add.image(0, 0, 'base', frame).setVisible(false);
  const pair = (make: () => Image): Image[] => [make().setOrigin(0), make().setOrigin(0).setFlipX(true)];
  const row = <T>(make: () => T): T[] => Array.from({ length: count }, make);
  const shade = row(() => part('shade')), under = row(() => light('lit'));
  // The rows of a torn platform are behind its landing edge.
  const rows = row(() => Array.from({ length: ROW_COUNT }, () => part('solid').setOrigin(0.5, 0)));
  const solid = row(() => pair(() => part('solid')));
  const rails = row(() => ({ rail: part('rail'), stops: [part('stop'), part('stop')], wheels: [part('wheel'), part('wheel').setFlipX(true)] }));
  const marks = row(() => pair(() => part('solid'))), neon = row(() => pair(() => light('spark')));
  const strong = row(() => (contrast ? ['solid', 'white', 'white', 'white'].map((f) => part(f).setOrigin(0)) : []));
  return under.map((u, i) => new PlatformView({ strong: strong[i]!, shade: shade[i]!, under: u, solid: solid[i]!, marks: marks[i]!, neon: neon[i]!, rows: rows[i]!, ...rails[i]! }, unit));
}

/**
 * The track itself: glass, pillars and platforms, each with the look of its own zone, so the border between two zones
 * is a real place in the tower. A zone sleeps with dark tubes until its gate is broken, then it lights up from the bottom.
 */
export class Track {
  readonly platforms: PlatformView[] = [];
  private readonly glass: Image[] = [];
  /** Light at the right wall, where the glass is clear. */
  private readonly gleam: Image[] = [];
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
  /** The big moment of the scenery, 1 to 0: whatever is torn comes further apart. */
  crash = 0;
  private age = 0;
  /** Steps since the last landing on every platform of the pool. */
  private readonly touched: Float64Array;
  private readonly touchedFloor: Int32Array;
  /** The spring that threw somebody last, and steps since then. */
  private pushed = -1;
  private push = PUSH_STEPS;
  /** The platform drawn as broken last time. */
  private cracked = -1;
  /** Colours of the scenery right now: night, glass of the tubes, and what falls below a platform. */
  private night = 0;
  private tubeTint = 0xffffff;
  private light = 0xffffff;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, private readonly height: number, private readonly slots: number,
    private readonly calm: boolean, particles: number, private readonly contrast = false) {
    const { unit: u, tower } = layout;
    this.count = Math.round(BITS * particles);
    this.touched = new Float64Array(slots).fill(FLARE_STEPS);
    this.touchedFloor = new Int32Array(slots).fill(-1);
    // Whoever asks for high contrast gets a quiet background. Nobody else has anything in front of the view.
    if (contrast) scene.add.image(tower.x, 0, 'base', 'solid').setOrigin(0).setDisplaySize(tower.width, height).setAlpha(0.62);
    ZONES.forEach((_, zone) => {
      if (zone < CLEAR_FROM) bake(scene, `glass-${zone}`, tower.width, PIECE * u, (c) => drawGlass(c, Math.round(tower.width), Math.round(PIECE * u), u, zone));
      else bake(scene, `glass-${zone}`, WALL_LIGHT * u, 4, (c) => drawWallLight(c, Math.round(WALL_LIGHT * u), 4, zone));
    });
    const pieces = Math.ceil(height / (PIECE * u)) + 1;
    for (let i = 0; i < pieces; i++) this.glass.push(scene.add.image(tower.x, 0, 'glass-0').setOrigin(0, 1).setDisplaySize(tower.width, PIECE * u + 0.5));
    for (let i = 0; i < pieces; i++) this.gleam.push(scene.add.image(tower.x + tower.width, 0, 'glass-2').setOrigin(1, 1).setFlipX(true).setVisible(false));
    for (let i = 0; i < pieces * 2; i++) this.pillars.push(scene.add.image(0, 0, 'base', 'pillar-0').setOrigin(0, 1).setFlipX(i % 2 === 1));
    for (let i = 0; i < pieces * 2; i++) this.tubes.push(scene.add.image(0, 0, 'light', 'pillar-neon-0').setOrigin(0, 1).setFlipX(i % 2 === 1).setBlendMode(Phaser.BlendModes.ADD));
  }
  /** Later than the glass, because the names of combos and zones hang between them. */
  buildPlatforms(scene: Phaser.Scene): void {
    this.platforms.push(...makePlatforms(scene, this.slots, this.layout.unit, this.contrast));
    const light = (frame: string) => scene.add.image(0, 0, 'light', frame).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < this.count; i++) this.bits.push(light('spark'));
  }

  reset(y: number): void {
    this.awake = zoneAt(y);
    this.front = Infinity;
    this.touched.fill(FLARE_STEPS);
    this.touchedFloor.fill(-1);
    this.data.fill(0);
    this.pushed = this.cracked = -1;
    this.push = PUSH_STEPS;
    for (const p of this.platforms) p.floor = -1;
  }

  /** A gate broke: the new zone wakes up. */
  wake(): void {
    this.awake = Math.min(ZONES.length - 1, this.awake + 1);
    this.front = floorY(ZONES[this.awake]!) - 2;
  }
  /** Somebody jumped off this floor. */
  jumped(floor: number, x: number, kind: number): void {
    if (kind !== Kind.Spring) return;
    this.pushed = floor;
    this.push = 0;
    if (!this.calm) for (let n = 0; n < 9; n++) this.bit(x + (n / 8 - 0.5) * 1.6, floorY(floor) + 0.1, (n / 8 - 0.5) * 5, 8 + Math.random() * 7, zoneIndex(floor));
  }
  /** It fell apart: splinters all along it. */
  collapsed(floor: number, left: number, right: number): void {
    if (!this.calm) for (let n = 0; n < 12; n++) this.bit(left + ((right - left) * n) / 11, floorY(floor) - 0.2, (Math.random() - 0.5) * 5, Math.random() * 3 - 2, zoneIndex(floor));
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
    if (this.push < PUSH_STEPS) this.push++;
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

  /** The track stands in the light of the scenery, so it changes together with it. */
  tone(night: number, main: number, accent: number): void {
    this.night = night;
    this.tubeTint = mixed(0xffffff, main, 0.38);
    this.light = mixed(main, accent, 0.4);
  }

  /** `moved`: where a moving platform is now, `way`: where it is going, `frozen`: the frost made it ice. `crackFloor`, `crackTicks`: the one breaking under the player. */
  drawPlatform(view: PlatformView, floor: number, p: Platform, moved: number, way: number, frozen: boolean, crackFloor: number, crackTicks: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const y = toY(floorY(floor)), i = floor % this.slots, left = p.left + moved, right = p.right + moved;
    if (view.floor !== floor || view.frozen !== frozen) view.dress(floor, p, zoneIndex(floor), floor > 0 && ZONES.includes(floor as never), frozen);
    view.tone(this.night, this.tubeTint, this.light);
    const flare = this.touchedFloor[i] === floor ? 1 - this.touched[i]! / FLARE_STEPS : 0;
    if (this.cracked === floor && crackFloor !== floor) { view.whole(); this.cracked = -1; }
    const middle = toX((left + right) / 2), light = this.lightAt(floorY(floor), view.zone);
    view.place(toX(left), middle, y, light + flare * 0.7, floor === this.pushed ? this.push : PUSH_STEPS);
    view.tear(middle, y, light, this.calm ? 0 : this.age, this.calm ? 0 : Math.max(flare * flare, this.crash));
    if (moves(p)) view.placeRail(toX(p.left + p.lo), toX(p.right + p.hi), toX(left), y, way);
    if (floor !== crackFloor) return;
    this.cracked = floor;
    const hold = CRUMBLE.holdS * STEP_HZ;
    if (isGone(floor, crackFloor, crackTicks)) view.broken(Math.min(1, (crackTicks - hold) / 26), Math.max(0, 1 - (CRUMBLE.backS * STEP_HZ - crackTicks) / 50));
    else if (!this.calm) view.tremble(crackTicks / hold, this.age);
  }

  /** `energy`: 0-1, a long combo makes the pillars shine more. */
  draw(cameraY: number, energy: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { unit: u, tower } = this.layout, first = Math.floor((cameraY - (this.height - toY(cameraY)) / u) / PIECE);
    this.glass.forEach((g, n) => {
      const piece = first + n, bottom = piece * PIECE, zone = zoneAt(Math.max(0, bottom));
      // Whole pixels, and every piece begins just where the one below ends: half a pixel too much would be seen as a line.
      const y = Math.round(toY(bottom)), tall = y - Math.round(toY(bottom + PIECE)), key = `glass-${zone}`;
      if (g.texture.key !== key) g.setTexture(key);
      const clear = zone >= CLEAR_FROM, other = this.gleam[n]!.setVisible(clear);
      g.setDisplaySize(clear ? WALL_LIGHT * u : tower.width, tall).setY(y);
      if (clear) { if (other.texture.key !== key) other.setTexture(key); other.setDisplaySize(WALL_LIGHT * u, tall).setY(y); }
      const light = Math.min(1, this.lightAt(bottom + PIECE / 2, zone) * (0.62 + 0.38 * energy));
      for (const side of [0, 1]) {
        this.pillars[n * 2 + side]!.setFrame(`pillar-${zone}`).setDisplaySize(PILLAR * u, tall).setPosition(side ? toX(TOWER.width) : toX(-PILLAR), y);
        const tube = this.tubes[n * 2 + side]!.setFrame(`pillar-neon-${zone}`);
        tube.setDisplaySize((PILLAR + 2 * PILLAR_GLOW) * u, tall).setPosition(side ? toX(TOWER.width - PILLAR_GLOW) : toX(-PILLAR - PILLAR_GLOW), y).setAlpha(light).setTint(this.tubeTint);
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
