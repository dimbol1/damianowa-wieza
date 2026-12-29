import { BOOST, CRUMBLE, HAZARD } from '../core/config';
import { BEYOND, GLITCH, Kind } from '../core/elements';
import { Boost, BOOSTS_FROM, BORROWED, Hazard, ZONE_BOOST, ZONE_HAZARD } from '../core/events';
import { zoneIndex } from '../core/tower';
import type { Texts } from '../locales/pl';
import { count, floors } from './dom';

/** What lies in wait in a zone, for the guide and for the gallery. The rules are asked, so both always say what the game does. */
export interface ZoneNotes {
  /** The own boost and hazard of the zone, 0: none. */
  readonly boost: number;
  readonly hazard: number;
  /** Those that come from other zones. */
  readonly lentBoosts: readonly number[];
  readonly lentHazards: readonly number[];
  /** Special platforms that are met here for the first time (`Kind`). */
  readonly kinds: readonly number[];
}
/** In the order of ZONES. */
const NEW_KINDS: readonly (readonly number[])[] = [[], [Kind.Gap], [Kind.Crumble], [Kind.Spring], [Kind.Ice], [], [], [], [], []];

export const notesOf = (zone: number): ZoneNotes => ({
  boost: ZONE_BOOST[zone]!, hazard: ZONE_HAZARD[zone]!,
  lentBoosts: zone === BEYOND || zone === GLITCH ? BORROWED.map((z) => ZONE_BOOST[z]!) : [],
  lentHazards: zone === BEYOND ? BORROWED.map((z) => ZONE_HAZARD[z]!) : [],
  kinds: NEW_KINDS[zone]!,
});
/** The first floor of a zone on which its boost may lie, when it is not the first one of the zone. */
export const boostFrom = (zone: number): number => (zone === 0 ? BOOSTS_FROM : 0);

/** The highest zone that is not a secret any more. The record is written only after a climb, so the present one counts too. A test from a chosen floor shows nothing. */
export const seenZone = (best: number, top: number, training: boolean): number => zoneIndex(training ? best : Math.max(best, top));

export interface Words { name: string; text: string }
const share = (v: number): string => `${Math.round(v * 100)}%`;
export function boostWords(boost: number, t: Texts): Words {
  const numbers: Readonly<Record<number, string>> = {
    [Boost.Espresso]: count(BOOST.espressoS), [Boost.Chimney]: floors(BOOST.chimneyFloors, t.floors), [Boost.Feather]: count(BOOST.featherS), [Boost.Charge]: count(BOOST.chargeJumps),
    [Boost.Glow]: count(BOOST.glowS), [Boost.Magnet]: count(BOOST.magnetS), [Boost.Nova]: count(BOOST.novaJumps),
  };
  return { name: t.boosts[boost - 1]!, text: t.boostText[boost - 1]!.replace('$', numbers[boost] ?? '').replace('#', count(BOOST.novaTimes)) };
}
export function hazardWords(hazard: number, t: Texts): Words {
  const numbers: Readonly<Record<number, number>> = {
    [Hazard.Gust]: HAZARD.gustS, [Hazard.Bolt]: HAZARD.boltWarnS, [Hazard.Frost]: HAZARD.frostS, [Hazard.Meteor]: HAZARD.meteorWarnS,
    [Hazard.Hole]: HAZARD.holeS, [Hazard.Bug]: HAZARD.bugWarnS, [Hazard.Eclipse]: HAZARD.eclipseS,
  };
  const [name, text] = t.hazards[hazard - 1]!;
  return { name: name!, text: text!.replace('$', count(numbers[hazard]!)).replace('#', share(1 - HAZARD.boltKeeps)) };
}
export function kindWords(kind: number, t: Texts): Words {
  const [name, text] = t.platformText[kind - 1]!;
  return { name: name!, text: text!.replace('$', count(CRUMBLE.holdS)) };
}

/** Everything in one piece, under the name of the zone in the gallery. */
export function zoneSummary(zone: number, t: Texts): string {
  const n = notesOf(zone), say = ({ name, text }: Words): string => `${name}: ${text[0]!.toLowerCase()}${text.slice(1)}`;
  return [t.zoneLayout[zone]!, ...n.kinds.map((k) => say(kindWords(k, t))), n.boost ? say(boostWords(n.boost, t)) : '',
    n.lentHazards.length ? t.lentBoth : n.lentBoosts.length ? t.lentBoosts : '', n.hazard ? say(hazardWords(n.hazard, t)) : ''].filter(Boolean).join(' ');
}
