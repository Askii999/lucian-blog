export const backdropFragment = `
uniform float iTime;
uniform vec3 uBg;
varying vec2 vUv;
void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  float corners = smoothstep(0.25, 1.5, length(uv));
  float drift = 0.5 + 0.5 * sin(uv.x * 2.1 + uv.y * 1.3 + iTime * 0.33);
  vec3 bg = uBg * (1.0 - 0.36 * corners) + vec3(0.009, 0.012, 0.026) * corners * drift;
  // A stable sub-level dither keeps dark gradients smooth at 8-bit output.
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = vec4(bg + dither / 255.0, 1.0);
}
`;

export const wallVertex = `
uniform float uTime; uniform float uSwirl;
uniform float uFocalPixels; uniform float uMaxPointPixels;
uniform vec3 uViolet; uniform vec3 uBlue; uniform vec3 uCyan;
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
  float radius = 1.95 + mix(0.55, 1.0, spread) * (0.23 * coarse + 0.09 * detail + 0.11 * sin(ripple + coarse));
  radius += 0.12 * throat * sin(seam);
  radius += (fract(seed * 97.83) - 0.5) * mix(0.18, 0.36, spread);
  axial += (fract(seed * 137.57) - 0.5) * 0.34 + 0.28 * detail;
  vec4 mvPosition = modelViewMatrix * vec4(radius * sin(theta), -radius * cos(theta), axial, 1.0);

  float hue = sin(theta + axial * 0.024 + uTime * 0.053 + 0.22) + 0.36 * detail + 0.54 * (seed - 0.5);
  vec3 palette = mix(uViolet, uBlue, smoothstep(-0.77, 0.1, hue));
  palette = mix(palette, uCyan, smoothstep(-0.13, 0.74, hue));
  vec3 glintColor = mix(vec3(0.88, 0.53, 1.0), vec3(0.99, 1.0, 1.0), smoothstep(-0.57, 0.51, hue));
  float glint = clamp(throat * ridge * mix(0.36, 1.25, seed), 0.0, 1.0);
  vColor = mix(palette * mix(0.89, 1.0, seed), glintColor, glint);

  float distance = -mvPosition.z;
  float worldSize = mix(0.009, 0.022, fract(seed * 53.43)) * (1.0 + throat * (0.19 + 0.35 * ridge));
  float projectedSize = uFocalPixels * worldSize / max(distance, 0.1);
  vPointSize = clamp(projectedSize, 1.0, uMaxPointPixels);
  float subpixelCoverage = pow(min(1.0, projectedSize / vPointSize), 0.9);
  vOpacity = mix(0.86, 1.0, seed) * subpixelCoverage * smoothstep(0.18, 0.65, distance);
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
attribute float size; attribute float seed; uniform float uTime; uniform vec2 uRes;
varying float vA; varying float vSeed;
vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
  p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
  p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x)+t*b; p.x+=c*cos(s*t+a*p.z);
  return cos(p+vec3(1,2,4)); }
void main(){
  vec3 v = position*4.0 + warp(position, uTime)*1.2;
  vec4 mv = modelViewMatrix * vec4(v, 1.0);
  float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
  vA = farF * nearF;
  vSeed = seed;
  gl_PointSize = clamp(size * uRes.y / 900.0 / -mv.z, 1.0, 10.0);
  gl_Position = projectionMatrix * mv;
}
`;

export const moteFragment = `
uniform vec3 uColor;
varying float vA; varying float vSeed;
void main() {
  float radius = length(gl_PointCoord - 0.5);
  if (radius > 0.5) discard;
  float coverage = 1.0 - smoothstep(0.22, 0.5, radius);
  vec3 color = mix(vec3(0.36, 0.28, 0.91), uColor, vSeed);
  gl_FragColor = vec4(color, coverage * vA * 0.43);
}
`;
