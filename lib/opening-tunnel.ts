import {
  BufferGeometry, Float32BufferAttribute, Group, MathUtils, Mesh, PerspectiveCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, Uint8BufferAttribute, Vector2, Vector3, WebGL1Renderer,
} from 'three';
import { trackTunnelPointer, tunnelBackground, tunnelFlight, tunnelFlightDuration, tunnelFov, tunnelMouthZ, tunnelParticles, tunnelRadius, tunnelSpecks, type TunnelPhase } from './opening-tunnel-motion';
import { backdropFragment, moteFragment, moteVertex, wallFragment, wallVertex } from './opening-tunnel-shaders';

const pixelBudget = 4_500_000;
const limit = (value: number) => MathUtils.clamp(value, 0, 1);
const rgb = (hex: number) => new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const particleSurface = { transparent: true, depthWrite: false, depthTest: false };

function makeWallGeometry() {
  const { positions, colors } = tunnelParticles(100_000, 26_000);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('bandColor', new Uint8BufferAttribute(colors, 3, true));
  return geometry;
}

export function playOpeningTunnel(host: HTMLDivElement, getPhase: () => TunnelPhase, complete: () => void, recover: () => void) {
  const canvas = document.createElement('canvas');
  // Sweep samples the tunnel canvas after the browser has composited the current frame.
  const renderer = new WebGL1Renderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
  host.append(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(tunnelFov, 1, 0.1, 400);

  const backdropGeometry = new PlaneGeometry(2, 2);
  const backdropMaterial = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { iTime: { value: 0 }, uBg: { value: rgb(tunnelBackground) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: backdropFragment,
  });
  const backdrop = new Mesh(backdropGeometry, backdropMaterial);
  backdrop.frustumCulled = false;
  scene.add(backdrop);

  const wallUniforms = {
    uTime: { value: 0 }, uAppear: { value: 0 },
    uFocalPixels: { value: 1 }, uMaxPointPixels: { value: 8 },
    uSwirl: { value: 0.27 }, uRadius: { value: tunnelRadius }, uPointer: { value: new Vector2() },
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

  const moteGeometry = new BufferGeometry();
  moteGeometry.setAttribute('position', new Float32BufferAttribute(tunnelSpecks(36, 24), 3));
  const moteUniforms = {
    uTime: { value: 0 }, uAppear: { value: 0 }, uPixelRatio: { value: 1 },
    uPointer: wallUniforms.uPointer, uColor: { value: rgb(0xc9e7ff) },
  };
  const moteMaterial = new ShaderMaterial({
    ...particleSurface, uniforms: moteUniforms, vertexShader: moteVertex, fragmentShader: moteFragment,
  });
  const motes = new Points(moteGeometry, moteMaterial);
  motes.frustumCulled = false;
  motes.renderOrder = -1;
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

    tunnel.rotation.z += delta * ambientSpeed * (0.10 - opening * 0.05);
    wallUniforms.uTime.value = sceneTime;
    wallUniforms.uAppear.value = limit(elapsed / 0.42);
    wallUniforms.uSwirl.value = 0.24 * (1 + opening * 0.55);
    wallUniforms.uActivity.value = MathUtils.lerp(wallUniforms.uActivity.value, pointer.active ? steer : 0, follow);
    moteUniforms.uTime.value = sceneTime;
    moteUniforms.uAppear.value = wallUniforms.uAppear.value;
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
    moteUniforms.uPixelRatio.value = ratio;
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
