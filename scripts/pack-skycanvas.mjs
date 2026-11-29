import { mkdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const out = 'public/downloads';
mkdirSync(out, { recursive: true });
const pack = spawnSync(process.execPath, [
  process.env.npm_execpath, 'pack', './tools/skycanvas-preview',
  '--offline', '--ignore-scripts', '--pack-destination', out,
], { stdio: 'inherit' });
if (pack.status !== 0) {
  console.error(pack.error ?? 'Could not pack Sky Canvas CLI Preview.');
  process.exit(1);
}
const version = JSON.parse(readFileSync('tools/skycanvas-preview/package.json', 'utf8')).version;
const data = readFileSync(`${out}/skycanvas-preview-${version}.tgz`);
if (data.length === 0 || data.length > 64 * 1024) {
  console.error('Unexpected Sky Canvas archive size.');
  process.exit(1);
}
