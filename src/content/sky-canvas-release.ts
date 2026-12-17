import { readFileSync } from 'node:fs';

// Use the exact public manifest consumed by the desktop update checker.
// Fail the build if any advertised package is missing or points elsewhere.
const manifest = JSON.parse(readFileSync('public/updates/sky-canvas-v1.json', 'utf8'));
const version: string = manifest.version;
if (manifest.schema !== 1 || manifest.channel !== 'stable' || !/^\d+\.\d+\.\d+$/.test(version)
    || !Array.isArray(manifest.artifacts) || manifest.artifacts.length !== 3) {
  throw new Error('Invalid Sky Canvas desktop release');
}
const assetURL = `https://github.com/SpencerBrown1717/BoxBoxDrone_03/releases/download/sky-canvas-v${version}`;
const targets = [
  { platform: 'mac', arch: 'arm64', label: 'Apple Silicon', description: 'For Macs with an Apple chip.' },
  { platform: 'mac', arch: 'x64', label: 'Intel', description: 'For Intel Macs. Launch verification is pending.' },
  { platform: 'windows', arch: 'x64', label: 'Windows x64', description: 'For PCs with Intel or AMD processors. Launch verification is pending.' },
] as const;

const downloads = targets.map((target) => {
  const suffix = target.platform === 'mac' ? `darwin-${target.arch}.zip` : 'win32-x64.exe';
  const filename = `Sky-Canvas-${version}-${suffix}`;
  const asset = manifest.artifacts.find((row: { fileName: string }) => row.fileName === filename);
  const href = `${assetURL}/${filename}`;
  if (!asset || asset.url !== href || asset.arch !== target.arch ||
      asset.platform !== (target.platform === 'mac' ? 'darwin' : 'win32') ||
      !Number.isSafeInteger(asset.size) || asset.size <= 0 || !/^[a-f0-9]{64}$/.test(asset.sha256)) {
    throw new Error(`Invalid Sky Canvas release metadata for ${filename}`);
  }
  return { ...target, filename, href, bytes: asset.size as number, sha256: asset.sha256 as string };
});

export const skyCanvasRelease = {
  version,
  downloads,
  checksumHref: `${assetURL}/SHA256SUMS.txt`,
  available: downloads.length > 0,
};
