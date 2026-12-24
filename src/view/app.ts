import Phaser from 'phaser';
import type { SimState } from '../core/simulation';
import { en } from '../locales/en';
import { pl, type Texts } from '../locales/pl';
import { loadSave, writeSave, type SaveData } from '../meta/save';
import { clearRun, restoreRun, storeRun } from '../meta/suspended';
import { LocalMatchService } from '../services/match';
import { Synth } from './audio';
import { Diagnostics } from './diagnostics';
import { computeLayout, type Layout } from './layout';
import { StartScene } from './scenes/StartScene';
import { TouchTestScene } from './scenes/TouchTestScene';
import { ScreenInput } from './screenInput';
import { Session } from './session';
import { Ui } from './ui';

const VERSION = 'v0.0.2 · Etap 0';
const KEEP_RUN_MS = 2000;
const MAX_DPR = 2; // TEMPORARY: replaced by quality levels
const store = () => window.localStorage;

export interface ViewSize { width: number; height: number; dpr: number; layout: Layout }

/** Owns the browser side: screen size, pausing, menus. Scenes only read from it. */
export class App {
  view!: ViewSize;
  stepsThisFrame = 0;
  onLayout: () => void = () => undefined;
  readonly session = new Session();
  readonly audio = new Synth();
  readonly input: ScreenInput;
  // The seed may be random; everything after it is deterministic.
  private readonly match = new LocalMatchService(() => (Math.random() * 4294967296) >>> 0);
  private readonly ui: Ui;
  private readonly host: HTMLElement;
  private readonly root: HTMLElement;
  private readonly save: SaveData;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly coarse = window.matchMedia('(pointer: coarse)');
  private game!: Phaser.Game;
  private lastFrame = 0;
  private graphicsLost = false;
  private resizeTimer = 0;
  private beeped = 0;
  private run: SimState | null = null;
  private keptAt = 0;

  constructor() {
    const byId = (id: string) => document.getElementById(id)!;
    this.root = byId('app');
    this.host = byId('game');
    this.ui = new Ui(byId('ui'));
    this.input = new ScreenInput(this.host);
    this.save = loadSave(store, navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en');
    this.applyLanguage();
  }

  get texts(): Texts { return this.save.lang === 'pl' ? pl : en; }
  get reducedMotion(): boolean { return this.motion.matches; }

  /** The restored run if there is one, otherwise a new one. */
  openRun(): SimState {
    this.run ??= this.match.start();
    return this.run;
  }
  private closeRun(): void {
    this.run = null;
    clearRun(store);
  }
  private keepRun(): void {
    if (this.run) storeRun(store, this.run, Date.now());
  }

  start(): void {
    if (!document.createElement('canvas').getContext('webgl')) {
      this.ui.showError(this.texts.noWebgl);
      return;
    }
    this.measure();
    this.game = new Phaser.Game({
      type: Phaser.WEBGL,
      parent: this.host,
      width: this.view.width,
      height: this.view.height,
      backgroundColor: '#0b0a1f',
      banner: false,
      audio: { noAudio: true },
      input: { mouse: false, touch: false, keyboard: false, gamepad: false },
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / this.view.dpr },
      render: { powerPreference: 'high-performance' },
      callbacks: { preBoot: (game) => game.registry.set('app', this) },
      scene: [StartScene, TouchTestScene],
    });
    this.game.events.once('ready', () => this.wire());
  }

  private wire(): void {
    const { ui, session, game } = this;
    const diag = new Diagnostics(game, ui.diag, () =>
      `${this.view.width}×${this.view.height} @${this.view.dpr}\naudio ${this.audio.state}\n${VERSION}`);

    game.events.on('prestep', () => {
      const now = performance.now();
      this.stepsThisFrame = session.frame(this.lastFrame ? now - this.lastFrame : 0);
      this.lastFrame = now;
      // Phones may drop the page without any event, so a running game is also kept regularly.
      if (session.phase === 'running' && now - this.keptAt > KEEP_RUN_MS) { this.keptAt = now; this.keepRun(); }
    });
    session.onChange = () => this.refresh();

    ui.start.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.tone(110, 0.35, 'sawtooth', 440);
      this.input.release();
      this.closeRun();
      game.scene.stop('start').start('touch-test');
      session.begin();
    });
    ui.pause.addEventListener('click', () => session.pause());
    ui.resume.addEventListener('click', () => { this.audio.unlock(); session.resume(); });
    ui.toMenu.addEventListener('click', () => { this.closeRun(); session.leave(); game.scene.stop('touch-test').start('start'); });
    ui.lang.addEventListener('click', () => {
      this.save.lang = this.save.lang === 'pl' ? 'en' : 'pl';
      writeSave(store, this.save);
      this.applyLanguage();
    });
    let taps = 0, lastTap = 0;
    ui.version.addEventListener('click', () => {
      const now = performance.now();
      taps = now - lastTap < 600 ? taps + 1 : 1;
      lastTap = now;
      if (taps === 5) { taps = 0; diag.toggle(); }
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') { e.preventDefault(); diag.toggle(); }
      if (e.code === 'Escape') { if (session.phase === 'paused') session.resume(); else session.pause(); }
    });

    this.guardPage();
    this.guardGraphics();
    new ResizeObserver(() => this.queueResize()).observe(this.root);
    this.run = restoreRun(store, Date.now());
    if (this.run) {
      game.scene.stop('start').start('touch-test');
      session.restore();
    }
    this.checkOrientation();
    this.refresh();
  }

  /** Browser habits that would break a game: zoom, menus, sleeping sound, hidden tabs. */
  private guardPage(): void {
    for (const type of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick', 'selectstart'])
      document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    for (const type of ['touchend', 'mouseup', 'keydown'])
      window.addEventListener(type, () => { if (this.session.phase !== 'paused') this.audio.unlock(); });
    const away = () => { this.input.release(); this.session.pause(); this.keepRun(); this.audio.suspend(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
    window.addEventListener('pagehide', away);
    window.addEventListener('blur', () => this.session.pause());
  }

  private guardGraphics(): void {
    let timer = 0;
    this.game.canvas.addEventListener('webglcontextlost', () => {
      this.graphicsLost = true;
      this.session.pause();
      this.ui.showError(this.texts.graphicsLost);
      this.ui.reload.hidden = true;
      timer = window.setTimeout(() => { this.ui.reload.hidden = false; }, 4000);
      this.refresh();
    });
    this.game.renderer.on('restorewebgl', () => {
      window.clearTimeout(timer);
      this.graphicsLost = false;
      this.ui.showError(null);
      this.onLayout();
      this.refresh();
    });
  }

  private applyLanguage(): void {
    document.documentElement.lang = this.save.lang;
    this.ui.setTexts(this.texts, VERSION);
  }

  private measure(): void {
    const box = this.root.getBoundingClientRect();
    const safe = document.getElementById('safe')!.getBoundingClientRect();
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(box.width * dpr)), height = Math.max(1, Math.round(box.height * dpr));
    const layout = computeLayout(width, height, {
      left: (safe.left - box.left) * dpr, top: (safe.top - box.top) * dpr,
      right: (box.right - safe.right) * dpr, bottom: (box.bottom - safe.bottom) * dpr,
    });
    this.view = { width, height, dpr, layout };
  }

  private queueResize(): void {
    this.checkOrientation();
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      const old = this.view;
      this.measure();
      if (old.width === this.view.width && old.height === this.view.height && old.layout.play.y === this.view.layout.play.y) return;
      this.game.scale.setZoom(1 / this.view.dpr);
      this.game.scale.resize(this.view.width, this.view.height);
      if (!this.graphicsLost) this.onLayout();
    }, 120);
  }

  /** Phones must be upright. A wide window on a computer is fine. */
  private checkOrientation(): void {
    const wrong = this.coarse.matches && this.root.clientWidth > this.root.clientHeight;
    if (wrong) this.session.pause();
    this.ui.rotateVeil.hidden = !wrong;
    this.refresh();
  }

  private refresh(): void {
    const { ui, session } = this;
    session.blocked = this.graphicsLost || !ui.rotateVeil.hidden;
    const beep = session.phase === 'countdown' ? session.count : 0;
    if (beep && beep !== this.beeped) this.audio.tone(beep === 1 ? 660 : 440, 0.1, 'sine');
    this.beeped = beep;
    if (session.phase === 'paused') { this.input.release(); this.keepRun(); }
    ui.menu.hidden = session.phase !== 'menu';
    ui.hud.hidden = session.phase !== 'running';
    ui.pauseVeil.hidden = session.phase !== 'paused';
    ui.count.hidden = session.phase !== 'countdown';
    ui.count.textContent = String(session.count);
  }
}
