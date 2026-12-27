/** The fourth and the fifth skin of a character in motion, with the light of the game: `npx vite`, then /tools/film.html?paper. `frame(n)` draws a moment, 30 in a second. */
import type { HeroId } from '../src/core/powers';
import { FALL, hipHeight, J, RISE, runPose, STAND, type Pose } from '../src/view/hero/poses';
import { ShowModel, type Body } from '../src/view/hero/showModel';
import { BONES, bodyOrigins, heroDrawings, limbOrigin, limbRadius, rimOrigin, type Limb } from '../src/view/art/heroArt';
import { drawHero, RUN_POSE } from '../src/view/art/heroPicture';
import { HERO_ART } from '../src/view/art/heroes';
import type { HeroArt } from '../src/view/art/heroes/kit';
import { HERO_SKINS } from '../src/view/art/heroes/skins';
import { basicLights } from '../src/view/art/lightArt';
import { css, type Ctx } from '../src/view/art/paint';
import { isPainted, showDrawings, SHOWS } from '../src/view/art/shows';

const id = (location.search.slice(1) || 'paper') as HeroId, W = 1080, H = 960, U = 150, MIDDLE = 0.625, G = 36;
const NAMES: Record<HeroId, readonly [string, string]> = { paper: ['4. Stained Glass', '5. Holo'], golem: ['9. Hothead', '10. Geode'], owl: ['14. Black Tie', '15. Crown Jewel'], dragon: ['19. Fossil', '20. Starborn'] };
const canvasOf = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const k = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) }); return [k, k.getContext('2d')!]; };

class Panel {
  private readonly parts = new Map<string, HTMLCanvasElement>();
  private readonly echo: HTMLCanvasElement[] = [];
  private readonly model: ShowModel;
  private readonly body: Body = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, angle: 0, ground: 1, energy: 0 };
  private readonly pose: number[] = [...STAND];
  private readonly path: number[][] = [];
  private readonly ledges: { x: number; y: number }[] = [{ x: 0, y: 0 }];
  private readonly scratch = canvasOf(W, H);
  private readonly tiny = canvasOf(900, 900);
  private phase = 0; private wait = 70; private n = 0; private jumps = 0; private cx = 0; private cy = 1.2;
  constructor(private readonly art: HeroArt, private readonly name: string) {
    this.wear();
    for (const d of [...heroDrawings(U, id), ...basicLights(U), ...showDrawings(U, id)]) { const [k, c] = canvasOf(d.width, d.height); d.draw(c); this.parts.set(d.name, k); }
    if (art.show.echo) for (const pose of [RUN_POSE, RISE, FALL]) { const [k, c] = canvasOf(3 * U, 3 * U); c.translate(1.5 * U, 1.5 * U); drawHero(c, U, pose, id, pose === RUN_POSE, 'line'); this.echo.push(k); }
    this.model = new ShowModel(art.show, false);
    this.model.reset(this.body);
  }
  private wear(): void { (HERO_ART as Record<HeroId, HeroArt>)[id] = this.art; (SHOWS as Record<string, unknown>)[id] = this.art.show; }
  step(): void {
    const b = this.body; this.n++;
    if (b.ground) {
      if (this.wait > 0) { this.wait--; b.vx *= 0.8; }
      else {
        const goal = this.ledges[this.ledges.length - 1]!, long = this.jumps % 4 === 3;
        b.vx += b.facing * 0.55; b.x += b.vx / 60;
        if (Math.abs(b.x - goal.x) > 1.05 && (b.x - goal.x) * b.facing > 0) {
          const rise = long ? 5.4 : 2.9; b.vy = Math.sqrt(2 * G * (rise + 0.7)); b.ground = 0; this.jumps++;
          const time = b.vy / G + Math.sqrt((2 * 0.7) / G), dx = long ? 2.6 : 3.4; b.vx = (b.facing * dx) / time;
          this.ledges.push({ x: b.x + b.facing * dx, y: goal.y + rise });
          this.model.jumped(b);
          if (id === 'owl' && this.jumps % 4 === 0) this.model.strike();
        }
      }
    } else {
      const goal = this.ledges[this.ledges.length - 1]!; b.gliding = id === 'paper' && b.vy < 0;
      b.x += b.vx / 60; b.y += b.vy / 60; b.vy -= G / 60;
      if (b.vy < 0 && b.y <= goal.y) { b.y = goal.y; b.vy = 0; b.ground = 1; b.gliding = false; this.model.landed(b); b.facing = -b.facing; b.vx = 0; this.wait = this.jumps % 4 === 0 ? 75 : 9; }
    }
    b.energy += (Math.min(1, this.jumps / 9) - b.energy) * 0.03;
    b.strike = id === 'owl' ? (this.jumps % 4 === 0 && this.jumps && !b.ground ? 1 : ((this.jumps % 4) * 3 + (b.ground ? 0 : 2)) / 12) : 0;
    let want: number[] = [...STAND], ease = 0.25;
    if (!b.ground) { want = [...(b.vy > 3 ? RISE : FALL)]; ease = b.vy > 3 ? 0.35 : 0.16; } else if (Math.abs(b.vx) > 0.4) { this.phase += (Math.abs(b.vx) * 2.35) / 60; runPose(want, this.phase, Math.min(1, Math.abs(b.vx) / 12)); ease = 0.55; } else want[J.ArmF]! += Math.sin(this.n * 0.05) * 0.06;
    for (let i = 0; i < want.length; i++) this.pose[i]! += (want[i]! - this.pose[i]!) * ease;
    this.model.step(b);
    this.path.unshift([b.x, b.y, b.facing, b.ground ? 0 : b.vy > 0 ? 1 : 2, Math.min(1, (Math.abs(b.vx) + Math.abs(b.vy)) / 12)]); this.path.length = Math.min(this.path.length, 16);
    this.cx += (b.x * 0.75 - this.cx) * 0.07; this.cy += (b.y + 1 - this.cy) * 0.11;
  }
  private tinted(image: HTMLCanvasElement, colour: number, how: 'source-in' | 'multiply'): HTMLCanvasElement {
    const [k, c] = this.tiny; c.globalCompositeOperation = 'source-over'; k.width = image.width; k.height = image.height; c.drawImage(image, 0, 0); c.globalCompositeOperation = how; c.fillStyle = css(colour); c.fillRect(0, 0, k.width, k.height);
    if (how === 'multiply') { c.globalCompositeOperation = 'destination-in'; c.drawImage(image, 0, 0); }
    return k;
  }
  /** The same places of the parts as in `Hero`, from ready pictures. */
  private figure(c: Ctx, rims: boolean): void {
    const a = this.pose, b = this.body, o = bodyOrigins(id), hipX = -0.04, hipY = b.ground ? MIDDLE - hipHeight(a as Pose) : 0.02, lean = a[J.Torso]!, sin = Math.sin(lean), cos = Math.cos(lean);
    const put = (name: string, ox: number, oy: number, x: number, y: number, turn: number, k = 1): void => { const base = this.parts.get(name)!, im = rims ? this.parts.get(`${name}-rim`)! : base; if (rims) { ox = rimOrigin(ox, base.width, U); oy = rimOrigin(oy, base.height, U); } c.save(); c.translate(x * U, y * U); c.rotate(turn); c.scale(k, k); c.drawImage(im, -im.width * ox, -im.height * oy); c.restore(); };
    const limb = (up: Limb, low: Limb, back: string, x: number, y: number, first: number, second: number): void => { const long = BONES[up], at = (l: Limb): number => limbOrigin(limbRadius(l, id), BONES[l]); put(low + back, 0.5, at(low), x + long * Math.sin(first), y + long * Math.cos(first), -second); put(up + back, 0.5, at(up), x, y, -first); };
    const sx = hipX + BONES.torso * 0.84 * sin, sy = hipY - BONES.torso * 0.84 * cos, f = a[J.ArmF]! - lean * 0.5, r = a[J.ArmB]! - lean * 0.5;
    limb('arm', 'forearm', '-back', sx + 0.02, sy, r, r + a[J.ElbowB]!);
    limb('thigh', 'shin', '-back', hipX - 0.03, hipY, a[J.LegB]!, a[J.LegB]! - a[J.KneeB]!); limb('thigh', 'shin', '', hipX + 0.03, hipY, a[J.LegF]!, a[J.LegF]! - a[J.KneeF]!);
    put('torso', ...o.torso, hipX, hipY, lean); put('head', ...o.head, hipX + (BONES.torso + BONES.neck) * sin, hipY - (BONES.torso + BONES.neck) * cos, lean + a[J.Head]!, 0.87);
    limb('arm', 'forearm', '', sx, sy, f, f + a[J.ElbowF]!);
  }
  draw(c: Ctx): void {
    this.wear();
    const b = this.body, X = (x: number): number => W / 2 + (x - this.cx) * U, Y = (y: number): number => H * 0.6 - (y - this.cy) * U;
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0e0826'); sky.addColorStop(1, '#251247'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(230,210,255,${0.12 + (i % 5) * 0.07})`; c.fillRect((i * 379.7) % W, ((((i * 211.3 + this.cy * 26) % H) + H) % H), 3, 3); }
    for (const l of this.ledges) { c.fillStyle = '#3a1c5e'; c.fillRect(X(l.x - 1.6), Y(l.y) + 6, 3.2 * U, 26); c.save(); c.shadowColor = '#ff5fc0'; c.shadowBlur = 22; c.fillStyle = '#ff8ad4'; c.fillRect(X(l.x - 1.6), Y(l.y), 3.2 * U, 9); c.restore(); }
    const lights = (front: boolean): void => { for (const g of this.model.glows) {
      const im = this.parts.get(g.frame); if (!g.on || g.front !== front || !im) continue;
      const painted = isPainted(g.frame), t = painted ? (g.colour === 0xffffff ? im : this.tinted(im, g.colour, 'multiply')) : this.tinted(im, g.colour, 'source-in');
      c.save(); c.globalCompositeOperation = painted ? 'source-over' : 'lighter'; c.translate(X(g.x), Y(g.y)); c.rotate(g.turn); c.scale(g.flip ? -1 : 1, 1); c.globalAlpha = g.alpha; c.drawImage(t, (-g.width / 2) * U, (-g.height / 2) * U, g.width * U, g.height * U); c.restore();
    } };
    lights(false);
    (this.art.show.echo ?? []).forEach((colour, i) => { const p = this.path[(i + 1) * 3]; if (!p || p[4]! < 0.06) return; const t = this.tinted(this.echo[p[3]!]!, colour, 'source-in'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = p[4]! * (0.85 - i * 0.2); c.translate(X(p[0]!), Y(p[1]! + MIDDLE)); c.scale(p[2]!, 1); c.drawImage(t, -t.width / 2, -t.height / 2); c.restore(); });
    const [k, q] = this.scratch, at = (d: Ctx, rims: boolean): void => { d.save(); d.translate(X(b.x), Y(b.y + MIDDLE)); d.scale(b.facing, 1); this.figure(d, rims); d.restore(); };
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); at(q, true);
    if (this.model.rim !== null) { q.globalCompositeOperation = 'source-in'; q.fillStyle = css(this.model.rim); q.fillRect(0, 0, W, H); }
    c.drawImage(k, 0, 0); at(c, false);
    lights(true);
    c.font = '700 44px "DejaVu Sans", sans-serif'; c.fillStyle = '#ffffff'; c.fillText(this.name, 36, 70);
  }
}
const arts = Object.values(HERO_SKINS[id]) as HeroArt[], panels = [3, 4].map((i, n) => new Panel(arts[i]!, NAMES[id][n]!));
const [view, ctx] = canvasOf(W, H * 2), [half, hc] = canvasOf(W, H);
document.body.append(view);
const frame = (): string => { panels.forEach((p, i) => { p.step(); p.step(); p.draw(hc); ctx.drawImage(half, 0, i * H); }); ctx.fillStyle = '#0a0518'; ctx.fillRect(0, H - 4, W, 8); return view.toDataURL('image/jpeg', 0.9); };
Object.assign(window, { frame, ready: true });
