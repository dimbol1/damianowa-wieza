import Phaser from 'phaser';
import { STEP_HZ, TOWER } from '../../core/config';
import type { Platform } from '../../core/elements';
import { BOLT_WARN, boltFloor, GUST_WARN } from '../../core/events';
import { AIR } from '../../core/movement';
import type { PlayerState } from '../../core/simulation';
import { floorY, platformAt } from '../../core/tower';
import { BOLT, CORNER, GUST, ICON_SIZE, SIGN } from '../art/eventArt';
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
const ITEM_COLORS = [0xffb347, 0xff8f6b, 0xffd9f0, 0xa4ff4a] as const;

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

  /** The wind blows behind the platforms, so it never hides an edge. */
  constructor(scene: Phaser.Scene, private readonly layout: Layout, private readonly calm: boolean, private readonly contrast: boolean, private readonly flash: FlashGuard) {
    for (let i = 0; i < STREAKS; i++) this.streaks.push(scene.add.image(0, 0, 'base', 'gust').setVisible(false));
    this.bolt = scene.add.image(0, 0, 'base', 'bolt').setOrigin(0.5, 1).setVisible(false);
  }
  buildFront(scene: Phaser.Scene): void {
    const part = (frame: string): Image => scene.add.image(0, 0, 'base', frame).setVisible(false);
    for (let i = 0; i < ITEMS; i++) this.halos.push(scene.add.image(0, 0, 'light', 'glow').setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    for (let i = 0; i < ITEMS; i++) this.items.push(part('boost-1'));
    this.sign = part('bolt-sign');
    this.corners.push(part('bolt-corner'), part('bolt-corner').setFlipX(true));
  }
  reset(): void { this.wind = this.way = this.strikeLeft = 0; this.struck = AIR; }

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
    const gust = p.hazardFloor !== AIR && boltFloor(p, seed) === AIR, blows = gust && p.hazardTicks >= GUST_WARN;
    if (gust) this.dir = platformAt(seed, p.hazardFloor).aim;
    this.wind += ((blows ? 1 : gust ? 0.6 : 0) - this.wind) * 0.12;
    this.way += (this.calm ? 0 : blows ? BLOW : DRIFT) / STEP_HZ;
  }

  begin(): void {
    this.used = 0;
    for (let i = 0; i < ITEMS; i++) { this.items[i]!.setVisible(false); this.halos[i]!.setVisible(false); }
  }
  /** Called for every platform in the view. `moved`: where it is now. */
  platform(floor: number, plat: Platform, moved: number, p: PlayerState, toX: To, toY: To): void {
    if (!plat.boost || floor <= p.boostFloor || this.used >= ITEMS) return;
    const { unit: u } = this.layout, i = this.used++, x = toX(plat.left + moved + plat.boostX), y = toY(floorY(floor) + 0.85 + (this.calm ? 0 : 0.09 * Math.sin(this.age * 0.07)));
    this.items[i]!.setVisible(true).setFrame(`boost-${plat.boost}`).setPosition(x, y).setDisplaySize(ICON_SIZE * u, ICON_SIZE * u);
    this.halos[i]!.setVisible(true).setPosition(x, y).setTint(ITEM_COLORS[plat.boost - 1]!).setDisplaySize(3.2 * u, 3.2 * u).setAlpha(0.6);
  }

  draw(p: PlayerState, seed: number, toX: To, toY: To): void {
    const { unit: u, play } = this.layout, on = this.wind > 0.03, span = TOWER.width + GUST.width;
    for (let i = 0; i < STREAKS; i++) {
      const s = this.streaks[i]!.setVisible(on);
      if (!on) continue;
      // Spread evenly, each row a little quicker or slower than the next.
      const at = (i * 5.3 + this.way * (1 + (i % 3) * 0.18)) % span, x = (this.dir > 0 ? at : span - at) - GUST.width / 2;
      const edge = Math.min(1, Math.max(0, Math.min(x, TOWER.width - x) / 1.6 + 0.1));
      s.setFlipX(this.dir < 0).setPosition(toX(x), play.y + ((i + 0.6) / STREAKS) * play.height).setDisplaySize(GUST.width * u * (0.8 + 0.4 * this.wind), GUST.height * u)
        .setAlpha(edge * Math.min(1, this.wind * (this.contrast ? 1.4 : 0.9)));
    }

    const target = boltFloor(p, seed), warns = target >= 0 && p.hazardTicks < BOLT_WARN;
    this.sign.setVisible(warns);
    for (const c of this.corners) c.setVisible(warns);
    if (warns) {
      const { x, half } = this.place(target, seed), y = floorY(target), k = p.hazardTicks / BOLT_WARN, off = half + 0.25 + (1 - k) * 1.6;
      this.sign.setPosition(toX(x), toY(y + 1.05)).setDisplaySize(SIGN * u, SIGN * u).setAlpha(Math.min(1, k * 8));
      for (const [i, side] of [[0, -1], [1, 1]] as const) this.corners[i]!.setPosition(toX(x + side * off), toY(y + 0.1)).setDisplaySize(CORNER.width * u, CORNER.height * u).setAlpha(Math.min(1, k * 8));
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
