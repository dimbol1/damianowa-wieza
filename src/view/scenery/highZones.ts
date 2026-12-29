import type { Beat, LayerMode, LayerSpec, Mix, Palette, Sky, Slots, ZoneSpec } from './zones';

/** The zones from the clouds up. The back layer is a computed sky, in front of it at most three painted layers. */
const layer = (art: string, mode: LayerMode, depth: number, alpha: number, more: Partial<LayerSpec> = {}): LayerSpec => ({ art, mode, depth, alpha, ...more });
const sky = (name: string): LayerSpec => layer(`sky-${name}`, 'sky', 0, 1);
/** Things made of light add up with the sky behind them. Weaker, they stay below the edges to land on. */
const SHINE = 0.8;
const cross = (art: string, speed: number, more: Partial<LayerSpec> = {}): LayerSpec => layer(art, 'cross', 0.1, more.glow ? SHINE : 1, { speed, ...more });
const GLOW = { glow: true } as const;

const L = {
  clouds: sky('clouds'),
  moon: layer('cloud-moon', 'hang', 0.03, 0.92, { at: [2.6, 5] }),
  moonLow: layer('cloud-moon', 'hang', 0.03, 0.92, { at: [-2.4, 8.4] }),
  spires: layer('cloud-spires', 'still', 0.16, 1),
  lanterns: layer('cloud-lanterns', 'tile', 0.34, 1),
  balloons: cross('cloud-balloons', 1),
  manta: cross('cloud-manta', 2.2, GLOW),
  storm: sky('storm'),
  rods: layer('storm-rods', 'tile', 0.4, 1),
  rocks: layer('storm-rocks', 'tile', 0.26, 1),
  galleon: cross('storm-galleon', 1.5),
  serpent: cross('storm-serpent', 4.5, GLOW),
  rain: layer('rain', 'fall', 0.7, 0.5, { speed: 34, glow: true }),
  aurora: sky('aurora'),
  peaks: layer('aurora-peaks', 'still', 0.13, 1),
  ice: layer('aurora-ice', 'tile', 0.3, 1),
  whale: cross('aurora-whale', 1.3, { ...GLOW, alpha: 0.65 }),
  stag: cross('aurora-stag', 3.2, { ...GLOW, alpha: 0.52 }),
  meteors: layer('streak', 'meteors', 0, 0.9, GLOW),
  orbit: sky('orbit'),
  smallMoon: layer('orbit-moon', 'hang', 0.03, 1, { at: [-3, 3.8] }),
  station: cross('orbit-station', 1.1),
  wings: layer('orbit-wings', 'tile', 0.38, 1),
  shuttle: cross('orbit-shuttle', 3.4, { tilt: -0.42 }),
  satellites: layer('satellite', 'drones', 0.24, 1),
  nebula: sky('nebula'),
  ringed: layer('nebula-ringed', 'hang', 0.02, 1, { at: [2, 5.2] }),
  ringedLow: layer('nebula-ringed', 'hang', 0.02, 1, { at: [-2.6, 13] }),
  rocks2: layer('nebula-rocks', 'tile', 0.3, 1),
  jelly: cross('nebula-jelly', 0.9, GLOW),
  comet: cross('nebula-comet', 7.5, { tilt: -0.3, glow: true }),
  beyond: sky('beyond'),
  inverted: layer('time-city', 'ceiling', 0.02, 1),
  dial: layer('time-dial', 'hang', 0, 0.8, { at: [0, 7.4], spin: 0.0022, glow: true }),
  dialLow: layer('time-dial', 'hang', 0, 0.7, { at: [-3.4, 15], spin: -0.003, glow: true }),
  stairs: layer('time-stairs', 'tile', 0.32, 1),
  cube: cross('time-cube', 1.4, { spin: 0.012, glow: true }),
  glitch: sky('glitch'),
  tornBlocks: layer('glitch-blocks', 'tile', 0.2, 0.62),
  tornMoon: layer('glitch-moon', 'hang', 0.03, 0.8, { at: [-3, 4.4] }),
  tornDial: layer('glitch-dial', 'hang', 0.02, 0.55, { at: [3.2, 6.4], glow: true }),
  tornGalleon: cross('glitch-galleon', 1.5, { alpha: 0.85 }),
  tornWhale: cross('glitch-whale', 1.3, { ...GLOW, alpha: 0.6 }),
  tornStation: cross('glitch-station', 1.1, { alpha: 0.85 }),
  tornRinged: layer('glitch-ringed', 'hang', 0.02, 0.85, { at: [2.2, 5.4] }),
  infinity: sky('infinity'),
  rose: layer('infinity-rose', 'hang', 0, 0.46, { at: [0, 8.9], spin: 0.0016, glow: true }),
  roseLow: layer('infinity-rose', 'hang', 0, 0.42, { at: [-3.2, 17], spin: -0.0022, glow: true }),
  sign: layer('infinity-sign', 'hang', 0, 0.56, { at: [0, 8.9], glow: true }),
  shards: layer('infinity-shards', 'tile', 0.28, 0.9),
  jewel: cross('infinity-jewel', 1.1, { spin: 0.006, alpha: 0.75 }),
} as const;

const mix = (pad: number, beat: number, bass: number, arp: number, lead: number): Mix => ({ pad, beat, bass, arp, lead });
type Front = readonly [LayerSpec | null, LayerSpec | null, LayerSpec | null];
const beat = (from: number, back: LayerSpec, params: Sky, front: Front, dust: number, music: Mix, more: Partial<Beat> = {}): Beat =>
  ({ from, layers: [back, ...front] as unknown as Slots, sky: params, dust, mix: music, ...more });
const from = (a: number, b: number, k: number): number => a + (b - a) * k;

/**
 * A long zone: the painted layers come back in other company, while the sky changes in one direction all the way up.
 * `k` goes from 0 at the entrance to 1 at the end.
 */
function long(back: LayerSpec, step: number, count: number, fronts: readonly Front[], params: (k: number, i: number) => Sky, music: (k: number, i: number) => Mix, palettes: readonly Partial<Palette>[]): Beat[] {
  return Array.from({ length: count }, (_, i) => {
    const k = i / (count - 1);
    return beat(i * step, back, params(k, i), fronts[i % fronts.length]!, from(0.4, 1, k), music(k, i), { palette: palettes[Math.floor(k * (palettes.length - 0.01))]! });
  });
}

/** Colours beyond time: any warm or violet pair, never the cold blue of the gates. Turns on and on with the height. */
export function endless(part: number): { palette: Palette; sky: Sky } {
  // From pink through red, gold and green to violet and back: the blue part of the circle is left out.
  const hue = (at: number): number => { const t = ((at % 2) + 2) % 2, k = t < 1 ? t : 2 - t; return 275 + k * 200; };
  const colour = (h: number, s: number, l: number): number => {
    const a = s * Math.min(l, 1 - l), f = (n: number) => { const q = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))); };
    return (f(0) << 16) | (f(8) << 8) | f(4);
  };
  const main = hue(0.665 + part * 0.137), accent = hue(0.665 + part * 0.137 - 0.42);
  return {
    palette: { main: colour(main, 1, 0.74), accent: colour(accent, 0.95, 0.7), night: colour(accent, 0.6, 0.08) },
    sky: [3 + ((part * 3.3) % 7), 0.2 + 0.1 * (0.5 + 0.5 * Math.sin(part * 1.7)), 0.5 + 0.5 * Math.sin(part * 1.1), 0.75 + 0.25 * Math.sin(part * 2.3)],
  };
}

/** A program that hangs: voices drop out and come back. */
const GLITCH_MIX = [mix(0.8, 0.7, 0.9, 0.5, 0.3), mix(0.5, 0.9, 0.95, 0.8, 0), mix(1, 0.35, 0.6, 0.9, 0.6), mix(0.7, 0.95, 1, 0.4, 0.7), mix(0.4, 0.9, 1, 0.95, 0.2), mix(1, 0.2, 0.5, 0.7, 0.8), mix(0.9, 0.95, 1, 0.9, 0.8)];
/** Solemn, with quiet places, so nobody gets tired of it in a long climb. */
const INFINITY_MIX = [mix(0.7, 0.3, 0.6, 0.5, 0.7), mix(0.7, 0.55, 0.75, 0.7, 0.3), mix(0.7, 0.7, 0.85, 0.8, 0), mix(0.7, 0.75, 0.9, 0.75, 0.8), mix(0.7, 0, 0.4, 0.6, 0.5), mix(0.7, 0.6, 0.8, 0.9, 0.2), mix(0.7, 0.8, 0.95, 0.9, 0.9)];
/** Infinity stays golden, only the second colour walks through the prism, from violet over red to green and back. Blue is left out. */
function prism(part: number): { palette: Palette; sky: Sky } {
  const { palette } = endless(part * 1.7 + 4), warm = Math.round(12 * Math.sin(part * 1.9));
  return {
    palette: { main: ((0xff << 16) | ((0xcc + warm) << 8) | (0x5e + 2 * warm)), accent: part ? palette.accent : 0xc9a2ff, night: 0x100a26 },
    sky: [6 + 2.2 * Math.sin(part * 1.3), 1 + 0.6 * Math.sin(part * 0.7), 0.95 + 0.3 * Math.sin(part * 2.1 + 1), 0.7 + 0.3 * Math.sin(part * 1.6)],
  };
}

export const HIGH_ZONES: readonly ZoneSpec[] = [
  {
    id: 'clouds', song: 'clouds', steady: true,
    palette: { main: 0xcf95ff, accent: 0xff9fce, night: 0x1a1140 },
    beats: [
      // Inside the cloud: nothing is seen. Then the climber breaks through, and it is quiet.
      beat(0, L.clouds, [0, 1, 0.3, 0.6], [null, null, null], 0.9, mix(0.7, 0.5, 0.6, 0.2, 0)),
      beat(8, L.clouds, [0.1, 0, 0.5, 0.2], [L.moon, null, null], 0.35, mix(0.75, 0, 0, 0, 0)),
      beat(18, L.clouds, [0.24, 0, 0.7, 0.3], [L.moon, L.spires, null], 0.4, mix(0.9, 0, 0.35, 0.35, 0)),
      beat(31, L.clouds, [0.36, 0, 0.85, 0.35], [L.balloons, L.moon, L.lanterns], 0.6, mix(0.9, 0.3, 0.5, 0.5, 0), { palette: { accent: 0xffb0a8 } }),
      beat(45, L.clouds, [0.3, 0.12, 1, 0.6], [L.moonLow, L.manta, L.lanterns], 0.8, mix(0.9, 0.45, 0.6, 0.55, 0.15), { palette: { main: 0xb98cff, accent: 0xff8fc4 } }),
      beat(60, L.clouds, [0.12, 0.3, 1, 1], [L.manta, L.balloons, null], 1, mix(1, 0.6, 0.7, 0.55, 0.3), { palette: { main: 0xa67bf0, accent: 0xffa27a, night: 0x160d33 } }),
      beat(72, L.clouds, [0, 0.62, 1, 1.4], [L.manta, null, L.rain], 1, mix(1, 0.6, 0.8, 0.5, 0.2), { palette: { main: 0x8f68c8, accent: 0xe8876a, night: 0x120a26 } }),
    ],
    loop: { beat: 2, floors: 62 },
    climax: { floor: 8, again: 0 },
  },
  {
    id: 'storm', song: 'storm', steady: true,
    palette: { main: 0xffc02e, accent: 0xff6a3d, night: 0x1a1030 },
    beats: [
      beat(0, L.storm, [0.05, 0.45, 0.9, 0.2], [L.rods, null, L.rain], 0.2, mix(0.9, 0.5, 0.8, 0.2, 0), { bolts: 5 }),
      beat(14, L.storm, [0.1, 0.6, 0.6, 0.4], [L.galleon, null, L.rain], 0.3, mix(0.9, 0.6, 0.8, 0.4, 0), { bolts: 4.5 }),
      beat(28, L.storm, [0.16, 0.75, 0.4, 0.6], [L.rocks, L.rods, L.rain], 0.5, mix(0.9, 0.65, 0.8, 0.5, 0), { bolts: 4, palette: { accent: 0xff5a5a } }),
      beat(42, L.storm, [0.2, 0.85, 0.3, 0.9], [L.serpent, L.rocks, null], 0.7, mix(1, 0.7, 0.85, 0.5, 0.2), { bolts: 3.4 }),
      beat(56, L.storm, [0.26, 1, 0.1, 1.2], [L.galleon, L.serpent, L.rain], 0.8, mix(1, 0.75, 0.9, 0.6, 0.4), { bolts: 2.6, palette: { main: 0xffd04a, accent: 0xff7a3d } }),
      beat(71, L.storm, [0.34, 1.1, 0, 0.9], [L.rocks, L.galleon, L.rods], 0.9, mix(1, 0.75, 0.9, 0.6, 0.4), { bolts: 3, palette: { main: 0xffb03a, accent: 0xff5a7a, night: 0x200f38 } }),
      beat(86, L.storm, [0.5, 1.2, -0.2, 0.4], [L.serpent, L.rocks, null], 1, mix(1, 0.6, 0.8, 0.6, 0.3), { bolts: 5, palette: { main: 0xffd98a, accent: 0xc06ac8, night: 0x14122e } }),
    ],
    loop: { beat: 2, floors: 72 },
    climax: { floor: 57, again: 0 },
  },
  {
    id: 'aurora', song: 'aurora',
    palette: { main: 0x5dff7e, accent: 0xff6bd6, night: 0x0a1a2e },
    beats: long(L.aurora, 15, 10,
      [[L.peaks, null, null], [L.peaks, L.meteors, null], [L.ice, L.whale, null], [L.whale, L.ice, L.meteors], [L.stag, L.meteors, null], [L.ice, L.stag, L.meteors]],
      (k, i) => [i < 3 ? 0.12 + i * 0.16 : from(0.72, 1, k), from(0.3, 1, k), from(0.05, 0.75, k), i < 5 ? 0 : from(0.1, 1.05, (k - 0.5) * 2)],
      (k) => mix(1, from(0.3, 0.75, k), from(0.5, 0.85, k), from(0.45, 0.8, k), from(0, 0.55, k)),
      [{}, { main: 0x74ff9a, accent: 0xff7ac0 }, { main: 0xa6ff6e, accent: 0xff62e0, night: 0x101538 }, { main: 0xff8ad8, accent: 0x7dff8e, night: 0x170f38 }]),
    loop: { beat: 2, floors: 120 },
    climax: { floor: 45, again: 60 },
  },
  {
    id: 'orbit', song: 'orbit',
    palette: { main: 0xff8a3c, accent: 0xffd98a, night: 0x14102e },
    beats: long(L.orbit, 15, 13,
      [[L.smallMoon, L.satellites, null], [L.station, null, L.satellites], [L.wings, L.smallMoon, null], [L.shuttle, L.smallMoon, L.satellites], [L.station, L.wings, null], [L.smallMoon, L.shuttle, L.wings]],
      (k, i) => [i < 4 ? -0.2 : i === 4 ? 0.03 : from(0.05, 0.62, k), from(0.55, -0.05, k), from(1.2, 0.8, k), from(-0.3, 0.7, k)],
      (k) => mix(1, from(0.35, 0.8, k), from(0.6, 0.9, k), from(0.5, 0.85, k), from(0.1, 0.6, k)),
      [{ main: 0xd06a5a, accent: 0xc79ad8 }, {}, { main: 0xff9a4a, accent: 0xffe0a0 }, { main: 0xff7a6a, accent: 0xffc890, night: 0x1c0f34 }]),
    loop: { beat: 4, floors: 135 },
    climax: { floor: 60, again: 0 },
  },
  {
    id: 'nebula', song: 'nebula',
    palette: { main: 0xff5fd8, accent: 0xffb05e, night: 0x160a30 },
    beats: long(L.nebula, 15, 17,
      [[L.ringed, null, null], [L.rocks2, L.ringed, null], [L.jelly, L.rocks2, null], [L.ringedLow, L.jelly, null], [L.comet, L.ringedLow, L.rocks2], [L.jelly, L.ringed, null], [L.rocks2, L.comet, null]],
      (k) => [from(0.35, 1, k), from(0.25, 1, Math.min(1, k * 1.5)), Math.max(0, Math.sin((k - 0.15) * 4.2)) * 0.95, 0.5 + 0.5 * Math.sin(k * 9)],
      (k) => mix(1, from(0.4, 0.85, k), from(0.6, 0.95, k), from(0.5, 0.9, k), from(0.2, 0.75, k)),
      [{}, { main: 0xff6ab0, accent: 0xffc070 }, { main: 0xd86aff, accent: 0xff8a6a }, { main: 0xff7a8a, accent: 0xffd27a, night: 0x220a2e }, { main: 0xe05aff, accent: 0xff9ad0, night: 0x1a0838 }]),
    loop: { beat: 3, floors: 210 },
    climax: { floor: 60, again: 105 },
  },
  {
    id: 'beyond', song: 'beyond',
    palette: { main: 0xffe28a, accent: 0xff7af2, night: 0x120622 },
    beats: long(L.beyond, 14, 7,
      [[L.inverted, null, null], [L.dial, L.inverted, null], [L.stairs, L.dial, null], [L.cube, L.stairs, null], [L.inverted, L.cube, L.stairs], [L.dialLow, L.inverted, L.cube], [L.stairs, L.dialLow, null]],
      () => [6, 0.26, 0.5, 0.8], () => mix(1, 0.85, 0.95, 0.9, 0.8), [{}]),
    loop: { beat: 0, floors: 98 },
    climax: { floor: 50, again: 100 },
    endless,
  },
  {
    id: 'glitch', song: 'glitch',
    palette: { main: 0xc6ff3d, accent: 0xff3df0, night: 0x100a24 },
    // Things of the zones below come back, cut into rows.
    beats: long(L.glitch, 14, 7,
      [[L.tornBlocks, L.tornMoon, null], [L.tornGalleon, L.tornBlocks, null], [L.tornDial, L.tornWhale, null], [L.tornStation, L.tornDial, null], [L.tornBlocks, L.tornRinged, null], [L.tornWhale, L.tornRinged, null], [L.tornMoon, L.tornGalleon, L.tornBlocks]],
      (k, i) => [from(0.35, 1, k), 0.55 + 0.45 * Math.abs(Math.sin(i * 1.9)), from(0.4, 1, k), i % 2 ? 1 : 0.5],
      (_k, i) => GLITCH_MIX[i]!, [{}, { main: 0xe8ff6a, accent: 0xff5fc0 }, { main: 0xffb03d, accent: 0xff3df0, night: 0x180a26 }, { main: 0xc6ff3d, accent: 0xff6a5a, night: 0x140a2c }]),
    loop: { beat: 0, floors: 98 },
    climax: { floor: 50, again: 100 },
  },
  {
    id: 'infinity', song: 'infinity',
    palette: { main: 0xffd25e, accent: 0xc9a2ff, night: 0x100a26 },
    beats: long(L.infinity, 14, 7,
      [[L.rose, null, null], [L.shards, L.rose, null], [L.jewel, L.shards, null], [L.sign, L.jewel, null], [L.shards, L.sign, null], [L.roseLow, L.jewel, null], [L.jewel, L.shards, null]],
      () => [6, 1, 1, 0.8], (_k, i) => INFINITY_MIX[i]!, [{}]),
    loop: { beat: 0, floors: 98 },
    climax: { floor: 50, again: 100 },
    endless: prism,
  },
];
