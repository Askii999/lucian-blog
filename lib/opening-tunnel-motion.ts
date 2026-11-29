export type TunnelPhase = 'preview' | 'tunnel' | 'launch';

export const tunnelFlightDuration = 4.6;
export const tunnelEntranceZ = 21.2;
export const tunnelMouthZ = -22;
export const tunnelFov = 45;
const entranceDepth = tunnelEntranceZ - tunnelMouthZ;

export function tunnelFlight(time: number, aspect: number) {
  const t = Math.max(0, Math.min(1, time / tunnelFlightDuration));
  const opening = t * t * (3 - 2 * t) + 0.4 * t * (1 - t) ** 2;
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

  // The clickable preview covers the canvas. Both are inside this surface.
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
