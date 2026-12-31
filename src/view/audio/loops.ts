import { BAR_S, BARS, LOOP_S, note, scaleNote, SCORES, type Score, type Song, type Voice } from './score';

type Ctx = OfflineAudioContext;
const STEP = BAR_S / 16;

function noise(ctx: Ctx): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0);
  let s = 1;
  for (let i = 0; i < data.length; i++) { s = Math.imul(s, 48271) % 2147483647; data[i] = (s / 2147483647) * 2 - 1; }
  return buffer;
}

function envelope(ctx: Ctx, at: number, attack: number, peak: number, end: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0008, at + end);
  return g;
}
function osc(ctx: Ctx, to: AudioNode, type: OscillatorType, freq: number, at: number, end: number, detune = 0): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  o.detune.value = detune;
  o.connect(to);
  o.start(at);
  o.stop(end);
  return o;
}
function filter(ctx: Ctx, to: AudioNode, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(to);
  return f;
}
/** Two echoes: cheap space around a dry sound. */
function echo(ctx: Ctx, to: AudioNode, seconds: number, back: number): GainNode {
  const input = ctx.createGain(), delay = ctx.createDelay(1), again = ctx.createGain();
  delay.delayTime.value = seconds;
  again.gain.value = back;
  input.connect(to);
  input.connect(delay);
  delay.connect(again);
  again.connect(delay);
  again.connect(to);
  return input;
}

/** Prepares one voice and returns what writes a single bar of it. */
const PLAY: Readonly<Record<Voice, (ctx: Ctx, score: Score) => (bar: number) => void>> = {
  pad(ctx, score) {
    const low = filter(ctx, ctx.destination, 'lowpass', score.pad);
    return (bar) => {
      const chord = score.harmony[bar]!, at = bar * BAR_S, end = at + BAR_S + 0.5, g = ctx.createGain(), loud = score.wave === 'triangle' ? 0.09 : 0.05;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(loud, at + 0.35);
      g.gain.setValueAtTime(loud, at + BAR_S - 0.1);
      g.gain.linearRampToValueAtTime(0, end);
      if (score.chop && bar % 2) {
        const cuts = ctx.createGain();
        for (const i of score.chop) { const t = at + i * STEP; cuts.gain.setValueAtTime(1, t); cuts.gain.linearRampToValueAtTime(0.12, t + 0.008); cuts.gain.setValueAtTime(0.12, t + STEP - 0.02); cuts.gain.linearRampToValueAtTime(1, t + STEP - 0.008); }
        g.connect(cuts).connect(low);
      } else g.connect(low);
      for (const n of chord.notes) for (const d of [-7, 6]) osc(ctx, g, score.wave, note(n, 0), at, end, d);
      osc(ctx, g, 'triangle', note(chord.root, -1), at, end);
    };
  },
  beat(ctx, score) {
    const hiss = noise(ctx);
    return (bar) => {
      for (let i = 0; i < 16; i++) {
        const at = bar * BAR_S + i * STEP;
        if (score.kick.includes(i) || (score.fill && bar % 2 === 1 && i === 14)) {
          const g = envelope(ctx, at, 0.002, 0.75, 0.24);
          g.connect(ctx.destination);
          osc(ctx, g, 'sine', 135, at, at + 0.26).frequency.exponentialRampToValueAtTime(44, at + 0.11);
        }
        const drum = (type: BiquadFilterType, freq: number, peak: number, end: number) => {
          const g = envelope(ctx, at, 0.001, peak, end), s = ctx.createBufferSource();
          g.connect(ctx.destination);
          s.buffer = hiss;
          s.connect(filter(ctx, g, type, freq));
          s.start(at, (i * 0.053 + bar * 0.017) % 0.6, end);
        };
        if (score.snare.includes(i)) drum('bandpass', 1700, 0.42, 0.17);
        else if (i > 11 && score.roll?.includes(bar)) drum('bandpass', 1500 + 260 * (i - 11), 0.24, 0.08);
        if (i % 4 === 2) drum('highpass', 7000, 0.16, 0.09);
        else if (i % 2 === 1 && (i + bar) % 3 === 0) drum('highpass', 8500, 0.07, 0.04);
      }
    };
  },
  bass(ctx, score) {
    return (bar) => score.bass.forEach((i, n) => {
      const at = bar * BAR_S + i * STEP, g = envelope(ctx, at, 0.006, 0.34, 0.24), low = filter(ctx, g, 'lowpass', 900, 3);
      low.frequency.setValueAtTime(900, at);
      low.frequency.exponentialRampToValueAtTime(170, at + 0.2);
      g.connect(ctx.destination);
      const f = note(score.harmony[bar]!.root, n % 4 === 3 ? -1 : -2);
      osc(ctx, low, 'sawtooth', f, at, at + 0.26);
      osc(ctx, low, 'square', f, at, at + 0.26, 5);
    });
  },
  arp(ctx, score) {
    const out = echo(ctx, ctx.destination, STEP * 3, 0.34);
    return (bar) => {
      for (let i = 0; i < 16; i += score.every) {
        const at = bar * BAR_S + i * STEP, g = envelope(ctx, at, 0.004, i % 4 ? 0.1 : 0.15, 0.2);
        const low = filter(ctx, g, 'lowpass', 1500 + 900 * Math.sin((bar * 16 + i) * 0.05), 2);
        g.connect(out);
        osc(ctx, low, 'square', note(score.harmony[bar]!.notes[score.arp[i % score.arp.length]!]!, i % 8 > 5 ? score.high + 1 : score.high), at, at + 0.22);
      }
    };
  },
  lead(ctx, score) {
    const out = echo(ctx, ctx.destination, STEP * 6, 0.38);
    return (bar) => {
      if (bar % 2) return;
      const own = score.phrases?.[bar / 2];
      for (const [i, step, long] of own ?? score.melody) {
        const at = bar * BAR_S + i * STEP, end = long * STEP * 0.95;
        // Every second phrase answers a little lower.
        const f = scaleNote(step - (own ? 0 : (bar / 2) % 2), 1), g = envelope(ctx, at, 0.015, score.leadWave === 'square' ? 0.08 : 0.13, end), low = filter(ctx, g, 'lowpass', 2600);
        g.connect(out);
        osc(ctx, low, score.leadWave, f, at, at + end, 6);
        osc(ctx, low, 'triangle', f, at, at + end, -6);
      }
    };
  },
};

/** Samples per second. Deep voices need fewer, and memory is what music costs. The last one works everywhere. */
const RATES: Readonly<Record<Voice, readonly number[]>> = { pad: [16000, 32000, 44100], beat: [32000, 44100], bass: [16000, 32000, 44100], arp: [24000, 32000, 44100], lead: [24000, 32000, 44100] };
/** Longer than any echo or held note after the last bar. */
const TAIL_S = 3;
/** Between two bars the game gets its time back: writing a whole voice at once would cost a frame. */
const REST_MS = 34;
const rest = (): Promise<void> => new Promise((done) => setTimeout(done, REST_MS));

/**
 * Plays one voice of a song into a buffer that repeats without a seam: everything that still sounds after the last bar
 * is added to the beginning. The browser does it beside the game, also during a climb.
 */
export async function renderLoop(song: Song, voice: Voice, onWork: () => void = () => undefined): Promise<AudioBuffer> {
  for (const rate of RATES[voice]) {
    try {
      const length = Math.round(LOOP_S * rate), ctx = new OfflineAudioContext(1, length + TAIL_S * rate, rate), write = PLAY[voice](ctx, SCORES[song]);
      for (let bar = 0; bar < BARS; bar++) { onWork(); write(bar); await rest(); }
      const done = await ctx.startRendering();
      onWork();
      const all = done.getChannelData(0), loop = ctx.createBuffer(1, length, rate), out = loop.getChannelData(0);
      out.set(all.subarray(0, length));
      for (let i = 0; i < all.length - length; i++) out[i]! += all[length + i]!;
      return loop;
    } catch { /* This browser wants another rate. */ }
  }
  throw new Error('no offline audio');
}
