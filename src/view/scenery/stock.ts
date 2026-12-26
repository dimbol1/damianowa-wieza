import type Phaser from 'phaser';
import { zoneIndex } from '../../core/tower';
import { shed } from '../art/bake';
import { describeFor } from '../art/sceneryArt';
import type { ViewSize } from '../app';
import type { Music } from '../audio/music';
import type { Quality } from '../quality';
import { SkyPainter } from '../sky/SkyPainter';
import { PictureStore } from './store';
import { ZONE_SPECS, zoneArts } from './zones';

/** Everything a zone needs before it may be seen and heard: pictures, computed skies, music. */
export class Stock {
  readonly pictures: PictureStore;
  readonly skies: SkyPainter;
  private size = '';

  constructor(game: Phaser.Game, private readonly music: Music, private readonly startFloor: () => number) {
    this.skies = new SkyPainter(game);
    this.pictures = new PictureStore({ put: (key, canvas) => { game.textures.addCanvas(key, canvas); shed(canvas); }, drop: (key) => { game.textures.remove(key); } }, describeFor({ width: 1, unit: 1, tall: 1, foot: 0 }));
  }

  /** Called before anything is drawn. Another size of the screen makes everything old useless. */
  resize(view: ViewSize, quality: Quality): void {
    this.skies.resize(view.width, view.height, quality);
    const { unit, tall, foot } = view.layout, size = `${view.width} ${unit} ${tall} ${foot}`;
    if (size === this.size) return;
    this.size = size;
    this.pictures.restart(describeFor({ width: view.width, unit, tall, foot }));
  }
  /** The graphics were lost: nothing made before exists any more. */
  lost(): void {
    this.size = '';
    this.skies.clear();
  }

  /** This zone and the next one, in the background. `soon`: only this one, because another screen still needs memory. */
  want(zone: number, onScreen?: (art: string) => boolean, soon = false): void {
    const next = soon ? [] : zoneArts(zone + 1);
    this.pictures.want([...zoneArts(zone), ...next], onScreen);
    const songs = [ZONE_SPECS[zone]!.song];
    if (ZONE_SPECS[zone + 1]) songs.push(ZONE_SPECS[zone + 1]!.song);
    // The next run starts there again.
    songs.push(ZONE_SPECS[zoneIndex(this.startFloor())]!.song);
    this.music.want(songs);
  }
  /** Behind the start screen: this zone, then the first one, because a run may begin any moment. */
  menu(zone: number): void { this.pictures.want([...(zone >= 0 ? zoneArts(zone) : []), ...zoneArts(0)]); }
  menuMusic(zone: number): void { this.music.want([ZONE_SPECS[Math.max(0, zone)]!.song, ZONE_SPECS[0]!.song, ZONE_SPECS[1]!.song]); }
  /** Finishes one zone now: before a climb, never during it. */
  ready(zone: number): void {
    this.want(zone);
    this.pictures.finish(zoneArts(zone));
    this.skies.prepareAll();
  }
  /** The same without waiting, for a screen that stands still: whatever comes later fades in. */
  later(zone: number): void {
    this.pictures.want([...zoneArts(zone), ...zoneArts(zoneIndex(this.startFloor()))]);
    for (const l of ZONE_SPECS[zone]!.beats[0]!.layers) if (l?.mode === 'sky') this.skies.prepare(l.art);
  }
  portion(): boolean { return this.pictures.portion(); }
}
