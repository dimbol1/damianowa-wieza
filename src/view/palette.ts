/** The start screen, its buttons and the logo. */
export const NEON = { cyan: '#00f5e9', lime: '#b6ff00', blue: '#168bff', magenta: '#ff00a8', night: '#04061a' } as const;
/** Street zone palette: one main colour, one accent, one background. */
export const STREET = { main: '#ff5470', accent: '#ffc46b', night: '#0b0a1f', dusk: '#2a1a4d' } as const;
/** Combo energy. One colour per threshold, the same in the title, the walls, the trail and the sparks. */
export const TIER_COLORS = [0xff7a5c, 0xff5470, 0xff4fa8, 0xc46bff, 0xffb13d, 0xffffff, 0xa4ff4a, 0xffe27a] as const;
/** Cold light belongs to the gates of zones only. */
export const ZONE_LIGHT = 0x7fe9ff;
/** The same thresholds in the small numbers at the top: a little lighter, so they are easy to read. */
export const TIER_TEXT = [0xff9d86, 0xff8095, 0xff8cc8, 0xd99bff, 0xffc46b, 0xffffff, 0xa4ff4a, 0xffe27a] as const;

/** A colour on the way from `a` to `b`. Creates nothing, so it may be used in every frame. */
export function mixed(a: number, b: number, k: number): number {
  const part = (shift: number): number => { const from = (a >> shift) & 255; return Math.round(from + (((b >> shift) & 255) - from) * k) << shift; };
  return part(16) | part(8) | part(0);
}
