/** Safari only (https://w3c.github.io/audio-session/). Its sound made by code follows the silent mode unless it is told otherwise. */
interface AudioSession { type: string }
const session = (): AudioSession | undefined => (navigator as Navigator & { audioSession?: AudioSession }).audioSession;

/** Can the page decide about the silent mode? */
export const hasSession = (): boolean => !!session();

/** `playback` is heard in silent mode, but stops the music of other apps, so a game with all sound off never asks for it. */
export function chooseSession(on: { music: boolean; effects: boolean; silent: boolean }): void {
  const s = session(), type = on.silent && (on.music || on.effects) ? 'playback' : 'ambient';
  try { if (s && s.type !== type) s.type = type; } catch { /* The usual sound is better than none. */ }
}
