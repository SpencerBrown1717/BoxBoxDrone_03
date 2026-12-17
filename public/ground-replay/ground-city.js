/* A deterministic fictional neighbourhood, shared by the offline generator and viewer.
 * There are no map requests, real coordinates or photos in this fixture. */
const GroundCity = (() => {
  const width = 960,
    height = 384,
    originX = 80,
    originY = 207,
    side = 64;
  function random(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function build() {
    const rng = random(87);
    const int = (max) => Math.floor(rng() * max);
    const cells = new Uint32Array(width * height);
    function rect(x, y, w, h, color) {
      for (let j = Math.max(0, y); j < Math.min(height, y + h); j++) {
        cells.fill(color, j * width + Math.max(0, x), j * width + Math.min(width, x + w));
      }
    }
    function grove(x, y, r, color) {
      for (let dy = -r; dy <= r; dy++) {
        const dx = Math.round(Math.sqrt(r * r - dy * dy));
        rect(x - dx, y + dy, dx * 2 + 1, 1, color);
      }
    }
    function tree(x, y) {
      const r = 2 + int(4);
      grove(x + 2, y + 2, r, 0x2f493f);
      grove(x, y, r, [0x557c56, 0x70905e, 0x799762, 0x476d50][int(4)]);
      grove(x - 1, y - 1, Math.max(1, r - 2), 0x91a966);
    }
    function roof(x, y, w, h) {
      rect(x + 4, y + 5, w, h, 0x434947);
      rect(x, y, w, h, [0xb7b6a5, 0xc88469, 0xe7deca, 0x93a4a8, 0xcab098][int(5)]);
      rect(x + 1, y + 1, w - 2, 1, 0xefeadd);
      rect(x + 1, y + h - 3, w - 1, 3, 0x767875);
      if (rng() < 0.65) {
        rect(x + 3, y + 4, w - 7, Math.ceil(h / 3), 0x455563);
        for (let k = 5; k < w - 5; k += 4) rect(x + k, y + 4, 1, Math.ceil(h / 3), 0x8192a0);
      } else rect(x + 3, y + 4, 5, 4, 0xf7f1db);
    }

    // Alternating parks, warehouses, gardens and small apartment blocks.
    cells.fill(0x869875);
    for (let col = 0; col < 10; col++)
      for (let row = 0; row < 5; row++) {
        const x = col * 96,
          y = row * 80;
        const park = (col + row * 3) % 7 === 0;
        rect(x + 6, y + 6, 84, 68, park ? 0x7e9d61 : 0xa2a18b);
        if (park) {
          rect(x + 27, y + 6, 3, 69, 0xddd4b8);
          rect(x + 6, y + 36, 85, 3, 0xddd4b8);
          for (let i = 0; i < 45; i++) tree(x + 10 + int(72), y + 8 + int(61));
        } else if (rng() < 0.26) {
          rect(x + 11, y + 8, 74, 64, 0x727973);
          roof(x + 14, y + 12, 47 + int(22), 28 + int(12));
          for (let k = 18; k < 80; k += 6) rect(x + k, y + 59, 1, 9, 0xbcbca9);
        } else {
          for (let k = 0; k < 3; k++)
            for (let n = 0; n < 2; n++) {
              const u = x + 8 + 27 * k,
                v = y + 8 + 32 * n;
              rect(u, v, 26, 31, [0xbbbaa1, 0x8b995f, 0x92a577][int(3)]);
              const h = 12 + int(8);
              roof(u + 3 + int(4), v + 3 + int(6), 13 + int(8), h);
              tree(u + 3 + int(19), v + 26);
            }
        }
      }
    for (let y = 0; y < height; y++) {
      const river = 600 + Math.round(22 * Math.sin(y / 46) + 0.35 * y);
      rect(river - 31, y, 62, 1, 0x5e8860);
      rect(river - 23, y, 46, 1, 0x91bcb2);
      rect(river - 21, y, 42, 1, 0x528e9c);
      rect(river - 12 + int(18), y, int(9), 1, 0x6196a3);
      if (y % 5 === 0) tree(river + (rng() < 0.5 ? -28 : 28), y);
    }
    for (let x = 0; x < width; x += 96) {
      if (x === 672) continue;
      rect(x - 6, 0, 12, height, 0xc7c1af);
      rect(x - 4, 0, 8, height, 0x585f61);
      for (let i = 0; i < height; i += 9) rect(x, i, 1, 4, 0x91948c);
    }
    for (let y = 0; y < height; y += 80) {
      rect(0, y - 6, width, 12, 0xccc7b3);
      rect(0, y - 4, width, 8, 0x555d62);
      for (let i = 0; i < width; i += 9) rect(i, y, 4, 1, 0xb1ac94);
    }
    // A painted origin marker and a distinct drop pad share the same local grid.
    for (const x of [originX, originX + 800]) {
      rect(x - 11, originY - 11, 22, 22, 0xe9ebe1);
      rect(x - 9, originY - 9, 18, 18, 0x252d37);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          if (int(2)) rect(x - 7 + i * 4, originY - 7 + j * 4, 3, 3, 0xeeeeec);
        }
    }
    // The duplicate is a literal copy in a distant part of the reference.
    const duplicate = cells.slice();
    for (let y = 0; y < 96; y++)
      duplicate.set(cells.subarray((130 + y) * width + 352, (130 + y) * width + 448), (16 + y) * width + 640);
    function render(source) {
      const gray = new Uint8Array(width * height);
      for (let i = 0; i < source.length; i++) {
        const c = source[i];
        gray[i] = Math.round(0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255));
      }
      return { cells: source, gray };
    }
    const normal = render(cells.slice());
    // One 64 x 64 reference block changes between fictional survey runs.
    // Rebuild a warehouse roof inside the block centred on local (320, 30).
    rect(394, 170, 36, 36, 0x33393a);
    rect(392, 168, 36, 35, 0xf1e9d4);
    rect(393, 169, 34, 31, 0x414b59);
    for (let u = 395; u < 426; u += 6)
      for (let v = 171; v < 199; v += 9) {
        rect(u, v, 5, 8, 0x8ea3b5);
        rect(u, v, 5, 2, 0xc6e3ed);
      }
    return { normal, duplicate: render(duplicate), changed: render(cells) };
  }
  function capture(board, x, y, seed, obscured = false) {
    const rng = random(seed);
    const left = originX + Math.round(x) - 32,
      top = originY - Math.round(y) - 32;
    if (left < 0 || top < 0 || left + side > width || top + side > height)
      throw new RangeError("Outside the fictional grid");
    const frame = new Uint8Array(side * side);
    for (let j = 0; j < side; j++)
      for (let i = 0; i < side; i++) {
        const v = obscured ? 36 : board[(top + j) * width + left + i];
        const noise = seed === null ? 0 : Math.round(12 * rng() - 6);
        frame[j * side + i] = Math.min(255, Math.max(0, v + noise));
      }
    return frame;
  }
  return { build, capture, width, height, originX, originY, side };
})();
if (typeof module !== "undefined") module.exports = GroundCity;
