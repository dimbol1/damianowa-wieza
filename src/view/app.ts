import Phaser from 'phaser';
import { zoneIndex } from '../core/tower';
import { en } from '../locales/en';
import { pl, type Texts } from '../locales/pl';
import { exportBackup, importBackup } from '../meta/backup';
import { readBench, writeBench, type Bench } from '../meta/bench';
import { BlackBox } from '../meta/blackBox';
import { climbPlan, planAgain, trainingPlan, type Plan } from '../meta/plans';
import { dropSave, findSave, leaveSave } from '../meta/handover';
import { isHero } from '../meta/looks';
import type { Dress } from './art/baseArt';
import { bestOf, FULL_RATE, hasSave, loadSave, startOver, writeSave, type SaveData } from '../meta/save';
import { lookFor, lookOf, nextGoal, nextTrial, packedPerks, trialSave, type Trial } from '../meta/shop';
import { Tips } from '../meta/tips';
import { LocalLeaderboard } from '../services/leaderboard';
import { LocalMatchService } from '../services/match';
import { Synth } from './audio/synth';
import { Diagnostics } from './diagnostics';
import { Extras, type Host } from './extras';
import { giveFile } from './files';
import { FrameLog } from './frameLog';
import { FrameTime } from './frameTime';
import { forgetAtlases } from './art/atlas';
import { computeLayout, type Layout } from './layout';
import { GameScene } from './scenes/GameScene';
import { StartScene } from './scenes/StartScene';
import { firstLevel, LEVELS, QUALITY, QualityTuner, type Level, type Quality } from './quality';
import { ScreenInput, WAYS } from './screenInput';
import { unitOf } from './art/startArt';
import { Pace } from './pace';
import { padLayout } from './padLayout';
import { RunKeeper } from './runKeeper';
import { Stock } from './scenery/stock';
import { Session, type Phase } from './session';
import { Ui } from './ui';
import { seenZone } from './zoneGuide';
import { goOffline, mayReload, REST_MS, Updates } from './updates';

/** After such a break the times are taken as they are. */
const LONG_MS = 60;
const VERSION = 'v0.9.13 · Etap 8M';
const KEEP_RUN_MS = 5000;
/** Longer than this, a frame is visibly late. */
const LATE_MS = 25;
/** A late frame with more of our own work than this is our fault. */
const BUSY_MS = 12;
/** The end screen ignores taps for a moment: they were meant as jumps. */
const END_GUARD_MS = 400;
/** The way to the menu waits longer: its button lies where thumbs still tap for a second jump, and leaving throws the end screen away. */
const MENU_GUARD_MS = 1000;
/** A worse or better picture after a fall comes when the end screen stands still, and piece by piece. */
const REDRAW_AFTER_MS = 900;
/** A long pause goes silent, and the sound of the phone may sleep. */
const HUSH_MS = 10000;
const TOP_FLOOR = 9999;
/** So long each way to listen to fingers is tried in turn. */
const LISTEN_MS = 10000;
const store = () => window.localStorage;

/** What the player wants to see. */
export interface Look { calm: boolean; flashes: boolean; shake: boolean; /** Platforms before everything else. */ contrast: boolean }
export interface ViewSize { width: number; height: number; dpr: number; layout: Layout; /** Part of the screen taken by the notch, picture pixels. */ safe: { left: number; top: number } }

/** Owns the browser side: screen size, pausing, menus. Scenes only read from it. */
export class App implements Host {
  view!: ViewSize;
  stepsThisFrame = 0;
  /** Steps of 60 Hz in this frame for what moves outside a climb. */
  idleSteps = 0;
  private readonly pace = new Pace();
  private hushTimer = 0;
  /** Pixels of the page in one unit of the start screen. */
  menuUnit = 1;
  onLayout: () => void = () => undefined;
  /** Zone, layers and lights, for diagnostics. */
  describeView: () => string = () => '';
  readonly session = new Session();
  readonly audio = new Synth();
  readonly input: ScreenInput;
  // The seed may be random; everything after it is deterministic.
  private readonly board = new LocalLeaderboard(store);
  readonly runs = new RunKeeper(
    new LocalMatchService(() => (Math.random() * 4294967296) >>> 0), this.board, store, () => this.save);
  readonly ui: Ui;
  readonly frameLog = new FrameLog();
  /** Hints of the present climb. */
  tips = new Tips(false);
  /** Pictures, skies and music of the zones. */
  stock!: Stock;
  /** The zone shown in the gallery, -1: a hidden one, null: no gallery. */
  showcase: number | null = null;
  private readonly host: HTMLElement;
  private readonly root: HTMLElement;
  private save: SaveData;
  /** Everything unlocked for a test: a copy that is never written. Its climbs count for nothing. */
  private trial: Trial = 'off';
  private trialCopy: SaveData | null = null;
  /** Nobody has played in this storage yet. */
  private readonly blank = !hasSave(store);
  /** Started from the home screen. */
  private readonly installed = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  private readonly updates = new Updates({
    free: () => mayReload({ menu: this.session.phase === 'menu', covered: this.ui.covered, graphicsLost: this.graphicsLost, testing: !this.ui.diag.hidden || this.trial !== 'off', rested: performance.now() - this.leftAt }),
    reload: () => { this.box.leave('update'); location.reload(); },
  });
  /** What the next page will know about this one. */
  private readonly box = new BlackBox(store, () => ({ version: VERSION, phase: this.session.phase, floor: this.runs.sim?.players[0]?.topFloor ?? 0, level: this.level, pictures: this.stock?.pictures.count ?? 0 }), () => performance.now());
  /** When the last climb was left. */
  private leftAt = -Infinity;
  private redrawTimer = 0;
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly strong = window.matchMedia('(prefers-contrast: more)');
  private readonly coarse = window.matchMedia('(pointer: coarse)');
  private game!: Phaser.Game;
  private lastFrame = 0;
  private swapped = 0;
  private readonly frameTime = new FrameTime();
  /** Late frames of the current run, for diagnostics. */
  private late = 0;
  private frames = 0;
  /** Late frames per 1000 in the last run on every level: shows whether a lower one helps this phone. */
  private readonly lateShare: Partial<Record<Level, string>> = {};
  private readonly tuner: QualityTuner;
  private extras!: Extras;
  private worst = 0;
  /** Our own part of the last frame, and what the worst frame looked like: tells our work from pauses of the phone. */
  private frameStart = 0;
  private ownMs = 0;
  private lateOwn = 0;
  private worstNote = '';
  /** The settings the run was really played with, and whether the frame before belonged to it. */
  private played = '';
  private wasRunning = false;
  private graphicsLost = false;
  private resizeTimer = 0;
  private beeped = 0;
  private shownPhase: Phase = 'menu';
  private keptAt = 0;
  /** Points of the run that has just ended. */
  private ended = 0;
  private endedAt = 0;

  constructor() {
    const byId = (id: string) => document.getElementById(id)!;
    this.root = byId('app');
    this.host = byId('game');
    this.ui = new Ui(byId('ui'), () => { this.updates?.look(); this.pace.lively = this.showcase === null && !this.ui.covered && !this.look.calm; });
    this.ui.reload.addEventListener('click', () => { this.box.leave('graphics'); location.reload(); });
    // The picture says nothing to a screen reader. All menus are buttons and texts.
    this.host.setAttribute('aria-hidden', 'true');
    this.input = new ScreenInput(this.host);
    this.save = loadSave(store, navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en');
    const nav = navigator as Navigator & { deviceMemory?: number };
    this.tuner = new QualityTuner(this.save.settings.measured ?? firstLevel(nav.hardwareConcurrency || 4, nav.deviceMemory));
    this.applyLanguage();
    this.applySettings();
  }

  /** Read it, change it only through the menus. */
  get saved(): SaveData { return this.save; }
  get dress(): Dress { return { skin: lookOf(this.closet), trail: this.closet.trail }; }
  /** Whoever climbs now. In an own climb from the list it is the one who climbed then. */
  get climber(): Dress { return { skin: lookFor(this.closet, this.runs.plan.perks), trail: this.closet.trail }; }
  get closet(): SaveData { return this.trialCopy ?? this.save; }
  get byTouch(): boolean { return this.coarse.matches; }
  get texts(): Texts { return this.save.lang === 'pl' ? pl : en; }
  get look(): Look {
    const { calm, flashes, shake, contrast } = this.save.settings;
    return { calm: calm ?? this.motion.matches, flashes: flashes ?? !this.motion.matches, shake, contrast: contrast ?? this.strong.matches };
  }
  get level(): Level {
    const { quality, battery } = this.save.settings, level = quality === 'auto' ? this.tuner.level : quality;
    return battery && level === 'high' ? 'medium' : level;
  }
  /** More than 60 frames a second, if the screen has them. */
  private get fast(): boolean { return this.save.settings.fast ?? FULL_RATE; }
  get quality(): Quality { return QUALITY[this.level]; }

  /** Called by the game scene after a fall. */
  runEnded(): void {
    const run = this.runs.finish(Date.now());
    if (!run) return;
    this.ended = run.result.score;
    this.forgetTips();
    this.endedAt = performance.now();
    if (this.frames > 0) this.lateShare[this.level] = ((this.late * 1000) / this.frames).toFixed(1);
    this.ui.end.show(run, bestOf(this.save), nextGoal(this.save), this.texts);
    this.session.end();
    this.box.note(`fall @${run.result.floor}`);
    if (this.save.settings.quality === 'auto') this.redrawTimer = window.setTimeout(() => this.settleQuality(), REDRAW_AFTER_MS);
  }
  /** After the fall, or right before the next climb if that comes first. `draw`: false when another scene comes anyway. */
  private settleQuality(draw = true): void {
    window.clearTimeout(this.redrawTimer);
    if (!this.redrawTimer) return;
    this.redrawTimer = 0;
    if (this.save.settings.quality !== 'auto' || !this.tuner.decide()) return;
    this.save.settings.measured = this.tuner.level;
    writeSave(store, this.save);
    this.box.note(`quality ${this.tuner.level}`);
    this.applyQuality(draw);
  }
  private playAgain(): void {
    if (this.session.phase !== 'over' || this.session.blocked || performance.now() - this.endedAt < END_GUARD_MS) return;
    this.settleQuality();
    this.audio.unlock();
    this.runs.begin(planAgain(this.runs.plan, this.save, Date.now()));
    this.box.note(`start @${this.runs.startFloor}`);
    this.tips = this.freshTips();
    this.clearMeasures();
    this.session.again();
  }
  private freshTips(): Tips { return new Tips(this.save.tips && this.runs.startFloor === 0); }
  /** Learned or skipped: they do not come back by themselves. */
  private forgetTips(): void {
    if (!this.save.tips || !this.tips.finished || this.runs.startFloor > 0) return;
    this.save.tips = false;
    this.write();
    this.applySettings();
  }
  write(): void { writeSave(store, this.save); this.keepBench(); }
  private keepBench(): void { writeBench(store, { open: !this.ui.diag.hidden, trial: this.trial, skin: this.trialCopy?.skin ?? null, dressed: this.trialCopy?.dressed ?? {}, trail: this.trialCopy?.trail ?? null }); }
  chime(): void { this.audio.points(); }
  redress(): void { this.onLayout(); }
  play(plan: Plan): void {
    this.audio.unlock();
    this.audio.start();
    this.input.release();
    this.showcase = null;
    this.runs.begin(plan);
    this.box.note(`start @${plan.startFloor}`);
    this.tips = this.freshTips();
    const { missionsPanel, shopPanel, recordsPanel } = this.ui;
    for (const p of [missionsPanel, shopPanel, recordsPanel]) p.veil.hidden = true;
    this.clearMeasures();
    // The start screen stays on top of the tower for a moment and sinks away.
    this.game.scene.start('game').bringToTop('start');
    (this.game.scene.getScene('start') as StartScene).leave();
    this.session.begin();
  }
  private clearMeasures(): void {
    this.late = this.worst = this.lateOwn = this.frames = 0;
    this.played = '';
    this.frameLog.reset();
  }
  /** Remembers the settings whenever the game starts to run. Changed in a pause, they are listed one after another. */
  private noteSettings(): void {
    const { width, height, dpr } = this.view, now = `${this.level}${this.save.settings.quality === 'auto' ? ' (auto)' : ''} ${width}×${height} @${dpr}, controls ${this.save.controls === 'slide' ? 'A' : 'B'}, ${this.save.settings.battery ? 'saver' : this.fast ? 'full rate' : '60 fps'}`;
    if (!this.played.endsWith(now)) this.played += `${this.played && '\n > '}${now}`;
  }
  /** Leaving a paused run ends it, so its records are not lost. */
  private leaveRun(): void {
    this.runs.finish(Date.now());
    this.forgetTips();
    this.settleQuality(false);
    this.leftAt = performance.now();
    this.session.leave();
    this.box.note('menu');
    this.game.scene.stop('game').start('start');
    // By then a new version may come in.
    window.setTimeout(() => this.refresh(), REST_MS + 50);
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
      // Every picture has soft edges of its own, so smoothing the whole screen again would only cost time.
      render: { powerPreference: 'high-performance', antialiasGL: false },
      callbacks: { preBoot: (game) => {
        game.registry.set('app', this);
        this.stock = new Stock(game, this.audio.music, () => this.runs.startFloor);
        this.stock.resize(this.view, this.quality);
      } },
      scene: [StartScene, GameScene],
    });
    this.game.events.once('ready', () => this.wire());
  }

  private wire(): void {
    const { ui, session, game } = this;
    // Nothing is shown during a climb, because showing it made pictures late. Everything is counted and told afterwards.
    const diag = new Diagnostics(game, ui.diag, () => (`${session.phase === 'paused' ? `${this.describeView()}\n` : ''}${VERSION}  audio ${this.audio.state}\n${this.frameLog.long()}\n${session.phase === 'over' ? '' : `${this.box.report()}\n`}${this.describeRun()}`), () => session.phase === 'running');

    const { step } = game;
    let last = 0;
    game.step = (now, delta) => {
      this.frameLog.refresh(now, session.phase === 'running');
      if (!this.pace.due(session.phase, now, !!this.save.settings.battery, this.fast)) return;
      step.call(game, now, last ? now - last : delta);
      last = now;
    };
    // The time comes from the screen, not from the moment the code happens to run.
    game.events.on('prestep', (now: number) => {
      this.frameStart = performance.now();
      const measured = this.lastFrame ? Math.max(0, now - this.lastFrame) : 0;
      // The first frame still measures the end of the countdown.
      const counts = this.wasRunning && session.phase === 'running';
      this.wasRunning = session.phase === 'running';
      if (counts) {
        this.frames++;
        this.box.climbing(measured);
        this.tuner.add(measured);
        if (measured > this.worst) {
          this.worst = measured;
          this.worstNote = `own ${this.ownMs.toFixed(0)} @${this.runs.sim?.players[0]?.topFloor ?? 0}`;
        }
        if (measured > LATE_MS) {
          this.late++;
          if (this.ownMs > BUSY_MS) this.lateOwn++;
        }
      }
      // Once the screen is known, a picture moves the game by whole refreshes. A long break stays as it is.
      const { shown, span } = this.pace, counted = shown > 0 && measured < LONG_MS, even = counted ? span : this.frameTime.next(measured);
      this.idleSteps = session.phase === 'running' ? 0 : this.pace.idle(even);
      this.stepsThisFrame = session.frame(even, counted);
      if (counts && measured > 0) this.frameLog.add(measured, this.ownMs, this.stepsThisFrame, shown);
      this.lastFrame = now;
      this.tryWays(now);
      // Phones may drop the page without any event, so a running game is also kept regularly.
      if (session.phase === 'running' && now - this.keptAt > KEEP_RUN_MS) { this.keptAt = now; this.runs.keep(Date.now()); this.frameLog.mark('save'); }
    });
    game.events.on('postrender', () => { this.ownMs = performance.now() - this.frameStart; });
    this.input.onTouch = (what) => { this.frameLog.mark('touch'); this.frameLog.finger(what); };
    this.audio.music.onWork = () => this.frameLog.mark('song');
    session.onChange = () => this.refresh();

    ui.start.addEventListener('click', () => this.play(this.trialCopy ? trainingPlan(0, packedPerks(this.trialCopy)) : climbPlan(packedPerks(this.save))));
    ui.devUnlock.addEventListener('click', () => { this.setTrial(nextTrial(this.trial)); ui.devUnlock.blur(); });
    ui.devStart.addEventListener('click', () => {
      const floor = Math.floor(Number(window.prompt(this.texts.devPrompt, '50') || NaN));
      if (floor >= 0) this.play(trainingPlan(Math.min(TOP_FLOOR, floor), this.trialCopy ? packedPerks(this.trialCopy) : 0));
    });
    ui.end.again.addEventListener('click', () => this.playAgain());
    ui.end.toMenu.addEventListener('click', () => { if (performance.now() - this.endedAt > MENU_GUARD_MS) this.leaveRun(); });
    this.wireRecords();
    this.wireSettings();
    ui.pause.addEventListener('click', () => session.pause());
    ui.resume.addEventListener('click', () => { this.audio.unlock(); session.resume(); });
    ui.toMenu.addEventListener('click', () => this.leaveRun());
    ui.skipTips.addEventListener('click', () => { this.tips.skip(); this.forgetTips(); this.refresh(); });
    ui.end.share.addEventListener('click', () => void (async () => {
      const { sim } = this.runs, score = this.ended;
      if (sim) ui.end.share.textContent = (await this.extras.share(sim.seed, score)) || this.texts.shareRun;
    })());
    ui.lang.addEventListener('click', () => {
      this.save.lang = this.save.lang === 'pl' ? 'en' : 'pl';
      writeSave(store, this.save);
      this.applyLanguage();
    });
    ui.guide.addEventListener('click', () => ui.guidePanel.open(this.highestZone, null, this.texts));
    ui.pauseGuide.addEventListener('click', () => {
      const { sim, plan } = this.runs, top = sim?.players[0]?.topFloor ?? 0;
      ui.guidePanel.open(seenZone(bestOf(this.save).floor, top, plan.mode === 'training'), zoneIndex(top), this.texts);
    });
    ui.gallery.addEventListener('click', () => { ui.recordsPanel.veil.hidden = true; ui.galleryPanel.open(this.highestZone); });
    ui.galleryPanel.onShow = (zone) => { this.showcase = zone; this.onLayout(); this.refresh(); };
    ui.galleryPanel.back.addEventListener('click', () => { ui.galleryPanel.veil.hidden = true; this.showcase = null; this.onLayout(); this.refresh(); });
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
    const toggleDiag = () => { diag.toggle(); ui.devStart.hidden = ui.devUnlock.hidden = ui.diag.hidden; if (ui.diag.hidden && this.trial !== 'off') this.setTrial('off'); this.keepBench(); this.refresh(); };
    ui.update.addEventListener('click', () => this.updates.now());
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
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && session.phase === 'menu' && !ui.covered && e.target === document.body) ui.start.click();
      if (e.code === 'Escape' && !ui.closeTop()) { if (session.phase === 'paused') session.resume(); else session.pause(); }
    });

    this.extras = new Extras(ui, this);
    // Whoever switched it on did not switch it off by losing the page.
    const bench = readBench(store);
    if (bench.open) {
      toggleDiag();
      if (bench.trial !== 'off') this.setTrial(bench.trial, bench);
    }
    this.updates.onNews = () => this.refresh();
    goOffline(this.updates, () => session.phase !== 'running');
    if (this.installed) void navigator.storage?.persist?.().catch(() => undefined);
    if (this.installed && this.blank) void this.moveIn();
    this.guardPage();
    this.box.note('open');
    this.guardGraphics();
    new ResizeObserver(() => this.queueResize()).observe(this.root);
    if (this.runs.restore(Date.now())) {
      this.tips = this.freshTips();
      game.scene.stop('start').start('game');
      session.restore();
    }
    this.checkOrientation();
    this.refresh();
  }

  private setTrial(trial: Trial, worn: Pick<Bench, 'skin' | 'dressed' | 'trail'> | null = this.trialCopy): void {
    this.trial = trial;
    this.trialCopy = trial === 'off' ? null : trialSave(this.save, trial);
    // From one test to the next the clothes stay on.
    if (this.trialCopy && worn) { this.trialCopy.skin = worn.skin ?? this.trialCopy.skin; if (!isHero(this.trialCopy.skin)) this.trialCopy.clothes = this.trialCopy.skin; this.trialCopy.dressed = { ...worn.dressed }; this.trialCopy.trail = worn.trail ?? this.trialCopy.trail; }
    this.ui.devUnlock.textContent = this.texts.devUnlock[trial];
    this.keepBench();
    this.redress();
    this.refresh();
  }

  private wireRecords(): void {
    const { recordsPanel: panel, records } = this.ui;
    this.ui.move.addEventListener('click', () => records.click());
    const fill = async () => panel.fill(this.save, await this.board.top(5), this.texts);
    panel.onChase = ({ replay }) => this.extras.accept({ seed: replay.seed, target: replay.result.score }, { best: replay.result, replay });
    records.addEventListener('click', () => { panel.message.textContent = ''; panel.asking(false); void fill(); panel.veil.hidden = false; });
    panel.back.addEventListener('click', () => { panel.veil.hidden = true; });
    panel.resetYes.addEventListener('click', () => void (async () => {
      await Promise.all([this.board.clear(), dropSave()]);
      this.setSave(startOver(this.save), 'off');
      writeSave(store, this.save);
      panel.asking(false);
      await fill();
      panel.message.textContent = this.texts.resetDone;
      panel.reset.focus({ preventScroll: true });
    })());
    panel.exportSave.addEventListener('click', () => void (async () => {
      const done = await giveFile('hopvolt-save.txt', await exportBackup(this.save, this.board), this.coarse.matches);
      panel.message.textContent = done ? '' : this.texts.exportFailed;
    })());
    panel.importSave.addEventListener('click', () => panel.file.click());
    panel.file.addEventListener('change', () => void (async () => {
      const text = await panel.file.files?.[0]?.text().catch(() => '');
      panel.file.value = ''; // the same file may be chosen again
      if (text === undefined) return;
      const save = await this.takeOver(text);
      await fill();
      panel.message.textContent = save ? this.texts.imported : this.texts.importFailed;
    })());
  }

  private async takeOver(text: string): Promise<boolean> {
    const save = await importBackup(text, this.save, this.board);
    if (!save) return false;
    this.setSave(save);
    return true;
  }
  /** Another save takes the place of this one. */
  private setSave(save: SaveData, trial = this.trial): void {
    this.save = save;
    // A test goes on with a copy of the new save.
    this.setTrial(trial);
    this.applySettings();
    this.applyControls();
    this.applyLanguage();
    // Also draws the climber in his new clothes.
    this.applyQuality();
    this.refresh();
  }
  /** The first start from the home screen: Safari may have left the save of the browser there. */
  private async moveIn(): Promise<void> {
    const text = await findSave();
    if (text && this.session.phase === 'menu') await this.takeOver(text);
  }
  /** Leaves a copy for the game on the home screen, in case the player installs it. */
  private async leaveCopy(): Promise<void> {
    if (!this.installed && this.save.total > 0) await leaveSave(await exportBackup(this.save, this.board));
  }

  private wireSettings(): void {
    const { settingsPanel: panel, settings } = this.ui;
    for (const b of settings) b.addEventListener('click', () => { this.applySettings(); panel.veil.hidden = false; b.blur(); });
    panel.onSwitch = (key) => {
      const s = this.save.settings;
      if (key === 'tips') { this.save.tips = !this.save.tips; if (!this.save.tips) this.tips.skip(); }
      else if (key === 'calm' || key === 'flashes' || key === 'contrast') s[key] = !this.look[key];
      else if (key === 'fast') s.fast = !this.fast;
      else s[key] = !s[key];
      // In a long pause the sound may be asleep.
      this.audio.unlock();
      this.applySettings();
      writeSave(store, this.save);
      if (key === 'effects' && s.effects) this.audio.points();
      if (key === 'battery') this.applyQuality();
      else if (key !== 'music' && key !== 'effects' && key !== 'silent') { this.pace.wake(performance.now()); this.onLayout(); }
    };
    panel.onQuality = (choice) => {
      this.save.settings.quality = choice;
      writeSave(store, this.save);
      this.applyQuality();
    };
  }
  private applySettings(): void {
    this.tuner.save(!!this.save.settings.battery, this.fast);
    const { music, effects, quality, silent = false, battery = false } = this.save.settings, { calm, flashes, shake, contrast } = this.look;
    this.audio.set(music, effects, silent);
    this.root.classList.toggle('calm', calm);
    this.root.classList.toggle('contrast', contrast);
    this.ui.settingsPanel.show({ music, effects, silent, fast: this.fast, contrast, shake, flashes, calm, ghost: this.save.settings.ghost, tips: this.save.tips, battery }, quality, this.level, this.texts);
  }
  /** Draws everything again in the resolution of the level. Never during a climb. */
  private applyQuality(draw = true): void {
    this.applySettings();
    if (!this.game) return;
    this.measure();
    this.game.scale.setZoom(1 / this.view.dpr);
    this.game.scale.resize(this.view.width, this.view.height);
    if (draw && !this.graphicsLost) { this.pace.wake(performance.now()); this.onLayout(); }
  }

  /** Browser habits that would break a game: zoom, menus, sleeping sound, hidden tabs. */
  private guardPage(): void {
    for (const type of ['contextmenu', 'dblclick', 'selectstart']) document.addEventListener(type, (e) => e.preventDefault());
    this.guardTouch(true);
    for (const type of ['mouseup', 'keydown']) window.addEventListener(type, this.sound);
    const away = () => {
      if (this.session.phase !== 'running') void this.leaveCopy(); this.input.release(); this.session.pause(); this.runs.keep(Date.now()); this.audio.suspend(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); this.box.leave('asleep'); } else this.box.back(); });
    window.addEventListener('pagehide', () => { away(); this.box.leave('normal'); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) this.box.back(); });
    window.addEventListener('error', (e) => this.box.note(`error ${e.message} ${e.filename?.split('/').pop() ?? ''}:${e.lineno}`));
    window.addEventListener('unhandledrejection', (e) => this.box.note(`error ${(e.reason as Error | undefined)?.message ?? e.reason}`));
    window.addEventListener('blur', () => this.session.pause());
    window.addEventListener('pointerdown', () => { if (this.session.phase === 'menu') this.pace.wake(performance.now()); });
  }

  private readonly refuse = (e: Event): void => { if (e.type !== 'touchmove' || !(e.target as Element).closest?.('.scroll')) e.preventDefault(); };
  private readonly sound = (): void => { if (this.session.phase !== 'paused' && !(this.session.phase === 'running' && this.audio.awake)) this.audio.unlock(); };
  /** Zoom and moving the page: only long lists in the menus may be moved with a finger. */
  private guardTouch(on: boolean): void {
    for (const type of ['gesturestart', 'gesturechange', 'touchmove']) {
      document.removeEventListener(type, this.refuse);
      if (on) document.addEventListener(type, this.refuse, { passive: false });
    }
    window.removeEventListener('touchend', this.sound);
    if (on) window.addEventListener('touchend', this.sound);
  }
  /** Only with the diagnostics open: every so often in a climb another way to listen to fingers, so one climb compares them under the same conditions. */
  private tryWays(now: number): void {
    const { frameLog, input } = this, on = this.session.phase === 'running' && !this.ui.diag.hidden;
    if (on ? now - this.swapped < LISTEN_MS || input.touch.fingers.length > 0 : frameLog.way === 0) return;
    this.swapped = now;
    frameLog.way = on ? (frameLog.way + 1) % WAYS.length : 0;
    input.listen(frameLog.way);
    this.guardTouch(frameLog.way !== 2);
  }

  private guardGraphics(): void {
    let timer = 0;
    this.game.canvas.addEventListener('webglcontextlost', () => {
      this.graphicsLost = true;
      this.box.note('graphics lost');
      this.session.pause();
      this.ui.showError(this.texts.graphicsLost);
      this.ui.reload.hidden = true;
      timer = window.setTimeout(() => { this.ui.reload.hidden = false; }, 4000);
      this.refresh();
    });
    this.game.renderer.on('restorewebgl', () => {
      window.clearTimeout(timer);
      this.graphicsLost = false;
      this.box.note('graphics back');
      this.stock.lost();
      forgetAtlases();
      this.stock.resize(this.view, this.quality);
      this.ui.showError(null);
      this.onLayout();
      this.refresh();
    });
  }

  private applyLanguage(): void {
    document.documentElement.lang = this.save.lang;
    this.ui.setTexts(this.texts, VERSION);
    this.ui.devUnlock.textContent = this.texts.devUnlock[this.trial];
    this.applySettings();
    this.showControls();
    this.extras?.refresh();
  }
  get highestZone(): number { return zoneIndex(bestOf(this.save).floor); }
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
    if (!p || !this.played) return '';
    const { top, height } = this.root.getBoundingClientRect(), safe = document.getElementById('safe')!.getBoundingClientRect();
    // Does the picture reach the lower edge of the phone?
    const page = `page ${Math.round(height)} inner ${window.innerHeight} screen ${window.screen.height} safe ${Math.round(safe.top - top)}/${Math.round(top + height - safe.bottom)}`;
    return `RUN floor ${p.topFloor}  seed ${sim!.seed}  replay ${lastCheck}\n${this.played}\n${page}\n>25ms ${this.late} (own ${this.lateOwn}) of ${this.frames}  worst ${this.worst.toFixed(0)}, ${this.worstNote}\n${this.frameLog.report()}\n>25/1000: ${LEVELS.map((v) => `${v[0]!.toUpperCase()} ${this.lateShare[v] ?? '-'}`).join('  ')}  pictures ${this.stock.pictures.count}, painter ${this.stock.painter.state}  ${this.pace.refresh.ms ? Math.round(1000 / this.pace.refresh.ms) : '?'} Hz`;
  }

  private measure(): void {
    const box = this.root.getBoundingClientRect();
    const safe = document.getElementById('safe')!.getBoundingClientRect();
    const dpr = Math.min(this.quality.dpr, window.devicePixelRatio || 1);
    this.menuUnit = unitOf(box.width, box.height);
    this.root.style.setProperty('--k', this.menuUnit.toFixed(4));
    const width = Math.max(1, Math.round(box.width * dpr)), height = Math.max(1, Math.round(box.height * dpr));
    const layout = computeLayout(width, height, {
      left: (safe.left - box.left) * dpr, top: (safe.top - box.top) * dpr,
      right: (box.right - safe.right) * dpr, bottom: (box.bottom - safe.bottom) * dpr,
    });
    this.view = { width, height, dpr, layout, safe: { left: (safe.left - box.left) * dpr, top: (safe.top - box.top) * dpr } };
    this.stock?.resize(this.view, this.quality);
    this.showControls();
  }

  private queueResize(): void {
    this.checkOrientation();
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      const old = this.view;
      this.measure();
      if (old.width === this.view.width && old.height === this.view.height && old.layout.top === this.view.layout.top && old.layout.foot === this.view.layout.foot) return;
      this.game.scale.setZoom(1 / this.view.dpr);
      this.game.scale.resize(this.view.width, this.view.height);
      if (!this.graphicsLost) { this.pace.wake(performance.now()); this.onLayout(); }
    }, 120);
  }

  /** Phones must be upright. A wide window on a computer is fine. */
  private checkOrientation(): void {
    const wrong = this.coarse.matches && this.root.clientWidth > this.root.clientHeight;
    if (wrong) this.session.pause();
    this.ui.rotateVeil.hidden = !wrong;
    this.refresh();
  }

  refresh(): void {
    const { ui, session } = this;
    session.blocked = this.graphicsLost || !ui.rotateVeil.hidden;
    // A jump pressed during 3-2-1 must not fire by itself at zero.
    if (session.phase === 'running' && this.shownPhase !== 'running') { this.input.settle(); this.noteSettings(); }
    this.shownPhase = session.phase;
    ui.diag.dataset.phase = session.phase;
    ui.end.veil.classList.toggle('testing', !ui.diag.hidden);
    const beep = session.phase === 'countdown' ? session.count : 0;
    if (beep && beep !== this.beeped) this.audio.tone(beep === 1 ? 880 : 440, 0.12, 'sine');
    this.beeped = beep;
    this.pace.lively = this.showcase === null && !ui.covered && !this.look.calm;
    this.pace.wake(performance.now());
    window.clearTimeout(this.hushTimer);
    if (session.phase === 'paused') { this.input.release(); this.runs.keep(Date.now()); this.hushTimer = window.setTimeout(() => this.audio.hush(), HUSH_MS); }
    ui.menu.hidden = session.phase !== 'menu' || this.showcase !== null;
    ui.hud.hidden = session.phase !== 'running';
    ui.end.veil.hidden = session.phase !== 'over';
    ui.pauseVeil.hidden = session.phase !== 'paused';
    ui.count.hidden = session.phase !== 'countdown';
    ui.count.textContent = String(session.count);
    ui.skipTips.hidden = this.tips.finished;
    this.extras?.show(session.phase === 'menu' && this.showcase === null);
    if (session.phase !== 'menu') return;
    this.extras?.refresh();
    ui.move.hidden = !this.installed || this.save.total > 0;
    this.updates.look();
    ui.update.hidden = ui.diag.hidden || !this.updates.ready;
  }
}
