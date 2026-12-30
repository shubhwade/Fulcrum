/** The examples run, and the written documentation matches the code. */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as engine from '@fulcrum/engine';
import { describe, expect, it } from 'vitest';

const path = (relative: string): string =>
  fileURLToPath(new URL(`../../${relative}`, import.meta.url));
const read = (relative: string): string => readFileSync(path(relative), 'utf8');
const tsx = createRequire(import.meta.url).resolve('tsx/cli');
const run = (name: string): string =>
  execFileSync(process.execPath, [tsx, path(`examples/src/${name}.ts`)], { encoding: 'utf8' });

describe('examples', { timeout: 30_000 }, () => {
  it('sale: the golden waterfall, to the cent', () => {
    const out = run('sale');
    for (const amount of ['$10,000,000.00', '$40,909,090.91', '$8,181,818.18', '$54,000,000.00'])
      expect(out).toContain(amount);
  });

  it('offer: holding the shares beats a same-day sale after tax', () => {
    const nets = [...run('offer').matchAll(/net \$([\d,]+)/g)].map((m) =>
      Number(m[1]?.replaceAll(',', '')),
    );
    expect(nets).toHaveLength(6);
    for (let i = 0; i < nets.length; i += 2)
      expect(nets[i + 1] ?? 0).toBeGreaterThan(nets[i] ?? Infinity);
  });

  it('dilution: a $10M SAFE cap on 12.9M shares converts at $0.775', () => {
    const out = run('dilution');
    expect(out).toContain('Round price: $3.1000');
    expect(out).toContain('1,290,323 shares at $0.7750 (cap)');
  });
});

describe('documentation', () => {
  const docs = ['README.md', 'packages/engine/README.md', 'apps/web/src/lib/docs.tsx'];

  it.each(docs)('%s only imports names the engine exports', (file) => {
    const names = [...read(file).matchAll(/import \{([^}]*)\} from '@fulcrum\/engine'/g)]
      .flatMap((m) => (m[1] ?? '').split(','))
      .map((n) => n.trim())
      .filter((n) => n && !n.startsWith('type '));
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => !(n in engine))).toEqual([]);
  });

  it('install commands point at the current engine version', () => {
    const { version } = JSON.parse(read('packages/engine/package.json')) as { version: string };
    const file = `/releases/download/v${version}/fulcrum-engine-${version}.tgz`;
    expect(read('README.md')).toContain(file);
    expect(read('packages/engine/README.md')).toContain(file);
    expect(read('apps/web/src/lib/site.ts')).toContain(`ENGINE_VERSION = '${version}'`);
    expect(read('CHANGELOG.md')).toContain(`## v${version}`);
  });
});
