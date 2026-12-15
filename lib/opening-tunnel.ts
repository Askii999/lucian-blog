import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, MathUtils, Mesh, Camera,
  LinearFilter, PlaneGeometry, Points, Scene, ShaderMaterial, Texture, Uint8BufferAttribute, Vector2, Vector3, Vector4, WebGL1Renderer,
} from 'three';
import { landscapes, sceneFrame } from './landscape';
import { driveTunnel, smooth, surfaceLight, trackTunnelPointer, tunnelFlight, tunnelParticles, tunnelSpecks, type FlightStart } from './opening-tunnel-motion';
import { sampleSurface } from './opening-surface';
import { backdropFragment, moteFragment, moteVertex, wallFragment, wallVertex } from './opening-tunnel-shaders';

const pixelBudget = 4_500_000;
const particleSurface = { transparent: true, depthWrite: false, depthTest: false };

function makeWallGeometry() {
  const { positions, colors, ribbon } = tunnelParticles(24_000, 6_000);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('ribbon', new Float32BufferAttribute(ribbon, 3));
  geometry.setAttribute('bandColor', new Uint8BufferAttribute(colors, 3, true));
  const landing = new Float32BufferAttribute(new Float32Array(positions.length), 3);
  geometry.setAttribute('landing', landing);
  return { geometry, landing, positions };
}

export function playOpeningTunnel(host: HTMLDivElement, start: FlightStart, recover: () => void) {
  const canvas = document.createElement('canvas');
  // The glass button samples the last painted frame while idle.
  const renderer = new WebGL1Renderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
  host.append(canvas);
  const scene = new Scene();
  const camera = new Camera();

  const photo = new Image();
  const water = new Texture(photo);
  water.flipY = false;
  water.generateMipmaps = false;
  water.minFilter = LinearFilter;
  const ocean = {
    iTime: { value: 0 }, uAspect: { value: 1 }, uSurface: { value: 0 }, uProgress: { value: 0 },
    uFlow: { value: 0 },
    uCurrent: { value: new Vector4() },
    uPhoto: { value: water }, uReady: { value: 0 }, uCrop: { value: new Vector4(0, 0, 1, 1) },
    uSun: { value: new Vector2(.655, .15) },
  };
  const backdropGeometry = new PlaneGeometry(2, 2);
  const backdropMaterial = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: ocean,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: backdropFragment,
  });
  const backdrop = new Mesh(backdropGeometry, backdropMaterial);
  backdrop.frustumCulled = false;
  scene.add(backdrop);

  const wallUniforms = {
    uTime: ocean.iTime, uAppear: { value: 0 },
    uFocalPixels: { value: 1 }, uMaxPointPixels: { value: 8 },
    uProgress: ocean.uProgress, uPointer: { value: new Vector2() },
    uAspect: ocean.uAspect, uActivity: { value: 0 },
    uMapped: { value: 0 }, uCurrent: ocean.uCurrent, uSun: ocean.uSun,
  };
  const { geometry: wallGeometry, landing, positions } = makeWallGeometry();
  const wallMaterial = new ShaderMaterial({
    ...particleSurface, blending: AdditiveBlending, uniforms: wallUniforms, vertexShader: wallVertex, fragmentShader: wallFragment,
  });
  const wall = new Points(wallGeometry, wallMaterial);
  wall.frustumCulled = false;
  scene.add(wall);

  const moteGeometry = new BufferGeometry();
  moteGeometry.setAttribute('position', new Float32BufferAttribute(tunnelSpecks(36, 24), 3));
  const moteUniforms = {
    uTime: ocean.iTime, uAppear: { value: 0 }, uPixelRatio: { value: 1 },
    uFlow: ocean.uFlow,
    uPointer: wallUniforms.uPointer, uColor: { value: new Vector3(.8, .97, 1) },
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

  let mapped = false;
  let photoAge = 0;
  const { pointer, dispose: stopTracking } = trackTunnelPointer(host);
  function paint(flightTime: number, sceneTime: number, delta: number) {
    const { progress, wall: intensity, surface, flow, curl, spin, zoom, rise } = tunnelFlight(flightTime);
    const cursor = wallUniforms.uPointer.value;
    const follow = 1 - 0.86 ** (delta * 60);
    cursor.x = MathUtils.lerp(cursor.x, pointer.x, follow);
    cursor.y = MathUtils.lerp(cursor.y, pointer.y, follow);

    // A late image decode must not teleport a moving current onto the surface.
    if (photo.complete && photo.naturalWidth) photoAge += delta;
    ocean.uReady.value = smooth(0, .65, photoAge);
    wallUniforms.uMapped.value = mapped ? ocean.uReady.value : 0;
    const steer = 1 - smooth(0, .24, progress);
    wall.visible = intensity > 0;
    wallUniforms.uAppear.value = intensity;
    ocean.uProgress.value = progress;
    ocean.uCurrent.value.set(curl, spin, zoom, rise);
    ocean.uFlow.value = flow;
    wallUniforms.uActivity.value = MathUtils.lerp(wallUniforms.uActivity.value, pointer.active ? steer : 0, follow);
    moteUniforms.uAppear.value = (1 - surface) * (1 - .45 * intensity);
    ocean.iTime.value = sceneTime;
    ocean.uSurface.value = surface;
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelBudget / (width * height)), maxWidth / width, maxHeight / height);
    renderer.setDrawingBufferSize(width, height, ratio);
    renderer.getDrawingBufferSize(bufferSize);
    ocean.uAspect.value = width / height;
    if (photo.naturalWidth && host.clientWidth && host.clientHeight) {
      const { crop } = sceneFrame(host, photo);
      const sun = surfaceLight(crop);
      if (!mapped || !ocean.uCrop.value.equals(new Vector4().fromArray(crop))) {
        mapped = sampleSurface(photo, crop, positions, landing.array as Float32Array);
        landing.needsUpdate = true;
      }
      ocean.uCrop.value.fromArray(crop);
      ocean.uSun.value.set(sun.x, sun.y);
    }
    wallUniforms.uFocalPixels.value = bufferSize.y * 1.207;
    wallUniforms.uMaxPointPixels.value = Math.min(maxPointSize, 56 * ratio);
    moteUniforms.uPixelRatio.value = ratio;
  }

  photo.onload = () => {
    water.needsUpdate = true;
    resize();
  };
  photo.src = document.documentElement.dataset.theme === 'dark' ? landscapes.dark : landscapes.light;

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  canvas.addEventListener('webglcontextlost', recover);
  const stop = driveTunnel(start, paint);

  return () => {
    stop();
    photo.onload = null;
    water.dispose();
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
