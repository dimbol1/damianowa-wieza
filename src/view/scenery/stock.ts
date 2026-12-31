import type Phaser from 'phaser';
import { zoneIndex } from '../../core/tower';
import { dropBench } from '../art/glitchArt';
import { describeFor } from '../art/sceneryArt';
import type { ViewSize } from '../app';
import type { Music } from '../audio/music';
import type { Quality } from '../quality';
import { SkyPainter } from '../sky/SkyPainter';
import { Painter } from './painter';
import { textureShelf } from './shelf';
import { PictureStore } from './store';
import { ZONE_SPECS, zoneArts } from './zones';

const skyOf = (zone: number): string[] => (ZONE_SPECS[zone]?.beats[0]!.layers ?? []).flatMap((l) => (l?.mode === 'sky' ? [l.art] : []));

/** Everything a zone needs before it may be seen and heard: pictures, computed skies, music. */
export class Stock {
  readonly pictures: PictureStore;
  readonly skies: SkyPainter;
  /** Also paints the names of the gates. */
  readonly painter = new Painter();
  private size = '';

  constructor(game: Phaser.Game, private readonly music: Music, private readonly startFloor: () => number) {
    this.skies = new SkyPainter(game);
    this.pictures = new PictureStore(textureShelf(game, dropBench), describeFor({ width: 1, unit: 1, tall: 1, foot: 0 }));
  }

  /** Called before anything is drawn. Another size of the screen makes everything old useless. */
  resize(view: ViewSize, quality: Quality): void {
    this.skies.resize(view.width, view.height, quality);
    const { unit, tall, foot } = view.layout, size = `${view.width} ${unit} ${tall} ${foot}`;
    if (size === this.size) return;
    this.size = size;
    const stage = { width: view.width, unit, tall, foot };
    this.pictures.restart(describeFor(stage), { painter: this.painter, order: (art) => ({ what: 'scenery', art, stage }) });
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
    if (!soon) this.keepSkies(zone, onScreen);
    const songs = [ZONE_SPECS[zone]!.song];
    if (ZONE_SPECS[zone + 1]) songs.push(ZONE_SPECS[zone + 1]!.song);
    // The next run starts there again.
    songs.push(ZONE_SPECS[zoneIndex(this.startFloor())]!.song);
    this.music.want(songs);
  }
  /** The skies of this zone, the next one and the one where the next run starts. */
  private keepSkies(zone: number, onScreen?: (art: string) => boolean): void {
    this.skies.keep([...new Set([zone, zone + 1, zoneIndex(this.startFloor())].flatMap((z) => skyOf(z)))], onScreen);
  }
  /** Behind the start screen: this zone, then the first one, because a run may begin any moment. */
  menu(zone: number): void { this.pictures.want([...(zone >= 0 ? zoneArts(zone) : []), ...zoneArts(0)]); }
  menuMusic(zone: number): void { this.music.want([ZONE_SPECS[Math.max(0, zone)]!.song, ZONE_SPECS[0]!.song, ZONE_SPECS[1]!.song]); }
  /** Finishes one zone now: before a climb, never during it. */
  ready(zone: number): void {
    this.want(zone);
    this.pictures.finish(zoneArts(zone));
    this.skies.prepareAll();
    this.keepSkies(zone);
  }
  /** The same without waiting, for a screen that stands still: whatever comes later fades in. */
  later(zone: number): void {
    this.pictures.want([...zoneArts(zone), ...zoneArts(zoneIndex(this.startFloor()))]);
    for (const name of skyOf(zone)) this.skies.prepare(name);
  }
  portion(): boolean { return this.pictures.portion(); }
}
