/** The little of a service worker that is needed here, so it can be tested. */
export interface Worker { postMessage(text: string): void }
export interface World {
  /** Nobody plays and nothing is open: the page may be loaded again. See `mayReload`. */
  free(): boolean;
  reload(): void;
}

/**
 * A new version downloads by itself and then waits. It takes over only in the menu, never during a climb, and a climb that
 * starts in the very last moment is not interrupted either.
 */
export class Updates {
  private waiting: Worker | null = null;
  private asked = false;
  private changed = false;
  private wished = false;
  /** Tells that there is news, wanted or not. */
  onNews: () => void = () => undefined;

  constructor(private readonly world: World) {}

  /** A new version is here but may not come in by itself right now. */
  get ready(): boolean { return this.waiting !== null || this.changed; }
  /** The player asked for it. */
  now(): void {
    if (this.changed) { this.changed = false; this.world.reload(); return; }
    if (!this.waiting) return;
    this.wished = this.asked = true;
    this.waiting.postMessage('take-over');
  }

  /** A complete new version lies ready. */
  found(worker: Worker): void { this.waiting = worker; this.look(); this.onNews(); }
  /** It answers for the page from now on. The first version of all changes nothing: the page is already the same. */
  tookOver(): void {
    if (!this.asked) return;
    this.changed = true;
    if (this.wished) this.now(); else this.look();
  }
  /** Called whenever the screen changes. */
  look(): void {
    if (!this.world.free()) return;
    if (this.changed) { this.changed = false; this.world.reload(); return; }
    if (!this.waiting || this.asked) return;
    this.asked = true;
    this.waiting.postMessage('take-over');
  }
}

/** What the page may lose when it is loaded again. */
export interface Moment { menu: boolean; covered: boolean; graphicsLost: boolean; /** The diagnostics or the test mode are on. */ testing: boolean; /** ms since the last climb, Infinity: none on this page. */ rested: number }
/** Right after a climb somebody still looks around or starts again. */
export const REST_MS = 60 * 1000;
export const mayReload = (m: Moment): boolean => m.menu && !m.covered && !m.graphicsLost && !m.testing && m.rested >= REST_MS;

/** Between two questions to the server, ms. */
const ASK_EVERY = 30 * 60 * 1000;

/** Keeps the game in the phone and looks for new versions. Only in the built game: during development files change all the time. */
export function goOffline(updates: Updates, idle: () => boolean): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;
  serviceWorker.addEventListener('controllerchange', () => updates.tookOver());
  void serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((registration) => {
    const ready = (): void => { if (registration.waiting && serviceWorker.controller) updates.found(registration.waiting); };
    ready();
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') ready(); });
    });
    let asked = Date.now();
    document.addEventListener('visibilitychange', () => {
      // An installed game often stays open for days.
      if (document.hidden || !idle() || Date.now() - asked < ASK_EVERY) return;
      asked = Date.now();
      void registration.update().catch(() => undefined);
    });
  }).catch(() => undefined); // Without it the game simply needs the network.
}
