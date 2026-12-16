import { sceneFrame, landscapes, rooms } from './landscape.ts';
import { bubbleFragment, bubbleVertex, surfaceFragment, surfaceVertex, curtainVertex, curtainFragment, clothSteps } from './ocean-shaders.ts';

function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return {
    program,
    crop: gl.getUniformLocation(program, 'crop'),
    time: gl.getUniformLocation(program, 'time'),
    night: gl.getUniformLocation(program, 'night'),
    height: gl.getUniformLocation(program, 'height'),
    room: gl.getUniformLocation(program, 'room'),
  };
}

export function mountOcean(host: HTMLElement, unavailable: () => void, room = false) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power',
  });
  if (!gl) return null;
  const surface = room ? null : createProgram(gl, surfaceVertex, surfaceFragment);
  const bubbles = room ? null : createProgram(gl, bubbleVertex, bubbleFragment);
  const curtain = createProgram(gl, curtainVertex, curtainFragment);
  const layers = [surface, curtain, bubbles].filter(layer => layer !== null);
  const texture = gl.createTexture();
  if (!curtain || !texture || (!room && (!surface || !bubbles))) {
    gl.deleteTexture(texture);
    for (const layer of layers) gl.deleteProgram(layer.program);
    return null;
  }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const root = document.documentElement;
  let image: HTMLImageElement | null = null;
  let ready = false;
  let paused = false;
  let elapsed = 0;
  let frame = 0;
  let previous = 0;
  let next = 0;
  host.append(canvas);

  function stop() {
    cancelAnimationFrame(frame);
    previous = next = frame = 0;
  }

  const draw = (now: number) => {
    if (!paused) frame = requestAnimationFrame(draw);
    if (now < next) return;
    // Keep a steady cadence on both 60 Hz and high-refresh displays.
    const interval = 1000 / 24;
    next = (now - next > interval ? now : next) + interval;
    if (previous) elapsed += Math.min(.1, (now - previous) / 1000);
    previous = now;
    if (surface) {
      gl.disable(gl.BLEND);
      gl.useProgram(surface.program);
      gl.uniform1f(surface.time, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.useProgram(curtain.program);
    gl.uniform1f(curtain.time, elapsed);
    gl.drawArrays(gl.TRIANGLES, 0, 6 * clothSteps ** 2);
    if (bubbles) {
      gl.useProgram(bubbles.program);
      gl.uniform1f(bubbles.time, elapsed);
      gl.drawArrays(gl.POINTS, 0, 76);
    }
  };

  const resize = () => {
    stop();
    if (!ready || !image || document.hidden || !host.clientWidth || !host.clientHeight) return;
    const view = sceneFrame(host, image);
    if (canvas.width !== view.width) canvas.width = view.width;
    if (canvas.height !== view.height) canvas.height = view.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    for (const layer of layers) {
      gl.useProgram(layer.program);
      gl.uniform4fv(layer.crop, view.crop);
      gl.uniform1f(layer.night, root.dataset.theme === 'dark' ? 1 : 0);
      if (layer.height) gl.uniform1f(layer.height, canvas.height);
      if (layer.room) gl.uniform1f(layer.room, Number(room));
    }
    draw(performance.now());
  };

  const load = async () => {
    stop();
    ready = false;
    canvas.style.opacity = '0';
    const dark = root.dataset.theme === 'dark';
    const photo = new Image();
    image = photo;
    photo.src = (room ? rooms : landscapes)[dark ? 'dark' : 'light'];
    try {
      await photo.decode();
      if (image !== photo) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
      gl.generateMipmap(gl.TEXTURE_2D);
      ready = true;
      resize();
      canvas.style.opacity = '1';
    } catch {
      if (image === photo) unavailable();
    }
  };
  const theme = new MutationObserver(load);
  theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const size = new ResizeObserver(resize);
  size.observe(host);
  document.addEventListener('visibilitychange', resize);
  canvas.addEventListener('webglcontextlost', unavailable);
  void load();
  return {
    setPaused(value: boolean) {
      paused = value;
      if (paused) stop();
      else resize();
    },
    dispose() {
      image = null;
      stop();
      theme.disconnect();
      size.disconnect();
      document.removeEventListener('visibilitychange', resize);
      canvas.removeEventListener('webglcontextlost', unavailable);
      gl.deleteTexture(texture);
      for (const layer of layers) gl.deleteProgram(layer.program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
