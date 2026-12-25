import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareDependencies } from './prepare-dependencies.mjs';

const read = path => JSON.parse(readFileSync(path));
const source = file => read(new URL(file, import.meta.url));
const root = source('../../package-lock.json').packages;

test('shared workspace keeps the production overrides and patched versions', () => {
  assert.deepEqual(source('../../package.json').overrides, source('./runtime/package.json').overrides);
  const expected = {
    'jsonwebtoken/node_modules/semver': '7.8.6',
    mysql2: '3.26.5', qs: '6.17.2', 'cross-spawn': '7.1.1', effect: '3.22.6',
    flatted: '3.5.0', 'form-data': '4.0.7', terser: '5.51.3', 'js-yaml': '4.3.3',
    '@istanbuljs/load-nyc-config/node_modules/js-yaml': '3.15.3',
    '@nestjs/swagger/node_modules/js-yaml': '5.4.2',
  };
  for (const [name, version] of Object.entries(expected))
    assert.equal(root['node_modules/' + name].version, version, name);
});

for (const [product, suffix] of [['sinapi', 0], ['infra', 1]]) {
  test(product + ' reproduces the audited lock and keeps mail separate', t => {
    const base = mkdtempSync(join(tmpdir(), 'orcapro-deps-'));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const dir = join(base, product);
    prepareDependencies(product, dir);
    assert.throws(() => prepareDependencies(product, dir), { code: 'EEXIST' });
    const pkg = read(join(dir, 'package.json'));
    const lock = read(join(dir, 'package-lock.json'));
    assert.equal(pkg.name, 'orcapro-private-runtime-' + suffix);
    assert.equal(pkg.name, lock.name);
    assert.deepEqual(pkg.dependencies, lock.packages[''].dependencies);
    assert.equal(lock.packages['node_modules/qs'].version, '6.17.2');
    assert.deepEqual(lock.packages['node_modules/jsonwebtoken/node_modules/semver'], root['node_modules/jsonwebtoken/node_modules/semver']);
    for (const entry of Object.values(lock.packages)) {
      if (entry.resolved) assert.equal(new URL(entry.resolved).origin, 'https://registry.npmjs.org');
    }
    const mail = read(join(dir, 'apps/api/dist/package-lock.json'));
    assert.equal(mail.packages['node_modules/nodemailer'].version, '10.3.1');
  });
}
