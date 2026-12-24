import { RULES_VERSION } from '../core/config';

/** A challenge sent in the address: which tower, which rules, how many points to beat. Nobody has checked the points: it is a game between friends. */
export interface Challenge { seed: number; target: number }
export type LinkAnswer = { ok: true; challenge: Challenge } | { ok: false; why: 'damaged' | 'rules' };

const NAME = 'wyzwanie';
const LONGEST = 60;
const SHAPE = /^(\d{1,4})-([0-9a-z]{1,7})-([0-9a-z]{1,9})-([0-9a-z]{1,4})$/;
/** Nobody can score more in a run of two hours. */
const MOST_POINTS = 1e12;

/** Finds slips and cut links, not cheating. */
function check(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return (h % 1679616).toString(36);
}

/** The part behind # never leaves the phone, so no server sees it. */
export function challengeLink(page: string, { seed, target }: Challenge): string {
  const body = `${RULES_VERSION}-${seed.toString(36)}-${target.toString(36)}`;
  return `${page.split('#')[0]}#${NAME}=${body}-${check(body)}`;
}

/** Null: the address has no challenge at all. Everything else in it is checked, because anybody could have written it. */
export function readChallenge(hash: string): LinkAnswer | null {
  if (!hash.startsWith(`#${NAME}`)) return null;
  const text = hash.slice(NAME.length + 2), parts = text.length <= LONGEST ? SHAPE.exec(text) : null;
  if (hash[NAME.length + 1] !== '=' || !parts || check(text.slice(0, text.lastIndexOf('-'))) !== parts[4]) return { ok: false, why: 'damaged' };
  if (Number(parts[1]) !== RULES_VERSION) return { ok: false, why: 'rules' };
  const seed = parseInt(parts[2]!, 36), target = parseInt(parts[3]!, 36);
  if (seed > 0xffffffff || target > MOST_POINTS) return { ok: false, why: 'damaged' };
  return { ok: true, challenge: { seed, target } };
}
