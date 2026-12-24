import type { Mix } from '../scenery/zones';
import { renderLoop } from './loops';
import { VOICES, type Song, type Voice } from './score';

const SONGS: readonly Song[] = ['street', 'roofs'];
/** Loudness of the voices against each other. */
const LEVEL: Mix = { pad: 0.85, beat: 0.6, bass: 0.72, arp: 0.62, lead: 0.7 };
/** Seconds. */
const VOICE_FADE = 0.35, SONG_FADE = 2.2;

interface Track { buffer: AudioBuffer; gain: GainNode; source: AudioBufferSourceNode }

/**
 * Music in layers. Every loop has the same length and all start together, so changing the mix is only changing loudness:
 * no notes are computed while somebody is climbing.
 */
export class Music {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly tracks = new Map<string, Track>();
  private readonly songs = new Map<Song, GainNode>();
  private readonly shown = new Map<Voice, number>();
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private song: Song | null = null;
  private asked = false;
  ready = 0;

  /** One loop after another, so an old phone is never busy for long. */
  async prepare(): Promise<void> {
    if (this.asked) return;
    this.asked = true;
    for (const song of SONGS)
      for (const voice of VOICES) {
        try { this.buffers.set(`${song}-${voice}`, await renderLoop(song, voice)); } catch { return; }
        this.ready++;
      }
    this.start();
  }
  /** `out`: where the music goes, once sound is allowed. */
  connect(ctx: AudioContext, out: AudioNode): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;
    this.out = out;
    this.start();
  }

  private start(): void {
    const { ctx, out } = this;
    if (!ctx || !out || this.tracks.size || this.buffers.size < SONGS.length * VOICES.length) return;
    const at = ctx.currentTime + 0.08;
    for (const song of SONGS) {
      const group = ctx.createGain();
      group.gain.value = song === this.song ? 1 : 0;
      group.connect(out);
      this.songs.set(song, group);
      for (const voice of VOICES) {
        const gain = ctx.createGain(), source = ctx.createBufferSource(), buffer = this.buffers.get(`${song}-${voice}`)!;
        gain.gain.value = (this.shown.get(voice) ?? 0) * LEVEL[voice];
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain).connect(group);
        source.start(at);
        this.tracks.set(`${song}-${voice}`, { buffer, gain, source });
      }
    }
    this.buffers.clear();
  }

  /** Safe to call often: only real changes reach the audio thread. */
  play(song: Song, mix: Mix): void {
    const now = this.ctx?.currentTime ?? 0;
    if (song !== this.song) {
      this.song = song;
      for (const [name, g] of this.songs) g.gain.setTargetAtTime(name === song ? 1 : 0, now, SONG_FADE / 3);
    }
    for (const voice of VOICES) {
      const v = Math.round(mix[voice] * 20) / 20;
      if (this.shown.get(voice) === v) continue;
      this.shown.set(voice, v);
      for (const name of SONGS) this.tracks.get(`${name}-${voice}`)?.gain.gain.setTargetAtTime(v * LEVEL[voice], now, VOICE_FADE / 3);
    }
  }
}
