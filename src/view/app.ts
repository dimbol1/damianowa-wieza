import Phaser from 'phaser';
import { en } from '../locales/en';
import { pl, type Texts } from '../locales/pl';
import { exportBackup, importBackup } from '../meta/backup';
import { loadSave, writeSave, type SaveData } from '../meta/save';
import { LocalLeaderboard } from '../services/leaderboard';
import { LocalMatchService } from '../services/match';
import { Synth } from './audio';
import { Diagnostics } from './diagnostics';
import { giveFile } from './files';
import { FrameTime } from './frameTime';
import { computeLayout, type Layout } from './layout';
import { GameScene } from './scenes/GameScene';
import { StartScene } from './scenes/StartScene';
import { ScreenInput } from './screenInput';
import { padLayout } from './padLayout';
import { RunKeeper } from './runKeeper';
import { Session, type Phase } from './session';
import { Ui } from './ui';

const VERSION = 'v0.2.4 · Etap 2';
const KEEP_RUN_MS = 5000;
/** Longer than this, a frame is visibly late. */
const LATE_MS = 25;
/** A late frame with more of our own work than this is our fault. */
const BUSY_MS = 12;
/** The end screen ignores taps for a moment: they were meant as jumps. */
const END_GUARD_MS = 400;
const TOP_FLOOR = 9999;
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
  private readonly board = new LocalLeaderboard(store);
  readonly runs = new RunKeeper(
    new LocalMatchService(() => (Math.random() * 4294967296) >>> 0), this.board, store, () => this.save);
  readonly ui: Ui;
  private readonly host: HTMLElement;
  private readonly root: HTMLElement;
  private save: SaveData;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly coarse = window.matchMedia('(pointer: coarse)');
  private game!: Phaser.Game;
  private lastFrame = 0;
  private readonly frameTime = new FrameTime();
  /** Late frames of the current run, for diagnostics. */
  private late = 0;
  private worst = 0;
  /** Our own part of the last frame, and what the worst frame looked like: tells our work from pauses of the phone. */
  private frameStart = 0;
  private ownMs = 0;
  private lateOwn = 0;
  private worstNote = '';
  private graphicsLost = false;
  private resizeTimer = 0;
  private beeped = 0;
  private shownPhase: Phase = 'menu';
  private keptAt = 0;
  private endedAt = 0;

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

  /** Called by the game scene after a fall. */
  runEnded(): void {
    const run = this.runs.finish(Date.now());
    if (!run) return;
    this.endedAt = performance.now();
    this.ui.end.show(run, this.save.records, this.texts);
    this.session.end();
  }
  private playAgain(): void {
    if (this.session.phase !== 'over' || this.session.blocked || performance.now() - this.endedAt < END_GUARD_MS) return;
    this.audio.unlock();
    this.runs.again();
    this.late = this.worst = this.lateOwn = 0;
    this.session.again();
  }
  private play(startFloor: number): void {
    this.audio.unlock();
    this.audio.tone(110, 0.35, 'sawtooth', 440);
    this.input.release();
    this.runs.begin(startFloor);
    this.late = this.worst = this.lateOwn = 0;
    this.game.scene.stop('start').start('game');
    this.session.begin();
  }
  /** Leaving a paused run ends it, so its records are not lost. */
  private leaveRun(): void {
    this.runs.finish(Date.now());
    this.session.leave();
    this.game.scene.stop('game').start('start');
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

    // The time comes from the screen, not from the moment the code happens to run.
    game.events.on('prestep', (now: number) => {
      this.frameStart = performance.now();
      const measured = this.lastFrame ? Math.max(0, now - this.lastFrame) : 0;
      if (session.phase === 'running') {
        if (measured > this.worst) {
          this.worst = measured;
          this.worstNote = `own ${this.ownMs.toFixed(0)} @${this.runs.sim?.players[0]?.topFloor ?? 0}`;
        }
        if (measured > LATE_MS) {
          this.late++;
          if (this.ownMs > BUSY_MS) this.lateOwn++;
        }
      }
      const even = this.frameTime.next(measured);
      this.stepsThisFrame = session.frame(even);
      this.lastFrame = now;
      // Phones may drop the page without any event, so a running game is also kept regularly.
      if (session.phase === 'running' && now - this.keptAt > KEEP_RUN_MS) { this.keptAt = now; this.runs.keep(Date.now()); }
    });
    game.events.on('postrender', () => { this.ownMs = performance.now() - this.frameStart; });
    session.onChange = () => this.refresh();

    ui.start.addEventListener('click', () => this.play(0));
    ui.devStart.addEventListener('click', () => {
      const floor = Math.floor(Number(window.prompt(this.texts.devPrompt, '50') || NaN));
      if (floor >= 0) this.play(Math.min(TOP_FLOOR, floor));
    });
    ui.end.again.addEventListener('click', () => this.playAgain());
    ui.end.toMenu.addEventListener('click', () => { if (performance.now() - this.endedAt > END_GUARD_MS) this.leaveRun(); });
    this.wireRecords();
    ui.pause.addEventListener('click', () => session.pause());
    ui.resume.addEventListener('click', () => { this.audio.unlock(); session.resume(); });
    ui.toMenu.addEventListener('click', () => this.leaveRun());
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
    for (const b of ui.controls) b.addEventListener('click', switchControls);
    for (const b of ui.hand) b.addEventListener('click', () => {
      this.save.leftHanded = !this.save.leftHanded;
      this.applyControls();
    });
    const toggleDiag = () => { diag.toggle(); ui.devStart.hidden = ui.diag.hidden; };
    let taps = 0, lastTap = 0;
    ui.version.addEventListener('click', () => {
      const now = performance.now();
      taps = now - lastTap < 600 ? taps + 1 : 1;
      lastTap = now;
      if (taps === 5) { taps = 0; toggleDiag(); }
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') { e.preventDefault(); toggleDiag(); }
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !(e.target instanceof HTMLButtonElement)) this.playAgain();
      if (e.code === 'Escape') { if (session.phase === 'paused') session.resume(); else session.pause(); }
    });

    this.guardPage();
    this.guardGraphics();
    new ResizeObserver(() => this.queueResize()).observe(this.root);
    if (this.runs.restore(Date.now())) {
      game.scene.stop('start').start('game');
      session.restore();
    }
    this.checkOrientation();
    this.refresh();
  }

  private wireRecords(): void {
    const { recordsPanel: panel, records } = this.ui;
    const fill = async () => panel.fill(this.save.records, await this.board.top(5), this.texts);
    records.addEventListener('click', () => { panel.message.textContent = ''; void fill(); panel.veil.hidden = false; });
    panel.back.addEventListener('click', () => { panel.veil.hidden = true; });
    panel.exportSave.addEventListener('click', () => void (async () => {
      const done = await giveFile('damianowa-wieza-zapis.txt', await exportBackup(this.save, this.board), this.coarse.matches);
      panel.message.textContent = done ? '' : this.texts.exportFailed;
    })());
    panel.importSave.addEventListener('click', () => panel.file.click());
    panel.file.addEventListener('change', () => void (async () => {
      const text = await panel.file.files?.[0]?.text().catch(() => '');
      panel.file.value = ''; // the same file may be chosen again
      if (text === undefined) return;
      const save = await importBackup(text, this.save, this.board);
      if (save) {
        this.save = save;
        this.applyControls();
        this.applyLanguage();
      }
      await fill();
      panel.message.textContent = save ? this.texts.imported : this.texts.importFailed;
    })());
  }

  /** Browser habits that would break a game: zoom, menus, sleeping sound, hidden tabs. */
  private guardPage(): void {
    for (const type of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick', 'selectstart'])
      document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    for (const type of ['touchend', 'mouseup', 'keydown'])
      window.addEventListener(type, () => { if (this.session.phase !== 'paused') this.audio.unlock(); });
    const away = () => { this.input.release(); this.session.pause(); this.runs.keep(Date.now()); this.audio.suspend(); };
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
    const { sim, lastCheck } = this.runs, p = sim?.players[0];
    return p ? `seed ${sim!.seed}\nfloor ${p.topFloor}  v ${Math.abs(p.vx).toFixed(1)}  cam ${p.scrollV.toFixed(2)}\nrun: late ${this.late} (own ${this.lateOwn})\nworst ${this.worst.toFixed(0)} ms, ${this.worstNote}\nreplay ${lastCheck}\n` : '';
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
    if (session.phase === 'paused') { this.input.release(); this.runs.keep(Date.now()); }
    ui.menu.hidden = session.phase !== 'menu';
    ui.hud.hidden = session.phase !== 'running';
    ui.end.veil.hidden = session.phase !== 'over';
    ui.pauseVeil.hidden = session.phase !== 'paused';
    ui.count.hidden = session.phase !== 'countdown';
    ui.count.textContent = String(session.count);
  }
}
