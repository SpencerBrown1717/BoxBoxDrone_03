interface MacDownload {
  label: string;
  description: string;
  filename: string;
  bytes: number | null;
  sha256: string | null;
}

const version = '0.2.0';
const tag = `sky-canvas-v${version}`;
const assetURL = `https://github.com/SpencerBrown1717/BoxBoxDrone_03/releases/download/${tag}`;

// Fill in bytes and SHA-256 from each tested release ZIP. Leave unavailable builds null.
const targets: MacDownload[] = [
  {
    label: 'Apple Silicon',
    description: 'For Macs with an Apple chip.',
    filename: `Sky-Canvas-${version}-darwin-arm64.zip`,
    bytes: null,
    sha256: null,
  },
  {
    label: 'Intel',
    description: 'For Macs with an Intel processor.',
    filename: `Sky-Canvas-${version}-darwin-x64.zip`,
    bytes: null,
    sha256: null,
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
