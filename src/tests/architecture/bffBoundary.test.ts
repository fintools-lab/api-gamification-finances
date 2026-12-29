import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * The BFF layer (src/bff/) composes core services into client-shaped
 * responses. Two rules keep it a thin, removable layer:
 *   1. BFF code calls core services only — never repositories, the Prisma
 *      client or `@prisma/client` (no data access, no duplicated rules).
 *   2. The core never imports the BFF; only the route index mounts it.
 */
const SRC = join(__dirname, '..', '..');
const BFF = join(SRC, 'bff');

const tsFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    if (name.startsWith('._')) return []; // macOS AppleDouble sidecars on exFAT
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsFiles(path);
    return path.endsWith('.ts') ? [path] : [];
  });

const importsOf = (file: string): string[] =>
  [...readFileSync(file, 'utf8').matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1] ?? '');

const isTest = (file: string): boolean => file.endsWith('.test.ts') || file.includes(`${sep}__tests__${sep}`);
const rel = (file: string): string => relative(SRC, file).split(sep).join('/');

describe('BFF boundary', () => {
  it('BFF code reaches data only through core services', () => {
    const offenders = tsFiles(BFF)
      .filter((f) => !isTest(f))
      .flatMap((f) => importsOf(f)
        .filter((i) => /\/repositories\/|\/config\/database|^@prisma\/client$/.test(i))
        .map((i) => `${rel(f)} imports ${i}`));
    expect(offenders).toEqual([]);
  });

  it('the core never imports the BFF (only routes/index.ts mounts it)', () => {
    const offenders = tsFiles(SRC)
      .filter((f) => !f.startsWith(BFF + sep) && !isTest(f) && rel(f) !== 'routes/index.ts')
      .flatMap((f) => importsOf(f)
        .filter((i) => /(^|\/)bff\//.test(i))
        .map((i) => `${rel(f)} imports ${i}`));
    expect(offenders).toEqual([]);
  });
});
