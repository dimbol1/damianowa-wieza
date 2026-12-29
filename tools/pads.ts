/** Sketches of the buttons over real pictures of the game: `npx vite`, then /tools/pads.html. Three proposals, at rest and pressed, for both ways of steering. */
import '../src/style.css';
import { drawPad } from '../src/view/art/gameArt';
import { TAU, type Ctx } from '../src/view/art/paint';

type Way = -1 | 0 | 1;
/** 'move': the slider of A with the thumb pushed `way`. The others: buttons. `on`: pressed. All around 0,0 with the radius 1. */
type Part = 'move' | 'left' | 'right' | 'jump';
type Draw = (c: Ctx, part: Part, on: boolean, way: Way) => void;

const INK = '#fbf6ff';
const circle = (c: Ctx, r: number): void => { c.beginPath(); c.arc(0, 0, r, 0, TAU); };
const turnOf = (part: Part): number => (part === 'left' ? Math.PI : part === 'jump' ? -Math.PI / 2 : 0);
/** An arrow head to the right with round ends. */
function chevron(c: Ctx, x: number, size: number, width: number, color: string, glow: string, blur: number): void {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = color; c.lineWidth = width; c.shadowColor = glow; c.shadowBlur = blur;
  c.beginPath(); c.moveTo(x - size * 0.5, -size); c.lineTo(x + size * 0.5, 0); c.lineTo(x - size * 0.5, size); c.stroke();
  c.restore();
}
function rim(c: Ctx, path: () => void, style: string | CanvasGradient, width: number, glow: string, blur: number): void {
  c.save();
  c.strokeStyle = style; c.lineWidth = width; c.shadowColor = glow; c.shadowBlur = blur;
  path(); c.stroke();
  c.restore();
}
function halo(c: Ctx, r: number, color: string, strength: number): void {
  const g = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
  g.addColorStop(0, `rgba(${color},${strength})`); g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g; circle(c, r); c.fill();
}
let PX = 1;
const blur = (v: number): number => v * PX;

/** 1. A lens of dark glass: a thin rim from violet to pink, light on its upper edge. */
const lens: Draw = (c, part, on, way) => {
  const jump = part === 'jump', a = jump ? '#d4ff5a' : '#b796ff', b = jump ? '#7bd64a' : '#ff6fd0', light = jump ? '190,255,90' : '214,120,255';
  if (on && part !== 'move') halo(c, 1.3, light, 0.2);
  c.save();
  if (on && part !== 'move') c.scale(0.93, 0.93);
  const body = c.createRadialGradient(0, 0.5, 0.1, 0, 0, 0.94);
  body.addColorStop(0, on ? `rgba(${light},.34)` : 'rgba(70,44,130,.03)'); body.addColorStop(1, on ? 'rgba(30,16,66,.2)' : 'rgba(10,6,30,.1)');
  c.fillStyle = body; circle(c, 0.94); c.fill();
  const edge = c.createLinearGradient(-0.6, -0.9, 0.6, 0.9);
  edge.addColorStop(0, a); edge.addColorStop(1, b);
  c.globalAlpha = on ? 1 : 0.72;
  rim(c, () => circle(c, 0.94), edge, 0.045, b, blur(on ? 0.2 : 0.06));
  c.globalAlpha = on ? 0.75 : 0.4;
  c.strokeStyle = '#ffffff'; c.lineWidth = 0.035; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 0.82, Math.PI * 1.2, Math.PI * 1.62); c.stroke();
  c.globalAlpha = 1;
  if (part === 'move') {
    for (const side of [-1, 1] as const) { c.save(); c.scale(side, 1); c.globalAlpha = way === side ? 1 : on ? 0.25 : 0.55; chevron(c, 0.66, 0.15, 0.075, INK, way === side ? b : 'transparent', blur(0.3)); c.restore(); }
    c.translate(way * 0.4, 0);
    if (on) halo(c, 0.6, light, 0.4);
    const ball = c.createRadialGradient(-0.12, -0.16, 0.02, 0, 0, 0.42);
    ball.addColorStop(0, on ? '#ffffff' : 'rgba(255,255,255,.75)'); ball.addColorStop(0.35, on ? '#eccbff' : 'rgba(205,176,255,.34)'); ball.addColorStop(1, on ? '#a45cf0' : 'rgba(120,76,210,.2)');
    c.fillStyle = ball; circle(c, 0.4); c.fill();
    c.globalAlpha = on ? 1 : 0.6; rim(c, () => circle(c, 0.4), '#f3e6ff', 0.03, b, blur(0.15));
  } else { c.rotate(turnOf(part)); c.globalAlpha = on ? 1 : 0.8; chevron(c, 0.04, 0.33, 0.14, INK, on ? a : b, blur(on ? 0.3 : 0.08)); }
  c.restore();
};

/** 2. Only light: a ring of two arcs like the current around PLAY, nothing in the middle but the sign. */
const ring: Draw = (c, part, on, way) => {
  const jump = part === 'jump', a = jump ? '#c8ff2e' : '#ff7ae0', b = jump ? '#ffe27a' : '#a98bff', light = jump ? '200,255,46' : '255,110,220';
  if (on && part !== 'move') halo(c, 1.25, light, 0.3);
  c.save();
  if (on && part !== 'move') c.scale(0.92, 0.92);
  c.fillStyle = on ? 'rgba(12,7,32,.1)' : 'rgba(12,7,32,.04)'; circle(c, 0.9); c.fill();
  c.lineCap = 'round';
  const gap = 0.34, tilt = part === 'move' ? 0 : turnOf(part) + Math.PI / 2;
  for (const [from, color, side] of [[-Math.PI / 2, a, 1], [Math.PI / 2, b, -1]] as const) {
    // The arcs of the slider stand left and right: the one the thumb pushes to lights up.
    const lit = part === 'move' ? way === side : on;
    c.save(); c.rotate(tilt); c.globalAlpha = lit ? 1 : 0.62;
    rim(c, () => { c.beginPath(); c.arc(0, 0, 0.92, from + gap, from + Math.PI - gap); }, color, lit ? 0.1 : 0.06, color, blur(lit ? 0.22 : 0.08));
    c.restore();
  }
  if (part === 'move') {
    for (const side of [-1, 1] as const) { c.save(); c.scale(side, 1); c.globalAlpha = way === side ? 1 : on ? 0.2 : 0.6; for (const x of way === side ? [0.52, 0.72] : [0.64]) chevron(c, x, 0.13, 0.065, INK, a, way === side ? blur(0.3) : 0); c.restore(); }
    c.translate(way * 0.38, 0);
    if (on) halo(c, 0.6, light, 0.5);
    c.globalAlpha = on ? 1 : 0.75;
    c.fillStyle = on ? 'rgba(255,240,252,.95)' : 'rgba(255,240,252,.16)'; circle(c, 0.3); c.fill();
    rim(c, () => circle(c, 0.3), INK, 0.055, a, blur(0.12));
  } else { c.rotate(turnOf(part)); c.globalAlpha = on ? 1 : 0.85; chevron(c, -0.16, 0.3, 0.1, INK, a, blur(on ? 0.25 : 0.08)); c.globalAlpha *= 0.6; chevron(c, 0.18, 0.3, 0.1, INK, a, blur(on ? 0.25 : 0.08)); }
  c.restore();
};

/** 3. A key from the start screen: dark glass, a bright rim, a lip below that sinks. */
const key: Draw = (c, part, on, way) => {
  const jump = part === 'jump', tone = jump ? '#b6ff00' : '#ff4fc0', under = jump ? '#5f8500' : '#8a005c', light = jump ? '182,255,0' : '255,60,180', s = 0.86;
  const plate = (y: number): void => { c.beginPath(); c.roundRect(-s, -s + y, 2 * s, 2 * s, 0.5); };
  if (on && part !== 'move') halo(c, 1.35, light, 0.12);
  const down = on && part !== 'move' ? 0.1 : 0;
  c.save();
  c.globalAlpha = on ? 0.95 : 0.35;
  c.save(); c.beginPath(); c.rect(-2, -2, 4, 4); c.roundRect(-s, -s - 0.02 + down, 2 * s, 2 * s, 0.5); c.clip('evenodd'); c.fillStyle = under; plate(0.12); c.fill(); c.restore();
  c.globalAlpha = 1;
  c.translate(0, -0.02 + down);
  const glass = c.createLinearGradient(0, -s, 0, s);
  glass.addColorStop(0, on ? `rgba(${light},.24)` : 'rgba(40,58,130,.03)'); glass.addColorStop(1, on ? 'rgba(16,26,71,.14)' : 'rgba(10,14,44,.05)');
  c.fillStyle = glass; plate(0); c.fill();
  c.save(); plate(0); c.clip(); c.fillStyle = `rgba(255,255,255,${on ? 0.12 : 0.025})`; c.fillRect(-s, -s, 2 * s, 0.72); c.restore();
  c.globalAlpha = on ? 1 : 0.75;
  rim(c, () => plate(0), tone, 0.045, tone, blur(on ? 0.16 : 0.03));
  c.globalAlpha = 1;
  if (part === 'move') {
    for (const side of [-1, 1] as const) { c.save(); c.scale(side, 1); c.globalAlpha = way === side ? 1 : on ? 0.25 : 0.6; chevron(c, 0.62, 0.15, 0.08, way === side ? '#ffd0ee' : INK, tone, way === side ? blur(0.35) : 0); c.restore(); }
    c.translate(way * 0.36, 0);
    if (on) halo(c, 0.6, light, 0.35);
    c.beginPath(); c.roundRect(-0.3, -0.42, 0.6, 0.84, 0.2);
    const cap = c.createLinearGradient(0, -0.42, 0, 0.42);
    cap.addColorStop(0, on ? '#ffffff' : 'rgba(255,255,255,.32)'); cap.addColorStop(1, on ? '#ff8ad8' : 'rgba(255,120,205,.18)');
    c.fillStyle = cap; c.fill(); c.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,.6)'; c.lineWidth = 0.03; c.stroke();
    c.strokeStyle = on ? 'rgba(138,0,92,.7)' : 'rgba(255,255,255,.45)'; c.lineWidth = 0.05; c.lineCap = 'round';
    for (const x of [-0.12, 0, 0.12]) { c.beginPath(); c.moveTo(x, -0.18); c.lineTo(x, 0.18); c.stroke(); }
  } else {
    c.rotate(turnOf(part));
    c.globalAlpha = on ? 1 : 0.82; c.fillStyle = c.strokeStyle = INK; c.shadowColor = tone; c.shadowBlur = blur(on ? 0.25 : 0.05); c.lineWidth = 0.12; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0.28, 0); c.lineTo(-0.16, -0.26); c.lineTo(-0.16, 0.26); c.closePath(); c.fill(); c.stroke();
  }
  c.restore();
};

/** As it is today, for the measure below. */
const today: Draw = (c, part, on) => {
  c.globalAlpha = on ? 0.85 : 0.3; c.save(); c.translate(-1, -1); c.scale(2 / 252, 2 / 252);
  drawPad(c, 252, part === 'move' ? 'ring' : part); c.restore();
  if (part === 'move') { c.save(); c.translate(-1, -1); c.scale(2 / 252, 2 / 252); drawPad(c, 252, 'knob'); c.restore(); }
};

const W = 1206, STRIP = 450, UNIT = 3, R = 42 * UNIT;
const load = (name: string): Promise<HTMLImageElement> => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = `./szkice-8e/tlo-${name}.jpg`; });
function at(c: Ctx, draw: Draw, x: number, y: number, r: number, part: Part, on: boolean, way: Way = 0): void {
  c.save(); c.translate(x, y); c.scale(r, r); PX = r * c.getTransform().a / r; draw(c, part, on, way); c.restore();
}
/** The lower edge of the screen with the buttons where they are today. */
function strip(c: Ctx, back: HTMLImageElement, x: number, y: number, k: number, draw: Draw, slide: boolean, on: boolean): void {
  c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.rect(0, 0, W, STRIP); c.clip();
  c.drawImage(back, 0, 0);
  const line = STRIP - R * 1.9, px = (share: number): number => W * share;
  if (slide) at(c, draw, px(0.25), line, R, 'move', on, on ? 1 : 0);
  else { at(c, draw, px(0.13), line, R, 'left', on, 0); at(c, draw, px(0.37), line, R, 'right', false, 0); }
  at(c, draw, px(0.82), line, R, 'jump', on, 0);
  c.restore();
}
const text = (c: Ctx, t: string, x: number, y: number, size: number, color: string, font = '"Barlow SC"', align: CanvasTextAlign = 'left'): void => { c.font = `${font.includes('Tilt') ? 400 : 600} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y); };

async function sheet(): Promise<void> {
  await Promise.all([document.fonts.load('400 40px "Tilt Neon"', 'ąę'), document.fonts.load('600 20px "Barlow SC"', 'ąęół')]);
  const light = await load('jasna'), dark = await load('ciemna'), HEAD = 100, BIG = 330, k = 0.49, H = STRIP * k + 12, BLOCK = HEAD + BIG + 4 * H + 40;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: 70 + 3 * BLOCK }), c = canvas.getContext('2d')!;
  document.body.append(canvas);
  c.fillStyle = '#0b0a1f'; c.fillRect(0, 0, W, canvas.height);
  text(c, 'Spoczynek', W * 0.25, 38, 32, '#a9c8ff', undefined, 'center'); text(c, 'Wciśnięte', W * 0.75, 38, 32, '#c9f29b', undefined, 'center');
  ([['1. Soczewka', lens], ['2. Obręcz', ring], ['3. Klawisz', key]] as const).forEach(([name, draw], i) => {
    let y = 70 + i * BLOCK;
    text(c, name, 24, y + HEAD / 2, 58, '#ffc46b', '"Tilt Neon"');
    y += HEAD;
    c.fillStyle = '#17103a'; c.fillRect(0, y, W, BIG - 12);
    const r = 92, my = y + BIG / 2 - 6;
    [['move', 0], ['left', 0], ['jump', 0]].forEach(([p], n) => { at(c, draw, W * (0.09 + n * 0.165), my, r, p as Part, false); at(c, draw, W * (0.59 + n * 0.165), my, r, p as Part, true, 1); });
    y += BIG;
    for (const [back, slide, label] of [[light, true, 'A'], [light, false, 'B'], [dark, true, 'A'], [dark, false, 'B']] as const) {
      strip(c, back, 0, y, k, draw, slide, false); strip(c, back, W - W * k, y, k, draw, slide, true);
      for (const x of [14, W - W * k + 14]) { c.fillStyle = 'rgba(11,10,31,.75)'; c.fillRect(x - 6, y + 8, 36, 40); text(c, label, x + 12, y + 29, 30, '#ffffff', undefined, 'center'); }
      y += H;
    }
  });
  // How much of what is behind each one hides: the mean opacity over the square of today's button.
  const cover: Record<string, number[]> = {};
  for (const [name, draw] of [['today', today], ['1', lens], ['2', ring], ['3', key]] as const) cover[name] = (['move', 'left', 'jump'] as const).flatMap((p) => [false, true].map((on) => {
    const q = Object.assign(document.createElement('canvas'), { width: 252, height: 252 }), d = q.getContext('2d')!;
    at(d, draw, 126, 126, 126, p, on, on ? 1 : 0);
    const a = d.getImageData(0, 0, 252, 252).data; let sum = 0;
    for (let n = 3; n < a.length; n += 4) sum += a[n]!;
    return Math.round((sum / 255 / 252 / 252) * 1000) / 10;
  }));
  Object.assign(window, { done: cover });
}
void sheet();
