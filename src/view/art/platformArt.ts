import type Phaser from 'phaser';
import { TOWER } from '../../core/config';
import { STREET } from '../palette';
import type { Drawing } from './atlas';
import { GLOW } from './gameArt';
import { glow, gradient, line, TAU, type Ctx } from './paint';

/** Deepest shape under the landing edge, tower units. Only a picture: the rules know just the edge. */
const DEPTH = 0.85;
/** Under the first floor of a zone hangs its name, so only this much of the platform is drawn there. */
const SHALLOW = 0.34;
/** Every platform is the left half of the longest one and its mirror image. */
const HALF = TOWER.width / 2;

export interface PlatformStyle {
  /** First floor that looks like this. */
  readonly from: number;
  /** Light below the platform and its strength. It grows with height. */
  readonly light: number;
  readonly power: number;
  /** Tower units: x from the left end, y down from the landing edge. */
  readonly draw: (c: Ctx, u: number) => void;
}

function box(c: Ctx, y: number, h: number, light: string, deep: string, x = 0): void {
  c.fillStyle = gradient(c, 0, y, 0, y + h, [[0, light], [1, deep]]);
  c.fillRect(x, y, HALF - x + 0.6, h);
}
function shape(c: Ctx, fill: string | CanvasGradient, ...p: number[]): void {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!);
  c.fill();
}
const dot = (c: Ctx, x: number, y: number, r: number, color: string): void => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

export const PLATFORM_STYLES: readonly PlatformStyle[] = [
  // Street: a brick ledge with a striped awning.
  { from: 0, light: 0xffa050, power: 0.1, draw: (c) => {
    box(c, 0, 0.34, '#a34a55', '#5a2445');
    for (let r = 0; r < 2; r++) for (let x = r * 0.25; x < HALF + 0.6; x += 0.5) { c.fillStyle = 'rgba(40,12,40,.6)'; c.fillRect(x, 0.15 + r * 0.1, 0.03, 0.1); }
    for (let i = 0; i * 0.25 < HALF + 0.5; i++) { c.fillStyle = i % 2 ? '#c9a06a' : '#a5304f'; c.beginPath(); c.moveTo(i * 0.25, 0.34); c.lineTo(i * 0.25 + 0.25, 0.34); c.lineTo(i * 0.25 + 0.25, 0.5); c.arc(i * 0.25 + 0.125, 0.5, 0.125, 0, Math.PI); c.fill(); }
  } },
  // Street, higher: the back of a neon board, a tube in waves below it.
  { from: 25, light: 0xff4fa8, power: 0.24, draw: (c, u) => {
    box(c, 0, 0.3, '#5b2a5e', '#2a1238');
    for (let x = 0.4; x < HALF + 0.5; x += 0.8) line(c, 0.05, '#7a4a80', x, 0.3, x, 0.42);
    c.lineJoin = 'round';
    c.shadowColor = '#ff3f9e'; c.shadowBlur = 0.3 * u;
    for (const [color, w] of [['#ff4fa8', 0.11], ['#ffb0d8', 0.04]] as const) {
      c.strokeStyle = color; c.lineWidth = w; c.beginPath();
      for (let x = 0.1; x < HALF + 0.6; x += 0.05) c.lineTo(x, 0.54 + 0.12 * Math.sin((x - HALF) * 7));
      c.stroke();
    }
  } },
  // Roofs: a crane arm, open between its bars.
  { from: 50, light: 0xb06bff, power: 0.2, draw: (c) => {
    box(c, 0, 0.2, '#a678ea', '#5a35a0');
    line(c, 0.1, '#7d53cc', 0.3, 0.7, HALF + 0.6, 0.7);
    for (let x = 0.0; x < HALF + 0.5; x += 0.5) line(c, 0.07, '#8f66dd', x, 0.2, x + 0.25, 0.7, x + 0.5, 0.2);
    for (let x = 0.25; x < HALF + 0.5; x += 0.5) dot(c, x, 0.7, 0.075, '#d0aaff');
    dot(c, 0.18, 0.46, 0.1, '#ff5470');
  } },
  // Roofs, higher: dark glass with an equaliser hanging from it.
  { from: 85, light: 0xff5fc0, power: 0.4, draw: (c) => {
    box(c, 0, 0.26, '#7a2f8a', '#31104f');
    for (let i = 0, x = 0.1; x < HALF + 0.5; i++, x += 0.25) {
      const long = 0.12 + 0.4 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.7));
      c.fillStyle = gradient(c, 0, 0.3, 0, 0.3 + long, [[0, '#ffb070'], [0.5, '#ff5fc0'], [1, '#8a35d0']]);
      c.fillRect(x, 0.3, 0.16, long);
    }
  } },
  // Soft puffs.
  { from: 120, light: 0xd0a0ff, power: 0.45, draw: (c) => {
    for (const [y, r, color] of [[0.42, 0.34, '#5d3f9a'], [0.3, 0.32, '#8a68c8'], [0.18, 0.26, '#b99ae6']] as const)
      for (let i = 0, x = 0.3; x < HALF + 0.6; i++, x += 0.42) dot(c, x + y * 0.3, y, r * (0.75 + 0.25 * Math.sin(i * 2.3)), color);
    c.clearRect(-0.6, -1, HALF + 2, 1);
    c.fillStyle = '#b99ae6'; c.fillRect(0, 0, HALF + 0.6, 0.12);
  } },
  // Black iron, charged: bolts leave its teeth.
  { from: 200, light: 0xffc23d, power: 0.55, draw: (c, u) => {
    box(c, 0, 0.26, '#4a3a5c', '#1c1230');
    for (let x = 0; x < HALF + 0.5; x += 1) shape(c, '#2c1f42', x, 0.26, x + 0.9, 0.26, x + 0.45, 0.62);
    c.shadowColor = '#ffb020'; c.shadowBlur = 0.3 * u; c.lineJoin = 'miter';
    for (const [color, w] of [['#ffb020', 0.09], ['#fff0b0', 0.035]] as const)
      for (let x = 0.45; x < HALF + 0.5; x += 1) line(c, w, color, x - 0.35, 0.16, x - 0.05, 0.3, x - 0.16, 0.4, x + 0.12, 0.8);
  } },
  // Hanging crystals.
  { from: 300, light: 0x9dff6a, power: 0.6, draw: (c) => {
    box(c, 0, 0.18, '#7fae5a', '#3a6a48');
    for (let i = 0, x = 0; x < HALF + 0.5; i++, x += 0.36) {
      const long = 0.3 + 0.36 * Math.abs(Math.sin(i * 2.2 + 1)), rose = i % 3 === 1;
      shape(c, rose ? '#8a3f8f' : '#3f7a4a', x, 0.18, x + 0.18, 0.18, x + 0.18, 0.18 + long);
      shape(c, rose ? '#e07ad8' : '#8fd86a', x + 0.18, 0.18, x + 0.36, 0.18, x + 0.18, 0.18 + long);
    }
  } },
  // A piece of a space station: golden panels on a round hull.
  { from: 450, light: 0xff9a3d, power: 0.65, draw: (c) => {
    box(c, 0.05, 0.24, '#d8ccd8', '#6a5a78', 0.1);
    dot(c, 0.17, 0.17, 0.17, '#a89ab0');
    for (let x = 0.5; x < HALF + 0.4; x += 0.9) {
      c.fillStyle = '#5a4a68'; c.fillRect(x + 0.32, 0.28, 0.1, 0.14);
      c.fillStyle = gradient(c, x, 0.4, x + 0.75, 0.75, [[0, '#8a62e0'], [0.5, '#4a2f9a'], [1, '#2a1860']]); c.fillRect(x, 0.4, 0.75, 0.34);
      c.strokeStyle = '#ffb84a'; c.lineWidth = 0.05; c.strokeRect(x, 0.4, 0.75, 0.34);
      for (const d of [0.25, 0.5]) { c.fillStyle = '#ffb84a'; c.fillRect(x + d - 0.015, 0.4, 0.03, 0.34); }
      c.fillStyle = '#ffb84a'; c.fillRect(x, 0.56, 0.75, 0.025);
    }
  } },
  // Little planets with rings on a thread of dust.
  { from: 650, light: 0xff5fd0, power: 0.75, draw: (c) => {
    box(c, 0, 0.22, '#d04fb0', '#4a1a80');
    for (let i = 0, x = 0.45; x < HALF + 0.4; i++, x += 0.85) {
      const y = 0.5 + 0.08 * Math.sin(i * 2), r = 0.13 + 0.06 * (i % 2);
      glow(c, x, y, 0.42, '255,120,210', 0.5);
      dot(c, x, y, r, i % 2 ? '#ffae6a' : '#e06aff');
      c.strokeStyle = '#ffd0ee'; c.lineWidth = 0.04; c.beginPath(); c.ellipse(x, y, r * 2, r * 0.55, -0.35, 0, TAU); c.stroke();
    }
  } },
  // Pure geometry of light.
  { from: 900, light: 0xffffff, power: 0.85, draw: (c, u) => {
    box(c, 0, 0.12, '#ffffff', '#c090ff');
    c.shadowColor = '#d060ff'; c.shadowBlur = 0.3 * u;
    for (let i = 0, x = 0; x < HALF + 0.5; i++, x += 0.7) {
      line(c, 0.055, '#ffd98a', x, 0.16, x + 0.35, 0.8, x + 0.7, 0.16);
      line(c, 0.045, '#ff8af0', x + 0.18, 0.16, x + 0.35, 0.48, x + 0.52, 0.16, x + 0.18, 0.16);
    }
  } },
];

export function platformStyle(floor: number): number {
  let found = 0;
  for (let i = 1; i < PLATFORM_STYLES.length; i++) if (floor >= PLATFORM_STYLES[i]!.from) found = i;
  return found;
}

/** The landing edge is the same bright line in every style: that is where you land. */
export function platformDrawings(u: number): Drawing[] {
  return PLATFORM_STYLES.map((style, i) => ({
    name: `platform-${i}`, width: (HALF + 2 * GLOW) * u, height: (DEPTH + 2 * GLOW) * u,
    draw: (c) => {
      c.save();
      c.scale(u, u);
      c.translate(GLOW, GLOW);
      c.beginPath();
      c.rect(-GLOW, -GLOW, HALF + 2, DEPTH + 2 * GLOW);
      c.clip();
      style.draw(c, u);
      c.restore();
      // A thin shadow between the line and the shape keeps the line sharp.
      c.fillStyle = 'rgba(6,4,20,.55)';
      c.fillRect(GLOW * u, (GLOW + 0.14) * u, (HALF + GLOW) * u, 0.05 * u);
      c.shadowColor = STREET.accent;
      c.shadowBlur = GLOW * 0.8 * u;
      c.fillStyle = '#ffeac4';
      c.fillRect(GLOW * u, GLOW * u, (HALF + 2 * GLOW) * u, Math.max(2, u * 0.14));
    },
  }));
}

const frameName = (style: number, width: number, shallow: boolean): string => `platform-${style}-${width}${shallow ? '-gate' : ''}`;

/** Cuts the halves of all widths out of the drawings: they share the same pixels. */
export function cutPlatforms(scene: Phaser.Scene, u: number): void {
  const texture = scene.textures.get('base');
  PLATFORM_STYLES.forEach((_, i) => {
    const f = texture.get(`platform-${i}`);
    for (let w = 2.5; w <= TOWER.width; w += 0.5) {
      const wide = Math.round((w / 2 + GLOW) * u);
      texture.add(frameName(i, w, false), 0, f.cutX, f.cutY, wide, f.cutHeight);
      if (w === TOWER.width) texture.add(frameName(i, w, true), 0, f.cutX, f.cutY, wide, Math.round((GLOW + SHALLOW) * u));
    }
  });
}

/** One platform on the screen: two mirrored halves and the light below. */
export class PlatformView {
  floor = -1;
  private readonly halves: Phaser.GameObjects.Image[] = [];
  private readonly under: Phaser.GameObjects.Image;
  private style = 0;

  constructor(scene: Phaser.Scene, under: Phaser.GameObjects.Image, private readonly u: number) {
    this.under = under;
    for (const flip of [false, true]) this.halves.push(scene.add.image(0, 0, 'base', 'solid').setOrigin(0).setFlipX(flip).setVisible(false));
  }
  hide(): void { for (const i of [...this.halves, this.under]) i.setVisible(false); }

  dress(floor: number, width: number, gate: boolean): void {
    this.floor = floor;
    this.style = platformStyle(floor);
    for (const h of this.halves) {
      h.setFrame(frameName(this.style, width, gate && width === TOWER.width));
      h.setDisplaySize((width / 2 + GLOW) * this.u, h.frame.height);
    }
    const { light, power } = PLATFORM_STYLES[this.style]!;
    this.under.setTint(light).setAlpha(gate ? 0 : power).setDisplaySize((width + 1.2) * this.u, 2.1 * this.u);
  }
  /** `breath`: 0-1, slow waves of the light below. */
  place(left: number, middle: number, y: number, breath: number): void {
    const { power } = PLATFORM_STYLES[this.style]!;
    this.halves[0]!.setVisible(true).setPosition(left - GLOW * this.u, y - GLOW * this.u);
    this.halves[1]!.setVisible(true).setPosition(middle, y - GLOW * this.u);
    this.under.setVisible(this.under.alpha > 0).setPosition(middle, y + 0.75 * this.u);
    if (this.under.alpha > 0) this.under.setAlpha(power * (0.72 + 0.28 * breath));
  }
}
