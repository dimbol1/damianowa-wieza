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

  /** Entering a zone: two low, slow notes, nothing like the quick run of a combo. */
  gate(): void {
    this.tone(98, 0.9, 'sine', 147);
    this.tone(147, 0.9, 'triangle', 196, 0.18);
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
