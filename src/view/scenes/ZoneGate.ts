import Phaser from 'phaser';
import { TOWER, VIEW_HEIGHT, ZONES } from '../../core/config';
import { floorY, zoneIndex } from '../../core/tower';
import type { Texts } from '../../locales/pl';
import { bake } from '../art/bake';
import { drawBeam, drawCurtain, drawZoneName, ZONE_NAME } from '../art/zoneArt';
import type { Layout } from '../layout';

/** Steps: the whole show, letters lighting up from the middle, the glint passing over them, the light rising. */
const SHOW = 170;
const LIGHT_UP = 26;
const GLINT_FROM = 34;
const GLINT = 44;
const RISE = 90;
const FADE = 24;
const ECHOES = 3;
/** Middle of the name below the edge of its floor, in tower units. */
const UNDER = 1.21;
/** When the gate scrolls away too early, the name waits here above the lower edge until its show is over. */
const LOWEST = 4.6;
const UNLIT = 0.2;
const LIT = 0.5;

/**
 * The name of a zone fills the whole floor under its first platform. Dark from afar, it lights up when the player
 * flies past. Everything here is behind the platforms and in cold light, which combos never use.
 */
export class ZoneGate {
  private readonly name: Phaser.GameObjects.Image;
  private readonly glint: Phaser.GameObjects.Image;
  private readonly curtain: Phaser.GameObjects.Image;
  private readonly beams: Phaser.GameObjects.Image[] = [];
  private readonly echoes: Phaser.GameObjects.Image[] = [];
  /** The highest zone whose name is already lit. */
  private lit = 0;
  private shown = 0;
  private t = SHOW;
  /** The last show ended away from the gate, so the name must not jump back to it. */
  private waited = false;

  constructor(scene: Phaser.Scene, private readonly layout: Layout, texts: Texts, private readonly calm: boolean) {
    const { unit: u, tower } = layout, x = tower.x + tower.width / 2;
    for (let i = 1; i < ZONES.length; i++)
      bake(scene, `zone-${i}`, ZONE_NAME.width * u, ZONE_NAME.height * u, (c) => drawZoneName(c, u, texts.zones[i]!));
    bake(scene, 'zone-curtain', 64, 256, (c) => drawCurtain(c, 64, 256));
    bake(scene, 'zone-beam', 256, 32, (c) => drawBeam(c, 256, 32));
    const add = (key: string) => scene.add.image(x, 0, key).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.curtain = add('zone-curtain').setOrigin(0.5, 1);
    for (let i = 0; i < ECHOES; i++) this.echoes.push(add('zone-1'));
    this.name = scene.add.image(x, 0, 'zone-1').setVisible(false);
    this.glint = add('zone-1');
    for (let i = 0; i < 2; i++) this.beams.push(add('zone-beam'));
  }

  /** `y`: feet of the player. Gates below are already lit, for example after a training start. */
  reset(y: number): void {
    this.lit = zoneIndex(Math.floor(y / TOWER.floorGap));
    this.t = SHOW;
  }
  /** Once per simulation step. True in the step in which a gate lights up. */
  step(y: number): boolean {
    if (this.t < SHOW) this.t++;
    const next = ZONES[this.lit + 1];
    if (next === undefined || y < floorY(next)) return false;
    this.show(++this.lit);
    this.t = 0;
    return true;
  }

  draw(cameraY: number, toY: (y: number) => number): void {
    const playing = this.t < SHOW, lowest = cameraY + LOWEST;
    const zone = playing ? this.lit : this.inView(cameraY);
    const own = zone ? floorY(ZONES[zone]!) - UNDER : 0, stuck = own < lowest;
    if (playing) this.waited = stuck;
    const visible = zone > 0 && (playing || !stuck || !this.waited);
    this.name.setVisible(visible);
    this.glint.setVisible(false);
    this.curtain.setVisible(false);
    for (const i of [...this.beams, ...this.echoes]) i.setVisible(false);
    if (!visible) return;
    this.show(zone);
    const y = toY(playing ? Math.max(own, lowest) : own);
    this.name.setY(y);
    if (playing) this.play(y, stuck);
    else this.crop(this.name, 0, 1).setScale(1).setAlpha(zone <= this.lit ? LIT : UNLIT);
  }
  private play(y: number, stuck: boolean): void {
    const { t, calm } = this, { unit: u, play } = this.layout;
    const leave = stuck ? Math.min(1, (SHOW - t) / FADE) : 1;
    // Bright at the entrance, then dimmer than the edges to land on.
    const settle = Math.min(1, Math.max(0, (t - 60) / 40));
    const alpha = (1 - (1 - LIT) * settle) * leave;
    if (calm) { this.crop(this.name, 0, 1).setScale(1).setAlpha(alpha * Math.min(1, t / 20)); return; }

    const open = 1 - (1 - Math.min(1, t / LIGHT_UP)) ** 3;
    this.crop(this.name, 0.5 - open / 2, open).setScale(1, 1 + 0.35 * (1 - open)).setAlpha(alpha);
    // Two lines of light run from the middle to both walls, then calm down into a frame.
    this.beams.forEach((beam, i) => beam.setVisible(true).setY(y + (i ? 0.76 : -0.76) * u)
      .setDisplaySize(TOWER.width * u * open, (0.9 - 0.55 * settle) * u).setAlpha((1 - 0.65 * settle) * leave));
    if (t < RISE) {
      const k = t / RISE, tall = (7 + this.lit * 0.9) * (1 - (1 - k) ** 3) * u;
      this.curtain.setVisible(true).setY(y + 0.76 * u).setDisplaySize(TOWER.width * u, Math.min(tall, y - play.y + u)).setAlpha(0.95 * (1 - k));
    }
    if (t >= GLINT_FROM && t < GLINT_FROM + GLINT) {
      const k = (t - GLINT_FROM) / GLINT;
      this.crop(this.glint.setVisible(true).setY(y), k * 1.14 - 0.14, 0.14).setAlpha(0.8 * Math.sin(Math.PI * k));
    }
    // Copies of the name leave upwards. Higher zones send more of them.
    for (let i = 0; i < Math.min(ECHOES, 1 + (this.lit >> 1)); i++) {
      const age = (t - 12 - i * 11) / 42;
      if (age > 0 && age < 1) this.echoes[i]!.setVisible(true).setY(y - age * 3.2 * u).setScale(1, 1 + age * 0.5).setAlpha((1 - age) * 0.32);
    }
  }

  private show(zone: number): void {
    if (zone === this.shown) return;
    this.shown = zone;
    for (const i of [this.name, this.glint, ...this.echoes]) i.setTexture(`zone-${zone}`);
  }
  private inView(cameraY: number): number {
    for (let i = 1; i < ZONES.length; i++) {
      const y = floorY(ZONES[i]!);
      if (y > cameraY && y < cameraY + VIEW_HEIGHT + 4) return i;
    }
    return 0;
  }
  /** Shows only a part of the width: from 0 (left) to 1 (right). */
  private crop(image: Phaser.GameObjects.Image, from: number, share: number): Phaser.GameObjects.Image {
    return image.setCrop(from * image.frame.width, 0, share * image.frame.width, image.frame.height);
  }
}
