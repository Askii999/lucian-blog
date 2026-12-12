export type TunnelPhase = 'preview' | 'tunnel' | 'launch';
export type OpeningStage = 'confirm' | TunnelPhase | 'entered';

const transitions = {
  confirm: ['confirm', 'preview'],
  begin: ['preview', 'tunnel'],
  complete: ['tunnel', 'launch'],
} as const;

export function advanceOpening(stage: OpeningStage, action: keyof typeof transitions | 'enter'): OpeningStage {
  if (action === 'enter') return 'entered';
  const [from, to] = transitions[action];
  return stage === from ? to : stage;
}

export const tunnelPreviewMs = 320;
export const tunnelFlightDuration = 3.1;
export const tunnelBackground = 0x07142e;
export const tunnelEntranceZ = 17.9;
export const tunnelMouthZ = -22;
export const tunnelFov = 45;
const entranceDepth = tunnelEntranceZ - tunnelMouthZ;
export const tunnelRadius = 1.95;
export const tunnelBandWidth = 3.35;
const bandPalette = [
  [255, 194, 162],
  [138, 153, 241],
  [103, 195, 242],
] as const;

export function tunnelColor(axial: number) {
  const layer = Math.max(0, (axial - tunnelMouthZ) / tunnelBandWidth);
  const index = Math.floor(layer);
  const weight = Math.max(0, (layer - index - 0.64) / 0.36);
  const blend = weight * weight * (3 - 2 * weight);
  const from = bandPalette[index % bandPalette.length];
  const to = bandPalette[(index + 1) % bandPalette.length];
  return from.map((channel, i) => Math.round(channel + (to[i] - channel) * blend));
}

export function tunnelParticles(surfaceCount: number, throatCount: number, random = Math.random) {
  const count = surfaceCount + throatCount;
  const positions = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 3);
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    positions[offset] = random() * 2 * Math.PI;
    // The wall has a continuous axial distribution, with a second cloud toward the throat.
    const axial = index < surfaceCount
      ? tunnelMouthZ + (entranceDepth + 0.35) * (1 - (1 - (index + random()) / surfaceCount) ** 1.48)
      : tunnelMouthZ + (13 - tunnelMouthZ) * (random() + random()) * 0.5;
    positions[offset + 1] = axial;
    positions[offset + 2] = random();
    colors.set(tunnelColor(positions[offset + 1]), offset);
  }
  return { positions, colors };
}

export function tunnelSpecks(columns: number, rows: number, random = Math.random) {
  const positions = new Float32Array(columns * rows * 3);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const offset = (row * columns + column) * 3;
      positions[offset] = (column + 0.08 + 0.84 * random()) / columns;
      positions[offset + 1] = (row + 0.08 + 0.84 * random()) / rows;
      positions[offset + 2] = random();
    }
  }
  return positions;
}

export function tunnelFlight(time: number, aspect: number) {
  const t = Math.max(0, Math.min(1, time / tunnelFlightDuration));
  const opening = t * t * (3 - 2 * t);
  const arrivalDepth = 5.6 / Math.max(0.25, Math.min(1, aspect));
  // In perspective the visible aperture scales with reciprocal depth.
  const depth = 1 / ((1 - opening) / entranceDepth + opening / arrivalDepth);
  return { opening, depth };
}

export function trackTunnelPointer(host: HTMLElement) {
  const surface = host.parentElement ?? host;
  const pointer = { x: 0, y: 0, active: false };

  function move(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    pointer.y = 1 - (event.clientY - rect.top) / rect.height * 2;
    pointer.active = true;
  }

  function leave() {
    pointer.x = 0;
    pointer.y = 0;
    pointer.active = false;
  }

  // The launch button and the canvas share this surface.
  surface.addEventListener('pointermove', move, { passive: true });
  surface.addEventListener('pointerleave', leave);
  return {
    pointer,
    dispose() {
      surface.removeEventListener('pointermove', move);
      surface.removeEventListener('pointerleave', leave);
    },
  };
}
