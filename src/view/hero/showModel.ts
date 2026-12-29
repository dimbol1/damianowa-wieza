import { BODY } from '../../core/config';
import { isPainted, WING, type ShowFrame, type ShowFx, type ShowLook } from '../art/shows';

/** One picture of light. Tower units, y up. `held`: it moves with the climber between two steps. */
export interface Glow { frame: ShowFrame; x: number; y: number; width: number; height: number; turn: number; alpha: number; colour: number; flip: boolean; held: boolean; front: boolean; on: boolean }
/** Where the climber is and what he does. `ground`: 1 with firm feet, 0 in the air. `energy`: 0 to 1, how long the combo is. */
export interface Body { x: number; y: number; vx: number; vy: number; facing: number; angle: number; ground: number; energy: number; /** Characters: falling slowly on open wings, and how near the strike of the clock is, 0 to 1. */ gliding?: boolean; strike?: number }

const TAU = Math.PI * 2;
/** A colour between those of the list. `at` grows without an end, a whole number is one of them. */
export function cycled(colours: readonly number[], at: number): number {
  const n = colours.length, i = Math.floor(at), k = at - i, a = colours[((i % n) + n) % n]!, b = colours[(((i + 1) % n) + n) % n]!;
  const mix = (shift: number): number => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * k) << shift;
  return mix(16) | mix(8) | mix(0);
}
const RINGS = 2, RING_LIFE = 26;
export const MOTES = 26;
const EMBLEMS = 2, EMBLEM_LIFE = 34;
const MIDDLE = BODY.height / 2;
/** The hip and the back between the shoulders, from the middle of the body, y down. */
const HIP = [-0.1, 0.06] as const, BACK = [-0.1, -0.3] as const, HEAD = [0, -0.86] as const;
/** A painted wing: its root and its height against its width. */
const PAINTED = { rootX: 0.938, rootY: 0.87, tall: 0.83 } as const;
/** Below this share of small lights only one of the big ones is left: they cost the most painting. `WIDE`: tower units. */
const POOR = 0.5, WIDE = 1.65;
/** Faster than this he leaves lights behind. */
const MOVING = 1.5;

/**
 * What the light around a skin looks like now: only numbers, so the game and the shop draw the same thing and it can be
 * tested. Everything has its place from the start, nothing is created during a climb. It never touches the rules.
 */
export class ShowModel {
  readonly glows: Glow[] = [];
  private readonly aura: Glow;
  private readonly tail: Glow[] = [];
  private readonly crown: Glow[] = [];
  private readonly wings: Glow[] = [];
  private readonly orbit: Glow[] = [];
  private readonly jets: Glow[] = [];
  private readonly things: Glow[] = [];
  private readonly turns: Float64Array;
  /** Where the counting hand is, 0 to 1 of the way round, and what is left of the light of the last strike. */
  private hand = 0;
  /** The same, softly: for the light and the wheels. */
  private near = 0;
  private struck = 0;
  /** What of `look.fx` this phone shows. */
  private readonly lights: readonly ShowFx[];
  private readonly fx: Glow[] = [];
  private readonly rings: Glow[] = [];
  private readonly ringLeft = new Int32Array(RINGS);
  private nextRing = 0;
  /** What is left of the light of the last jump or landing. */
  private flash = 0;
  private readonly motes: Glow[] = [];
  private readonly emblems: Glow[] = [];
  /** x, y, old x, old y of the knots of the tail. */
  private readonly knots: Float64Array;
  /** vx, vy, steps left, whole life, size, turning. */
  private readonly data: Float64Array;
  private readonly left = new Int32Array(EMBLEMS);
  private next = 0;
  private nextEmblem = 0;
  private age = 0;
  private flap = 0;
  private thrust = 0;
  private seed = 1;
  private readonly at = { x: 0, y: 0 };

  /** `share`: how many of the small lights this phone can afford. `calm`: nothing flies around. */
  constructor(private readonly look: ShowLook, private readonly calm: boolean, share = 1) {
    const add = (list: Glow[], count: number, frame: ShowFrame, held = true): void => {
      for (let i = 0; i < count; i++) { const g: Glow = { frame, x: 0, y: 0, width: 0, height: 0, turn: 0, alpha: 0, colour: 0xffffff, flip: false, held, front: false, on: false }; list.push(g); this.glows.push(g); }
    };
    const aura: Glow[] = [];
    add(aura, 1, 'glow');
    this.aura = aura[0]!;
    let wide = 0;
    this.lights = (look.fx ?? []).filter((f) => share >= POOR || f.width < WIDE || wide++ === 0);
    for (const x of this.lights) add(this.fx, 1, x.frame);
    for (const x of look.things ?? []) add(this.things, 1, x.frame);
    this.turns = new Float64Array(this.things.length);
    if (look.wings) add(this.wings, look.wings.frame ? 2 : 4, look.wings.frame ?? 'show-wing');
    if (look.jets) add(this.jets, 4, 'show-flame');
    if (look.tail) add(this.tail, look.tail.pieces, look.tail.frame);
    if (look.tail?.tip) this.tail[this.tail.length - 1]!.frame = look.tail.tip;
    if (look.crown) add(this.crown, look.crown.count, 'show-flame');
    if (look.orbit) add(this.orbit, look.orbit.count, look.orbit.frame);
    if (look.ring && !calm) add(this.rings, RINGS, 'show-ring', false);
    if (!calm) { add(this.motes, Math.round(MOTES * share), look.motes.frame, false); add(this.emblems, EMBLEMS, 'show-emblem', false); }
    this.knots = new Float64Array(((look.tail?.pieces ?? 0) + 1) * 4);
    this.data = new Float64Array(this.motes.length * 6);
  }

  /** How many of the lights may be in front of the climber. */
  get fronts(): number { return this.orbit.length + this.lights.filter((f) => f.front).length; }
  /** Colour of the line around the body now. Null: as it was drawn. */
  get rim(): number | null { const { rimCycle } = this.look; return rimCycle ? cycled(rimCycle.colours, this.calm ? 0 : this.age * rimCycle.speed) : null; }
  get frontFrame(): ShowFrame { return this.look.orbit?.frame ?? 'glow'; }
  private random(): number { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }

  reset(b: Body): void {
    this.data.fill(0);
    this.left.fill(0);
    this.ringLeft.fill(0);
    this.flash = 0;
    this.thrust = 0;
    for (const g of this.glows) g.on = false;
    this.place(b, HIP[0], HIP[1]);
    const { knots, look } = this;
    for (let i = 0; i < knots.length / 4; i++) { const x = this.at.x - i * b.facing * (look.tail?.step ?? 0) * 0.7, y = this.at.y + i * (look.tail?.step ?? 0) * 0.6; knots.set([x, y, x, y], i * 4); }
  }
  jumped(b: Body): void {
    this.flap = 0;
    this.throwOut(b, 0.6);
    this.spread(b, 0.1);
    const { breath } = this.look;
    if (!breath || !this.motes.length) return;
    // Straight ahead of the mouth, wider with every flame.
    const count = Math.round(breath.count * (0.6 + b.energy));
    this.place(b, breath.x, breath.y);
    const { x, y } = this.at;
    for (let i = 0; i < count; i++) this.mote(x, y, b.vx * 0.5 + b.facing * (3 + i * 0.9), (this.random() - 0.4) * (1 + i * 0.35), 20 + i, 0.4 + i * 0.05, breath.colours[Math.floor((i / count) * breath.colours.length)]!, 'show-flame');
  }
  /** The clock strikes: the hand is at the top, the face grows and fades back softly. */
  strike(): void { this.hand = 1; this.struck = 1; }
  landed(b: Body): void {
    this.throwOut(b, 1);
    this.spread(b, 0.05);
    if (!this.emblems.length) return;
    const i = this.nextEmblem, g = this.emblems[i]!;
    this.nextEmblem = (i + 1) % EMBLEMS;
    this.left[i] = EMBLEM_LIFE;
    g.x = b.x; g.y = b.y + 0.75;
    g.colour = this.look.burst.emblem;
  }

  /** From the space of the body, y down, to the tower: the result is in `at`. */
  private place(b: Body, x: number, y: number): void {
    const sin = Math.sin(b.angle), cos = Math.cos(b.angle), fx = x * b.facing;
    this.at.x = b.x + fx * cos - y * sin;
    this.at.y = b.y + MIDDLE - (fx * sin + y * cos);
  }
  private throwOut(b: Body, power: number): void {
    const { burst } = this.look, count = Math.round(burst.count * power * (1 + b.energy));
    for (let i = 0; i < count && this.motes.length; i++) {
      const a = (i + 0.5) / count * Math.PI, fast = burst.speed * (isPainted(burst.frame) ? 0.45 + this.random() * 0.8 : 1);
      this.mote(b.x, b.y + 0.15, Math.cos(a) * fast + b.vx * 0.2, Math.sin(a) * fast * 0.55 + 0.6, 26, 0.5, burst.colours[i % burst.colours.length]!, burst.frame);
    }
  }
  private mote(x: number, y: number, vx: number, vy: number, life: number, size: number, colour: number, frame: ShowFrame): void {
    const i = this.next, g = this.motes[i];
    if (!g) return;
    this.next = (i + 1) % this.motes.length;
    g.x = x; g.y = y; g.colour = colour; g.frame = frame;
    this.data.set([vx, vy, life, life, size, (this.random() - 0.5) * 0.16], i * 6);
    // Flames and signs stay upright, everything else turns.
    g.turn = frame === 'star' || isPainted(frame) ? this.random() * TAU : 0;
  }

  private spread(b: Body, y: number): void {
    this.flash = 1;
    const g = this.rings[this.nextRing];
    if (!g) return;
    this.ringLeft[this.nextRing] = RING_LIFE;
    this.nextRing = (this.nextRing + 1) % RINGS;
    g.x = b.x; g.y = b.y + y;
  }

  private stepFx(b: Body, big: number, t: number): void {
    const fx = this.lights;
    if (!fx.length) return;
    this.flash *= 0.93;
    const lit = this.calm ? 1 : 0.85 + 0.45 * this.flash + 0.25 * b.energy;
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i]!, g = this.fx[i]!, phase = f.phase ?? 0, colour = cycled(f.colours, t * 0.012 + phase);
      g.front = !!f.front;
      this.place(b, f.x, f.y);
      const { x, y } = this.at;
      if (f.move === 'turn') {
        const k = big * (1 + 0.04 * Math.sin(t * 0.05 + phase) + (this.calm ? 0 : 0.1 * this.flash));
        this.set(g, x, y, f.width * k, f.alpha * lit, colour, f.height * k);
        g.turn = t * f.speed + phase;
      } else if (f.move === 'sway') {
        // The lower end stays where it is.
        const a = phase + 0.4 * Math.sin(t * f.speed + phase * 3);
        this.set(g, x + Math.sin(a) * f.height * 0.5, y + Math.cos(a) * f.height * 0.5, f.width, f.alpha * lit, colour, f.height);
        g.turn = a;
      } else if (f.move === 'twinkle') {
        const k = this.calm ? 0.6 : Math.max(0, Math.sin(t * f.speed + phase)) ** 5;
        this.set(g, x, y, f.width * (0.35 + 0.65 * k), f.alpha * k, colour);
        g.turn = t * 0.02 + phase;
      } else if (f.move === 'pulse') {
        const k = 0.8 + 0.2 * Math.sin(t * f.speed + phase);
        this.set(g, x, y, f.width * (0.9 + 0.2 * k), f.alpha * k * lit, colour, f.height * (0.9 + 0.2 * k));
      } else {
        const tall = f.height * big * (0.85 + 0.17 * Math.sin(t * f.speed + phase * 2.3) + 0.08 * Math.sin(t * 0.57 + phase));
        this.set(g, x, y + tall * 0.3, f.width, f.alpha, colour, tall);
        g.turn = -Math.max(-0.7, Math.min(0.7, b.vx * 0.06));
      }
    }
  }
  private stepRings(): void {
    const { ring } = this.look;
    if (!ring) return;
    this.rings.forEach((g, i) => {
      const left = this.ringLeft[i]!;
      if (left <= 0) { g.on = false; return; }
      this.ringLeft[i] = left - 1;
      const k = 1 - left / RING_LIFE, size = 0.6 + 3.4 * Math.sqrt(k);
      this.set(g, g.x, g.y, size, 0.85 * (1 - k), cycled(ring, k * (ring.length - 1)), size * 0.34);
    });
  }
  private stepFountain(b: Body): void {
    const { fountain: f } = this.look;
    if (!f || this.age % f.every >= f.long || this.age % 2) return;
    this.place(b, f.x, f.y);
    this.mote(this.at.x, this.at.y, b.vx * 0.4 + (this.random() - 0.5) * f.wide, Math.max(0, b.vy) * 0.5 + f.speed * (0.7 + this.random() * 0.6), f.life, f.size * (0.7 + this.random() * 0.6), f.colours[Math.floor(this.random() * f.colours.length)]!, f.frame);
  }

  /** Once per simulation step. */
  step(b: Body): void {
    this.age++;
    const { look, age, calm } = this, t = calm ? 0 : age, big = 1 + b.energy * 0.45, speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    this.place(b, 0, 0);
    this.set(this.aura, this.at.x, this.at.y, (3.1 + 0.25 * Math.sin(t * 0.06)) * big, look.shine * (0.9 + 0.1 * Math.sin(t * 0.09)), look.aura);
    this.stepFx(b, big, t);
    this.stepThings(b, t);
    this.stepTail(b, big, t);
    this.stepCrown(b, big, t);
    this.stepWings(b, big, t);
    this.stepJets(b, big, t);
    this.stepOrbit(b, big, t);
    if (!calm) { this.stepRings(); this.stepFountain(b); this.stepMotes(b, speed); }
  }
  private set(g: Glow, x: number, y: number, size: number, alpha: number, colour: number, tall = size): void {
    g.on = alpha > 0.01;
    g.x = x; g.y = y; g.width = size; g.height = tall; g.alpha = Math.min(1, alpha); g.colour = colour;
  }

  /** Wheels, a key, a pendulum, and a face whose long hand counts: at the top it strikes. The nearer it is, the quicker the wheels. */
  private stepThings(b: Body, t: number): void {
    const { things } = this.look;
    if (!things) return;
    const near = b.strike ?? 0;
    // Forward to the next hour, also over the top after the strike. Only when the combo is lost it falls back.
    if (near < 0.5 && this.hand > 0.97) this.hand -= 1;
    this.near += (near - this.near) * 0.07;
    this.hand += (near - this.hand) * 0.16;
    this.struck *= 0.955;
    const swell = 1 + (this.calm ? 0 : 0.45 * this.struck), light = 0.5 + 0.5 * Math.max(this.near, this.struck);
    for (let i = 0; i < things.length; i++) {
      const x = things[i]!, g = this.things[i]!;
      if (x.move === 'hour') {
        // `turns` keeps how bright the lamp is.
        const a = (x.x / 12) * TAU, far = x.y * swell, lit = (this.turns[i]! += ((near * 12 > x.x - 0.5 ? 1 : 0) - this.turns[i]!) * 0.12);
        this.place(b, 0, -0.05);
        this.set(g, this.at.x + Math.sin(a) * far, this.at.y + Math.cos(a) * far, x.width * (0.6 + 0.4 * lit) * swell, lit, 0xffffff);
        continue;
      }
      if (!this.calm) this.turns[i]! += x.speed * (1 + b.energy * 1.5 + this.near * 1.5);
      const turn = this.turns[i]!;
      this.place(b, x.x, x.y);
      const face = x.move === 'face' || x.move === 'count' ? swell : 1;
      this.set(g, this.at.x, this.at.y, x.width * face, face === 1 && x.alpha === 1 ? 1 : x.alpha * light, 0xffffff, x.height * face);
      g.flip = b.facing < 0;
      // Upright and never mirrored, whatever he does: the hour must be readable in the middle of a jump.
      if (x.move === 'face') { g.turn = 0; g.flip = false; }
      else if (x.move === 'count') { g.turn = this.hand * TAU; g.flip = false; }
      else if (x.move === 'spin') g.turn = turn * b.facing;
      else if (x.move === 'key') { g.turn = b.angle; g.height = x.height * (0.25 + 0.75 * Math.abs(Math.cos(turn))); }
      else g.turn = b.angle * 0.4 + 0.5 * Math.sin(turn) + Math.max(-0.5, Math.min(0.5, b.vx * 0.05)) * (t ? 1 : 0);
    }
  }

  private stepTail(b: Body, big: number, t: number): void {
    const { tail } = this.look, k = this.knots;
    if (!tail) return;
    this.place(b, HIP[0], HIP[1]);
    k[0] = this.at.x; k[1] = this.at.y;
    for (let i = 1; i <= tail.pieces; i++) {
      const at = i * 4, vx = (k[at]! - k[at + 2]!) * 0.84, vy = (k[at + 1]! - k[at + 3]!) * 0.84, share = i / tail.pieces;
      k[at + 2] = k[at]!; k[at + 3] = k[at + 1]!;
      // The root goes back, the end curls up.
      k[at]! += vx - b.facing * (isPainted(tail.frame) ? 0.026 * (1.2 - share * 0.4) : 0.012 * (1.15 - share)) + Math.sin(t * 0.11 - share * 5) * tail.wave;
      k[at + 1]! += vy + tail.lift * (share * 1.7 - 0.45) + Math.cos(t * 0.09 - share * 4) * tail.wave * 0.5;
    }
    for (let pass = 0; pass < 3; pass++)
      for (let i = 1; i <= tail.pieces; i++) {
        const at = i * 4, dx = k[at]! - k[at - 4]!, dy = k[at + 1]! - k[at - 3]!, d = Math.max(1e-4, Math.sqrt(dx * dx + dy * dy));
        k[at] = k[at - 4]! + (dx / d) * tail.step;
        k[at + 1] = k[at - 3]! + (dy / d) * tail.step;
      }
    for (let i = 0; i < tail.pieces; i++) {
      const g = this.tail[i]!, at = i * 4, dx = k[at + 4]! - k[at]!, dy = k[at + 5]! - k[at + 1]!, share = i / (tail.pieces - 1), burning = tail.frame === 'show-flame', painted = isPainted(tail.frame), last = painted && i === tail.pieces - 1;
      const size = (last ? 0.62 : tail.from + (tail.to - tail.from) * share) * (painted ? 1 : big) * (burning ? 0.92 + 0.12 * Math.sin(t * 0.4 + i * 1.9) : 1);
      this.set(g, k[at]! + dx / 2, k[at + 1]! + dy / 2, burning ? size * 0.8 : size, painted ? 1 : burning ? 0.62 - share * 0.12 : 0.45, tail.colours[Math.min(tail.colours.length - 1, Math.floor(share * tail.colours.length))]!, burning ? size * 1.15 : size);
      // A flame points along the tail, and so does a link of it with its spikes up.
      if (painted) g.flip = b.facing > 0;
      g.turn = burning || painted ? Math.PI / 2 - Math.atan2(dy, dx) : 0;
    }
  }

  private stepCrown(b: Body, big: number, t: number): void {
    const { crown } = this.look;
    if (!crown) return;
    this.crown.forEach((g, i) => {
      const side = i / (crown.count - 1) - 0.5, tall = crown.size * big * (1 - Math.abs(side) * 0.7) * (0.92 + 0.14 * Math.sin(t * 0.31 + i * 2.3) + 0.06 * Math.sin(t * 0.53 + i));
      this.place(b, HEAD[0] + side * 0.56, HEAD[1] - tall * 0.27 + Math.abs(side) * 0.22);
      this.set(g, this.at.x, this.at.y, tall * 0.72, 0.8, crown.colours[i % crown.colours.length]!, tall * 1.25);
      g.turn = b.angle + side * 0.8 * b.facing - Math.max(-0.5, Math.min(0.5, b.vx * 0.05)) * b.ground;
    });
  }

  private stepWings(b: Body, big: number, t: number): void {
    const { wings } = this.look;
    if (!wings) return;
    if (wings.frame) { this.stepPainted(b, t); return; }
    // A strong beat on the way up, spread wide on the way down, a slow breath on the ground.
    this.flap += b.vy > 2 ? 0.3 : 0.1;
    const beat = this.calm ? 0 : Math.sin(this.flap) * (b.vy > 2 ? 0.42 : 0.1 + 0.05 * Math.sin(t * 0.05)), open = b.ground > 0.5 ? -0.12 : b.vy > 0 ? 0.1 : 0.32;
    this.wings.forEach((g, i) => {
      // Two wings, each as a wide warm one and a smaller pale one in it.
      const far = i < 2 ? 1 : 0, inner = i % 2, size = wings.size * (inner ? 0.74 : 1) * (far ? 0.86 : 1) * (0.92 + 0.08 * big), w = size * WING.width, h = size * WING.height;
      const turn = b.angle + b.facing * (open + beat + (far ? 0.42 : 0)), rx = b.facing * (0.5 - WING.rootX) * w, ry = (0.5 - WING.rootY) * h, sin = Math.sin(turn), cos = Math.cos(turn);
      this.place(b, BACK[0], BACK[1]);
      this.set(g, this.at.x + rx * cos - ry * sin, this.at.y - (rx * sin + ry * cos), w, (far ? 0.4 : 0.72) * (inner ? 0.65 : 1), wings.colours[inner ? 0 : 1], h);
      g.turn = turn;
      g.flip = b.facing < 0;
    });
  }

  /** Wings of a body and not of light: one on each side, wide open when he glides. */
  private stepPainted(b: Body, t: number): void {
    const { size, beat = 0.5 } = this.look.wings!, up = b.vy > 2, { rootX, rootY, tall } = PAINTED;
    this.flap += up ? 0.34 : 0.1;
    const swing = this.calm ? 0 : up ? Math.sin(this.flap + 0.9) * beat : b.gliding ? 0.05 * Math.sin(t * 0.2) : 0.07 * Math.sin(t * 0.06);
    const { foil } = this.look, shine = foil && !this.calm;
    const open = b.gliding ? -0.55 : b.ground > 0.5 ? 0.28 : b.vy > 0 ? 0.05 : -0.2;
    this.wings.forEach((g, i) => {
      const far = i === 0, k = far ? 0.88 : 1, w = size * k * (b.gliding ? 1.12 : 1), h = size * tall * k * (1 - 0.3 * Math.max(0, swing)) * (b.ground > 0.5 ? 0.86 : 1);
      const turn = b.angle + b.facing * (open + swing + (far ? 0.38 : 0)), rx = b.facing * (0.5 - rootX) * w, ry = (0.5 - rootY) * h, sin = Math.sin(turn), cos = Math.cos(turn);
      this.place(b, BACK[0], BACK[1]);
      this.set(g, this.at.x + rx * cos - ry * sin, this.at.y - (rx * sin + ry * cos), w, 1, far ? 0xb8a8b8 : shine ? cycled(foil.colours, t * foil.speed) : 0xffffff, h);
      g.turn = turn;
      g.flip = b.facing < 0;
    });
  }

  private stepJets(b: Body, big: number, t: number): void {
    const { jets } = this.look;
    if (!jets) return;
    this.thrust += ((b.ground > 0.5 ? 0.15 + Math.min(1, Math.abs(b.vx) / 12) * 0.5 : b.vy > 0 ? 1 : 0.3) - this.thrust) * 0.18;
    this.jets.forEach((g, i) => {
      const inner = i % 2, tall = (0.6 + this.thrust * 1.7) * big * (inner ? 0.62 : 1) * (1 + 0.1 * Math.sin(t * 0.9 + i * 2)), wide = (0.42 + this.thrust * 0.4) * (inner ? 0.6 : 1);
      this.place(b, -0.34 + (i < 2 ? 0 : 0.13), 0.02 + tall * 0.36);
      this.set(g, this.at.x, this.at.y, wide * 1.5, 0.6 + this.thrust * 0.4, jets[inner ? 0 : 1], tall);
      // The point goes down, away from the pack.
      g.turn = b.angle + Math.PI;
    });
  }

  private stepOrbit(b: Body, big: number, t: number): void {
    const { orbit } = this.look;
    if (!orbit) return;
    this.orbit.forEach((g, i) => {
      const a = t * orbit.speed + (i / orbit.count) * TAU, depth = Math.sin(a), size = orbit.size * (0.85 + 0.25 * depth) * (0.8 + 0.2 * big);
      const painted = isPainted(orbit.frame), beating = painted && !orbit.spin;
      const x = b.x + Math.cos(a) * orbit.rx * (0.85 + 0.15 * big), y = b.y + orbit.y - depth * orbit.ry + 0.05 * Math.sin(t * 0.07 + i);
      this.set(g, x, y, size, painted ? 1 : 0.75 + 0.25 * depth, orbit.colours[i % orbit.colours.length]!, orbit.frame === 'show-flame' ? size * 1.25 : beating ? size * (0.62 + 0.14 * Math.sin(t * 0.35 + i * 2)) : size);
      if (beating) g.flip = depth > 0;
      g.front = depth > 0;
      g.turn = orbit.frame === 'star' ? a * 0.5 : orbit.spin ? a * orbit.spin + i : 0;
    });
  }

  private stepMotes(b: Body, speed: number): void {
    const { motes } = this.look, d = this.data, every = speed > MOVING ? motes.every : motes.every * 3;
    if (this.motes.length && this.age % every === 0) {
      this.place(b, -0.15 + (this.random() - 0.5) * 0.4, (this.random() - 0.4) * 0.9);
      this.mote(this.at.x, this.at.y, -b.vx * 0.06 + (this.random() - 0.5) * 0.8, motes.rise * (0.7 + this.random() * 0.6), motes.life, motes.size * (0.75 + this.random() * 0.5), motes.colours[Math.floor(this.random() * motes.colours.length)]!, motes.frame);
    }
    this.motes.forEach((g, i) => {
      const at = i * 6, left = d[at + 2]!;
      if (left <= 0) { g.on = false; return; }
      d[at + 2] = left - 1;
      d[at]! *= 0.95; d[at + 1]! *= 0.97;
      const k = left / d[at + 3]!, size = d[at + 4]! * (0.45 + 0.55 * k);
      this.set(g, g.x + d[at]! / 60, g.y + d[at + 1]! / 60, size, Math.min(1, k * 1.5) * 0.85, g.colour);
      // Stones fall, scraps of paper and light do not.
      if (g.frame === 'art-mote' && this.look.orbit?.spin) d[at + 1]! -= 0.3;
      if (g.frame === 'star' || isPainted(g.frame)) g.turn += d[at + 5]!;
    });
    this.emblems.forEach((g, i) => {
      const left = this.left[i]!;
      if (left <= 0) { g.on = false; return; }
      this.left[i] = left - 1;
      const k = 1 - left / EMBLEM_LIFE;
      this.set(g, g.x, g.y + 0.012, 0.7 + 1.1 * Math.sqrt(k), 0.75 * (1 - k), g.colour);
    });
  }
}
