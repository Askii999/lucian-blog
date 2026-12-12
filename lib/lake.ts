import { landscapeFrame, landscapes } from './landscape.ts';
import { lakeFragment, lakeVertex } from './lake-shaders.ts';

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, lakeVertex], [gl.FRAGMENT_SHADER, lakeFragment]] as const) {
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
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function mountLake(host: HTMLElement, unavailable: () => void) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true, premultipliedAlpha: false, antialias: false, depth: false, powerPreference: 'low-power',
  });
  if (!gl) return null;
  const program = createProgram(gl);
  const texture = gl.createTexture();
  if (!program || !texture) {
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const crop = gl.getUniformLocation(program, 'crop');
  const time = gl.getUniformLocation(program, 'time');
  const night = gl.getUniformLocation(program, 'night');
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
    gl.uniform1f(time, elapsed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const resize = () => {
    stop();
    if (!ready || !image || document.hidden || !host.clientWidth || !host.clientHeight) return;
    const style = getComputedStyle(host);
    const position = (axis: string) => parseFloat(style.getPropertyValue('--scene-' + axis)) / 100;
    const view = landscapeFrame(host.clientWidth, host.clientHeight, image.naturalWidth / image.naturalHeight,
      position('x'), position('y'), window.devicePixelRatio || 1);
    if (canvas.width !== view.width) canvas.width = view.width;
    if (canvas.height !== view.height) canvas.height = view.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4fv(crop, view.crop);
    draw(performance.now());
  };

  const load = async () => {
    stop();
    ready = false;
    canvas.style.opacity = '0';
    const dark = root.dataset.theme === 'dark';
    const photo = new Image();
    image = photo;
    photo.src = dark ? landscapes.dark : landscapes.light;
    try {
      await photo.decode();
      if (image !== photo) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1f(night, dark ? 1 : 0);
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
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
