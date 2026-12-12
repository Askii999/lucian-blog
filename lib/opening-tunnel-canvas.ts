import { trackTunnelPointer, tunnelBackground, tunnelFlight, tunnelFlightDuration, tunnelFov, tunnelMouthZ, tunnelParticles, tunnelRadius, tunnelSpecks, type TunnelPhase } from './opening-tunnel-motion';

export function playCanvasTunnel(host: HTMLDivElement, getPhase: () => TunnelPhase, done: () => void) {
  const canvas = document.createElement('canvas');
  const paint = canvas.getContext('2d', { alpha: false });
  if (!paint) return;
  host.replaceChildren(canvas);
  const background = '#' + tunnelBackground.toString(16).padStart(6, '0');
  const { positions, colors } = tunnelParticles(1030, 320);
  const specks = tunnelSpecks(30, 20);
  const tints = Array.from({ length: positions.length / 3 }, (_, index) => {
    const offset = index * 3;
    return 'rgb(' + colors[offset] + ' ' + colors[offset + 1] + ' ' + colors[offset + 2] + ')';
  });
  const { pointer, dispose: stopTracking } = trackTunnelPointer(host);
  let last = performance.now();
  let sceneTime = 0;
  let flightTime = getPhase() === 'launch' ? tunnelFlightDuration : 0;
  let frame = 0;
  let cursorX = 0;
  let cursorY = 0;
  let cursorActivity = 0;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const phase = getPhase();
    const flying = phase === 'tunnel' && flightTime < tunnelFlightDuration;
    if (!flying && now - last < 32) return;
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    if (flying) flightTime = Math.min(tunnelFlightDuration, flightTime + dt);
    else if (phase === 'launch') flightTime = tunnelFlightDuration;
    sceneTime += dt * (flying ? 1 : 0.42);

    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5_500_000 / (width * height)));
    const pixelsWide = Math.max(1, Math.floor(width * ratio));
    const pixelsHigh = Math.max(1, Math.floor(height * ratio));
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const { opening, depth } = tunnelFlight(flightTime, width / height);
    const cameraZ = tunnelMouthZ + depth;
    const focalPixels = height / (2 * Math.tan(tunnelFov * Math.PI / 360));
    const follow = 1 - 0.86 ** (dt * 60);
    const steer = 1 - 0.65 * opening;
    cursorX += (pointer.x - cursorX) * follow;
    cursorY += (pointer.y - cursorY) * follow;
    cursorActivity += ((pointer.active ? steer : 0) - cursorActivity) * follow;
    const centerX = width / 2 - cursorX * height * 0.045 * steer;
    const centerY = height / 2 + cursorY * height * 0.045 * steer;
    const pointerX = (cursorX + 1) * width / 2;
    const pointerY = (1 - cursorY) * height / 2;
    const appear = Math.min(1, sceneTime * 6);

    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint.fillStyle = background;
    paint.fillRect(0, 0, width, height);
    for (let offset = 0; offset < specks.length; offset += 3) {
      const seed = specks[offset + 2];
      const driftX = 0.018 * Math.sin(sceneTime * 0.41 + seed * 17) + 0.008 * cursorX;
      const driftY = 0.024 * Math.cos(sceneTime * 0.34 + seed * 11) - 0.008 * cursorY;
      const x = ((specks[offset] + driftX + 1) % 1) * width;
      const y = ((specks[offset + 1] + driftY + 1) % 1) * height;
      paint.globalAlpha = appear * (0.27 + 0.45 * seed);
      paint.fillStyle = seed < 0.55 ? '#96a6e1' : '#c9e7ff';
      paint.beginPath();
      paint.arc(x, y, 0.55 + 0.85 * seed, 0, 2 * Math.PI);
      paint.fill();
    }
    for (let index = 0; index < tints.length; index++) {
      const angle = positions[index * 3];
      const axial = positions[index * 3 + 1];
      const seed = positions[index * 3 + 2];
      const distance = cameraZ - axial;
      if (distance < 0.65) continue;
      const turn = angle + axial * 0.13 + sceneTime * 0.08 + opening * 0.22;
      const shimmer = Math.sin(2 * turn - axial * 0.68 + sceneTime) * 0.06;
      const radius = focalPixels * (tunnelRadius + shimmer + (seed - 0.5) * 0.34) / distance;
      let x = centerX + Math.cos(turn) * radius;
      let y = centerY + Math.sin(turn) * radius;
      if (cursorActivity > 0.001) {
        const dx = x - pointerX;
        const dy = y - pointerY;
        const offset = Math.hypot(dx, dy);
        const falloff = Math.max(0, 1 - offset / (height * 0.17));
        const push = height * 0.065 * cursorActivity * falloff ** 2 / Math.max(offset, 1);
        x += dx * push;
        y += dy * push;
      }
      if (x < -3 || x > width + 3 || y < -3 || y > height + 3) continue;
      paint.globalAlpha = appear * (0.55 + 0.35 * seed) * (0.42 + 0.58 * Math.min(1, 10 / distance));
      paint.fillStyle = tints[index];
      paint.beginPath();
      paint.arc(x, y, Math.max(0.54, Math.min(2.25, focalPixels * 0.009 / distance)), 0, 2 * Math.PI);
      paint.fill();
    }
    paint.globalAlpha = 1;
    if (flying && flightTime === tunnelFlightDuration) done();
  };

  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    stopTracking();
    canvas.remove();
  };
}
