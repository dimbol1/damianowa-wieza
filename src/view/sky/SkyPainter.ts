import Phaser from 'phaser';
import { bake } from '../art/bake';
import type { Quality } from '../quality';
import { drawNoise, NOISE_SIZE } from './noise';
import { SKIES, SKY_NAMES } from './shaders';

/** What a sky needs to know. The owner changes the fields, nothing is created while climbing. */
export class SkyState {
  time = 0;
  /** How far the climber has risen in this zone, tower units, never above RISE_MOST. */
  rise = 0;
  energy = 0;
  climax = 0;
  readonly params = [0, 0, 0, 0];
  /** Lightning: strength, seed, place, share of the whole sky that lights up. */
  readonly flash = [0, 0, 0, 0];
  main = 0; accent = 0; night = 0;
}
export const RISE_MOST = 10;

type Shader = Phaser.GameObjects.Shader;
type SetUniform = (name: string, value: unknown) => void;
const NOISE = 'sky-noise';
/** A quiet phone draws the sky anew only so often: it stands still and only its colours move. */
const STILL_EVERY = 45;
/**
 * A living sky is painted every so many steps, 30 times a second. It drifts so slowly that from one step to the next its colours
 * change by less than half a level of 255 (measured in all skies), and this is the dearest part of the picture.
 */
const LIVE_EVERY = 2;
/** Lightning and the big moment of a zone are quick: then it is painted in every step. */
const QUICK = 0.02;

const vec3 = (out: number[], hex: number): number[] => { out[0] = (hex >> 16) / 255; out[1] = ((hex >> 8) & 255) / 255; out[2] = (hex & 255) / 255; return out; };

/** Draws the skies of the high zones into small textures named like their shaders. Lives as long as the game. */
export class SkyPainter {
  private readonly shaders = new Map<string, Shader>();
  /** Compiled once since the page was opened. The graphics card keeps the program, so making such a sky again takes no time. */
  private readonly known = new Set<string>();
  private width = 0;
  private height = 0;
  private quality: Quality | null = null;
  private last = '';
  /** The step in which every sky was painted. */
  private readonly painted = new Map<string, number>();
  private age = 0;
  private state = new SkyState();
  private readonly size = [1, 1];
  private readonly a = [0, 0, 0];
  private readonly b = [0, 0, 0];
  private readonly n = [0, 0, 0];

  constructor(private readonly game: Phaser.Game) {}

  /** Another screen or another level of quality: everything is made anew, at the next `prepare`. */
  resize(width: number, height: number, quality: Quality): void {
    if (width === this.width && height === this.height && quality === this.quality) return;
    this.clear();
    this.width = width;
    this.height = height;
    this.quality = quality;
  }
  /** After losing the graphics nothing of the old textures is left. */
  clear(): void {
    for (const s of this.shaders.values()) s.destroy();
    this.shaders.clear();
    this.painted.clear();
    this.last = '';
  }

  /** Builds one missing sky. Compiling takes a moment, so it is never done during a climb. False: all are ready. */
  prepareNext(): boolean {
    const name = SKY_NAMES.find((k) => !this.known.has(k));
    if (!name) return false;
    return this.make(name);
  }
  /** Only these skies keep their textures, 2 MB each. Missing ones are made. */
  keep(names: readonly string[], onScreen: (name: string) => boolean = () => false): void {
    for (const [name, shader] of this.shaders) if (!names.includes(name) && !onScreen(name)) { shader.destroy(); this.shaders.delete(name); this.painted.delete(name); }
    for (const name of names) this.prepare(name);
  }
  private make(name: string): boolean {
    if (!this.quality) return false;
    const scene = this.game.scene.systemScene, { textures } = this.game;
    if (!textures.exists(NOISE)) {
      bake(scene, NOISE, NOISE_SIZE, NOISE_SIZE, drawNoise, true);
      textures.get(NOISE).setWrap(Phaser.Textures.WrapMode.REPEAT, Phaser.Textures.WrapMode.REPEAT);
    }
    const w = Math.max(8, Math.round(this.width * this.quality.sky)), h = Math.max(8, Math.round(this.height * this.quality.sky));
    const shader = new Phaser.GameObjects.Shader(scene, {
      name, shaderName: name, fragmentSource: SKIES[name]!, setupUniforms: (set: SetUniform) => this.uniforms(set, w, h),
    }, w / 2, h / 2, w, h, [NOISE]);
    shader.setRenderToTexture(name);
    this.shaders.set(name, shader);
    this.known.add(name);
    return true;
  }
  /** This one first. Used outside a climb. */
  prepare(name: string): void { if (!this.shaders.has(name)) this.make(name); }
  prepareAll(): void { while (this.prepareNext()); }
  has(name: string): boolean { return this.shaders.has(name); }

  /** Once per frame, for the sky on the screen. `still`: hardly ever redrawn. `step`: grows with the time of the game. */
  paint(name: string, state: SkyState, still: boolean, step: number): void {
    this.age++;
    if (still && name === this.last && this.age % STILL_EVERY) return;
    // On a screen of 120 Hz every second picture belongs to the same step.
    const gone = Math.abs(step - (this.painted.get(name) ?? -LIVE_EVERY));
    if (!still && gone < (state.flash[0]! > QUICK || state.climax > QUICK ? 1 : LIVE_EVERY)) return;
    this.painted.set(name, step);
    this.last = name;
    this.state = state;
    this.shaders.get(name)?.renderImmediate();
  }

  private uniforms(set: SetUniform, w: number, h: number): void {
    const { state: s } = this;
    this.size[0] = w;
    this.size[1] = h;
    set('uNoise', 0);
    set('uSize', this.size);
    set('uTime', s.time);
    set('uRise', s.rise);
    set('uEnergy', s.energy);
    set('uClimax', s.climax);
    set('uP', s.params);
    set('uFlash', s.flash);
    set('uA', vec3(this.a, s.main));
    set('uB', vec3(this.b, s.accent));
    set('uN', vec3(this.n, s.night));
  }
}
