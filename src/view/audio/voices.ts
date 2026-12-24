/** The two voices all effects are made of. They work live and when a sound is recorded in advance. */
export function tone(ctx: BaseAudioContext, out: AudioNode, t: number, freq: number, seconds: number, type: OscillatorType, slideTo: number, peak: number): void {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

/** Moving air: noise through a filter that slides from one pitch to another. */
export function air(ctx: BaseAudioContext, out: AudioNode, hiss: AudioBuffer, t: number, from: number, seconds: number, peak: number, to: number): void {
  const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
  source.buffer = hiss;
  band.type = 'bandpass';
  band.Q.value = 0.9;
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + seconds);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + Math.min(0.02, seconds * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  source.connect(band).connect(gain).connect(out);
  source.start(t, Math.random() * 0.2, seconds + 0.02);
}

export function makeHiss(ctx: BaseAudioContext): AudioBuffer {
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}
