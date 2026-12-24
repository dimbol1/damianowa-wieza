import { nextRandom } from '../core/rng';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Only so that the towers of the days have nothing to do with small numbers. */
const SALT = 0x5a17da11;

/** The day changes everywhere at the same moment, at 00:00 UTC: 1:00 in Poland in winter, 2:00 in summer. */
export const dayOf = (now: number): number => Math.floor(now / DAY_MS);
export const nextDayAt = (now: number): number => (dayOf(now) + 1) * DAY_MS;
/** The same tower for everybody on this day. */
export const daySeed = (day: number): number => nextRandom((Math.imul(day, 0x9e3779b1) ^ SALT) >>> 0).value;
