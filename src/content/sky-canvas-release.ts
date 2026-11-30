interface MacDownload {
  label: string;
  description: string;
  filename: string;
  bytes: number | null;
  sha256: string | null;
}

const version = '0.2.1';
const tag = `sky-canvas-v${version}`;
const assetURL = `https://github.com/SpencerBrown1717/BoxBoxDrone_03/releases/download/${tag}`;

// Fill in bytes and SHA-256 from each tested release ZIP. Leave unavailable builds null.
const targets: MacDownload[] = [
  {
    label: 'Apple Silicon',
    description: 'For Macs with an Apple chip.',
    filename: `Sky-Canvas-${version}-darwin-arm64.zip`,
    bytes: 134852482,
    sha256: '41d6e6f77e60eb99944b8bcc4ce429628ec37c1c9335638fb5e3ce3420a8b64f',
  },
  {
    label: 'Intel',
    description: 'For Macs with an Intel processor.',
    filename: `Sky-Canvas-${version}-darwin-x64.zip`,
    bytes: 142287446,
    sha256: '54494ee834d341345e60a4aa790f4ecb00ef7c5b4c304852e7eabd6bb82efd1e',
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
