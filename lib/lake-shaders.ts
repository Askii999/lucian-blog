// One oversized triangle. Coordinates follow the source photograph, top to bottom.
export const lakeVertex = `#version 300 es
uniform vec4 crop;
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  uv = crop.xy + vec2(p.x, 1.0 - p.y) * crop.zw;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const lakeFragment = `#version 300 es
precision highp float;
uniform sampler2D environment;
uniform float time;
uniform float night;
in vec2 uv;
out vec4 color;

float hash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.1031, .1030, .0973));
  a += dot(a, a.yxz + 33.33);
  return fract((a.x + a.y) * a.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0 - 2.0*f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + 1.0), f.x), f.y);
}

// Thin clouds at two speeds disappear behind the ridge, with a separate layer
// of low drifting mist confined to the far bank, west of the wooded headland.
vec4 atmosphere() {
  float x = uv.x, y = uv.y;
  vec4 result = vec4(0.0);
  if (y > .57) {
    float bank = 1.0 - smoothstep(.69, .765, x);
    vec2 p = uv * vec2(7.0, 64.0) - vec2(time * .047, 0);
    float plume = noise(p) * .7 + noise(p*2.3 + vec2(time*.025,0)) * .3;
    float h = (y - .652 + .014*plume) * 49.0;
    result = vec4(.85,.91,1., bank * exp(-h*h) * plume * mix(.39,.16,night));
  } else {
    float ridge = .47 - .20*smoothstep(.12,.69,x) - .045*exp(-130.*(x-.71)*(x-.71));
    float sky = 1.0 - smoothstep(ridge-.09, ridge, y);
    vec2 p = vec2(x * 5.3, y * 20.0 + x * 2.7);
    p.x -= time * .033;
    p.y += noise(vec2(x*7.0-time*.044,y*9.0)) * 1.4;
    float n = noise(p)*.46 + noise(p*2.16+vec2(time*.02,3))*.30
            + noise(p*4.75)*.16 + noise(p*9.4)*.08;
    float wisp = smoothstep(.46,.8,n) * smoothstep(.025,.15,y) * sky;
    result = vec4(mix(vec3(1.,.944,.91),vec3(.43,.54,.76),night), wisp * mix(.51,.16,night));
  }
  return result;
}

// Slopes of travelling deep-water waves. Shorter waves move more slowly
// and fade before their crests become smaller than a pixel.
vec2 slope(vec2 p, vec2 k, float steepness, float footprint) {
  k *= 1.52;
  float frequency = length(k);
  float phase = dot(k,p) - sqrt(9.81*frequency)*time*.46;
  float visible = 1.0 - smoothstep(.65, 2.6, frequency*footprint);
  return (k / frequency) * (steepness * cos(phase) * visible);
}
vec4 lake() {
  const float horizon = .651;
  const float focus = 1.12;
  const float aspect = 1.777;
  float elevation = uv.y - horizon;
  vec3 ray = vec3((uv.x-.5)*aspect, -elevation, focus);
  vec2 p = ray.xz * (1.6 / elevation);
  float footprint = length(dFdy(p));
  float wind = smoothstep(.23,.81,noise(p*vec2(.35,.58)-vec2(time*.41,time*.063)));
  vec2 grad = slope(p, vec2(1.7, 4.3), .0045, footprint)
            + slope(p, vec2(-2.3, 7.4), .0037, footprint)
            + slope(p, vec2(4.2, 13.7), .0040, footprint)
            + slope(p, vec2(3.3, -22.6), .0045, footprint)
            + slope(p, vec2(8.9, 35.7), .0035, footprint);
  grad *= .38 + .96 * wind;
  vec3 normal = normalize(vec3(-grad.x, 1., -grad.y));
  vec3 view = normalize(ray);
  vec3 bounce = reflect(view,normal);
  vec2 hit = bounce.xy / bounce.z * focus;
  vec2 sky = vec2(.5 + hit.x/aspect, horizon - 1.23*hit.y);
  vec3 reflection = textureLod(environment, sky, 0.8).rgb;
  float fresnel = .02 + .98 * pow(clamp(1. + dot(normal,view),0.,1.),5.);
  vec3 deep = mix(vec3(.11,.30,.49),vec3(.006,.048,.117),night);
  vec3 light = mix(deep,reflection,.62 + .35*fresnel);
  light += max(0.,grad.y) * mix(vec3(6.,7.,8.),vec3(2.,3.,5.),night) * (1.+wind);
  float fade = smoothstep(.681,.776,uv.y);
  return vec4(light, fade * (.31 + .34*wind));
}
void main() {
  color = vec4(0.);
  if (uv.y > .681) color = lake();
  else if (uv.y < .48 || uv.y > .587) color = atmosphere();
}`;
