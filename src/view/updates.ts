/** The little of a service worker that is needed here, so it can be tested. */
export interface Worker { postMessage(text: string): void }
export interface World {
  /** Nobody plays and nothing is open: the page may be loaded again. */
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

  constructor(private readonly world: World) {}

  /** A complete new version lies ready. */
  found(worker: Worker): void { this.waiting = worker; this.look(); }
  /** It answers for the page from now on. The first version of all changes nothing: the page is already the same. */
  tookOver(): void {
    if (!this.asked) return;
    this.changed = true;
    this.look();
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
