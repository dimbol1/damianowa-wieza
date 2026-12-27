/** Sheets with the skins of the characters, drawn by the same code as the game: `npx vite`, then /tools/skins.html. A sheet is as wide as a phone, so the lower rows show the size in the game. */
import type { HeroId } from '../src/core/powers';
import { FALL, RISE, STAND, type Pose } from '../src/view/hero/poses';
import { ShowModel, type Body } from '../src/view/hero/showModel';
import { heroDrawings } from '../src/view/art/heroArt';
import { drawDressed, drawHero, RUN_POSE } from '../src/view/art/heroPicture';
import { HERO_ART } from '../src/view/art/heroes';
import type { HeroArt } from '../src/view/art/heroes/kit';
import { HERO_SKINS } from '../src/view/art/heroes/skins';
import { basicLights } from '../src/view/art/lightArt';
import { css, type Ctx } from '../src/view/art/paint';
import { isPainted, showDrawings, SHOWS } from '../src/view/art/shows';

/** The proposal for Damian: name, price in Sparks, what else is needed, what is new. */
type Row = readonly [name: string, price: number, needs: string, what: string];
const ROWS: Record<HeroId, readonly Row[]> = {
  paper: [['Headliner', 300, '', 'druk i czapka z gazety'], ['Sakura', 450, '', 'gałązka i kwiaty wiśni'], ['Treasure Map', 700, '', 'mapa, kapelusz, opaska'], ['Stained Glass', 1000, 'combo 60', 'witraż i rozeta'], ['Holo', 1500, 'piętro 450', 'folia, korona, warkocz gwiazd']],
  golem: [['Sandcastle', 500, '', 'wieże, chorągiewka, muszle'], ['Snowcap', 800, '', 'śnieg, choinka, szalik'], ['Rocky Road', 1200, '', 'lukier, pianki, wisienka'], ['Hothead', 1800, 'combo 120', 'lawa i wulkan na głowie'], ['Geode', 2500, 'piętro 900', 'kryształy i złote żyły']],
  owl: [['Cuckoo', 900, '', 'daszek, kukułka, szyszka'], ['Night Owl', 1400, '', 'szlafmyca i księżyc'], ['Captain Tock', 2100, '', 'czapka, ster, kotwica'], ['Black Tie', 3000, 'combo 220', 'frak, cylinder, monokl'], ['Crown Jewel', 4200, 'piętro 1500', 'korona, rubiny, gronostaj']],
  dragon: [['Hot Sauce', 1500, '', 'papryczki i liście'], ['Bumbledrake', 2300, '', 'paski, czułki, plaster miodu'], ['Sir Scales', 3400, '', 'zbroja, pióropusz, sztandar'], ['Fossil', 4800, 'combo 450', 'kości i ogień w środku'], ['Starborn', 7000, 'piętro 2500', 'galaktyka i planety']],
};
const TITLE: Record<HeroId, string> = { paper: 'Origami', golem: 'Mossy', owl: 'Tick-Tock Owl', dragon: 'Wawel' };
const POWER: Record<HeroId, string> = { paper: 'szybowanie na skrzydłach', golem: 'na platformie, głazy krążą', owl: 'wszystkie 12 świateł przed uderzeniem', dragon: 'lot na skrzydłach' };
const IDS = Object.keys(HERO_SKINS) as HeroId[];
const base = { ...HERO_ART };
const artsOf = (id: HeroId): HeroArt[] => [base[id], ...Object.values(HERO_SKINS[id])];
/** Dresses the character for the drawing code, which knows only the name of the character. */
const wear = (id: HeroId, art: HeroArt): void => { (HERO_ART as Record<HeroId, HeroArt>)[id] = art; (SHOWS as Record<string, unknown>)[id] = art.show; };

/** Any moment of the game: lights from the model, the body in a pose. */
function moment(c: Ctx, u: number, id: HeroId, pose: Pose, body: Partial<Body>, lampsOnly = false): void {
  const look = SHOWS[id]!, model = new ShowModel(look, false), sources = new Map([...basicLights(u), ...showDrawings(u, id)].map((d) => [d.name, d]));
  const b: Body = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, angle: 0, ground: 1, energy: 0, ...body };
  model.reset(b);
  const vx = b.vx, vy = b.vy, n = 90;
  for (let i = 0; i < n; i++) { b.x = ((i + 1 - n) / 60) * vx; b.y = ((i + 1 - n) / 60) * vy; model.step(b); }
  const paint = (front: boolean): void => { for (const g of model.glows) {
    const d = sources.get(g.frame);
    if (!g.on || g.front !== front || !d || (lampsOnly && g.frame !== 'art-hour')) continue;
    const tile = Object.assign(document.createElement('canvas'), { width: Math.ceil(d.width), height: Math.ceil(d.height) }), q = tile.getContext('2d')!;
    d.draw(q);
    if (!isPainted(g.frame)) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.shadowBlur = 0; q.globalCompositeOperation = 'source-in'; q.fillStyle = css(g.colour); q.fillRect(0, 0, tile.width, tile.height); }
    c.save(); c.globalCompositeOperation = isPainted(g.frame) ? 'source-over' : 'lighter'; c.translate(g.x * u, (0.625 - g.y) * u); c.rotate(g.turn); c.scale(g.flip ? -1 : 1, 1); c.globalAlpha = g.alpha;
    c.drawImage(tile, (-g.width / 2) * u, (-g.height / 2) * u, g.width * u, g.height * u); c.restore();
  } };
  paint(false);
  if (!lampsOnly) { c.save(); c.rotate(b.angle); drawHero(c, u, pose, id, b.ground > 0.5); c.restore(); }
  paint(true);
}
const MOMENT: Record<HeroId, readonly [Pose, Partial<Body>]> = {
  paper: [FALL, { vx: 3, vy: -3, ground: 0, gliding: true }], golem: [STAND, {}], owl: [STAND, { strike: 1 }], dragon: [RISE, { vx: 2, vy: 9, ground: 0, angle: 0.1 }],
};

const W = 1206, HEAD = 120, CELL = 640;
function sheet(id: HeroId): void {
  const SMALL = id === 'dragon' ? 430 : 370;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: HEAD + 3 * CELL + 90 + 2 * SMALL, id }), c = canvas.getContext('2d')!;
  document.body.append(canvas);
  const sky = c.createLinearGradient(0, 0, 0, canvas.height);
  for (const [at, col] of [[0, '#120a2c'], [0.7, '#1d0f42'], [1, '#2a1450']] as const) sky.addColorStop(at, col);
  c.fillStyle = sky; c.fillRect(0, 0, W, canvas.height);
  const text = (s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'left', weight = 700): void => { c.font = `${weight} ${size}px "DejaVu Sans", sans-serif`; c.fillStyle = col; c.textAlign = align; c.fillText(s, x, y); };
  text(TITLE[id], 36, 78, 54, '#ffffff'); text('szkice 8D', W - 36, 74, 30, '#b8a4e8', 'right', 400);
  const first = IDS.indexOf(id) * 5;
  artsOf(id).forEach((art, i) => {
    wear(id, art);
    const x = (i % 2) * (W / 2), y = HEAD + Math.floor(i / 2) * CELL, row = ROWS[id][i - 1];
    c.fillStyle = 'rgba(255,255,255,.045)'; c.beginPath(); c.roundRect(x + 14, y + 8, W / 2 - 28, CELL - 16, 28); c.fill();
    c.save(); c.beginPath(); c.rect(x + 14, y + 8, W / 2 - 28, CELL - 142); c.clip(); c.translate(x + W / 4 + { paper: 44, golem: 0, owl: 10, dragon: 92 }[id], y + { paper: 270, golem: 315, owl: 262, dragon: 315 }[id]); drawDressed(c, { paper: 160, golem: 162, owl: 155, dragon: 122 }[id], id); c.restore();
    text(row ? `${first + i}. ${row[0]}` : 'Oryginał', x + 38, y + CELL - 92, 32, '#ffffff');
    text(row ? row[3] : 'tak jak dziś w grze', x + 38, y + CELL - 57, 22, '#cbbcf0', 'left', 400);
    if (row) text(`${row[1]} Sparks${row[2] ? ` · ${row[2]}` : ''}`, x + 38, y + CELL - 26, 23, '#ffd35a');
  });
  const top = HEAD + 3 * CELL;
  text(`Wielkość z gry: ${POWER[id]}`, 36, top + 58, 30, '#ffffff');
  artsOf(id).forEach((art, i) => {
    wear(id, art);
    const x = (i % 3) * (W / 3) + W / 6, y = top + 80 + Math.floor(i / 3) * SMALL, mid = id === 'dragon' ? 255 : 190, [pose, body] = MOMENT[id];
    c.save(); c.beginPath(); c.rect(x - W / 6, y, W / 3, SMALL); c.clip(); c.translate(x + (id === 'dragon' ? 45 : 0), y + mid); moment(c, 102, id, pose, body); c.restore();
    if (body.ground === undefined) { c.fillStyle = '#ff5fc0'; c.fillRect(x - 130, y + mid + 0.625 * 102 + 6, 260, 9); }
    text(i ? String(first + i) : 'oryginał', x - W / 6 + 24, y + SMALL - 30, 24, '#b8a4e8');
  });
  wear(id, base[id]);
}
/** Numbers for the eyes: parts that stick out of their picture, lights in a show, and how much of the twelve lamps the body hides. */
function check(): string[] {
  const out: string[] = [], u = 100, m = 60;
  const ink = (w: number, h: number, draw: (c: Ctx) => void): Uint8ClampedArray => { const k = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = k.getContext('2d')!; draw(c); return c.getImageData(0, 0, w, h).data; };
  for (const id of IDS) artsOf(id).forEach((art, n) => {
    wear(id, art);
    for (const d of [...heroDrawings(u, id).filter((d) => !d.name.endsWith('-rim')), ...showDrawings(u, id).filter((d) => d.name.startsWith('art-'))]) {
      const w = Math.ceil(d.width) + 2 * m, h = Math.ceil(d.height) + 2 * m, p = ink(w, h, (c) => { c.translate(m, m); d.draw(c); });
      const over = [0, 0, 0, 0];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3]! > 90) { over[0] = Math.max(over[0]!, m - x); over[1] = Math.max(over[1]!, m - y); over[2] = Math.max(over[2]!, x - (w - m) + 1); over[3] = Math.max(over[3]!, y - (h - m) + 1); }
      if (d.name !== 'scarf' && Math.max(...over) > 0) out.push(`${id} ${n} ${d.name}: poza obrazkiem L${over[0]} G${over[1]} P${over[2]} D${over[3]} (setne j.)`);
    }
    const lights = new ShowModel(art.show, false).glows.length;
    if (lights >= 65) out.push(`${id} ${n}: ${lights} świateł`);
    if (id !== 'owl') return;
    const S = 440, seen = [STAND, RUN_POSE, RISE, FALL].map((pose, k) => {
      const body = { strike: 1, ground: k < 2 ? 1 : 0 }, at = (draw: (c: Ctx) => void) => ink(S, S, (c) => { c.translate(S / 2, S / 2); draw(c); });
      const lamps = at((c) => moment(c, u, id, pose, body, true)), him = at((c) => drawHero(c, u, pose, id, k < 2));
      let all = 0, hidden = 0; for (let i = 3; i < lamps.length; i += 4) if (lamps[i]! > 128) { all++; if (him[i]! > 128) hidden++; }
      return `${((hidden / all) * 100).toFixed(1)}%`;
    });
    out.push(`owl ${n}: zasłonięte lampy ${seen.join(' ')}`);
  });
  for (const id of IDS) wear(id, base[id]);
  return out;
}
for (const id of IDS) sheet(id);
Object.assign(window, { check, ready: true });
