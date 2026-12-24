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
import { GameScene } from './scenes/GameScene';
import { StartScene } from './scenes/StartScene';
import { ScreenInput } from './screenInput';
import { padLayout } from './padLayout';
import { Session, type Phase } from './session';
import { Ui } from './ui';

const VERSION = 'v0.1.0 · Etap 1';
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
  private shownPhase: Phase = 'menu';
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
  /** After a fall: the same tower from the ground, with no waiting. */
  restartRun(): SimState {
    this.run = this.match.restart(this.openRun());
    this.input.settle();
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
      scene: [StartScene, GameScene],
    });
    this.game.events.once('ready', () => this.wire());
  }

  private wire(): void {
    const { ui, session, game } = this;
    const diag = new Diagnostics(game, ui.diag, () =>
      `${this.view.width}×${this.view.height} @${this.view.dpr}\naudio ${this.audio.state}\n${this.describeRun()}${VERSION}`);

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
      game.scene.stop('start').start('game');
      session.begin();
    });
    ui.pause.addEventListener('click', () => session.pause());
    ui.resume.addEventListener('click', () => { this.audio.unlock(); session.resume(); });
    ui.toMenu.addEventListener('click', () => { this.closeRun(); session.leave(); game.scene.stop('game').start('start'); });
    ui.lang.addEventListener('click', () => {
      this.save.lang = this.save.lang === 'pl' ? 'en' : 'pl';
      writeSave(store, this.save);
      this.applyLanguage();
    });
    const switchControls = (e: Event) => {
      this.save.controls = this.save.controls === 'slide' ? 'buttons' : 'slide';
      this.applyControls();
      (e.currentTarget as HTMLElement).blur(); // otherwise the space key would press it again
    };
    for (const b of [...ui.controls, ui.quickSwitch]) b.addEventListener('click', switchControls);
    for (const b of ui.hand) b.addEventListener('click', () => {
      this.save.leftHanded = !this.save.leftHanded;
      this.applyControls();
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
      game.scene.stop('start').start('game');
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
    this.showControls();
  }
  private applyControls(): void {
    writeSave(store, this.save);
    this.input.release();
    this.showControls();
  }
  private showControls(): void {
    const { controls, leftHanded } = this.save;
    this.input.touch.scheme = controls;
    this.input.touch.leftHanded = leftHanded;
    if (this.view) {
      const { left, right } = padLayout(this.view, leftHanded);
      this.input.touch.middle = this.view.width / this.view.dpr / 2;
      this.input.touch.split = (left.x + right.x) / 2 / this.view.dpr;
    }
    this.ui.setOptions(this.texts, controls === 'buttons', leftHanded);
  }
  private describeRun(): string {
    const p = this.run?.players[0];
    return p ? `seed ${this.run!.seed}\nfloor ${p.topFloor}  v ${Math.abs(p.vx).toFixed(1)}\n` : '';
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
    this.showControls();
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
    // A jump pressed during 3-2-1 must not fire by itself at zero.
    if (session.phase === 'running' && this.shownPhase !== 'running') this.input.settle();
    this.shownPhase = session.phase;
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
