import type { Mix } from '../scenery/zones';
import { renderLoop } from './loops';
import { LOOP_S, VOICES, type Song, type Voice } from './score';

/** Loudness of the voices against each other. */
const LEVEL: Mix = { pad: 0.85, beat: 0.6, bass: 0.72, arp: 0.62, lead: 0.7 };
/** Seconds. */
const VOICE_FADE = 0.35, SONG_FADE = 2.2;

interface Playing { group: GainNode; gains: Map<Voice, GainNode>; sources: AudioBufferSourceNode[] }

/**
 * Music in layers. Every loop has the same length and all run on one clock, so changing the mix is only changing loudness:
 * no notes are computed while somebody is climbing. Songs come before they are needed and go when they are not.
 */
export class Music {
  private readonly buffers = new Map<Song, Map<Voice, AudioBuffer>>();
  private readonly playing = new Map<Song, Playing>();
  private readonly shown = new Map<Voice, number>();
  private wanted: readonly Song[] = [];
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private song: Song | null = null;
  /** Work on the next song, for diagnostics. */
  onWork: () => void = () => undefined;
  private busy = false;
  private broken = false;
  /** When the clock of all loops started. */
  private began = -1;

  /** Songs needed now and soon, the most urgent first. The others are given back once they are silent. */
  want(songs: readonly Song[]): void {
    this.wanted = [...new Set(songs)];
    for (const song of [...this.buffers.keys()]) if (!this.wanted.includes(song) && song !== this.song) this.release(song);
    void this.work();
  }
  /** For diagnostics. */
  get state(): string {
    let bytes = 0, loops = 0;
    for (const voices of this.buffers.values()) for (const b of voices.values()) { loops++; bytes += b.length * 4; }
    return `loops ${loops}, ${(bytes / 1048576).toFixed(0)} MB`;
  }

  /** One loop after another, so an old phone is never busy for long. */
  private async work(): Promise<void> {
    if (this.busy || this.broken) return;
    this.busy = true;
    for (;;) {
      const song = this.wanted.find((s) => (this.buffers.get(s)?.size ?? 0) < VOICES.length);
      if (!song) break;
      const have = this.buffers.get(song) ?? new Map<Voice, AudioBuffer>(), voice = VOICES.find((v) => !have.has(v))!;
      try {
        const loop = await renderLoop(song, voice, () => this.onWork());
        // It may not be wanted any more.
        if (!this.wanted.includes(song)) continue;
        have.set(voice, loop);
        this.buffers.set(song, have);
      } catch { this.broken = true; break; }
      if (song === this.song) this.start(song);
    }
    this.busy = false;
  }

  /** `out`: where the music goes, once sound is allowed. */
  connect(ctx: AudioContext, out: AudioNode): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;
    this.out = out;
    if (this.song) this.start(this.song);
  }

  private start(song: Song): void {
    const { ctx, out } = this, voices = this.buffers.get(song);
    if (!ctx || !out || this.playing.has(song) || !voices || voices.size < VOICES.length) return;
    const at = ctx.currentTime + 0.08;
    if (this.began < 0) this.began = at;
    const group = ctx.createGain(), gains = new Map<Voice, GainNode>(), sources: AudioBufferSourceNode[] = [];
    group.gain.value = 0;
    group.gain.setTargetAtTime(1, at, SONG_FADE / 3);
    group.connect(out);
    for (const [voice, buffer] of voices) {
      const gain = ctx.createGain(), source = ctx.createBufferSource();
      gain.gain.value = (this.shown.get(voice) ?? 0) * LEVEL[voice];
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(group);
      source.start(at, (at - this.began) % LOOP_S);
      gains.set(voice, gain);
      sources.push(source);
    }
    this.playing.set(song, { group, gains, sources });
  }
  private release(song: Song): void {
    this.stop(song, 0);
    this.buffers.delete(song);
  }
  /** Fades out and ends. Songs that nobody hears do not play: ten silent loops keep the phone busy too. */
  private stop(song: Song, fade: number): void {
    const p = this.playing.get(song), now = this.ctx?.currentTime ?? 0;
    if (!p) return;
    this.playing.delete(song);
    p.group.gain.setTargetAtTime(0, now, fade / 3);
    for (const s of p.sources) s.stop(now + fade * 2);
    p.sources[0]!.onended = () => { for (const s of p.sources) s.disconnect(); p.group.disconnect(); };
  }

  /** Safe to call often: only real changes reach the audio thread. */
  play(song: Song, mix: Mix): void {
    const now = this.ctx?.currentTime ?? 0;
    if (song !== this.song) {
      this.song = song;
      for (const name of [...this.playing.keys()]) if (name !== song) this.stop(name, SONG_FADE);
      this.start(song);
    }
    for (const voice of VOICES) {
      const v = Math.round(mix[voice] * 20) / 20;
      if (this.shown.get(voice) === v) continue;
      this.shown.set(voice, v);
      for (const p of this.playing.values()) p.gains.get(voice)?.gain.setTargetAtTime(v * LEVEL[voice], now, VOICE_FADE / 3);
    }
  }
}
