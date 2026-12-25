import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Every file of the finished page with the sum of its contents, in a fixed order. */
export function listFiles(root) {
  return (readdirSync(root, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
    .map((f) => join(f.parentPath, f.name))
    .map((path) => [relative(root, path).split(sep).join('/'), createHash('sha256').update(readFileSync(path)).digest('hex')])
    .sort(([a], [b]) => (a < b ? -1 : 1));
}
export function fillWorker(source, files) {
  const version = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 12);
  return source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files));
}

/** Writes `sw.js` next to the built game. The same files always give the same version. */
export function offline() {
  let out = 'dist';
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { out = join(config.root, config.build.outDir); },
    closeBundle() { writeFileSync(join(out, 'sw.js'), fillWorker(readFileSync(new URL('./sw.js', import.meta.url), 'utf8'), listFiles(out))); },
  };
}
