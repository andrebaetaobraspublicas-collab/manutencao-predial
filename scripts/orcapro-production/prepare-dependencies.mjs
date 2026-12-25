import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url)));
const serialize = value => JSON.stringify(value, null, 2) + '\n';
const hashes = new Map([
  ['sinapi', 'b757d693cd9b8c8992f9a2260d3c616fac8fb9f2590be4fcf60378779f740fba'],
  ['infra', '365000676a88b336935b9fbc23b868d7db0faa513c905b137650c82e95723993'],
]);

// Create only dependency manifests. No install, configuration or remote access.
export function prepareDependencies(product, output) {
  if (!hashes.has(product) || !output) throw new Error('Expected sinapi|infra and a new output directory');
  const pkg = read('./runtime/package.json');
  const lock = read('./runtime/package-lock.json');
  if (product === 'infra') pkg.name = lock.name = lock.packages[''].name = 'orcapro-private-runtime-1';
  if (createHash('sha256').update(serialize(lock)).digest('hex') !== hashes.get(product))
    throw new Error('Unexpected runtime lock');

  // Production resolves mail separately from the compiled API directory.
  const mail = read('../../package-lock.json').packages['node_modules/nodemailer'];
  if (mail.version !== '10.3.1' || mail.dependencies) throw new Error('Review separate mail dependency');
  const mailPkg = { name: 'orcapro-dist-mail', version: '1.0.0', private: true, dependencies: { nodemailer: mail.version } };
  const mailLock = {
    name: mailPkg.name, version: mailPkg.version, lockfileVersion: 3, requires: true,
    packages: { '': mailPkg, 'node_modules/nodemailer': mail },
  };
  mkdirSync(output);
  const dist = join(output, 'apps/api/dist');
  mkdirSync(dist, { recursive: true });
  for (const [dir, manifest, exact] of [[output, pkg, lock], [dist, mailPkg, mailLock]]) {
    writeFileSync(join(dir, 'package.json'), serialize(manifest), { flag: 'wx' });
    writeFileSync(join(dir, 'package-lock.json'), serialize(exact), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  prepareDependencies(process.argv[2], process.argv[3]);
