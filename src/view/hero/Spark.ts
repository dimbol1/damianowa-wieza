import Phaser from 'phaser';

/** One toss from hand to hand, steps. */
const TOSS = 34;
/** Every so many tosses the spark bites. */
const BITE_EVERY = 4, BITE = 54, REST = 26;
const ROUND = TOSS * BITE_EVERY + BITE + REST;
/** How high the bite throws him, tower units. Only the picture: the simulation knows nothing about it. */
const HOP = 0.42;
const BITS = 6, BIT_LIFE = 34, POP = 14;
const TURN = Math.PI * 2;

type Image = Phaser.GameObjects.Image;
interface Point { x: number; y: number }

/** A tame spark to play with before the climb. It never waits for anything and nothing waits for it. */
export class Spark {
  playing = false;
  private t = 0;
  private readonly glow: Image;
  private readonly heart: Image;
  private readonly rays: Image[] = [];
  private readonly bits: Image[] = [];
  /** x, y, vx, vy, steps left. */
  private readonly data = new Float64Array(BITS * 5);
  private pop = 0;
  private readonly burst = { x: 0, y: 0 };
  private readonly tones: readonly [number, number];

  /** `fiery`: the dragon plays with a little flame. */
  constructor(scene: Phaser.Scene, atlas: string, private readonly calm: boolean, fiery: boolean) {
    this.tones = fiery ? [0xff9a2e, 0xfff0a8] : [0xb6ff00, 0xfbffe0];
    // Not added to what is behind: over a bright sky it would only be white.
    const light = (frame: string): Image => scene.add.image(0, 0, `${atlas}light`, frame).setTint(this.tones[0]).setVisible(false);
    this.glow = light('glow');
    for (let i = 0; i < 2; i++) this.rays.push(light('zap'));
    this.heart = light('spark').setTint(this.tones[1]);
    for (let i = 0; i < BITS; i++) this.bits.push(light('spark'));
  }

  reset(playing: boolean): void {
    this.playing = playing;
    this.t = this.pop = 0;
    this.data.fill(0);
  }
  /** Steps into the bite, -1 when it does not bite. */
  private get bite(): number { const t = (this.t % ROUND) - TOSS * BITE_EVERY; return !this.calm && t >= 0 && t < BITE ? t : -1; }
  get biting(): boolean { return this.playing && this.bite >= 0 && this.bite < BITE * 0.72; }
  /** How far he is above the ground, tower units. */
  get lift(): number { const b = this.bite; return this.playing && b >= 0 && b < BITE * 0.72 ? HOP * Math.sin((b / (BITE * 0.72)) * Math.PI) : 0; }
  /** Which hand throws: 1 the front one, 0 the back one. */
  get hand(): number { return this.calm || this.t % ROUND >= TOSS * BITE_EVERY ? 1 : Math.floor((this.t % ROUND) / TOSS) % 2 ? 0 : 1; }

  /** The first move of the player: the spark bursts, the climber is already running. */
  release(at: Point): boolean {
    if (!this.playing) return false;
    this.playing = false;
    this.burst.x = at.x; this.burst.y = at.y;
    this.pop = POP;
    if (!this.calm) for (let i = 0; i < BITS; i++) { const a = (i / BITS) * TURN + 0.4; this.data.set([at.x, at.y, Math.cos(a) * 3.4, Math.sin(a) * 3.4 + 1.5, BIT_LIFE], i * 5); }
    return true;
  }

  step(): void {
    if (this.playing) this.t++;
    if (this.pop > 0) this.pop--;
    const d = this.data;
    for (let i = 0; i < d.length; i += 5) {
      if (d[i + 4]! <= 0) continue;
      d[i + 4]!--;
      d[i + 3]! -= 12 / 60;
      d[i]! += d[i + 2]! / 60; d[i + 1]! += d[i + 3]! / 60;
    }
  }

  /** `front`, `back`: the hands on the screen, `u`: pixels in a tower unit. */
  draw(front: Point, back: Point, u: number, toX: (x: number) => number, toY: (y: number) => number): void {
    for (let i = 0; i < BITS; i++) {
      const left = this.data[i * 5 + 4]! / BIT_LIFE;
      this.bits[i]!.setVisible(left > 0);
      if (left > 0) this.bits[i]!.setPosition(toX(this.data[i * 5]!), toY(this.data[i * 5 + 1]!)).setScale(0.3 + 0.4 * left).setAlpha(left);
    }
    const on = this.playing || (this.pop > 0 && !this.calm);
    this.glow.setVisible(on); this.heart.setVisible(on);
    for (const r of this.rays) r.setVisible(on);
    if (!on) return;
    let x: number, y: number, size = 1, alpha = 1;
    if (!this.playing) {
      const k = this.pop / POP;
      x = toX(this.burst.x); y = toY(this.burst.y); size = 1.9 - k * 0.9; alpha = k;
    } else {
      const t = this.t % ROUND, along = (t % TOSS) / TOSS, from = this.hand ? front : back, to = this.hand ? back : front;
      const tossed = !this.calm && t < TOSS * BITE_EVERY, k = tossed ? along : 0;
      x = from.x + (to.x - from.x) * k;
      y = from.y + (to.y - from.y) * k - (tossed ? 4 * k * (1 - k) * 0.62 * u : 0.06 * u);
      // It swells before it bites and comes back small.
      if (this.bite >= 0) { const b = this.bite / BITE; size = b < 0.72 ? 1.55 - 0.3 * b : 0.5; } else if (!tossed && !this.calm) size = 0.5 + 0.5 * ((t - TOSS * BITE_EVERY - BITE) / REST);
      else if (tossed) size = 0.9 + 0.2 * Math.floor(t / TOSS) / BITE_EVERY;
    }
    const turn = this.calm ? 0 : this.t * 0.11;
    this.glow.setPosition(x, y).setScale(0.36 * size).setAlpha(0.7 * alpha);
    this.heart.setPosition(x, y).setScale(0.85 * size).setAlpha(alpha);
    this.rays.forEach((r, i) => r.setPosition(x, y).setScale(size * (i ? 0.75 : 1)).setRotation(i ? -turn * 1.4 : turn).setAlpha(alpha * (i ? 0.7 : 0.95)));
  }
}
