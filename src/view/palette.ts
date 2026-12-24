/** Street zone palette: one main colour, one accent, one background. */
export const STREET = { main: '#ff5470', accent: '#ffc46b', night: '#0b0a1f', dusk: '#2a1a4d' } as const;
/** Combo energy. One colour per threshold, the same in the title, the walls, the trail and the sparks. */
export const TIER_COLORS = [0xff7a5c, 0xff5470, 0xff4fa8, 0xc46bff, 0xffb13d, 0xffffff, 0x7dffa8, 0xffe27a] as const;
/** Cold light belongs to the gates of zones only. */
export const ZONE_LIGHT = 0x7fe9ff;
