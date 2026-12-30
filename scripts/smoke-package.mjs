/**
 * Install a packed engine tarball into an empty project and use it the way a consumer would:
 * ES module import, CommonJS require and TypeScript types.
 *
 *   node scripts/smoke-package.mjs path/to/fulcrum-engine-0.2.0.tgz
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const tarball = process.argv[2];
if (!tarball) throw new Error('Pass the path of the packed tarball.');

const dir = mkdtempSync(join(tmpdir(), 'fulcrum-smoke-'));
const run = (command, args) =>
  execFileSync(command, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const use = `
const cap = {
  debt: [{ name: 'Loan', principal: 10e6, seniority: 1 }],
  preferred: [{ name: 'Series A', invested: 20e6, shares: 5e6, prefMultiple: 1, participating: false, seniorityRank: 1 }],
  commonShares: 5e6,
  optionPoolShares: 1e6,
};
const paid = runWaterfall(cap, 100e6).payouts.map((p) => p.amount);
`;
const check = `
if (String(paid) !== '10000000,40909090.91,40909090.91,8181818.18') throw new Error('Wrong payouts: ' + paid);
`;

writeFileSync(join(dir, 'package.json'), '{ "private": true }\n');
writeFileSync(
  join(dir, 'esm.mjs'),
  `import { runWaterfall } from '@fulcrum/engine';\n${use}${check}`,
);
writeFileSync(
  join(dir, 'cjs.cjs'),
  `const { runWaterfall } = require('@fulcrum/engine');\n${use}${check}`,
);
const types = `${use}export const total: number = paid.reduce((a, b) => a + b, 0);\n`;
writeFileSync(join(dir, 'types.mts'), `import { runWaterfall } from '@fulcrum/engine';\n${types}`);
writeFileSync(join(dir, 'types.cts'), `import { runWaterfall } from '@fulcrum/engine';\n${types}`);

run('npm', ['install', '--no-audit', '--no-fund', resolve(tarball)]);
run(process.execPath, ['esm.mjs']);
run(process.execPath, ['cjs.cjs']);
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
run(process.execPath, [
  tsc,
  '--noEmit',
  '--strict',
  '--target',
  'es2022',
  '--module',
  'nodenext',
  'types.mts',
  'types.cts',
]);
console.log(`The package installs and works on Node ${process.version} (ESM, CommonJS, types).`);
