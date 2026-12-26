import type { Texts } from '../locales/pl';
import { nextDayAt, dayOf } from '../meta/day';
import { challengeLink, readChallenge, type Challenge, type LinkAnswer } from '../meta/link';
import { dailyPlan, duelPlan, type Plan } from '../meta/plans';
import { noRecords, type SaveData, type TowerBest } from '../meta/save';
import { aimOf } from '../meta/aim';
import { buy, canAfford, hasAbilities, sparks } from '../meta/shop';
import { count, floors } from './dom';
import { shareLink } from './files';
import type { Ui } from './ui';

/** What the extras need from the game around them. */
export interface Host {
  readonly saved: SaveData;
  /** What is owned and worn: the save, or a copy of it while everything is unlocked for a test. */
  readonly closet: SaveData;
  readonly texts: Texts;
  write(): void;
  play(plan: Plan): void;
  /** The climber looks different now. */
  redress(): void;
  chime(): void;
  /** Shows and hides what belongs to the present moment. */
  refresh(): void;
}

/** Missions, the shop, the challenge of the day and challenges sent as links: everything around the climb. */
export class Extras {
  /** The challenge from the address, until it is answered. */
  private answer: LinkAnswer | null = null;

  constructor(private readonly ui: Ui, private readonly host: Host) {
    const { missionsPanel, shopPanel, duelPanel } = ui;
    ui.missions.addEventListener('click', () => missionsPanel.open(host.saved, host.texts));
    ui.shop.addEventListener('click', () => shopPanel.open(host.closet, host.texts));
    ui.daily.addEventListener('click', () => host.play(dailyPlan(Date.now())));
    ui.boost.addEventListener('click', () => { this.toggleBoost(); ui.boost.blur(); });
    shopPanel.onBoost = () => this.toggleBoost();
    shopPanel.onBuy = (item) => {
      if (buy(host.closet, item) !== 'ok') return;
      host.write();
      host.chime();
      if (item.kind !== 'perk') host.redress();
      this.refresh();
    };
    shopPanel.onWear = (item) => {
      if (item.kind === 'skin') host.closet.skin = item.id;
      if (item.kind === 'trail') host.closet.trail = item.id;
      host.write();
      host.redress();
      this.refresh();
    };
    duelPanel.accept.addEventListener('click', () => {
      const { answer } = this;
      this.close();
      if (answer?.ok) this.accept(answer.challenge);
    });
    duelPanel.later.addEventListener('click', () => this.close());
    window.addEventListener('hashchange', () => { this.read(); host.refresh(); });
    this.read();
  }

  /** `own`: what the player has already done on this tower, for the ghost. */
  accept({ seed, target }: Challenge, own: TowerBest = { best: noRecords(), replay: null }): void {
    const { saved } = this.host, old = saved.duel?.seed === seed ? saved.duel : null;
    saved.duel = { seed, target, ...(old?.replay && (own.replay === null || old.best.score >= own.best.score) ? { best: old.best, replay: old.replay } : own) };
    this.host.write();
    this.host.play(duelPlan({ seed, target }));
  }

  /** The address is read once and cleaned, so reloading the page does not ask again. */
  private read(): void {
    this.answer = readChallenge(location.hash) ?? this.answer;
    if (this.answer && location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  /** `menu`: only the start screen may be covered. */
  show(menu: boolean): void {
    const { duelPanel } = this.ui;
    if (this.answer) duelPanel.show(this.answer, this.host.texts);
    duelPanel.veil.hidden = !menu || !this.answer;
  }
  private close(): void { this.answer = null; this.ui.duelPanel.veil.hidden = true; }

  async share(seed: number, target: number): Promise<string> {
    const { texts: t } = this.host, done = await shareLink(challengeLink(location.href, { seed, target }), t.shareText.replace('$', count(target)));
    return done === 'copied' ? t.linkCopied : done === 'failed' ? t.linkFailed : '';
  }

  private toggleBoost(): void {
    this.host.closet.boost = !this.host.closet.boost;
    this.host.write();
    this.refresh();
  }

  /** Everything in the menu that follows from the save. Never called during a climb. */
  refresh(): void {
    const { ui, host: { saved, closet, texts: t } } = this, now = Date.now(), left = Math.ceil((nextDayAt(now) - now) / 60000);
    ui.purse.textContent = `✦ ${count(sparks(saved))}`;
    ui.purse.setAttribute('aria-label', `${t.sparks}: ${count(sparks(saved))}`);
    ui.boost.hidden = !hasAbilities(closet);
    ui.boost.setAttribute('aria-checked', String(closet.boost));
    const best = saved.daily?.day === dayOf(now) ? saved.daily.best.score : 0;
    const next = t.dailyNext.replace('$', left >= 60 ? t.hours.replace('$', String(Math.floor(left / 60))) : t.minutes.replace('$', String(left)));
    ui.dailyName.textContent = t.daily;
    ui.dailyNote.textContent = `${best ? t.dailyBest.replace('$', count(best)) : t.dailyNew} · ${next}`;
    const aim = aimOf(saved);
    ui.aim.textContent = aim.kind === 'new' ? t.goalNew : aim.kind === 'next' ? t.goalNext.replace('#', floors(aim.floors, t.floors)) : t.goalBest.replace('$', count(aim.floor)).replace('#', t.zones[aim.zone]!);
    const news = canAfford(saved);
    ui.shop.classList.toggle('news', news);
    if (news) ui.shop.setAttribute('aria-label', `${t.shop}. ${t.shopNew}`); else ui.shop.removeAttribute('aria-label');
    if (!ui.shopPanel.veil.hidden) ui.shopPanel.fill(closet, t);
    if (!ui.missionsPanel.veil.hidden) ui.missionsPanel.fill(saved, t);
  }
}
