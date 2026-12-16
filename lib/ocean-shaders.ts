// Both passes use the same top-down image coordinates as the static backdrop.
export const surfaceVertex = `#version 300 es
uniform vec4 crop;
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  uv = crop.xy + vec2(p.x, 1.0 - p.y) * crop.zw;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const surfaceFragment = `#version 300 es
precision highp float;
uniform sampler2D environment;
uniform float time, night;
in vec2 uv;
out vec4 color;

// Gradient of a travelling swell, with deep-water dispersion. Fade short
// crests where the viewing ray grazes the surface and the samples alias.
vec2 slope(vec2 p, vec2 k, float steepness, float footprint) {
  float frequency = length(k);
  float phase = dot(k, p) - sqrt(9.81 * frequency) * time * .25;
  float visible = 1.0 - smoothstep(.65, 2.6, frequency * footprint);
  return normalize(k) * (steepness * cos(phase) * visible);
}

void main() {
  vec2 sun = vec2(.655, .15);
  vec2 delta = (uv - sun) * vec2(1.777, 1.);
  float depth = max(.04, delta.y);
  // Project moving bands of refracted light outwards from the opening.
  float angle = delta.x / (depth + .13);
  float fan = smoothstep(.11, .29, delta.y) * (1. - smoothstep(.39, .88, delta.y))
            * (1. - smoothstep(.35, 1.55, abs(angle + .38)));
  float a = angle * 13. + .56 * sin(angle * 8. + time * .69);
  float bands = .5 + .26 * sin(a - time * .42) + .16 * cos(a * 2.7 + time * .37)
                   + .08 * sin(angle * 92. - time * .81);
  float scatter = fan * bands * bands * mix(.105, .055, night);
  vec3 light = mix(vec3(1., .98, .8), vec3(.5, .74, 1.), night);
  color = vec4(light * scatter, scatter);

  // Intersect the view ray with the water ceiling. The slope changes
  // the reflected light, leaving the photograph and glass sampling stable.
  vec3 ray = vec3((uv.x - .5) * 1.777, max(.08, .76 - uv.y), .91);
  vec2 p = ray.xz * (1.45 / ray.y);
  float footprint = length(dFdy(p));
  float ceiling = .25 + .24 * smoothstep(.15, .85, uv.x);
  float surface = (1. - smoothstep(ceiling - .11, ceiling + .06, uv.y))
                * (1. - smoothstep(.61, .74, uv.x));
  if (surface > 0.) {
    vec2 grad = slope(p, vec2(2.5, 4.2), .105, footprint)
              + slope(p, vec2(-5.8, 8.9), .056, footprint)
              + slope(p, vec2(11., 15.), .038, footprint)
              + slope(p, vec2(-14., 26.), .019, footprint);
    vec3 normal = normalize(vec3(-grad.x * .42, 1., -grad.y * .34));
    vec3 bounce = reflect(normalize(ray), normal);
    vec2 source = vec2(.5, .76) + vec2(.512, .91) * bounce.xy / max(.32, bounce.z);
    float level = clamp(log2(footprint * 320.), 1.8, 4.5);
    vec3 reflection = textureLod(environment, source, level).rgb;
    float glint = smoothstep(.52, .96, reflection.g);
    float shade = surface * (.035 + .10 * glint + .14 * abs(grad.y));
    color = mix(color, vec4(reflection, 1.), shade);
  }
}`;

// A small pleated mesh in painting coordinates. Pins, hem and chair occlusion
// are registered separately for the view from underwater and from the room.
export const clothSteps = 48;
export const curtainVertex = `#version 300 es
uniform vec4 crop;
uniform float room, time;
out vec2 uv;
out vec3 position;
out float coverage;
const int steps = ${clothSteps};
const vec2 corners[6] = vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));

void main() {
  int cell = gl_VertexID / 6;
  vec2 grid = (vec2(cell % steps, cell / steps) + corners[gl_VertexID % 6]) / float(steps);
  vec2 offset = mix(vec2(1080., 0.), vec2(610., 0.), room);
  vec2 p = grid * mix(vec2(400., 390.), vec2(660., 650.), room);
  vec2 pin = mix(vec2(226., 138.), vec2(525., 62.), room);
  float drop = mix(177., 475., room);
  float v = clamp((p.y - pin.y) / drop, 0., 1.2);
  float middle = pin.x - mix(95., 282., room) * pow(v, 1.46);
  float width = mix(55., 100., room) + mix(15., 85., room) * v;
  float u = (p.x - middle) / width;
  float mask = (1. - smoothstep(.74, 1.32, abs(u))) * smoothstep(.03, .42, v)
             * smoothstep(0., .13, grid.x);
  float hem = mix(276. + .35 * p.x, 462. + .34 * p.x, room);
  mask *= 1. - smoothstep(hem, hem + .14 * drop, p.y);
  mask *= 1. - smoothstep(.96, 1., grid.y);
  // The inner edge passes over the window mullions. Keep each mullion
  // outside the moving mesh, even where the curtain is translucent.
  float edge = mix(290. - .35 * p.y, 641. - .489 * p.y, room);
  mask *= 1. - smoothstep(edge - .17 * drop, edge, p.x);
  // Damp the motion just before the bentwood back and the sill.
  vec2 chair = mix(vec2(185., 272.), vec2(435., 448.), room);
  mask *= 1. - smoothstep(chair.x - .17 * drop, chair.x, p.x)
             * smoothstep(chair.y - .22 * drop, chair.y, p.y);
  coverage = smoothstep(0., .32, mask);
  uv = (offset + p) / vec2(1672., 941.);

  // A gust travels down the hanging folds. Swing around the rail conserves
  // fibre length; the free hem lags and curls towards the viewer.
  float phase = time * 1.28 - v * 2.5 + u * .58;
  float pleat = u * 11. + .7 * sin(phase + u);
  float gust = sin(phase) + .32 * sin(phase * 1.83 + u * 1.9);
  float swing = mask * min(v, 1.) * (.034 * gust + .007 * sin(pleat - phase));
  vec2 arm = p - pin;
  float z = mask * min(v, 1.) * drop * (.024 * cos(phase) + .008 * sin(pleat));
  vec2 arc = mat2(cos(swing), sin(swing), -sin(swing), cos(swing)) * arm;
  float projection = sqrt(max(.95, 1. - z*z / max(1., dot(arm, arm))));
  position = vec3(arc * projection, z);
  vec2 world = offset + pin + position.xy / (1. - z / 1600.);
  vec2 screen = (world / vec2(1672., 941.) - crop.xy) / crop.zw;
  gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

export const curtainFragment = `#version 300 es
precision highp float;
uniform sampler2D environment;
in vec2 uv;
in vec3 position;
in float coverage;
out vec4 color;
void main() {
  vec3 normal = normalize(cross(dFdy(position), dFdx(position)));
  float light = 1. + dot(normal.xy, vec2(.21, -.14));
  vec3 fabric = texture(environment, uv).rgb;
  color = vec4(fabric * light * coverage, coverage);
}`;

// Point sprites live at different depths. Project their size, buoyancy and
// lateral drift together so that distant bubbles move more slowly.
export const bubbleVertex = `#version 300 es
uniform vec4 crop;
uniform float height, time;
out float opacity;
out float diameter;
out vec2 center;

float hash(float id) {
  return fract(sin(id * 73.71 + 19.3) * 10311.13);
}

void main() {
  float id = float(gl_VertexID);
  float distanceZ = 1. + 4. * hash(id + 214.);
  float size = hash(id + 431.);
  float radius = .002 + .0095 * size * size;
  float speed = (.023 + 2.8 * radius) / distanceZ;
  float rise = fract(hash(id + 691.) + time * speed);
  float y = 1.04 - rise;
  float phase = time * (.68 + size) + id * 2.4;
  float x = hash(id);
  if (id < 24.) x = .54 + .36 * x + .04 * sin(y * 7.);
  x += (.014 * sin(phase) + .038 * sin(3. * y + time * .27 + id)) / distanceZ;
  center = vec2(x, y);
  vec2 screen = (center - crop.xy) / crop.zw;
  gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  diameter = 2. * height * radius / (crop.w * distanceZ);
  gl_PointSize = max(1., diameter);
  opacity = smoothstep(.26, .54, y) * (1. - smoothstep(.90, 1., y))
          * (.23 + .62 * smoothstep(.30, .68, x)) * (.69 + .18 * sin(phase));
}`;

export const bubbleFragment = `#version 300 es
precision highp float;
uniform sampler2D environment;
uniform float night;
in float opacity;
in float diameter;
in vec2 center;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = length(p);
  float edge = min(1., 1.65 / max(1., diameter));
  float coverage = 1. - smoothstep(1. - edge, 1. + edge, r);
  vec3 normal = vec3(p, sqrt(max(0., 1. - r*r)));
  vec3 sun = normalize(vec3(.655 - center.x, .12 - center.y, .26));
  float glint = pow(max(dot(normal, normalize(sun + vec3(0., 0., .56))), 0.), 19.);
  float rim = smoothstep(.46, .93, r) * (.22 + .78 * abs(dot(p, sun.xy)));
  vec3 reflected = textureLod(environment, vec2(.64, .17) + p * vec2(.24, .14), 2.).rgb;
  vec3 pearl = mix(vec3(.88, 1., 1.), vec3(.58, .91, 1.), night);
  float mote = 1. - smoothstep(2., 5., diameter);
  vec3 tint = mix(reflected, pearl, min(1., glint + mote + .55 * rim));
  float alpha = coverage * opacity * min(1., .07 + .83 * rim + 1.32 * glint + .67 * mote);
  color = vec4(tint * alpha, alpha);
}`;
