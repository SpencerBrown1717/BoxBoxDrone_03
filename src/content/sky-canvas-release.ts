interface DesktopDownload {
  platform: 'mac' | 'windows';
  label: string;
  description: string;
  filename: string;
  bytes: number | null;
  sha256: string | null;
}

const version = '0.2.2';
const tag = `sky-canvas-v${version}`;
const assetURL = `https://github.com/SpencerBrown1717/BoxBoxDrone_03/releases/download/${tag}`;

// Fill in bytes and SHA-256 from each tested release ZIP. Leave unavailable builds null.
const targets: DesktopDownload[] = [
  {
    platform: 'mac',
    label: 'Apple Silicon',
    description: 'For Macs with an Apple chip.',
    filename: `Sky-Canvas-${version}-darwin-arm64.dmg`,
    bytes: 143657832,
    sha256: '365bdee93d9e979b5bb367c5ff6c79d439c15527ddbdd188627749ac009d89ec',
  },
  {
    platform: 'mac',
    label: 'Intel',
    description: 'For Intel Macs. Launch verification is pending.',
    filename: `Sky-Canvas-${version}-darwin-x64.dmg`,
    bytes: 152346684,
    sha256: 'c1ee1414a487e909f7eadb1847b04d1b4aa761ab8d017de78e38ef85bd119db4',
  },
  {
    platform: 'windows',
    label: 'Windows x64',
    description: 'For Windows PCs with an Intel or AMD processor.',
    filename: `Sky-Canvas-${version}-win32-x64.exe`,
    bytes: 127104507,
    sha256: 'f5c91f1809c7e7a81495962dab909b0fe0bffc3512d57991a6e543b56b746d22',
  },
];

const downloads = targets.flatMap((target) => {
  const { bytes, sha256 } = target;
  if (bytes === null && sha256 === null) return [];
  if (bytes === null || !Number.isSafeInteger(bytes) || bytes <= 0 || !sha256 || !/^[a-f0-9]{64}$/.test(sha256)) {
    throw new Error(`Invalid Sky Canvas release metadata for ${target.filename}`);
  }
  return [{ ...target, bytes, sha256, href: `${assetURL}/${target.filename}` }];
});

export const skyCanvasRelease = {
  version,
  downloads,
  checksumHref: `${assetURL}/SHA256SUMS.txt`,
  available: downloads.length > 0,
};
