// Sample the same cover crop that the homepage displays. Build the distribution
// once per crop, never per animation frame. A bright ripple attracts more
// particles than an equally bright patch of flat water.
export function mapSurface(pixels: Uint8ClampedArray, width: number, height: number, positions: Float32Array, targets: Float32Array) {
  const cumulative = new Float64Array(width * height);
  let total = 0;
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      const i = 4 * (x + width * y);
      const light = (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) / 1020;
      const above = Math.max(0, y - 2), below = Math.min(height - 1, y + 2);
      const contrast = (2 * pixels[i + 1] - pixels[4 * (x + width * above) + 1]
        - pixels[4 * (x + width * below) + 1]) / 510;
      const ceiling = 1 - y / height;
      const warmth = Math.max(0, pixels[i] - pixels[i + 2]) / 255;
      total += .003 + ceiling * (.15 * light ** 3 + 4 * Math.max(0, contrast) + .34 * warmth * light);
      cumulative[x * height + y] = total;
    }
  }
  // Column order preserves the neighbourhood of each stretch of the river.
  for (let j = 0; j < positions.length; j += 3) {
    const rank = positions[j] / (2 * Math.PI) * total;
    let lo = 0, hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cumulative[mid] < rank) lo = mid + 1;
      else hi = mid;
    }
    const x = Math.floor(lo / height), y = lo % height;
    const seed = positions[j + 2];
    targets[j] = (x + seed) / width;
    targets[j + 1] = (y + seed * 71 % 1) / height;
    targets[j + 2] = pixels[4 * (x + width * y) + 1] / 255;
  }
}

export function sampleSurface(photo: HTMLImageElement, crop: number[], positions: Float32Array, targets: Float32Array) {
  const [left, top, u, v] = crop;
  const w = photo.naturalWidth * u, h = photo.naturalHeight * v;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 576 / Math.max(w, h));
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(photo, left * photo.naturalWidth, top * photo.naturalHeight, w, h, 0, 0, canvas.width, canvas.height);
  let pixels: ImageData;
  try {
    pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    // When readback is blocked, the current can still dissolve into the photo.
    return false;
  }
  mapSurface(pixels.data, canvas.width, canvas.height, positions, targets);
  return true;
}
