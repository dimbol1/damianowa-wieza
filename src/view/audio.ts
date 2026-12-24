/** Steps of a pentatonic scale: any number of them sounds right together. */
const BELLS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3] as const;

/** Simple generated sounds. TEMPORARY until the real audio of stage 3. */
export class Synth {
  private ctx: AudioContext | null = null;

  /** Must be called from a touch, click or key handler. Safe to call often. */
  unlock(): void {
    try {
      this.ctx ??= new AudioContext();
      // iOS also uses the non-standard "interrupted" state after a phone call.
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
    } catch {
      this.ctx = null;
    }
  }
  suspend(): void {
    void this.ctx?.suspend().catch(() => undefined);
  }
  get state(): string {
    return this.ctx?.state ?? 'off';
  }

  /** Breaking through a gate: a deep hit, one cold bell for every letter, then a long open chord. */
  gate(letters: number): void {
    this.tone(150, 0.7, 'sine', 38);
    for (let i = 0; i < letters; i++) {
      const f = 523.25 * BELLS[i % BELLS.length]! * (1 + Math.floor(i / BELLS.length));
      this.tone(f, 0.45, 'sine', f, 0.05 + i * 0.045);
    }
    for (const f of [130.8, 196, 293.7]) this.tone(f, 1.6, 'triangle', f, 0.3);
  }

  /** A rising run of notes, one more for every combo threshold. */
  chord(tier: number): void {
    for (let i = 0; i <= tier + 1; i++) this.tone(392 * 1.189207 ** i, 0.22, 'triangle', undefined, i * 0.055);
  }

  tone(freq: number, seconds = 0.14, type: OscillatorType = 'triangle', slideTo = freq, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.005 + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }
}
