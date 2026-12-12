export const backdropFragment = `
uniform float iTime;
uniform vec3 uBg;
varying vec2 vUv;
void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  float corners = smoothstep(0.25, 1.5, length(uv));
  float drift = 0.5 + 0.5 * sin(uv.x * 2.1 + uv.y * 1.3 + iTime * 0.33);
  vec3 bg = uBg * (1.0 - 0.36 * corners) + vec3(0.009, 0.012, 0.026) * corners * drift;
  float glow = exp(-3.8 * dot(uv, uv));
  bg += glow * vec3(0.038, 0.062, 0.098);
  // A stable sub-level dither keeps dark gradients smooth at 8-bit output.
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = vec4(bg + dither / 255.0, 1.0);
}
`;

export const wallVertex = `
attribute vec3 bandColor;
uniform float uTime; uniform float uSwirl; uniform float uRadius;
uniform float uFocalPixels; uniform float uMaxPointPixels;
uniform vec2 uPointer; uniform float uAspect; uniform float uActivity;
varying float vOpacity; varying float vPointSize; varying vec3 vColor;

// Simplex noise from the supplied tunnel shader.
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy; vec4 y = y_ *ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x); vec3 p1 = vec3(a0.zw,h.y); vec3 p2 = vec3(a1.xy,h.z); vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
void main() {
  float angle = position.x;
  float axial = position.y;
  float seed = position.z;
  float ripple = axial * 0.36 + angle * 1.8 + uTime * 0.5;
  vec3 sampleAt = vec3(cos(angle), sin(angle), axial * 0.23) * 1.62;
  sampleAt.z += uTime * 0.26;
  float coarse = snoise(sampleAt);
  float detail = snoise(sampleAt * 2.05 + vec3(0.9, 1.4, 2.1));

  float spread = smoothstep(-22.0, -7.0, axial);
  float throat = smoothstep(-22.0, -11.0, axial) * (1.0 - smoothstep(5.0, 15.0, axial));
  float theta = angle + axial * 0.13 + uSwirl * (0.77 * coarse + 0.23 * sin(ripple));
  float seam = axial * 0.9 - theta * 1.05 + uTime * 0.4 + 0.76 * coarse;
  float ridge = smoothstep(0.28, 1.0, 0.5 + 0.5 * cos(seam));
  float radius = uRadius + mix(0.55, 1.0, spread) * (0.18 * coarse + 0.06 * detail + 0.075 * sin(ripple + coarse));
  radius += 0.07 * throat * sin(seam);
  radius += (fract(seed * 97.83) - 0.5) * mix(0.18, 0.34, spread);
  axial += (fract(seed * 137.57) - 0.5) * 0.24 + 0.17 * detail;
  vec4 mvPosition = modelViewMatrix * vec4(radius * sin(theta), -radius * cos(theta), axial, 1.0);

  float glint = 0.36 * throat * ridge * seed;
  vColor = mix(bandColor * mix(0.86, 1.0, seed), vec3(0.93, 0.97, 1.0), glint);

  float distance = -mvPosition.z;
  float worldSize = mix(0.008, 0.023, fract(seed * 53.43)) * (1.0 + 0.18 * throat);
  float projectedSize = uFocalPixels * worldSize / max(distance, 0.1);
  vPointSize = clamp(projectedSize, 1.0, uMaxPointPixels);
  float subpixelCoverage = pow(min(1.0, projectedSize / vPointSize), 0.9);
  vOpacity = mix(0.66, 0.96, seed) * subpixelCoverage * smoothstep(0.18, 0.85, distance);
  gl_PointSize = vPointSize;

  vec4 clip = projectionMatrix * mvPosition;
  if (uActivity > 0.001 && clip.w > 0.18) {
    vec2 aspect = vec2(uAspect, 1.0);
    vec2 offset = (clip.xy / clip.w - uPointer) * aspect;
    float cursorDistance = length(offset);
    float push = (1.0 - smoothstep(0.018, 0.34, cursorDistance)) * uActivity * 0.13;
    clip.xy += offset / max(0.035, cursorDistance) * push * clip.w / aspect;
  }
  gl_Position = clip;
}
`;

export const wallFragment = `
uniform float uAppear;
varying float vOpacity; varying float vPointSize; varying vec3 vColor;
void main() {
  float radius = length(gl_PointCoord - 0.5);
  if (radius > 0.5) discard;
  float edge = min(0.24, 0.53 / vPointSize);
  float core = 1.0 - smoothstep(0.425 - edge, min(0.5, 0.425 + edge), radius);
  float halo = 0.11 * (1.0 - smoothstep(0.31, 0.5, radius));
  gl_FragColor = vec4(vColor, (core + halo * (1.0 - core)) * vOpacity * uAppear);
}
`;

export const moteVertex = `
uniform float uTime; uniform float uPixelRatio; uniform vec2 uPointer;
varying float vSeed;
void main() {
  float seed = position.z;
  vec2 drift = vec2(0.018 * sin(uTime * 0.41 + seed * 17.0), 0.024 * cos(uTime * 0.34 + seed * 11.0));
  vec2 point = fract(position.xy + drift + vec2(uPointer.x, -uPointer.y) * 0.008);
  gl_Position = vec4(point.x * 2.0 - 1.0, 1.0 - point.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(1.0, (1.15 + 1.7 * seed) * uPixelRatio);
  vSeed = seed;
}
`;

export const moteFragment = `
uniform vec3 uColor; uniform float uAppear;
varying float vSeed;
void main() {
  float radius = length(gl_PointCoord - 0.5);
  if (radius > 0.5) discard;
  float coverage = 1.0 - smoothstep(0.22, 0.5, radius);
  vec3 color = mix(vec3(0.59, 0.65, 0.88), uColor, smoothstep(0.42, 0.66, vSeed));
  gl_FragColor = vec4(color, coverage * (0.27 + 0.45 * vSeed) * uAppear);
}
`;
