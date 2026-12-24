import { expect, it } from 'vitest';

const files = import.meta.glob('../src/core/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const allowedMath = ['imul', 'floor', 'max', 'min', 'abs', 'sqrt', 'sign'];
const forbidden = /\b(Date|performance|window|document|navigator|localStorage|setTimeout|requestAnimationFrame|phaser)\b|\*\*/i;

it('core has no browser, Phaser, clock or non-deterministic maths', () => {
  expect(Object.keys(files).length).toBeGreaterThan(4);
  for (const [name, source] of Object.entries(files)) {
    const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(code.match(forbidden)?.[0], name).toBeUndefined();
    for (const m of code.matchAll(/Math\.(\w+)/g)) expect(allowedMath, `${name}: Math.${m[1]}`).toContain(m[1]);
    for (const m of code.matchAll(/from '([^']+)'/g)) expect(m[1], name).toMatch(/^\.\//);
  }
});
