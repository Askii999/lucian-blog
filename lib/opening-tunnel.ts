import {
  BufferGeometry, Float32BufferAttribute, Group, MathUtils, Mesh, PerspectiveCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector3, WebGL1Renderer,
} from 'three';
import { trackTunnelPointer, tunnelEntranceZ, tunnelFlight, tunnelFlightDuration, tunnelFov, tunnelMouthZ, type TunnelPhase } from './opening-tunnel-motion';
import { backdropFragment, moteFragment, moteVertex, wallFragment, wallVertex } from './opening-tunnel-shaders';

const pixelBudget = 9_000_000;
const limit = (value: number) => MathUtils.clamp(value, 0, 1);
const rgb = (hex: number) => new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const particleSurface = { transparent: true, depthWrite: false, depthTest: false };

function makeWallGeometry() {
  const wallCount = 200_000;
  const throatCount = 64_000;
  const count = wallCount + throatCount;
  const coordinates = new Float32Array(count * 3);
  // Each vertex carries an angle, an axial position, and a random seed.
  // The broad wall reaches the edges, with extra samples in the distant throat.
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    coordinates[offset] = Math.random() * Math.PI * 2;
    if (index < wallCount) {
      const depth = (index + Math.random()) / wallCount;
      coordinates[offset + 1] = MathUtils.lerp(tunnelMouthZ, tunnelEntranceZ + 0.35, 1 - (1 - depth) ** 1.48);
    } else {
      const depth = (Math.random() + Math.random()) * 0.5;
      coordinates[offset + 1] = MathUtils.lerp(tunnelMouthZ, 13, depth);
    }
    coordinates[offset + 2] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(coordinates, 3));
  return geometry;
}

export function playOpeningTunnel(host: HTMLDivElement, getPhase: () => TunnelPhase, complete: () => void, recover: () => void) {
  const canvas = document.createElement('canvas');
  const renderer = new WebGL1Renderer({ canvas, antialias: true, alpha: false });
  host.append(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(tunnelFov, 1, 0.1, 400);

  const backdropGeometry = new PlaneGeometry(2, 2);
  const backdropMaterial = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { iTime: { value: 0 }, uBg: { value: rgb(0x09051f) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: backdropFragment,
  });
  const backdrop = new Mesh(backdropGeometry, backdropMaterial);
  backdrop.frustumCulled = false;
  scene.add(backdrop);

  const wallUniforms = {
    uTime: { value: 0 }, uAppear: { value: 0 },
    uViolet: { value: rgb(0x6748fa) }, uBlue: { value: rgb(0x5b91fd) }, uCyan: { value: rgb(0x46f9ff) },
    uFocalPixels: { value: 1 }, uMaxPointPixels: { value: 8 },
    uSwirl: { value: 0.39 }, uPointer: { value: new Vector2() },
    uAspect: { value: 1 }, uActivity: { value: 0 },
  };
  const wallGeometry = makeWallGeometry();
  const wallMaterial = new ShaderMaterial({
    ...particleSurface, uniforms: wallUniforms, vertexShader: wallVertex, fragmentShader: wallFragment,
  });
  const wall = new Points(wallGeometry, wallMaterial);
  wall.frustumCulled = false;
  const tunnel = new Group();
  tunnel.add(wall);
  scene.add(tunnel);

  const count = 650;
  const positions = Float32Array.from({ length: count * 3 }, () => Math.random() * 2 - 1);
  const sizes = Float32Array.from({ length: count }, () => 24 * (0.4 + Math.random()));
  const seeds = Float32Array.from({ length: count }, () => Math.random());
  const moteGeometry = new BufferGeometry();
  moteGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  moteGeometry.setAttribute('size', new Float32BufferAttribute(sizes, 1));
  moteGeometry.setAttribute('seed', new Float32BufferAttribute(seeds, 1));
  const moteUniforms = { uTime: { value: 0 }, uColor: { value: rgb(0x8fe6ff) }, uRes: { value: new Vector2() } };
  const moteMaterial = new ShaderMaterial({
    ...particleSurface, uniforms: moteUniforms, vertexShader: moteVertex, fragmentShader: moteFragment,
  });
  const motes = new Points(moteGeometry, moteMaterial);
  motes.frustumCulled = false;
  motes.renderOrder = 1;
  scene.add(motes);

  const gl = renderer.getContext();
  const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
  const [, maxPointSize] = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array;
  const bufferSize = new Vector2();

  let frame = 0;
  let elapsed = 0;
  let sceneTime = 0;
  let flightTime = getPhase() === 'launch' ? tunnelFlightDuration : 0;
  let last = 0;

  const { pointer, dispose: stopTracking } = trackTunnelPointer(host);
  function paint(delta: number, ambientSpeed: number) {
    const { opening, depth } = tunnelFlight(flightTime, camera.aspect);
    const cursor = wallUniforms.uPointer.value;
    const follow = 1 - 0.86 ** (delta * 60);
    cursor.x = MathUtils.lerp(cursor.x, pointer.x, follow);
    cursor.y = MathUtils.lerp(cursor.y, pointer.y, follow);

    const steer = 1 - 0.65 * opening;
    camera.position.set(cursor.x * 0.12 * steer, cursor.y * 0.12 * steer, tunnelMouthZ + depth);
    camera.lookAt(cursor.x * 0.6 * steer, cursor.y * 0.6 * steer, camera.position.z - 12);
    camera.updateMatrixWorld();

    tunnel.rotation.z += delta * ambientSpeed * (0.065 + opening * 0.05);
    wallUniforms.uTime.value = sceneTime;
    wallUniforms.uAppear.value = limit(elapsed / 0.65);
    wallUniforms.uSwirl.value = 0.39 * (1 + opening * 1.5);
    wallUniforms.uActivity.value = MathUtils.lerp(wallUniforms.uActivity.value, pointer.active ? steer : 0, follow);
    moteUniforms.uTime.value = sceneTime * 8;
    motes.position.copy(camera.position);
    backdropMaterial.uniforms.iTime.value = sceneTime;
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelBudget / (width * height)), maxWidth / width, maxHeight / height);
    renderer.setDrawingBufferSize(width, height, ratio);
    renderer.getDrawingBufferSize(bufferSize);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    wallUniforms.uAspect.value = camera.aspect;
    wallUniforms.uFocalPixels.value = bufferSize.y / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    wallUniforms.uMaxPointPixels.value = Math.min(maxPointSize, 10 * ratio, Math.max(3, bufferSize.y * 0.011));
    moteUniforms.uRes.value.copy(bufferSize);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const phase = getPhase();
    const flying = phase === 'tunnel' && flightTime < tunnelFlightDuration;
    if (!flying && last && now - last < 32) return;
    const actual = last ? (now - last) / 1000 : 0;
    const delta = Math.min(0.075, actual);
    const ambientSpeed = flying ? 1 : 0.42;
    last = now;
    elapsed += Math.min(0.25, actual);
    sceneTime += delta * ambientSpeed;
    if (flying) flightTime = Math.min(tunnelFlightDuration, flightTime + Math.min(0.25, actual));
    else if (phase === 'launch') flightTime = tunnelFlightDuration;
    paint(delta, ambientSpeed);
    if (flying && flightTime === tunnelFlightDuration) complete();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  canvas.addEventListener('webglcontextlost', recover);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    stopTracking();
    canvas.removeEventListener('webglcontextlost', recover);
    wallGeometry.dispose();
    wallMaterial.dispose();
    moteGeometry.dispose();
    moteMaterial.dispose();
    backdropGeometry.dispose();
    backdropMaterial.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
