import { scaleNote } from './score';
import { air, tone } from './voices';

/** Jumps go up the scale this many times, then stay on the highest note. */
const NOTES = 13;
/** The usual jump and landing, for which the sounds are recorded. */
const SPEED = 0.6, FALL = 12;
const landPeak = (fall: number): number => Math.min(0.3, 0.1 + fall * 0.008);

/**
 * The two sounds heard at every platform, recorded once before the climb. Made live, a landing with a jump needs ten sound
 * nodes with six moving values in the very frame that matters most. Recorded, it needs four nodes and nothing moves.
 */
export class Clips {
  private jumps: AudioBuffer[] = [];
  private wind: AudioBuffer | null = null;
  private lands: AudioBuffer[] = [];

  async prepare(ctx: BaseAudioContext, hiss: AudioBuffer): Promise<void> {
    const record = (seconds: number, play: (c: OfflineAudioContext) => void): Promise<AudioBuffer> => {
      const c = new OfflineAudioContext(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
      play(c);
      return c.startRendering();
    };
    try {
      const jumps = await Promise.all(Array.from({ length: NOTES }, (_, n) => record(0.2, (c) => {
        const f = scaleNote(n, 0);
        tone(c, c.destination, 0, f, 0.16, 'triangle', f * (1.35 + SPEED * 0.35), 0.2);
      })));
      const wind = await record(0.2, (c) => air(c, c.destination, hiss, 0, 700 + SPEED * 900, 0.16, 0.14, 2400));
      const lands = await Promise.all([false, true].map((rolled) => record(rolled ? 0.26 : 0.13, (c) => {
        tone(c, c.destination, 0, 120, 0.09, 'sine', 55, landPeak(FALL));
        air(c, c.destination, hiss, 0, 900, rolled ? 0.22 : 0.06, rolled ? 0.09 : 0.06, 260);
      })));
      this.jumps = jumps; this.wind = wind; this.lands = lands;
    } catch {
      // Without them jumps are silent, the rest of the sound still works.
    }
  }

  jump(ctx: AudioContext, out: AudioNode, speed: number, comboJumps: number): void {
    this.start(ctx, out, this.jumps[Math.min(NOTES - 1, comboJumps)], 1);
    this.start(ctx, out, this.wind, (0.05 + speed * 0.09) / 0.14);
  }
  land(ctx: AudioContext, out: AudioNode, fall: number, rolled: boolean): void {
    this.start(ctx, out, this.lands[Number(rolled)], landPeak(fall) / landPeak(FALL));
  }

  private start(ctx: AudioContext, out: AudioNode, clip: AudioBuffer | null | undefined, volume: number): void {
    if (!clip) return;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = clip;
    gain.gain.value = volume;
    source.connect(gain).connect(out);
    source.start();
  }
}
