import { tunnelEntranceZ } from './opening-tunnel-motion.ts';

export const backdropFragment = `
uniform float uAspect, uSurface;
uniform vec2 uSun;
uniform vec4 uCurrent;
uniform float iTime, uReady, uProgress, uFlow;
uniform vec4 uCrop;
uniform sampler2D uPhoto;
varying vec2 vUv;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 ratio = vec2(uAspect, 1.);
  vec2 ray = (uv - uSun) * ratio;
  float angle = ray.x / max(.18, ray.y + .27);
  float shafts = .52 + .23 * sin(angle * 15. + iTime * .42)
                     + .16 * sin(angle * 29. - iTime * .61)
                     + .09 * sin(angle * 67. + iTime * .27);
  float cone = exp(-1.9 * abs(angle + .4)) * smoothstep(-.12, .19, ray.y);
  vec3 bg = vec3(.001, .019, .068) + vec3(.02, .21, .31) * exp(-2.9 * length(ray));
  bg += vec3(.035, .30, .38) * shafts * cone * (1. - uv.y);

  // Keep the photograph registered with the home page throughout the fade.
  vec3 photo = texture2D(uPhoto, uCrop.xy + uv * uCrop.zw).rgb;
  // The first visible detail is the sunlit foam. The deep water fills in
  // behind it as the grains settle into the corresponding photographic detail.
  float crest = smoothstep(.38, .91, photo.g) * (1. - smoothstep(.2, .7, uv.y));
  float reveal = mix(uSurface, smoothstep(.49, .86, uProgress), crest);
  bg *= .26 + .5 * uFlow + .24 * uSurface;
  bg += photo * vec3(.06, .09, .12) * uReady * (1. - uv.y);
  // The heart of the current catches the same light as the water above.
  vec2 center = mix(vec2(.5), uSun, uCurrent.w);
  vec2 q = abs((uv - center) * ratio) / min(1., uAspect * 1.55);
  float d = length(q);
  float gleam = smoothstep(.12, .33, uProgress) * (1. - smoothstep(.42, .59, uProgress));
  bg += gleam * (vec3(.03, .24, .39) * exp(-d * 6.)
      + vec3(.16, .79, 1.) * (exp(-d * 43.) + .54 * exp(-q.x * 28. - q.y * 380.))
      + vec3(1., .96, .86) * 1.6 * exp(-d*d*9200.));
  bg = mix(bg, photo, uReady * reveal);
  // A stable sub-level dither keeps dark gradients smooth at 8-bit output.
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = vec4(bg + dither / 255.0, 1.0);
}
`;

export const wallVertex = `
uniform float uAspect, uProgress, uMapped;
uniform vec4 uCurrent;
uniform vec2 uSun;
attribute vec3 bandColor, landing, ribbon;
uniform float uTime;
uniform float uFocalPixels, uMaxPointPixels, uActivity;
uniform vec2 uPointer;
varying float vOpacity;
varying vec3 vColor;
varying vec2 vAxis;
varying vec2 vShape;

void main() {
  float longitude = position.x / 3.141593 - 1.;
  float seed = position.z;
  float grain = fract(seed * 137.57);
  float tint = fract(seed * 739.21);
  float size = fract(seed * 89.71);
  float depth = ${tunnelEntranceZ} - position.y;
  float tide = uTime * .43;
  float drift = sin(tide + longitude * 9. + depth * .13);
  float wander = sin(grain * 43. + tide + 3. * longitude);

  // A foreshortened shoal. The far edge catches the light and the nearby
  // plankton hangs below it. Keep the same point identities as it rolls up.
  float scale = min(1., uAspect * 1.55);
  float x = longitude * .6 - .23;
  float shoal = 1. - exp(-34. * x*x);
  float height = .22 * shoal + .045 * sin(11.*x) + .021 * drift;
  float scatter = pow(seed, 3.) * (.13 + .27 * exp(-.15 * depth));
  height += scatter + .015 * wander + .076 * (grain - .5) * seed;
  height += shoal * (.038 * sin(12.*x - tide + depth * .085) + .044 * sin(6.*x + tide));
  vec2 aspect = vec2(uAspect, 1.);
  float startY = .515 + .095 * (1. - smoothstep(.54, 1.16, uAspect));
  vec2 shelf = vec2((longitude * .6 + .014 * drift) * uAspect, .5 - startY - height * scale);

  // The middle of the ribbon rises first so the bend stays on the glint.
  float layer = clamp(depth / 40., 0., 1.);
  float extent = abs(longitude);
  float curl = uCurrent.x;
  float spin = uCurrent.y;
  float zoom = uCurrent.z;
  float rise = uCurrent.w;
  float foreground = pow(1. - layer, 7.);
  float pitch = ribbon.y + .23 * drift + .34 * scatter;
  float angle = curl * (.54 + .46 * curl) * pitch + 1.43 * spin;
  vec2 arm = vec2(ribbon.x, .16 * scatter + .02 * wander) * scale;
  vec2 pos = mix(shelf, arm, curl);
  pos.y = mix(pos.y, arm.y, ribbon.z * smoothstep(0., .8, curl));
  pos = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * pos;
  float lift = smoothstep(.21, .40, uProgress) * foreground;
  float wide = smoothstep(.56, 1.48, uAspect);
  float gather = 1. - 1.06 * curl * (1. - curl);
  pos *= gather + (.22 * wide - .16) * curl + 1.2 * lift + zoom * (.98 + .26 * foreground);
  float loose = .19 * lift + zoom * (.03 + .46 * foreground + .48 * seed * seed);
  pos += loose * scale * vec2(.41 * wander, .61 * (tint - .5));
  vec2 screen = mix(vec2(.5), uSun, rise) + pos * vec2(1., -1.) / aspect;
  float settle = smoothstep(.45, .735, uProgress + .085 * (layer - .5) + .09 * (grain - .5)) * uMapped;
  // Fine movement remains after landing. The sunlit edges drift less than
  // suspended flecks in the darker water.
  vec2 eddy = vec2(.009 * sin(tide * 2. + landing.y * 12. + grain), .006 * wander);
  screen = mix(screen, landing.xy + eddy * (1. - landing.z), settle);
  vec2 ndc = (screen - .5) * vec2(2., -2.);
  vec2 offset = (ndc - uPointer) * aspect;
  float push = (1. - smoothstep(.018, .34, length(offset))) * uActivity * .065;
  ndc += offset / max(.035, length(offset)) * push / aspect;
  gl_Position = vec4(ndc, 0., 1.);

  vec2 direction = mix(pos * vec2(1., -1.), (landing.xy - screen) * aspect, rise * uMapped);
  vAxis = length(direction) > .001 ? normalize(direction) : vec2(1., 0.);
  float bright = pow(size, 42.);
  float focus = clamp(uFocalPixels / 900., .72, 2.4);
  float spiral = curl * (1. - rise);
  float diameter = (.62 + .97 * grain + 3.8 * bright) * focus * (1. + spiral * (.09 + 1.09 * lift + .16 * zoom));
  diameter *= 1. - .32 * settle;
  float trail = loose * (.46 + .56 * grain) * (1. - settle);
  float width = clamp(diameter * (2.1 + 4.6 * bright), 2., uMaxPointPixels);
  gl_PointSize = min(uMaxPointPixels, width * (1. + trail));
  vShape = vec2(gl_PointSize / width, width / max(.9, diameter));

  vec3 water = mix(bandColor, vec3(.04, .8, .83), .41);
  vec3 spark = tint < .075 ? vec3(1., .58, .23) : tint < .55 ? vec3(.15, .53, 1.) : vec3(.22, .94, .89);
  water = mix(water, spark, spiral);
  vColor = mix(water, vec3(.77, .97, 1.), .22 * tint * (1. - spiral) + .68 * settle * landing.z);
  float windowLight = smoothstep(.5, .83, landing.x) * (1. - smoothstep(.3, .52, landing.y));
  vColor = mix(vColor, vec3(1., .86, .61), settle * windowLight * landing.z * .86);
  float pulse = .86 + .14 * sin(tide * 3. + seed * 160.);
  float brightness = (.26 + .78 * grain + 1.5 * bright) * pulse;
  float glint = mix(.9 + .1 * drift, .36 + .84 * landing.z, settle);
  vOpacity = brightness * glint * mix(1., .55, seed) * mix(.48, 1., smoothstep(.42, 1.56, uAspect));
  vOpacity *= mix(1., smoothstep(0., .96, 1. - extent * .82), spiral);
  vOpacity *= 1. - .44 * smoothstep(.44, .64, uProgress) * (1. - settle);
  vOpacity *= min(1., diameter) / (1. + .4 * trail);
}
`;

export const wallFragment = `
uniform float uAppear;
varying float vOpacity;
varying vec3 vColor;
varying vec2 vAxis;
varying vec2 vShape;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  vec2 local = vec2(dot(p, vAxis), dot(p, vec2(-vAxis.y, vAxis.x)) * vShape.x);
  float d = dot(local, local);
  float core = exp(-1.65 * d * vShape.y * vShape.y);
  float halo = .18 * exp(-5. * d);
  vec3 light = vColor * (core + halo) + vec3(.38 * core * core);
  gl_FragColor = vec4(light * vOpacity * uAppear, 1.);
}
`;

export const moteVertex = `
uniform float uTime, uPixelRatio, uFlow;
uniform vec2 uPointer;
varying float vSeed;
void main() {
  float seed = position.z;
  vec2 drift = vec2(.018 * sin(uTime * .72 + seed * 17.), uTime * (.014 + .066 * seed * seed));
  vec2 point = fract(position.xy + drift + vec2(uPointer.x, -uPointer.y) * 0.008);
  vec2 pos = (point * 2. - 1.) * vec2(1., -1.);
  gl_Position = vec4(pos * (1. + .26 * uFlow * seed), 0., 1.);
  gl_PointSize = max(1., (1.15 + 1.6 * seed + 8. * pow(seed, 30.)) * uPixelRatio);
  vSeed = seed;
}
`;

export const moteFragment = `
uniform vec3 uColor; uniform float uAppear;
varying float vSeed;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = length(p);
  float mote = (1. - smoothstep(.16, 1., r)) * (.26 + .5 * vSeed);
  float rim = smoothstep(.52, .85, r) * (1. - smoothstep(.78, 1., r));
  float glint = max(0., 1. - length(p - vec2(.26, -.54)) * 2.4);
  float bubble = .34 * rim * abs(p.y) + .8 * glint + .05 * (1. - smoothstep(.3, .9, r));
  vec3 color = mix(vec3(.21, .66, .82), uColor, vSeed);
  gl_FragColor = vec4(color, mix(mote, bubble, smoothstep(.93, .98, vSeed)) * uAppear);
}
`;
