import sharp from "sharp";

/**
 * Crops the avatar photo to the face region and samples it into a 40x40 grid.
 * Returns a 40x40 array of values: -1 for plain background, 0..6 for 7 shade levels
 * (0 = lightest/highlight, 6 = darkest/hair/shadow).
 */
export async function buildAvatarGrid(imagePath, gridSize = 40) {
  const image = sharp(imagePath);
  const meta = await image.metadata();
  const width = meta.width;
  const height = meta.height;

  const { data, info } = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const isBg = (r, g, b, a) => a < 30 || (r > 218 && g > 218 && b > 218);

  let minY = info.height;
  let maxY = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (!isBg(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const subjectHeight = Math.max(1, maxY - minY);
  const cropSize = Math.min(width, height, Math.round(subjectHeight * 0.38));

  // Find horizontal bounds of the head region (top 32% of subject)
  const headEndY = Math.min(info.height, minY + Math.round(subjectHeight * 0.32));
  let headMinX = info.width;
  let headMaxX = 0;
  for (let y = minY; y < headEndY; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (!isBg(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        if (x < headMinX) headMinX = x;
        if (x > headMaxX) headMaxX = x;
      }
    }
  }

  const headCenterX = Math.round((headMinX + headMaxX) / 2);
  const topPad = Math.round(cropSize * 0.08);
  const left = Math.max(0, Math.min(width - cropSize, headCenterX - Math.round(cropSize / 2)));
  const top = Math.max(0, Math.min(height - cropSize, minY - topPad));

  const resized = await sharp(imagePath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(gridSize, gridSize, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const luminances = [];
  const rawGrid = Array.from({ length: gridSize }, () => Array(gridSize).fill(-1));

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const i = (y * gridSize + x) * 4;
      const r = resized[i];
      const g = resized[i + 1];
      const b = resized[i + 2];
      const a = resized[i + 3];
      if (isBg(r, g, b, a)) {
        rawGrid[y][x] = -1;
      } else {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        rawGrid[y][x] = lum;
        luminances.push(lum);
      }
    }
  }

  if (luminances.length === 0) return rawGrid;

  luminances.sort((a, b) => a - b);
  const low = luminances[Math.floor(luminances.length * 0.04)];
  const high = luminances[Math.floor(luminances.length * 0.96)];
  const span = Math.max(1, high - low);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const lum = rawGrid[y][x];
      if (lum < 0) continue;
      // 0 = lightest, 6 = darkest
      const norm = Math.max(0, Math.min(1, (lum - low) / span));
      rawGrid[y][x] = Math.min(6, Math.max(0, Math.floor((1 - norm) * 6.999)));
    }
  }

  return rawGrid;
}
