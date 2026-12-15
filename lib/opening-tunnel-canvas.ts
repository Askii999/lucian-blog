import { driveTunnel, smooth, surfaceLight, trackTunnelPointer, tunnelFlight, tunnelEntranceZ, tunnelParticles, tunnelSpecks, type FlightStart } from './opening-tunnel-motion';
import { sampleSurface } from './opening-surface';
import { landscapes, sceneFrame } from './landscape';

export function playCanvasTunnel(host: HTMLDivElement, start: FlightStart) {
  const canvas = document.createElement('canvas');
  const paint = canvas.getContext('2d');
  if (!paint) return;
  host.replaceChildren(canvas);
  const photo = new Image();
  photo.src = document.documentElement.dataset.theme === 'dark' ? landscapes.dark : landscapes.light;
  const { positions, colors, ribbon } = tunnelParticles(2200, 560);
  const targets = new Float32Array(positions.length);
  let mapped = false;
  let photoAge = 0;
  let crop = [0, 0, 1, 1];
  const update = () => {
    if (photo.naturalWidth && host.clientWidth && host.clientHeight) {
      crop = sceneFrame(host, photo).crop;
      mapped = sampleSurface(photo, crop, positions, targets);
    }
  };
  photo.onload = update;
  const size = new ResizeObserver(update);
  size.observe(host);
  const specks = tunnelSpecks(30, 20);
  const tints = Array.from({ length: positions.length / 3 }, (_, index) => {
    const offset = index * 3;
    return 'rgb(' + colors[offset] + ' ' + colors[offset + 1] + ' ' + colors[offset + 2] + ')';
  });
  const { pointer, dispose: stopTracking } = trackTunnelPointer(host);
  let cursorX = 0;
  let cursorY = 0;
  let cursorActivity = 0;

  const stop = driveTunnel(start, (flightTime, sceneTime, dt) => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5_500_000 / (width * height)));
    const pixelsWide = Math.max(1, Math.floor(width * ratio));
    const pixelsHigh = Math.max(1, Math.floor(height * ratio));
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const aspect = width / height;
    const { progress, surface, wall, flow, curl, spin, zoom, rise } = tunnelFlight(flightTime);
    const scale = Math.min(1, aspect * 1.55);
    const follow = 1 - 0.86 ** (dt * 60);
    const steer = 1 - smooth(0, .24, progress);
    cursorX += (pointer.x - cursorX) * follow;
    cursorY += (pointer.y - cursorY) * follow;
    cursorActivity += ((pointer.active ? steer : 0) - cursorActivity) * follow;
    const light = surfaceLight(crop);
    const centerX = width * (.5 + (light.x - .5) * rise);
    const centerY = height * (.5 + (light.y - .5) * rise);
    const pointerX = (cursorX + 1) * width / 2;
    const pointerY = (1 - cursorY) * height / 2;
    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint.clearRect(0, 0, width, height);
    if (photo.complete && photo.naturalWidth) photoAge += dt;
    const ready = smooth(0, .65, photoAge);
    if (ready > 0) {
      const [x, y, u, v] = crop;
      paint.globalAlpha = ready * (.025 + .975 * surface);
      paint.drawImage(photo, -x * width / u, -y * height / v, width / u, height / v);
    }
    const glow = paint.createRadialGradient(centerX, centerY, 0, centerX, centerY, height * scale * (.17 + flow * .19));
    const gleam = smooth(.12, .33, progress) * (1 - smooth(.42, .59, progress));
    glow.addColorStop(0, 'rgba(245, 255, 255, ' + gleam + ')');
    glow.addColorStop(.055, 'rgba(87, 223, 255, ' + .84 * gleam + ')');
    glow.addColorStop(.25, 'rgba(17, 143, 231, ' + .36 * gleam + ')');
    glow.addColorStop(1, '#0763af00');
    paint.globalAlpha = (.35 + .65 * flow) * (1 - surface);
    paint.fillStyle = glow;
    paint.fillRect(0, 0, width, height);
    for (let offset = 0; offset < specks.length; offset += 3) {
      const seed = specks[offset + 2];
      const driftX = 0.018 * Math.sin(sceneTime * 0.41 + seed * 17) + 0.008 * cursorX;
      const driftY = -(sceneTime * (.014 + .066 * seed * seed) % 1) - .008 * cursorY;
      const x = ((specks[offset] + driftX + 1) % 1) * width;
      const y = ((specks[offset + 1] + driftY + 2) % 1) * height;
      paint.globalAlpha = (1 - surface) * (.17 + .31 * seed);
      paint.fillStyle = seed < .55 ? '#59bbcf' : '#c9f4ff';
      paint.beginPath();
      paint.arc(x, y, 0.55 + 0.85 * seed, 0, 2 * Math.PI);
      paint.fill();
    }
    const tide = sceneTime * .43;
    const gather = 1 - 1.06 * curl * (1 - curl);
    const centerLift = smooth(0, .8, curl);
    const wide = smooth(.56, 1.48, aspect);
    const spiral = curl * (1 - rise);
    const startY = .515 + .095 * (1 - smooth(.54, 1.16, aspect));
    paint.globalCompositeOperation = 'lighter';
    for (let index = 0; wall > 0 && index < tints.length; index++) {
      const longitude = positions[index * 3] / Math.PI - 1;
      const axial = positions[index * 3 + 1];
      const seed = positions[index * 3 + 2];
      const depth = tunnelEntranceZ - axial;
      const layer = Math.max(0, depth / 40);
      const grain = seed * 137.57 % 1;
      const drift = Math.sin(tide + longitude * 9 + depth * .13);
      const wander = Math.sin(grain * 43 + tide + longitude * 3);
      const offsetX = longitude * .6 - .23;
      const wave = .22 * (1 - Math.exp(-34 * offsetX ** 2)) + .045 * Math.sin(11 * offsetX) + .021 * drift;
      const scatter = seed ** 3 * (.13 + .27 * Math.exp(-.15 * depth));
      const foreground = (1 - layer) ** 7;
      const pitch = ribbon[index * 3 + 1] + .23 * drift + .34 * scatter;
      const angle = curl * (.54 + .46 * curl) * pitch + 1.43 * spin;
      const radius = ribbon[index * 3];
      const a = (1 - curl) * (longitude * .6 + .014 * drift) * aspect + curl * radius * scale;
      const shelfWeight = (1 - curl) * (1 - ribbon[index * 3 + 2] * centerLift);
      const b = shelfWeight * (.5 - startY - scale * (wave + scatter + .015 * wander))
        + (1 - shelfWeight) * (.16 * scatter + .02 * wander) * scale;
      const lift = smooth(.21, .40, progress) * foreground;
      const projected = height * (gather + (.22 * wide - .16) * curl + 1.2 * lift + zoom * (.98 + .26 * foreground));
      const loose = .19 * lift + zoom * (.03 + .46 * foreground + .48 * seed ** 2);
      let x = centerX + (a * Math.cos(angle) - b * Math.sin(angle)) * projected + loose * height * scale * .41 * wander;
      let y = centerY - (a * Math.sin(angle) + b * Math.cos(angle)) * projected - loose * height * scale * .61 * (seed * 739.21 % 1 - .5);
      const settle = mapped ? ready * smooth(.45, .735, progress + .085 * (layer - .5) + .09 * (grain - .5)) : 0;
      x += (targets[index * 3] * width - x) * settle;
      y += (targets[index * 3 + 1] * height - y) * settle;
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
      paint.globalAlpha = wall * (.8 - .38 * seed) * (1 - spiral * (1 - smooth(0, .96, 1 - Math.abs(longitude) * .82)));
      paint.fillStyle = tints[index];
      paint.beginPath();
      const size = (.55 + 1.7 * ((seed * 89.71) % 1) ** 30) * (1 + spiral * (.09 + 1.09 * lift + .16 * zoom) - .32 * settle);
      paint.arc(x, y, size, 0, 2 * Math.PI);
      paint.fill();
    }
    paint.globalAlpha = 1;
    paint.globalCompositeOperation = 'source-over';
  });
  return () => {
    stop();
    photo.onload = null;
    size.disconnect();
    stopTracking();
    canvas.remove();
  };
}
