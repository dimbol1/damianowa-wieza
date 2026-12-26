import Phaser from 'phaser';
import { HAZARD, STEP_HZ, TOWER } from '../../core/config';
import { isGone, Kind, type Platform } from '../../core/elements';
import { BOLT_WARN, boltFloor, BUG_WARN, bugFloor, FROST, GUST_WARN, Hazard, hazardNow, HOLE_WARN, holeX, holeY, isFrozen, METEOR_END, METEOR_WARN, meteorX, meteorY } from '../../core/events';
import { AIR } from '../../core/movement';
import type { PlayerState } from '../../core/simulation';
import { floorY, platformAt } from '../../core/tower';
import { ARROW, BOLT, CORNER, CRUST, FROST_SIGN, GUST, HOLE, ICON_SIZE, METEOR, SIGN } from '../art/eventArt';
import type { Layout } from '../layout';
import type { FlashGuard } from '../scenery/flash';

type Image = Phaser.GameObjects.Image;
type To = (v: number) => number;

const STREAKS = 8;
/** j./s: drifting while it warns, and blowing. */
const DRIFT = 2.5, BLOW = 17;
const STRIKE_STEPS = 18;
/** The next boost may come into view before the last one has left it. */
const ITEMS = 2;
const ITEM_COLORS = [0xffb347, 0xff8f6b, 0xffd9f0, 0xa4ff4a, 0xfff08a, 0xff6f91, 0xe6a0ff, 0xc6ff3d, 0xffe27a] as const;
/** Frosty platforms in one view, and marks along the line of a meteor. */
const FROSTS = 4, MARKS = 9;
const BUG = 0xff4df0, EDGE = 0xf4ecff;
/** How dark an eclipse is, and steps until it is so: it comes and goes softly, it is no flash. */
const DARK = 0.93, DUSK = 24;

/** Boosts on the platforms and the hazards of the zones. It only shows what the state of the player says. */
export class EventView {
  private readonly streaks: Image[] = [];
  private readonly items: Image[] = [];
  private readonly halos: Image[] = [];
  private readonly corners: Image[] = [];
  private sign!: Image;
  private bolt!: Image;
  private used = 0;
  private age = 0;
  /** Way of the wind so far, tower units, and how clearly it is seen. */
  private way = 0;
  private wind = 0;
  private dir = 1;
  private struck = AIR;
  private strikeLeft = 0;
  private bright = false;
  private readonly frosts: Image[] = [];
  private readonly crusts: Image[] = [];
  private frosty = 0;
  private readonly marks: Image[] = [];
  private meteor!: Image;
  private hole!: Image;
  /** The floor of the last black hole, or -1 when the streaks are wind, and how open it is. */
  private holeFloor = AIR;
  private open = 0;
  private turn = 0;
  /** The marked platform of a bug and the place where it will be: a frame of four lines for each. */
  private readonly frames: Image[] = [];
  /** Eclipse: darkness over everything but the climber, and the edges to land on above it. */
  private dark!: Image;
  private readonly edges: Image[] = [];
  private edge = 0;
  private night = 0;

  /** The wind blows behind the platforms, so it never hides an edge. */
  constructor(scene: Phaser.Scene, private readonly layout: Layout, private readonly calm: boolean, private readonly contrast: boolean, private readonly flash: FlashGuard) {
    for (let i = 0; i < STREAKS; i++) this.streaks.push(scene.add.image(0, 0, 'base', 'gust').setVisible(false));
    this.hole = scene.add.image(0, 0, 'base', 'hole').setVisible(false);
    this.bolt = scene.add.image(0, 0, 'base', 'bolt').setOrigin(0.5, 1).setVisible(false);
  }
  /** `slots`: platforms in one view. */
  buildFront(scene: Phaser.Scene, slots: number): void {
    const part = (frame: string): Image => scene.add.image(0, 0, 'base', frame).setVisible(false), { play } = this.layout;
    this.dark = part('solid').setOrigin(0).setPosition(0, play.y).setDisplaySize(scene.scale.width, play.height);
    for (let i = 0; i < slots; i++) this.edges.push(part('white').setTint(EDGE));
    for (let i = 0; i < 8; i++) this.frames.push(part('white').setTint(BUG));
    for (let i = 0; i < ITEMS; i++) this.halos.push(scene.add.image(0, 0, 'light', 'glow').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    for (let i = 0; i < ITEMS; i++) this.items.push(part('boost-1'));
    for (let i = 0; i < FROSTS; i++) { this.crusts.push(part('frost-crust'), part('frost-crust').setFlipX(true)); this.frosts.push(part('frost-sign')); }
    for (let i = 0; i < MARKS; i++) this.marks.push(part('meteor-mark'));
    this.meteor = part('meteor');
    this.sign = part('bolt-sign');
    this.corners.push(part('bolt-corner'), part('bolt-corner').setFlipX(true));
  }
  reset(): void { this.wind = this.way = this.strikeLeft = this.open = this.night = 0; this.struck = this.holeFloor = AIR; }

  /** Lightning into this floor. Without a flash it is drawn pale. */
  strike(floor: number): void {
    this.struck = floor;
    this.strikeLeft = STRIKE_STEPS;
    this.bright = this.flash.allow() && !this.calm;
  }

  /** Once per simulation step. */
  step(p: PlayerState, seed: number): void {
    this.age++;
    if (this.strikeLeft > 0) this.strikeLeft--;
    const hazard = hazardNow(p, seed);
    this.night = Math.max(0, Math.min(1, this.night + (hazard === Hazard.Eclipse ? 1 : -1) / DUSK));
    const hole = hazard === Hazard.Hole, pushes = hole || hazard === Hazard.Gust, blows = pushes && p.hazardTicks >= (hole ? HOLE_WARN : GUST_WARN);
    if (pushes) { this.dir = platformAt(seed, p.hazardFloor).aim; this.holeFloor = hole ? p.hazardFloor : AIR; }
    this.wind += ((blows ? 1 : pushes ? 0.6 : 0) - this.wind) * 0.12;
    this.open += ((hole ? (blows ? 1 : 0.62) : 0) - this.open) * 0.1;
    if (!this.calm) this.turn += this.dir * (blows ? 0.09 : 0.03);
    this.way += (this.calm ? 0 : blows ? BLOW : DRIFT) / STEP_HZ;
  }

  begin(): void {
    this.used = this.frosty = this.edge = 0;
    for (const e of this.edges) e.setVisible(false);
    for (const i of this.frosts) i.setVisible(false);
    for (const i of this.crusts) i.setVisible(false);
    for (let i = 0; i < ITEMS; i++) { this.items[i]!.setVisible(false); this.halos[i]!.setVisible(false); }
  }
  /** Called for every platform in the view. `moved`: where it is now. */
  platform(floor: number, plat: Platform, moved: number, p: PlayerState, seed: number, toX: To, toY: To): void {
    if (this.night > 0 && this.edge < this.edges.length && plat.kind !== Kind.Gap && !isGone(floor, p.crackFloor, p.crackTicks)) {
      const { unit: u } = this.layout, wide = plat.right - plat.left;
      this.edges[this.edge++]!.setVisible(true).setPosition(toX(plat.left + moved + wide / 2), toY(floorY(floor)) + 0.05 * u).setDisplaySize(wide * u, 0.13 * u).setAlpha(this.night);
    }
    if (plat.hazard === Hazard.Frost && this.frosty < FROSTS && !isFrozen(p, seed, floor)) this.frost(this.frosty++, floor, plat, moved, p, toX, toY);
    if (!plat.boost || floor <= p.boostFloor || this.used >= ITEMS) return;
    const { unit: u } = this.layout, i = this.used++, x = toX(plat.left + moved + plat.boostX), y = toY(floorY(floor) + 0.85 + (this.calm ? 0 : 0.09 * Math.sin(this.age * 0.07)));
    this.items[i]!.setVisible(true).setFrame(`boost-${plat.boost}`).setPosition(x, y).setDisplaySize(ICON_SIZE * u, ICON_SIZE * u);
    this.halos[i]!.setVisible(true).setPosition(x, y).setTint(ITEM_COLORS[plat.boost - 1]!).setDisplaySize(3.2 * u, 3.2 * u).setAlpha(0.6);
  }

  /** The sign hangs below, the crystals creep from both ends and meet when the ice is ready. */
  private frost(i: number, floor: number, plat: Platform, moved: number, p: PlayerState, toX: To, toY: To): void {
    const { unit: u } = this.layout, k = p.hazardFloor === floor ? p.hazardTicks / FROST : 0, y = floorY(floor), left = plat.left + moved, right = plat.right + moved;
    const wide = (right - left) * (0.2 + 0.3 * k), size = FROST_SIGN * u * (1 + 0.2 * k);
    this.frosts[i]!.setVisible(true).setPosition(toX((left + right) / 2), toY(y - 1.25)).setDisplaySize(size, size);
    for (let n = 0; n < 2; n++)
      this.crusts[i * 2 + n]!.setVisible(true).setPosition(toX(n ? right - wide / 2 : left + wide / 2), toY(y - CRUST.height / 4)).setDisplaySize(wide * u, CRUST.height * u);
  }
  private drawMeteor(p: PlayerState, seed: number, k: number, toX: To, toY: To): void {
    const { unit: u } = this.layout, on = hazardNow(p, seed) === Hazard.Meteor, ticks = Math.max(0, p.hazardTicks - 1 + k), flies = on && ticks >= METEOR_WARN;
    this.meteor.setVisible(flies);
    for (const m of this.marks) m.setVisible(on);
    if (!on) return;
    const { hazardFloor: floor } = p, { aim } = platformAt(seed, floor);
    const angle = Math.atan2(toY(meteorY(floor, 1)) - toY(meteorY(floor, 0)), toX(meteorX(aim, 1)) - toX(meteorX(aim, 0)));
    const at = (ticks - METEOR_WARN) / (METEOR_END - METEOR_WARN), shown = Math.min(1, ticks / 10);
    for (let i = 0; i < MARKS; i++) {
      // A light runs along the line the way the stone will fly. Behind the stone the marks go out.
      const way = 0.09 + (i / (MARKS - 1)) * 0.82, near = this.calm ? 1 : 1 - (((ticks / 34 - way) % 1) + 1) % 1;
      this.marks[i]!.setPosition(toX(meteorX(aim, way)), toY(meteorY(floor, way))).setRotation(angle).setDisplaySize(ARROW * u, ARROW * u)
        .setAlpha(way < at ? 0 : shown * (this.contrast ? 1 : 0.65 + 0.35 * near));
    }
    if (flies) this.meteor.setPosition(toX(meteorX(aim, at)) - Math.cos(angle) * 1.25 * u, toY(meteorY(floor, at)) - Math.sin(angle) * 1.25 * u).setRotation(angle).setDisplaySize(METEOR.width * u, METEOR.height * u);
  }
  private drawHole(toX: To, toY: To): void {
    const on = this.open > 0.03 && this.holeFloor !== AIR, size = HOLE * this.layout.unit * this.open;
    this.hole.setVisible(on);
    if (on) this.hole.setPosition(toX(holeX(this.dir)), toY(holeY(this.holeFloor))).setRotation(this.turn).setDisplaySize(size, size).setAlpha(Math.min(1, this.open * 2));
  }

  /** Both frames until the platform jumps: around it, and around the place where it is going to be. */
  private drawBug(p: PlayerState, seed: number, toX: To, toY: To): void {
    const { unit: u } = this.layout, floor = bugFloor(p, seed), on = floor !== AIR && p.hazardTicks < BUG_WARN;
    for (const f of this.frames) f.setVisible(on);
    if (!on) return;
    const { left, right, shift } = platformAt(seed, floor), y = toY(floorY(floor)), wide = (right - left) * u, tall = 0.62 * u, t = 0.09 * u, near = p.hazardTicks / BUG_WARN;
    for (const [n, off] of [[0, 0], [1, shift]] as const) {
      const x = toX((left + right) / 2 + off), alpha = Math.min(1, near * 8) * (n || this.calm ? 1 : 0.55);
      for (const [i, dx, dy, w, h] of [[0, 0, 0, wide + t, t], [1, 0, tall, wide + t, t], [2, -wide / 2, tall / 2, t, tall], [3, wide / 2, tall / 2, t, tall]] as const)
        this.frames[n * 4 + i]!.setPosition(x + dx, y + dy).setDisplaySize(w, h).setAlpha(alpha);
    }
  }

  /** `k`: how far this frame is between the last two steps. */
  draw(p: PlayerState, seed: number, k: number, toX: To, toY: To): void {
    this.dark.setVisible(this.night > 0).setAlpha(DARK * this.night);
    this.drawBug(p, seed, toX, toY);
    this.drawMeteor(p, seed, k, toX, toY);
    this.drawHole(toX, toY);
    // Streaks of a black hole run to it, as high and low as it reaches. Those of the wind fill the view.
    const { unit: u, play } = this.layout, on = this.wind > 0.03, hole = this.holeFloor !== AIR, end = hole ? TOWER.width / 2 + HAZARD.holeOff : TOWER.width, span = end + GUST.width;
    for (let i = 0; i < STREAKS; i++) {
      const s = this.streaks[i]!.setVisible(on);
      if (!on) continue;
      // Spread evenly, each row a little quicker or slower than the next.
      const at = (i * 5.3 + this.way * (1 + (i % 3) * 0.18)) % span, from = at - GUST.width / 2, x = this.dir > 0 ? from : TOWER.width - from;
      const row = (i + 0.6) / STREAKS, y = hole ? toY(holeY(this.holeFloor) + (0.5 - row) * 2 * HAZARD.holeReach) : play.y + row * play.height;
      const edge = Math.min(1, Math.max(0, (this.dir > 0 ? Math.min(x, end - x) : Math.min(TOWER.width - x, x - TOWER.width + end)) / 1.6 + 0.1));
      s.setFlipX(this.dir < 0).setPosition(toX(x), y).setDisplaySize(GUST.width * u * (0.8 + 0.4 * this.wind), GUST.height * u)
        .setAlpha(edge * Math.min(1, this.wind * (this.contrast ? 1.4 : 0.9)));
    }

    const target = boltFloor(p, seed), warns = target >= 0 && p.hazardTicks < BOLT_WARN;
    this.sign.setVisible(warns);
    for (const c of this.corners) c.setVisible(warns);
    if (warns) {
      const { x, half } = this.place(target, seed), y = floorY(target), near = p.hazardTicks / BOLT_WARN, off = half + 0.25 + (1 - near) * 1.6;
      this.sign.setPosition(toX(x), toY(y + 1.05)).setDisplaySize(SIGN * u, SIGN * u).setAlpha(Math.min(1, near * 8));
      for (const [i, side] of [[0, -1], [1, 1]] as const) this.corners[i]!.setPosition(toX(x + side * off), toY(y + 0.1)).setDisplaySize(CORNER.width * u, CORNER.height * u).setAlpha(Math.min(1, near * 8));
    }
    this.bolt.setVisible(this.strikeLeft > 0);
    if (this.strikeLeft > 0) {
      const y = toY(floorY(this.struck));
      this.bolt.setPosition(toX(this.middle), y).setDisplaySize(BOLT.width * u, Math.max(u, y - play.y)).setAlpha((this.strikeLeft / STRIKE_STEPS) * (this.bright ? 1 : 0.45));
    }
  }

  private middle = 0;
  private readonly spot = { x: 0, half: 0 };
  private place(floor: number, seed: number): { x: number; half: number } {
    const f = platformAt(seed, floor);
    this.spot.half = (f.right - f.left) / 2;
    this.spot.x = this.middle = f.left + this.spot.half + this.moved(f);
    return this.spot;
  }
  /** Set by the scene: where a moving platform is in this frame. */
  moved: (plat: Platform) => number = () => 0;
}
