import type Phaser from 'phaser';
import { bakeAtlas, type Drawing } from './atlas';
import type { Skin } from '../../meta/looks';
import { gradient, type Ctx } from './paint';
import { cutPlatforms, neonDrawings } from './platformArt';
import { showDrawings } from './shows';
import { pillarNeon } from './trackArt';
import { drawRays } from './titleArt';
import { drawBeam, drawCurtain, drawSpark } from './zoneArt';

/** Big soft lights are drawn at a part of their size: nobody can see the difference. */
export const SOFT = 0.4;
/** Sizes in tower units, for those who scale them. */
export const RAYS = 12, RING = 6, GLOW_SIZE = 6;

function radial(c: Ctx, size: number, stops: readonly (readonly [number, number])[]): void {
  const m = size / 2, g = c.createRadialGradient(m, m, 0, m, m, m);
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
}

/** The lights that also the shop draws. White, tinted by those who use them. */
export function basicLights(u: number): Drawing[] {
  const list: Drawing[] = [], spark = 0.5 * u, soft = GLOW_SIZE * u * SOFT;
  const add = (name: string, width: number, height: number, draw: (c: Ctx) => void, inset = 0) => list.push({ name, width, height, draw, inset });
  add('spark', spark, spark, (c) => radial(c, spark, [[0, 1], [0.3, 0.7], [1, 0]]));
  // A star: a small hard heart, a faint halo and two thin rays that only the big ones show.
  add('star', 0.8 * u, 0.8 * u, (c) => {
    const m = 0.4 * u;
    radial(c, 0.8 * u, [[0, 1], [0.13, 1], [0.24, 0.32], [0.6, 0.06], [1, 0]]);
    for (const turn of [0, 1]) {
      c.save();
      c.translate(m, m);
      c.rotate((turn * Math.PI) / 2);
      c.fillStyle = gradient(c, -m, 0, m, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(-m, -0.012 * u, 2 * m, 0.024 * u);
      c.restore();
    }
  });
  add('glow', soft, soft, (c) => radial(c, soft, [[0, 0.9], [0.25, 0.45], [0.6, 0.12], [1, 0]]));
  // Five crooked rays around a spark.
  add('zap', 0.8 * u, 0.8 * u, (c) => {
    c.translate(0.4 * u, 0.4 * u);
    c.scale(u, u);
    c.strokeStyle = c.shadowColor = '#ffffff';
    c.shadowBlur = 0.05 * u;
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = 0.028;
    for (let i = 0; i < 5; i++) {
      c.rotate((Math.PI * 2) / 5);
      const long = i % 2 ? 0.24 : 0.31;
      c.beginPath(); c.moveTo(0.05, 0); c.lineTo(long * 0.45, 0.045); c.lineTo(long * 0.62, -0.035); c.lineTo(long, 0.02); c.stroke();
    }
  });
  // A piece of the trail: even along, soft across.
  add('ribbon', 16, 32, (c) => {
    for (let y = 0; y < 32; y++) {
      const off = Math.abs(y - 15.5) / 16;
      c.fillStyle = `rgba(255,255,255,${Math.min(1, Math.max(0, 1 - off * 1.9) * 0.9 + 0.35 * (1 - off) ** 2).toFixed(3)})`;
      c.fillRect(0, y, 16, 1);
    }
  }, 1);
  return list;
}

/** `track`: also the tubes of platforms and pillars, which the start screen does not need.
 * All additive lights in one texture. White ones are tinted by those who use them. */
export function bakeLights(scene: Phaser.Scene, u: number, track: boolean, skin: Skin): void {
  const list: Drawing[] = [...basicLights(u), ...showDrawings(u, skin)];
  const add = (name: string, width: number, height: number, draw: (c: Ctx) => void, inset = 0) => list.push({ name, width, height, draw, inset });
  const spark = 0.5 * u, ring = RING * u * 0.5, rays = RAYS * u * SOFT, soft = GLOW_SIZE * u * SOFT;
  add('cold-spark', spark, spark, (c) => drawSpark(c, spark));
  add('ring', ring, ring, (c) => {
    c.strokeStyle = c.shadowColor = '#ffffff';
    c.lineWidth = u * 0.09;
    c.shadowBlur = u * 0.2;
    c.beginPath();
    c.arc(ring / 2, ring / 2, ring / 2 - u * 0.25, 0, Math.PI * 2);
    c.stroke();
  });
  add('lit', 100, 60, (c) => { c.scale(1, 0.6); radial(c, 100, [[0, 0.95], [0.45, 0.4], [1, 0]]); });
  add('streak', Math.max(3, 0.14 * u), 2 * u, (c) => {
    c.fillStyle = gradient(c, 0, 0, 0, 2 * u, [[0, 'rgba(255,255,255,0)'], [0.8, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]);
    c.fillRect(0, 0, u, 2 * u);
  });
  // A tube of light seen from its side: soft on both sides, even along.
  add('edge', 32, 16, (c) => {
    for (let x = 0; x < 32; x++) {
      const off = Math.abs(x - 15.5) / 16;
      c.fillStyle = `rgba(255,255,255,${Math.min(1, (off < 0.2 ? 1 : 0) + 0.6 * (1 - off) ** 2).toFixed(3)})`;
      c.fillRect(x, 0, 1, 16);
    }
  }, 1);
  add('firework', soft, soft, (c) => {
    const m = soft / 2;
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + ring * 0.14, r = m * (0.92 - ring * 0.27), x = m + Math.cos(a) * r, y = m + Math.sin(a) * r;
        c.strokeStyle = gradient(c, m + Math.cos(a) * r * 0.55, m + Math.sin(a) * r * 0.55, x, y, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.85)']]);
        c.lineWidth = Math.max(1, 0.035 * u);
        c.beginPath();
        c.moveTo(m + Math.cos(a) * r * 0.55, m + Math.sin(a) * r * 0.55);
        c.lineTo(x, y);
        c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(x, y, 0.035 * u, 0, Math.PI * 2);
        c.fill();
      }
  });
  add('rays', rays, rays, (c) => drawRays(c, rays));
  add('curtain', 64, 256, (c) => drawCurtain(c, 64, 256));
  add('cold-beam', 256, 32, (c) => drawBeam(c, 256, 32));
  // Light at the side of the screen, strongest at its left edge.
  add('side', 48, 64, (c) => { c.fillStyle = gradient(c, 0, 0, 48, 0, [[0, 'rgba(255,255,255,.8)'], [0.3, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, 48, 64); }, 1);
  // A searchlight, from the lamp at the bottom upwards.
  add('beam', 96, 256, (c) => {
    for (let y = 0; y < 256; y++) {
      const half = 5 + 42 * (1 - y / 256), a = (y / 256) ** 1.2 * 0.75;
      c.fillStyle = gradient(c, 48 - half, 0, 48 + half, 0, [[0, 'rgba(255,255,255,0)'], [0.5, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(48 - half, y, half * 2, 1);
    }
  });
  if (track) list.push(...neonDrawings(u), ...pillarNeon(u));
  if (bakeAtlas(scene, 'light', list, skin) && track) cutPlatforms(scene, u, 'light');
}
