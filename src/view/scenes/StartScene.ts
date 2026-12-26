import Phaser from 'phaser';
import { Rng } from '../../core/rng';
import { createSim } from '../../core/simulation';
import { bakeAtlas } from '../art/atlas';
import { bake } from '../art/bake';
import { drawCity, STREET_UNITS } from '../art/cityArt';
import { heroDrawings } from '../art/heroArt';
import { echoDrawings } from '../art/heroPicture';
import { bakeLights } from '../art/lightArt';
import { drawSign, SIGN, type SignPart } from '../art/signArt';
import { Hero } from '../hero/Hero';
import { SIGN_FLICKER } from '../scenery/flash';
import type { Mix } from '../scenery/zones';
import { ZONE_SPECS } from '../scenery/zones';
import { BaseScene } from './BaseScene';
import { ZoneShow } from './ZoneShow';

const RAIN = 36;
/** Only needed here: given back when the climb begins. */
export const START_TEXTURES = ['city', 'drop', 'sign-off', 'sign-name', 'sign-tower', 'sign-frame'] as const;
/** The climber on the start screen is closer than in the tower. */
const CLOSER = 1.5;
const MENU_MUSIC: Mix = { pad: 0.75, beat: 0, bass: 0, arp: 0.25, lead: 0 };

function levelAt(keys: readonly (readonly [number, number])[], t: number): number {
  let v = 0;
  for (const [at, level] of keys) if (t >= at) v = level;
  return v;
}

export class StartScene extends BaseScene {
  private lit: Partial<Record<SignPart, Phaser.GameObjects.Image[]>> = {};
  private rain: Phaser.GameObjects.Image[] = [];
  private shownAt = 0;
  private hero!: Hero;
  /** Behind the sign is the highest zone the player has seen. Null: the street, or a zone still hidden in the gallery. */
  private show: ZoneShow | null = null;
  private zone = 0;
  private frame = 0;
  /** Somebody who only stands: the climber waits for the player. */
  private readonly idle = createSim(0, [0]);
  private toX: (x: number) => number = () => 0;
  private toY: (y: number) => number = () => 0;

  constructor() { super('start'); }

  override create(): void {
    this.shownAt = performance.now();
    super.create();
  }

  protected build(): void {
    const { layout: l, width, height } = this.app.view;
    const u = l.unit;
    const sw = SIGN.width * u, sh = SIGN.height * u;
    this.zone = this.app.showcase ?? this.app.highestZone;
    this.frame = 0;
    this.show = null;
    this.lit = {};
    this.app.stock.menu(this.zone);
    if (this.zone < 0) return;
    if (this.zone > 0 || this.app.showcase !== null) {
      this.show = new ZoneShow(this, this.app, this.zone, this.app.showcase === null);
      if (this.app.showcase === null) this.hang(u, sw, sh, l.play.y + 6.9 * u, 0);
      return;
    }
    bake(this, 'city', width, height, (c) => drawCity(c, width, height, l, new Rng(2024)));
    bake(this, 'drop', Math.max(1, u * 0.05), u * 1.1, (c) => {
      const g = c.createLinearGradient(0, 0, 0, u * 1.1);
      g.addColorStop(0, 'rgba(190,180,255,0)');
      g.addColorStop(1, 'rgba(210,200,255,1)');
      c.fillStyle = g;
      c.fillRect(0, 0, u, u * 1.1);
    });

    this.add.image(0, 0, 'city').setOrigin(0);
    const street = l.play.y + l.play.height - STREET_UNITS * u;
    this.hang(u, sw, sh, l.play.y + 6.9 * u, street + sh * 0.3);
    const rng = new Rng(7);
    this.rain = [];
    for (let i = 0; i < RAIN; i++)
      this.rain.push(this.add.image(rng.float() * width, rng.float() * height, 'drop').setAlpha(0.1 + rng.float() * 0.22).setRotation(0.08));
    const big = u * CLOSER, p = this.idle.players[0]!;
    const { skin, trail } = this.app.dress;
    bakeLights(this, big, false, skin);
    bakeAtlas(this, 'base', [...heroDrawings(big, skin, trail), ...echoDrawings(big, skin)], `${skin} ${trail}`);
    this.toX = (x) => width / 2 - 2.9 * u + (x - p.x) * big;
    this.toY = (y) => street + 0.12 * u - (y - p.y) * big;
    this.hero = new Hero(this, big, this.app.look.calm, this.app.dress, this.app.quality.particles);
    this.hero.reset(p, true);
    this.light();
  }

  /** The sign, and its reflection when the street below is wet. */
  private hang(u: number, sw: number, sh: number, y: number, mirrorY: number): void {
    const x = this.app.view.width / 2;
    for (const part of ['off', 'name', 'tower', 'frame'] as const) bake(this, `sign-${part}`, sw, sh, (c) => drawSign(c, u, part));
    this.add.image(x, y, 'sign-off');
    for (const part of ['name', 'tower', 'frame'] as const) {
      const pair = [this.add.image(x, y, `sign-${part}`)];
      if (mirrorY) pair.push(this.add.image(x, mirrorY, `sign-${part}`).setFlipY(true).setScale(1, 0.8).setBlendMode(Phaser.BlendModes.ADD));
      this.lit[part] = pair;
    }
  }

  override update(_time: number, delta: number): void {
    const p = this.idle.players[0]!, { stock, audio } = this.app, zone = Math.max(0, this.zone);
    // Nothing moves fast here, so the next pictures and skies may take a little of every frame.
    this.frame++;
    const steps = this.app.idleSteps;
    for (let i = Math.max(1, steps); i > 0; i--) stock.portion();
    if (this.frame === 2 && this.show) for (const l of ZONE_SPECS[zone]!.beats[0]!.layers) if (l?.mode === 'sky') stock.skies.prepare(l.art);
    if (this.frame > 45 && this.frame % 10 === 0) stock.skies.prepareNext();
    if (this.frame === 30) stock.menuMusic(zone);
    this.light();
    audio.music.play(ZONE_SPECS[zone]!.song, MENU_MUSIC);
    if (this.show) { this.show.update(steps); return; }
    if (this.zone < 0) return;
    for (let i = steps; i > 0; i--) this.hero.step(p, 0, 0);
    this.hero.draw(p, 0, p.x, p.y, 1, this.toX, this.toY);
    if (this.app.look.calm) return;
    const { height, width, layout } = this.app.view;
    const fall = layout.unit * 0.022 * Math.min(delta, 50);
    for (let i = 0; i < this.rain.length; i++) {
      const d = this.rain[i]!;
      d.y += fall * (0.8 + (i % 5) * 0.1);
      d.x -= fall * 0.08;
      if (d.y > height + d.height) { d.y = -d.height; d.x = (d.x + width * 0.37) % width; }
      if (d.x < 0) d.x += width;
    }
  }

  private light(): void {
    const t = performance.now() - this.shownAt;
    const fade = Math.min(1, t / 900);
    const calm = this.app.look.calm;
    this.setLit('name', calm ? fade : levelAt(SIGN_FLICKER.name, t));
    this.setLit('tower', calm ? fade : levelAt(SIGN_FLICKER.tower, t));
    this.setLit('frame', calm ? fade : Math.min(1, Math.max(0, (t - 1700) / 600)));
  }
  private setLit(part: SignPart, level: number): void {
    const pair = this.lit[part];
    pair?.[0]?.setAlpha(level);
    pair?.[1]?.setAlpha(level * 0.16);
  }
}
