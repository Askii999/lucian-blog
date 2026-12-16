export type OpeningStage = 'idle' | 'gather' | 'tunnel' | 'entered';

const transitions = {
  press: ['idle', 'gather'],
  release: ['gather', 'tunnel'],
} as const;

export function advanceOpening(stage: OpeningStage, action: keyof typeof transitions | 'enter'): OpeningStage {
  if (action === 'enter') return 'entered';
  const [from, to] = transitions[action];
  return stage === from ? to : stage;
}

export const gatherMs = 960;
export const tunnelFlightDuration = 4.08;
export const tunnelEntranceZ = 17.9;
export const tunnelMouthZ = -22;
const entranceDepth = tunnelEntranceZ - tunnelMouthZ;
export const tunnelBandWidth = 3.35;
const bandPalette = [
  [196, 242, 255],
  [82, 156, 226],
  [85, 221, 210],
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
  const ribbon = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 3);
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    positions[offset] = random() * 2 * Math.PI;
    // Both renderers follow one ribbon. Its signed radius passes through zero
    // and its winding angle has a horizontal tangent there.
    const longitude = positions[offset] / Math.PI - 1;
    const span = Math.sqrt(longitude * longitude + .01);
    ribbon[offset] = longitude * (.61 + .025 / span);
    ribbon[offset + 1] = 6.7 * (1 - Math.sqrt(span + .005)) + 1.09;
    ribbon[offset + 2] = 1 - smooth(0, .44, Math.abs(longitude));

    // The wall has a continuous axial distribution, with a second cloud toward the throat.
    const axial = index < surfaceCount
      ? tunnelMouthZ + (entranceDepth + 0.35) * (1 - (1 - (index + random()) / surfaceCount) ** 1.48)
      : tunnelMouthZ + (13 - tunnelMouthZ) * (random() + random()) * 0.5;
    positions[offset + 1] = axial;
    positions[offset + 2] = random();
    colors.set(tunnelColor(positions[offset + 1]), offset);
  }
  return { positions, colors, ribbon };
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

export function smooth(from: number, to: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// A single clock drives the whole current, including the button's fade.
export function tunnelFlight(time: number) {
  const progress = Math.max(0, Math.min(1, (time + gatherMs / 1000) / (tunnelFlightDuration + gatherMs / 1000)));
  const surface = smooth(.60, .96, progress);
  return {
    progress, surface,
    // Wind the river into two arms before the camera pushes through them.
    // Rotation spans both movements so the crest never stops at the join.
    curl: smooth(0, .33, progress),
    spin: smooth(.235, .58, progress),
    zoom: smooth(.33, .63, progress),
    rise: smooth(.43, .69, progress),
    flow: 16 * progress ** 2 * (1 - progress) ** 2,
    wall: .83 * (1 - smooth(.69, .95, progress)),
  };
}

export function surfaceLight([left, top, width, height]: number[]) {
  // When the portrait crop loses the skylight, follow the lit window.
  const windowWeight = smooth(.53, .65, left);
  return { x: (.655 + .19 * windowWeight - left) / width, y: (.15 + .09 * windowWeight - top) / height };
}

export type FlightStart = () => number | null;

// Both renderers use the original button press, even after a late import
// or a lost WebGL context. Ambient motion has a separate, slower clock.
export function driveTunnel(start: FlightStart, render: (seconds: number, sceneTime: number, delta: number) => void) {
  let last = 0;
  let sceneTime = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const pressed = start();
    const idle = pressed === null;
    if (idle && last && now - last < 32) return;
    const delta = last ? Math.min(.075, (now - last) / 1000) : 0;
    last = now;
    const time = idle ? -gatherMs : now - pressed - gatherMs;
    sceneTime += delta * (.55 + .45 * smooth(-gatherMs, 0, time));
    render(time / 1000, sceneTime, delta);
  };
  let frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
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
