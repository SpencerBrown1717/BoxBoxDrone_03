import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { test } from 'node:test';

test('download installs offline and renders a user-edited show', () => {
  const folder = mkdtempSync(resolve(tmpdir(), 'skycanvas-install-'));
  const version = JSON.parse(readFileSync('tools/skycanvas-preview/package.json')).version;
  const archive = resolve(`public/downloads/skycanvas-preview-${version}.tgz`);
  const npm = (...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: folder, encoding: 'utf8',
  }).trim();
  const run = (...args) => npm('exec', '--offline', '--', 'skycanvas', ...args);
  try {
    npm('install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', archive);
    assert.equal(run('--version'), version);
    assert.match(run('--help'), /No hardware connection or flight output/);
    run('example', 'show.json');
    const showFile = resolve(folder, 'show.json');
    const show = JSON.parse(readFileSync(showFile));
    show.palette.o = '#123456';
    writeFileSync(showFile, JSON.stringify(show));
    assert.deepEqual(JSON.parse(run('inspect', 'show.json')), {
      mode: 'artwork-preview', width: 7, height: 7, frames: 2, frameMs: 1500,
    });
    run('render', 'show.json', 'preview.svg');
    const svg = readFileSync(resolve(folder, 'preview.svg'), 'utf8');
    assert.match(svg, /fill="#123456"/);
    assert.match(svg, /@keyframes f1/);
    assert.doesNotMatch(svg, /<script|<image|<a\b/);
    const cli = (...args) => spawnSync(process.execPath,
      [resolve(folder, 'node_modules/skycanvas-preview/skycanvas.mjs'), ...args],
      { cwd: folder, encoding: 'utf8' });
    assert.equal(cli('render', 'show.json', 'preview.svg').status, 1);
    assert.equal(readFileSync(resolve(folder, 'preview.svg'), 'utf8'), svg);
    assert.equal(cli('render', 'show.json', 'preview.sky').status, 1);
    assert.equal(cli('flight', 'show.json').status, 1);
    for (const invalid of [
      { ...show, frameMs: 25 },
      { ...show, palette: { x: '" onclick="alert(1)' } },
      { ...show, frames: [['x'], ['o.']] },
      { ...show, frames: [null] },
      { ...show, latitude: 41 },
    ]) {
      writeFileSync(showFile, JSON.stringify(invalid));
      assert.equal(cli('render', 'show.json', 'invalid.svg').status, 1);
      assert.equal(existsSync(resolve(folder, 'invalid.svg')), false);
    }
  } finally {
    rmSync(folder, { force: true, recursive: true });
  }
});
