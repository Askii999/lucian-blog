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
  float phase = dot(k, p) - sqrt(9.81 * frequency) * time * .42;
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
  float scatter = fan * bands * bands * mix(.17, .105, night);
  vec3 light = mix(vec3(.81, 1., 1.), vec3(.34, .79, 1.), night);
  color = vec4(light * scatter, scatter);

  // Intersect the view ray with the water ceiling. The slope changes
  // the reflected light, leaving the photograph and glass sampling stable.
  vec3 ray = vec3((uv.x - .5) * 1.777, max(.08, .76 - uv.y), .91);
  vec2 p = ray.xz * (1.45 / ray.y);
  float footprint = length(dFdy(p));
  float ceiling = .25 + .24 * smoothstep(.15, .85, uv.x);
  float surface = 1. - smoothstep(ceiling - .11, ceiling + .06, uv.y);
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
    float shade = surface * (.08 + .24 * glint + .27 * abs(grad.y));
    color = mix(color, vec4(reflection, 1.), shade);
  }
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
  float speed = (.036 + 4. * radius) / distanceZ;
  float rise = fract(hash(id + 691.) + time * speed);
  float y = 1.04 - rise;
  float phase = time * (.68 + size) + id * 2.4;
  float x = hash(id);
  if (id < 75.) x = .7 + .25 * x + .04 * sin(y * 7.);
  x += (.014 * sin(phase) + .038 * sin(3. * y + time * .27 + id)) / distanceZ;
  center = vec2(x, y);
  vec2 screen = (center - crop.xy) / crop.zw;
  gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  diameter = 2. * height * radius / (crop.w * distanceZ);
  gl_PointSize = max(1., diameter);
  opacity = smoothstep(.12, .37, y) * (1. - smoothstep(.90, 1., y))
          * (.28 + .72 * smoothstep(.30, .68, x)) * (.78 + .18 * sin(phase));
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
