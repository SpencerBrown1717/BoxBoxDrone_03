#!/usr/bin/env node
import { openSync, closeSync, readSync, fstatSync, writeFileSync, copyFileSync, constants, readFileSync } from 'node:fs';

const usage = `Sky Canvas CLI Preview · offline artwork only
  skycanvas example <new-show.json>
  skycanvas inspect <show.json>
  skycanvas render <show.json> <new-preview.svg>
  skycanvas --version
Coordinates are screen pixels only. No hardware connection or flight output.`;
const MAX_INPUT = 128 * 1024;
const example = new URL('./example.json', import.meta.url);

function readShow(file) {
  const fd = openSync(file, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  let data;
  try {
    const meta = fstatSync(fd);
    if (!meta.isFile() || meta.size > MAX_INPUT) throw new Error('Use a regular JSON file no larger than 128 KiB.');
    const bytes = Buffer.alloc(MAX_INPUT + 1);
    let length = 0;
    while (length < bytes.length) {
      const n = readSync(fd, bytes, length, bytes.length - length, null);
      if (!n) break;
      length += n;
    }
    if (length > MAX_INPUT) throw new Error('Show is larger than 128 KiB.');
    data = JSON.parse(bytes.toString('utf8', 0, length));
  } finally {
    closeSync(fd);
  }
  if (!object(data) || Object.keys(data).sort().join(',') !== 'frameMs,frames,palette') {
    throw new Error('A show must contain only frameMs, frames and palette.');
  }
  const { frameMs, frames, palette } = data;
  if (!Number.isInteger(frameMs) || frameMs < 1000 || frameMs > 10000) {
    throw new Error('frameMs must be an integer between 1000 and 10000.');
  }
  if (!object(palette) || Object.keys(palette).length === 0 ||
      Object.entries(palette).some(([key, value]) =>
        !/^[a-z]$/.test(key) || typeof value !== 'string' || !/^#[a-f0-9]{6}$/i.test(value))) {
    throw new Error('Use one lowercase letter per palette entry with a #RRGGBB color.');
  }
  if (!Array.isArray(frames) || frames.length < 1 || frames.length > 24) {
    throw new Error('Use 1 to 24 frames.');
  }
  const height = frames[0]?.length;
  const width = frames[0]?.[0]?.length;
  if (!(height >= 1 && height <= 32 && width >= 1 && width <= 48) ||
      frames.some(rows => !Array.isArray(rows) || rows.length !== height ||
        rows.some(row => typeof row !== 'string' || row.length !== width ||
          [...row].some(cell => cell !== '.' && !Object.hasOwn(palette, cell))))) {
    throw new Error('Each frame must have the same grid (up to 48 × 32), using palette letters or dots.');
  }
  return { frameMs, frames, palette, width, height };
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function preview({ frameMs, frames, palette, width, height }) {
  const cell = 18;
  const count = frames.length;
  const viewW = Math.max(360, (width + 2) * cell);
  const viewH = (height + 2) * cell + 28;
  const offset = (viewW - width * cell) / 2;
  const css = count === 1 ? '' : frames.map((_, i) => {
    const start = i * 100 / count;
    const end = (i + 1) * 100 / count;
    const keys = [
      ...(i > 0 ? ['0%{opacity:0}'] : []),
      `${start}%{opacity:1}`,
      `${end}%{opacity:0}`,
      ...(i < count - 1 ? ['100%{opacity:0}'] : []),
    ].join('');
    return `@keyframes f${i}{${keys}} .f${i}{animation:f${i} ${count * frameMs}ms steps(1,end) infinite}`;
  }).join('\n');
  const groups = frames.map((rows, i) => {
    const points = rows.flatMap((row, y) => [...row].flatMap((c, x) => c === '.' ? [] :
      [`<circle cx="${offset + (x + 0.5) * cell}" cy="${(y + 1.5) * cell}" r="5.5" fill="${palette[c]}"/>`]));
    return `<g class="f${i}" opacity="${i === 0 ? 1 : 0}">${points.join('')}</g>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${viewW}" height="${viewH}" viewBox="0 0 ${viewW} ${viewH}" role="img" aria-labelledby="title">
<title id="title">Sky Canvas light-show artwork preview</title>
<style>@media(prefers-reduced-motion:no-preference){${css}}</style>
<rect width="100%" height="100%" rx="12" fill="#101324"/>
${groups}
<text x="16" y="${viewH - 15}" fill="#e3e6f9" font-family="sans-serif" font-size="13">SKY CANVAS · ARTWORK PREVIEW ONLY</text>
</svg>\n`;
}

try {
  const [command, input, output, ...extra] = process.argv.slice(2);
  if ((!command || command === '--help' || command === 'help') && !input) {
    console.log(usage);
  } else if (command === '--version' && !input) {
    console.log(JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version);
  } else if (command === 'example' && input && !output) {
    copyFileSync(example, input, constants.COPYFILE_EXCL);
    console.log(`Created ${input}`);
  } else if (command === 'inspect' && input && !output) {
    const { width, height, frames, frameMs } = readShow(input);
    console.log(JSON.stringify({ mode: 'artwork-preview', width, height, frames: frames.length, frameMs }));
  } else if (command === 'render' && input && output && !extra.length && /\.svg$/i.test(output)) {
    writeFileSync(output, preview(readShow(input)), { flag: 'wx', encoding: 'utf8' });
    console.log(`Created ${output}. Open it in a web browser.`);
  } else {
    throw new Error(usage);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
