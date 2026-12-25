/**
 * Panels for people who use a keyboard or a screen reader: what is open takes the focus, everything behind it is out of
 * reach, and closing it brings the focus back. It only watches which panels are hidden, and that never changes during a climb.
 */
export class Dialogs {
  private readonly from = new Map<HTMLElement, HTMLElement>();
  private top: HTMLElement | null = null;

  /** `panels`: from the lowest to the topmost. `behind`: what they cover. */
  constructor(private readonly panels: readonly HTMLElement[], private readonly behind: readonly HTMLElement[], private readonly changed: () => void) {
    panels.forEach((p, i) => {
      p.setAttribute('role', 'dialog');
      p.setAttribute('aria-modal', 'true');
      const title = p.querySelector('h2');
      if (title) { title.id = `panel-${i}`; p.setAttribute('aria-labelledby', title.id); }
      (title ?? p).tabIndex = -1;
    });
    const watch = new MutationObserver(() => this.look());
    for (const p of panels) watch.observe(p, { attributes: true, attributeFilter: ['hidden'] });
    this.look();
  }

  private look(): void {
    const top = [...this.panels].reverse().find((p) => !p.hidden) ?? null;
    if (top === this.top) return;
    const old = this.top, active = document.activeElement;
    this.top = top;
    for (const p of [...this.panels, ...this.behind]) p.inert = top !== null && p !== top;
    // Opened over something: remember the button that did it.
    if (top && active instanceof HTMLElement && active !== document.body && !top.contains(active)) this.from.set(top, active);
    const back = old ? this.from.get(old) : undefined;
    if (old?.hidden) this.from.delete(old);
    if (old?.hidden && back?.isConnected && back.offsetParent !== null) back.focus({ preventScroll: true });
    else if (top) (top.querySelector('h2') ?? top).focus({ preventScroll: true });
    this.changed();
  }
}

/** Left and right on a row of tabs. */
export function arrowTabs(row: HTMLElement): void {
  row.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, tabs = [...row.children] as HTMLElement[], at = tabs.indexOf(document.activeElement as HTMLElement);
    if (!step || at < 0) return;
    e.preventDefault();
    const next = tabs[(at + step + tabs.length) % tabs.length]!;
    next.click();
    next.focus();
  });
}
