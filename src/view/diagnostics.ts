import type Phaser from 'phaser';

/** Counts real WebGL draw calls and the time spent per frame. Shown only on request. */
export class Diagnostics {
  private frames = 0;
  private work: number[] = [];
  private started = 0;
  private since = performance.now();
  private draws = 0;
  private lastDraws = 0;
  private missed = 0;
  private lastFrame = 0;

  constructor(game: Phaser.Game, private readonly out: HTMLElement, private readonly extra: () => string, private readonly quiet: () => boolean) {
    const gl = (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl;
    const elements = gl.drawElements.bind(gl), arrays = gl.drawArrays.bind(gl);
    gl.drawElements = (...a) => { this.draws++; elements(...a); };
    gl.drawArrays = (...a) => { this.draws++; arrays(...a); };
    game.events.on('prestep', () => { this.started = performance.now(); this.draws = 0; });
    game.events.on('postrender', () => this.end());
  }

  toggle(): void {
    this.out.hidden = !this.out.hidden;
    this.reset();
  }

  private end(): void {
    const now = performance.now();
    this.lastDraws = this.draws;
    if (this.out.hidden) return;
    // New text makes the phone lay out and join the page anew. Once a second in a climb, that was a late picture once a second.
    if (this.quiet()) { this.reset(); return; }
    this.frames++;
    this.work.push(now - this.started);
    if (this.lastFrame && now - this.lastFrame > 25) this.missed++;
    this.lastFrame = now;
    if (now - this.since < 1000) return;
    this.work.sort((a, b) => a - b);
    const p95 = this.work[Math.floor(this.work.length * 0.95)] ?? 0;
    this.out.textContent =
      `FPS ${Math.round((this.frames * 1000) / (now - this.since))}  95% ${p95.toFixed(1)} ms  >25ms: ${this.missed}  draws ${this.lastDraws}\n${this.extra()}`;
    this.reset();
  }
  private reset(): void {
    this.frames = 0;
    this.missed = 0;
    this.work.length = 0;
    this.lastFrame = 0;
    this.since = performance.now();
  }
}
