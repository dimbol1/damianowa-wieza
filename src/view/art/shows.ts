import { isOutfit, type Look, type Skin } from '../../meta/looks';
import { artOf, HERO_ART } from './heroes';
import type { Drawing } from './atlas';
import { gradient, TAU, type Ctx } from './paint';

/** Pictures of light a show is made of. Those with `show` in the name are baked only for the skin that is worn. */
export type ShowFrame = 'glow' | 'spark' | 'star' | 'show-flame' | 'show-wing' | 'show-emblem' | 'show-planet'
  | 'show-rays' | 'show-ring' | 'show-beam' | 'show-galaxy' | 'art-halo'
  | 'art-wing' | 'art-orbit' | 'art-mote' | 'art-leaf' | 'art-gear' | 'art-cog' | 'art-key' | 'art-pendulum' | 'art-dial' | 'art-hand' | 'art-hour' | 'art-link' | 'art-tip';
/** Painted things of the characters keep their own colours. Everything else is light: white, tinted, added to what lies behind. */
export const isPainted = (frame: ShowFrame): boolean => frame.startsWith('art-');

/**
 * The light around a skin. Everything belongs to the climber and stays near him, so the edges to land on keep their contrast.
 * Lengths in tower units, times in steps. Cold blue is for the gates of zones only.
 */
export interface ShowFx {
  frame: ShowFrame;
  /** Place on the body from its middle, y down. */
  x: number; y: number; width: number; height: number;
  /** `turn`: goes round behind him, `sway`: a beam that swings on its lower end, `twinkle`: flashes now and then, `pulse`: breathes, `flare`: a flame that stands on its place. */
  move: 'turn' | 'sway' | 'twinkle' | 'pulse' | 'flare';
  /** One colour goes softly into the next. */
  colours: readonly number[];
  speed: number; alpha: number; phase?: number; front?: boolean;
}
export interface ShowLook {
  /** Neon line around the whole body. */
  rim: string;
  /** The line is a sharp edge and not a glow. */
  crisp?: boolean;
  aura: number;
  /** Strength of the aura. */
  shine: number;
  /** A chain behind the hip. `lift`: pulls it up, `wave`: how much it swings by itself. */
  tail?: { frame: ShowFrame; /** The last piece. */ tip?: ShowFrame; colours: readonly number[]; pieces: number; step: number; from: number; to: number; lift: number; wave: number };
  /** Flames that stand on the head. */
  crown?: { colours: readonly number[]; count: number; size: number };
  /** `beat`: how far painted ones swing, radians. */
  wings?: { frame?: ShowFrame; beat?: number; colours: readonly [number, number]; size: number };
  /** Painted things fixed to the body, their places from its middle, y down. `face`: stays upright, `count`: a hand that shows how near the strike of the clock is,
   *  `hour`: a lamp on the rim that lights up with its jump, `x`: which one, 1 to 12, `y`: how far from the middle. */
  things?: readonly { frame: ShowFrame; x: number; y: number; width: number; height: number; move: 'spin' | 'swing' | 'key' | 'face' | 'count' | 'hour'; speed: number; alpha: number }[];
  /** Fire from the mouth at every jump. */
  breath?: { x: number; y: number; colours: readonly number[]; count: number };
  /** Lights that go around the body, half of the time in front of it. `y`: height above the feet. */
  orbit?: { frame: ShowFrame; colours: readonly number[]; count: number; rx: number; ry: number; y: number; size: number; speed: number; /** Stones turn on their way, birds beat their wings. */ spin?: number };
  /** Two flames under the pack: small on the ground, long on the way up. */
  jets?: readonly [number, number];
  /** Copies of the body that stay behind for a moment. */
  echo?: readonly number[];
  /** The dearest skins: more light, and it moves. */
  fx?: readonly ShowFx[];
  /** The line around the body changes its colour. It is drawn white then. */
  rimCycle?: { colours: readonly number[]; speed: number };
  /** Light that runs over painted wings. */
  foil?: { colours: readonly number[]; speed: number };
  /** Now and then lights shoot up from a place on the body. `every`, `long`: steps. */
  fountain?: { frame: ShowFrame; x: number; y: number; every: number; long: number; speed: number; wide: number; life: number; size: number; colours: readonly number[] };
  /** Circles of light that spread at every jump and landing. */
  ring?: readonly number[];
  /** Small lights left on the way. `rise`: speed up, `every`: steps between two of them. */
  motes: { frame: ShowFrame; colours: readonly number[]; every: number; rise: number; life: number; size: number };
  /** What a landing and a jump throw out. `emblem`: colour of the sign that stays there for a moment. */
  burst: { frame: ShowFrame; colours: readonly number[]; count: number; speed: number; emblem: number };
}

export const SHOWS: Readonly<Record<Skin, ShowLook | null>> = {
  // The climber everybody has: only his scarf, as always.
  night: null,
  fox: {
    rim: '#ff8a2a', aura: 0xff7a20, shine: 0.42,
    tail: { frame: 'show-flame', colours: [0xffd97a, 0xffb03d, 0xff9a30, 0xff7a24, 0xff5a1f], pieces: 11, step: 0.15, from: 0.85, to: 1.35, lift: 0.0095, wave: 0.006 },
    motes: { frame: 'show-flame', colours: [0xffc23d, 0xff8a2a, 0xff5a1f], every: 4, rise: 2.4, life: 36, size: 0.42 },
    burst: { frame: 'show-flame', colours: [0xffe27a, 0xff8a2a, 0xff5a1f], count: 7, speed: 5, emblem: 0xff8a2a },
  },
  bones: {
    rim: '#c46bff', aura: 0xb040ff, shine: 0.46,
    crown: { colours: [0xff4fa8, 0xc46bff, 0xff4fa8, 0xc46bff, 0xff8ad0], count: 5, size: 1.3 },
    orbit: { frame: 'show-flame', colours: [0xff4fa8, 0xc46bff, 0xff8ad0], count: 3, rx: 1.05, ry: 0.28, y: 0.75, size: 0.72, speed: 0.055 },
    motes: { frame: 'show-emblem', colours: [0xc46bff, 0xff4fa8], every: 17, rise: 1.5, life: 52, size: 0.62 },
    burst: { frame: 'show-flame', colours: [0xff4fa8, 0xc46bff], count: 6, speed: 4, emblem: 0xff6ab8 },
  },
  cat: {
    rim: '#ff5fc0', aura: 0xff4fb0, shine: 0.36,
    tail: { frame: 'spark', colours: [0xff5fc0, 0xff5fc0, 0xff7acb, 0xffb0a0, 0xd8ff7a, 0xa4ff4a, 0xa4ff4a], pieces: 16, step: 0.105, from: 0.36, to: 0.42, lift: 0.0075, wave: 0.004 },
    echo: [0xff5fc0, 0xa4ff4a, 0xb060ff],
    motes: { frame: 'star', colours: [0xff9fd4, 0xa4ff4a], every: 7, rise: 0.4, life: 40, size: 0.5 },
    burst: { frame: 'star', colours: [0xff5fc0, 0xa4ff4a, 0xffffff], count: 6, speed: 5, emblem: 0xff7acb },
  },
  astro: {
    rim: '#ffb13d', aura: 0xff9d2e, shine: 0.36,
    jets: [0xfff0c4, 0xff7a20],
    orbit: { frame: 'show-planet', colours: [0xffb13d, 0xff6a8a, 0xd090ff], count: 3, rx: 1.25, ry: 0.34, y: 0.85, size: 1, speed: 0.04 },
    motes: { frame: 'star', colours: [0xffd27a, 0xff8a3d, 0xffffff], every: 3, rise: -2.4, life: 34, size: 0.5 },
    burst: { frame: 'star', colours: [0xffd27a, 0xffffff], count: 6, speed: 5, emblem: 0xffb13d },
  },
  gold: {
    rim: '#ffd35a', aura: 0xffc23d, shine: 0.55,
    wings: { colours: [0xffe9a0, 0xff9a3d], size: 2 },
    orbit: { frame: 'star', colours: [0xffffff, 0xffe27a, 0xffb13d], count: 6, rx: 0.62, ry: 0.17, y: 1.72, size: 0.5, speed: 0.06 },
    motes: { frame: 'star', colours: [0xffffff, 0xffe27a, 0xff9a5a], every: 3, rise: -0.9, life: 46, size: 0.46 },
    burst: { frame: 'star', colours: [0xffffff, 0xffe27a, 0xffb13d], count: 9, speed: 6, emblem: 0xffd35a },
  },
  paper: HERO_ART.paper.show, golem: HERO_ART.golem.show, owl: HERO_ART.owl.show, dragon: HERO_ART.dragon.show,
};

/** The light of any look, also of a skin of a character. */
export const showOf = (look: Look): ShowLook | null => (isOutfit(look) ? artOf(look)!.show : SHOWS[look]);

/** Size of a wing against its `size`, and its root in the picture: it points up and to the back of a climber who looks right. */
export const WING = { width: 1, height: 0.9, rootX: 0.93, rootY: 0.8 } as const;

function flame(c: Ctx, s: number): void {
  // A drop with its point up, hot in the lower half.
  for (const [wide, tall, a] of [[0.34, 0.92, 0.22], [0.26, 0.76, 0.4], [0.17, 0.56, 0.75], [0.09, 0.34, 1]] as const) {
    c.fillStyle = `rgba(255,255,255,${a})`;
    c.shadowColor = '#ffffff';
    c.shadowBlur = s * 0.05;
    const bottom = s * 0.93 - (0.92 - tall) * s * 0.18;
    c.beginPath();
    c.moveTo(s * 0.5, bottom - tall * s * 0.94);
    c.bezierCurveTo(s * (0.5 + wide * 0.35), bottom - tall * s * 0.6, s * (0.5 + wide * 1.15), bottom - tall * s * 0.42, s * 0.5, bottom);
    c.bezierCurveTo(s * (0.5 - wide * 1.15), bottom - tall * s * 0.42, s * (0.5 - wide * 0.35), bottom - tall * s * 0.6, s * 0.5, bottom - tall * s * 0.94);
    c.fill();
  }
}

/** A fan of feathers made of light. */
function wing(c: Ctx, w: number, h: number): void {
  const x = WING.rootX * w, y = WING.rootY * h;
  c.lineCap = 'round';
  const feathers = 8;
  for (const [thick, a, blur] of [[0.1, 0.16, 0.05], [0.045, 0.85, 0.02]] as const)
    for (let i = 0; i < feathers; i++) {
      const k = i / (feathers - 1), turn = Math.PI * (1.33 - 0.42 * k), long = w * (0.93 - 0.52 * k * k);
      const tx = x + Math.cos(turn) * long, ty = Math.max(h * 0.04, y + Math.sin(turn) * long * 0.92), mx = x + Math.cos(turn + 0.24) * long * 0.6, my = Math.max(h * 0.02, y + Math.sin(turn + 0.24) * long * 0.72);
      c.strokeStyle = gradient(c, x, y, tx, ty, [[0, `rgba(255,255,255,${a * 0.18})`], [0.4, `rgba(255,255,255,${a * 0.8})`], [0.65, `rgba(255,255,255,${a * 0.7})`], [1, 'rgba(255,255,255,0)']]);
      c.shadowColor = '#ffffff';
      c.shadowBlur = blur * w;
      c.lineWidth = thick * w * (1 - 0.35 * k);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
    }
}

function planet(c: Ctx, s: number): void {
  const m = s / 2, r = s * 0.2, ring = (from: number, to: number): void => { c.beginPath(); c.ellipse(m, m, s * 0.42, s * 0.12, -0.35, from, to); c.stroke(); };
  c.shadowColor = '#ffffff';
  c.shadowBlur = s * 0.07;
  c.fillStyle = gradient(c, m - r, m - r, m + r, m + r, [[0, '#ffffff'], [1, 'rgba(255,255,255,.35)']]);
  c.beginPath(); c.arc(m, m, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.95)';
  c.lineWidth = s * 0.045;
  ring(-0.25, Math.PI + 0.25);
}

/** The sign of a skin, left where he lands. */
function emblem(c: Ctx, s: number, skin: Look): void {
  c.translate(s / 2, s / 2);
  c.scale(s, s);
  c.fillStyle = c.strokeStyle = c.shadowColor = '#ffffff';
  c.shadowBlur = s * 0.05;
  const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): void => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fill(); };
  if (skin === 'cat') {
    oval(0, 0.13, 0.17, 0.14);
    for (const [x, y, turn] of [[-0.24, -0.02, -0.4], [-0.09, -0.17, -0.12], [0.09, -0.17, 0.12], [0.24, -0.02, 0.4]] as const) oval(x, y, 0.066, 0.09, turn);
  } else if (skin === 'bones') {
    oval(0, -0.06, 0.25, 0.23);
    c.fillRect(-0.13, 0.08, 0.26, 0.2);
    c.shadowBlur = 0;
    c.globalCompositeOperation = 'destination-out';
    oval(-0.1, -0.03, 0.07, 0.08); oval(0.1, -0.03, 0.07, 0.08); oval(0, 0.09, 0.025, 0.04);
    for (const x of [-0.065, 0, 0.065]) c.fillRect(x - 0.01, 0.18, 0.02, 0.12);
  } else if (skin === 'fox') {
    // Two ears and a pointed nose.
    c.beginPath();
    for (const [x, y] of [[-0.3, -0.32], [-0.1, -0.14], [0.1, -0.14], [0.3, -0.32], [0.28, 0.04], [0, 0.34], [-0.28, 0.04]] as const) c.lineTo(x, y);
    c.closePath(); c.fill();
    c.shadowBlur = 0;
    c.globalCompositeOperation = 'destination-out';
    oval(-0.13, 0.02, 0.05, 0.028, 0.5); oval(0.13, 0.02, 0.05, 0.028, -0.5);
  } else if (skin === 'astro') {
    c.lineWidth = 0.045;
    for (const turn of [0, Math.PI / 3, -Math.PI / 3]) { c.beginPath(); c.ellipse(0, 0, 0.36, 0.13, turn, 0, TAU); c.stroke(); }
    oval(0, 0, 0.08);
  } else {
    c.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.1 : i % 4 ? 0.22 : 0.4, a = (i / 16) * TAU - Math.PI / 2; c.lineTo(r * Math.cos(a), r * Math.sin(a)); }
    c.fill();
  }
}

/** Lights that only this skin needs, for the atlas of lights. */
export function showDrawings(u: number, skin: Look): Drawing[] {
  const look = showOf(skin);
  if (!look) return [];
  const list: Drawing[] = [], square = (name: ShowFrame, size: number, draw: (c: Ctx, s: number) => void): void => { list.push({ name, width: size * u, height: size * u, draw: (c) => draw(c, size * u) }); };
  const art = artOf(skin);
  if (art) {
    for (const { name, width, height, draw } of art.pieces) list.push({ name, width: width * u, height: height * u, draw: (c) => { c.translate((width / 2) * u, (height / 2) * u); c.scale(u, u); draw(c); } });
    if (look.motes.frame === 'show-flame') square('show-flame', 0.9, flame);
    return list;
  }
  square('show-flame', 0.9, flame);
  square('show-emblem', 1.3, (c, s) => emblem(c, s, skin));
  if (look.orbit?.frame === 'show-planet') square('show-planet', 0.8, planet);
  if (look.wings) { const w = look.wings.size * WING.width * u, h = look.wings.size * WING.height * u; list.push({ name: 'show-wing', width: w, height: h, draw: (c) => wing(c, w, h) }); }
  return list;
}
