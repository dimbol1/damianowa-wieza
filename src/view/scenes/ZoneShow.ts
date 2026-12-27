import Phaser from 'phaser';
import { CAMERA, TOWER, ZONES } from '../../core/config';
import { still } from '../../core/elements';
import { createSim } from '../../core/simulation';
import { floorY } from '../../core/tower';
import type { App } from '../app';
import type { PlatformView } from '../art/platformArt';
import { Hero } from '../hero/Hero';
import { mixed } from '../palette';
import { Director } from '../scenery/director';
import { FlashGuard } from '../scenery/flash';
import { ZONE_SPECS } from '../scenery/zones';
import { bakeAtlases } from './atlases';
import { Scenery } from './Scenery';
import { makePlatforms } from './Track';

/** The view rises like a lift, tower units per step. */
const RISE = 0.032;
/** It starts at the big moment of the zone, but never right behind the gate. */
const FIRST = 12;
/** The zone without an end starts again after so many floors. */
const LAST = 500;
const WIDE = 5;
/** Whatever passes by keeps between the buttons at the top and those at the bottom, even with a long slanting tail. */
const LANE = [10, 12.5] as const;

/** A living picture of one high zone, for the start screen and the gallery. */
export class ZoneShow {
  private readonly look: Director;
  private readonly guard: FlashGuard;
  private readonly scenery: Scenery;
  private readonly platform: PlatformView | null = null;
  private readonly hero: Hero | null = null;
  private readonly idle = createSim(0, [0]);
  private readonly first: number;
  private climbed: number;
  private age = 0;
  private readonly tall: number;

  /** `climber`: he waits at the bottom on a platform of this zone. */
  constructor(scene: Phaser.Scene, private readonly app: App, private readonly zone: number, climber: boolean) {
    const { layout, width, height } = app.view, { calm, flashes } = app.look, { stock, quality } = app;
    bakeAtlases(scene, app);
    this.guard = new FlashGuard(flashes);
    this.look = new Director(quality.layers);
    this.first = Math.max(FIRST, ZONE_SPECS[zone]!.climax.floor);
    this.climbed = this.first * TOWER.floorGap;
    this.look.reset(ZONES[zone]! + this.first);
    this.tall = floorY((ZONES[zone + 1] ?? ZONES[zone]! + LAST) - ZONES[zone]!);
    this.scenery = new Scenery(scene, layout, width, height, this.look, calm, quality, { store: stock.pictures, skies: stock.skies, guard: this.guard });
    if (!climber) return;
    this.platform = makePlatforms(scene, 1, layout.unit)[0]!;
    this.platform.dress(1, still(0, WIDE), zone, false);
    this.hero = new Hero(scene, layout.unit, calm, app.dress, quality.particles);
    this.hero.reset(this.idle.players[0]!, true);
  }

  /** `steps` of 60 Hz since the last picture. */
  update(steps: number): void {
    const { look, scenery, app: { view: { layout: l, width } } } = this, u = l.unit;
    if (!this.app.look.calm) this.climbed += RISE * steps;
    if (this.climbed > this.tall - 4) { this.climbed = this.first * TOWER.floorGap; look.reset(ZONES[this.zone]! + this.first); }
    const y = floorY(ZONES[this.zone]!) + this.climbed, cameraY = y - CAMERA.rest;
    for (let i = steps; i > 0; i--) { look.step(Math.floor(y / TOWER.floorGap), 0); this.guard.step(); scenery.step(RISE); }
    const base = l.play.y + l.play.height;
    scenery.draw(cameraY, 0, 0, (at) => base - (at - cameraY) * u, LANE);
    if (!this.platform || !this.hero) return;
    const p = this.idle.players[0]!, ground = base - 7.2 * u, left = width / 2 - (WIDE / 2) * u;
    this.platform.tone(look.night, mixed(0xffffff, look.main, 0.38), mixed(look.main, look.accent, 0.4));
    this.platform.place(left, width / 2, ground, 1);
    this.age += this.app.look.calm ? 0 : steps;
    this.platform.tear(width / 2, ground, 1, this.age, 0);
    for (let i = steps; i > 0; i--) this.hero.step(p, 0, 0);
    this.hero.draw(p, 0, p.x, p.y, 1, (x) => width / 2 - u + (x - p.x) * u, (at) => ground - (at - p.y) * u);
  }
}
