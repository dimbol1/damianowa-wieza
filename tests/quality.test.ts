import { expect, it } from 'vitest';
import { freshSave, parseSave } from '../src/meta/save';
import { pack } from '../src/view/art/atlas';
import { firstLevel, QualityTuner } from '../src/view/quality';

const feed = (t: QualityTuner, usual: number, lateEvery: number, late = 50) => { for (let i = 1; i <= 900; i++) t.add(lateEvery && i % lateEvery === 0 ? late : usual); };

it('a smooth phone stays on its level, also with a late frame from time to time', () => {
  const t = new QualityTuner('high');
  feed(t, 16.7, 300); // about what an iPhone 16 Pro shows
  expect(t.decide()).toBe(false);
  expect(t.level).toBe('high');
});
it('goes down one level per run while it helps', () => {
  const t = new QualityTuner('high');
  feed(t, 16.7, 8);
  expect([t.decide(), t.level]).toEqual([true, 'medium']);
  feed(t, 16.7, 100);
  expect([t.decide(), t.level]).toEqual([false, 'medium']);
});
it('goes back up for good when a lower level did not help: power saving mode', () => {
  const t = new QualityTuner('high');
  feed(t, 33.3, 0);
  t.decide();
  expect(t.level).toBe('medium');
  feed(t, 33.3, 0);
  t.decide();
  expect(t.level).toBe('high');
  feed(t, 33.3, 0);
  expect(t.decide()).toBe(false);
});
it('does not judge from a few frames', () => {
  const t = new QualityTuner('high');
  for (let i = 0; i < 500; i++) t.add(60);
  expect(t.decide()).toBe(false);
});
it('frames of the battery saver never count, and every switch starts the measuring anew', () => {
  // A 120 Hz phone: 60 frames a second while it saves the battery, then 120. Mixed together, the slow ones would look late.
  const mix = new QualityTuner('high');
  for (let i = 0; i < 300; i++) mix.add(16.7);
  for (let i = 0; i < 600; i++) mix.add(8.3);
  expect(mix.decide()).toBe(true);
  const t = new QualityTuner('high');
  t.save(true);
  for (let i = 0; i < 2000; i++) t.add(16.7);
  expect(t.decide()).toBe(false);
  t.save(false);
  for (let i = 0; i < 899; i++) t.add(8.3);
  expect(t.decide()).toBe(false);
  t.save(false); // another setting changed: nothing is lost
  t.add(8.3);
  expect([t.decide(), t.level]).toEqual([false, 'high']);
  // Switched on in the middle of a run: what was measured before is forgotten too.
  for (let i = 0; i < 800; i++) t.add(i % 8 ? 8.3 : 50);
  t.save(true);
  t.save(false);
  for (let i = 0; i < 200; i++) t.add(8.3);
  expect([t.decide(), t.level]).toEqual([false, 'high']);
});
it('starts low only on phones known to be weak', () => {
  expect(firstLevel(6, undefined)).toBe('high');
  expect(firstLevel(8, 2)).toBe('low');
  expect(firstLevel(4, 3)).toBe('medium');
});

it('settings survive a save, old saves and nonsense give the defaults', () => {
  const old = parseSave('{"version":1,"records":{"score":10,"floor":1,"combo":0}}', 'pl');
  expect(old.settings).toEqual({ music: true, effects: true, shake: true, flashes: null, calm: null, contrast: null, ghost: true, quality: 'auto', measured: null });
  expect(old.records.score).toBe(10);
  const own = parseSave('{"version":1,"settings":{"music":false,"calm":true,"quality":"low","measured":"huge","shake":7}}', 'pl').settings;
  expect(own).toEqual({ music: false, effects: true, shake: true, flashes: null, calm: true, contrast: null, ghost: true, quality: 'low', measured: null });
});

it('pictures in an atlas never overlap', () => {
  const draw = () => undefined;
  const { width, height, placed } = pack(Array.from({ length: 60 }, (_, i) => ({ name: String(i), width: 20 + ((i * 37) % 300), height: 10 + ((i * 53) % 90), draw })));
  placed.forEach((a, i) => {
    expect(a.x + a.width).toBeLessThanOrEqual(width);
    expect(a.y + a.height).toBeLessThanOrEqual(height);
    for (const b of placed.slice(i + 1))
      expect(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y).toBe(true);
  });
});
it('switching between 60 and 120 frames starts the measuring anew', () => {
  const t = new QualityTuner('high');
  for (let i = 0; i < 800; i++) t.add(8.3);
  t.save(false, false);
  for (let i = 0; i < 200; i++) t.add(16.7);
  expect([t.decide(), t.level]).toEqual([false, 'high']);
});
it('a save from v0.7.1 knows neither the silent mode nor 120 frames, and loses nothing', () => {
  const settings = { music: false, effects: true, shake: false, flashes: false, calm: true, contrast: null, ghost: false, quality: 'medium', measured: 'high', battery: true };
  const text = JSON.stringify({ ...freshSave('pl'), boosted: { score: 1004022, floor: 1180, combo: 988 }, total: 5000000, gathered: 9000, skins: ['paper'], settings });
  const old = parseSave(text, 'en');
  expect(JSON.stringify(old)).toBe(JSON.stringify({ ...freshSave('pl'), boosted: { score: 1004022, floor: 1180, combo: 988 }, total: 5000000, gathered: 9000, skins: ['paper'], settings }));
  old.settings.silent = true;
  old.settings.fast = false;
  expect(parseSave(JSON.stringify(old), 'en').settings).toEqual({ ...settings, silent: true, fast: false });
});
