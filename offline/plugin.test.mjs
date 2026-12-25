import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { fillWorker, listFiles } from './plugin.mjs';

it('the list for offline use has every file but the worker itself, and another file means another version', () => {
  const root = mkdtempSync(join(tmpdir(), 'wieza-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'index.html'), 'a');
  writeFileSync(join(root, 'assets', 'b.js'), 'b');
  writeFileSync(join(root, 'sw.js'), 'old');
  const files = listFiles(root), first = fillWorker('__VERSION__ __FILES__', files);
  expect(files.map(([path]) => path)).toEqual(['assets/b.js', 'index.html']);
  expect(files[1][1]).toBe(createHash('sha256').update('a').digest('hex'));
  expect(fillWorker('__VERSION__ __FILES__', listFiles(root))).toBe(first);
  writeFileSync(join(root, 'index.html'), 'c');
  expect(fillWorker('__VERSION__ __FILES__', listFiles(root)).split(' ')[0]).not.toBe(first.split(' ')[0]);
});
