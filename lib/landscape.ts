import type { CSSProperties } from 'react';

export const landscapes = {
  light: '/images/reading-wallpaper-light.webp?v=summer',
  dark: '/images/reading-wallpaper.webp?v=summer',
};
export const rooms = {
  light: '/images/seaside-room-light.webp',
  dark: '/images/seaside-room.webp',
};

export type Theme = keyof typeof landscapes;
export const landscapeStyle = {
  '--dawn': `url("${landscapes.light}")`,
  '--night': `url("${landscapes.dark}")`,
} as CSSProperties;

// Keep the light source and the moving surface aligned with the CSS cover crop.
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

export function sceneFrame(host: HTMLElement, image: HTMLImageElement) {
  const style = getComputedStyle(host);
  const position = (axis: string) => parseFloat(style.getPropertyValue('--scene-' + axis)) / 100;
  return landscapeFrame(host.clientWidth, host.clientHeight, image.naturalWidth / image.naturalHeight,
    position('x'), position('y'), window.devicePixelRatio || 1);
}

// Give the transition a decoded backdrop, with a short deadline on slow connections.
export async function prepareLandscape(theme: Theme, room = false, deadline = 450) {
  const photo = new Image();
  photo.src = (room ? rooms : landscapes)[theme];
  let timeout: number | undefined;
  try {
    await Promise.race([
      photo.decode(),
      new Promise<void>(resolve => { timeout = window.setTimeout(resolve, deadline); }),
    ]);
  } catch {
    // The CSS gradient also covers browsers without image decoding support.
  } finally {
    window.clearTimeout(timeout);
  }
}
