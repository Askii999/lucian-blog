import type { CSSProperties } from 'react';

export const landscapes = {
  light: '/images/reading-wallpaper-light.webp?v=alpine',
  dark: '/images/reading-wallpaper.webp?v=alpine',
};

export type Theme = keyof typeof landscapes;
export const landscapeStyle = {
  '--dawn': `url("${landscapes.light}")`,
  '--night': `url("${landscapes.dark}")`,
} as CSSProperties;

// Map viewport coordinates back to the cover-sized photograph. The shader's
// shoreline and mountain ridge are defined in image space, independent of DPR.
export function landscapeFrame(width: number, height: number, imageAspect: number, x: number, y: number, dpr: number) {
  const aspect = width / height;
  const u = Math.min(1, aspect / imageAspect);
  const v = Math.min(1, imageAspect / aspect);
  const scale = Math.min(dpr, 1.5, 2048 / Math.max(width, height), Math.sqrt(1_400_000 / (width * height)));
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
    crop: [(1 - u) * x, (1 - v) * y, u, v],
  };
}

// Give the transition a decoded backdrop, with a short deadline on slow connections.
export async function prepareLandscape(theme: Theme) {
  const photo = new Image();
  photo.src = landscapes[theme];
  let timeout: number | undefined;
  try {
    await Promise.race([
      photo.decode(),
      new Promise<void>(resolve => { timeout = window.setTimeout(resolve, 450); }),
    ]);
  } catch {
    // The CSS gradient also covers browsers without image decoding support.
  } finally {
    window.clearTimeout(timeout);
  }
}
