import type { RunResult } from '../core/combo';
import type { RunStats } from './stats';

/** In one run: the first eight. All runs together: the last four. */
export type MissionKind = 'floor' | 'combo' | 'score' | 'high' | 'bounces' | 'kicks' | 'springs' | 'jumps' | 'sumFloors' | 'sumPoints' | 'sumJumps' | 'sumRuns';
export interface Mission { kind: MissionKind; target: number; reward: number }
/** `id`: place in the endless list, `have`: the best run so far, or the sum. */
export interface ActiveMission { id: number; have: number }
export interface MissionState { next: number; active: ActiveMission[] }

export const ACTIVE = 3;

const m = (kind: MissionKind, target: number, reward: number): Mission => ({ kind, target, reward });
/** From easy to hard. */
const LIST: readonly Mission[] = [
  m('floor', 10, 10), m('sumJumps', 50, 10), m('high', 3, 10),
  m('combo', 5, 15), m('bounces', 5, 15), m('floor', 30, 15),
  m('high', 5, 20), m('sumFloors', 200, 20), m('combo', 10, 25),
  m('floor', 60, 30), m('kicks', 1, 25), m('score', 2000, 30),
  m('sumRuns', 10, 30), m('bounces', 20, 30), m('combo', 25, 40),
  m('floor', 125, 45), m('sumJumps', 1000, 40), m('kicks', 5, 40),
  m('score', 8000, 50), m('high', 7, 50), m('sumFloors', 1500, 50),
  m('combo', 50, 60), m('floor', 210, 65), m('springs', 3, 60),
  m('score', 25000, 70), m('kicks', 15, 70), m('combo', 100, 85),
  m('floor', 310, 90), m('high', 9, 90), m('sumPoints', 200000, 90),
  m('combo', 160, 110), m('springs', 12, 100), m('floor', 460, 130),
  m('score', 100000, 140), m('high', 10, 140), m('combo', 250, 160),
];
/** After the list these come round and round, each time harder. */
const ROUND: readonly Mission[] = [
  m('floor', 400, 120), m('sumFloors', 5000, 100), m('combo', 200, 120),
  m('sumPoints', 500000, 120), m('kicks', 20, 100), m('score', 120000, 140),
];
const ROUND_GROWS = 0.15;
/** Later rounds are not harder than this one: nobody should be asked for the impossible. */
const LAST_ROUND = 8;

export function missionAt(id: number): Mission {
  if (id < LIST.length) return LIST[id]!;
  const at = id - LIST.length, base = ROUND[at % ROUND.length]!, grow = 1 + ROUND_GROWS * Math.min(LAST_ROUND, Math.floor(at / ROUND.length));
  return { kind: base.kind, target: Math.round(base.target * grow), reward: Math.round((base.reward * grow) / 5) * 5 };
}

/** Somebody who climbed before there were missions would only be bored by the first ones. */
const EASY = 4;
/** `floor`: the record from before. Whoever has none starts at the beginning. */
export function freshMissions(floor = 0): MissionState {
  let first = 0;
  LIST.forEach((x, i) => { if (x.kind === 'floor' && x.target * EASY <= floor) first = i + 1; });
  return { next: first + ACTIVE, active: Array.from({ length: ACTIVE }, (_, i) => ({ id: first + i, have: 0 })) };
}

function gained(kind: MissionKind, r: RunResult, s: RunStats): number {
  switch (kind) {
    case 'floor': case 'sumFloors': return r.floor;
    case 'combo': return r.combo;
    case 'score': case 'sumPoints': return r.score;
    case 'jumps': case 'sumJumps': return s.jumps;
    case 'sumRuns': return 1;
    default: return s[kind];
  }
}

/** Counts one run. Finished missions are returned, and the next ones of the list take their places. */
export function settleMissions(state: MissionState, r: RunResult, s: RunStats): Mission[] {
  const done: Mission[] = [];
  state.active.forEach((a, place) => {
    const mission = missionAt(a.id), now = gained(mission.kind, r, s);
    a.have = mission.kind.startsWith('sum') ? a.have + now : Math.max(a.have, now);
    if (a.have < mission.target) return;
    done.push(mission);
    state.active[place] = { id: state.next++, have: 0 };
  });
  return done;
}

const whole = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** Anything that is not a state this game could have made becomes a fresh one. */
export function parseMissions(raw: Partial<MissionState> | null | undefined): MissionState {
  const active = raw?.active, next = raw?.next;
  if (!Array.isArray(active) || active.length !== ACTIVE || !whole(next) || next > 1e6) return freshMissions();
  if (!active.every((a) => whole(a?.id) && a.id < next && whole(a.have)) || new Set(active.map((a) => a.id)).size !== ACTIVE) return freshMissions();
  return { next, active: active.map(({ id, have }) => ({ id, have: Math.min(have, missionAt(id).target - 1) })) };
}
