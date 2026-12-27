// Mobile counterpart to the Canvas 2D flight. Project one point per track;
// every scene uses the same track index and random seed in either direction.
export const vertexSource = `#version 300 es
precision highp float;
layout(location = 0) in vec4 source;
layout(location = 1) in vec3 fromRGB;
layout(location = 2) in vec4 destination;
layout(location = 3) in vec3 toRGB;
layout(location = 4) in vec4 seed;
uniform vec4 fromBox;
uniform vec4 toBox;
uniform vec2 radiusScale;
uniform vec2 screen;
uniform vec2 pixels;
uniform float count;
uniform float t;
uniform float light;
uniform bool writing;
uniform bool hasPortrait;
out vec4 ink;
out vec2 center;
out float radius;
out float disk;

void main() {
  float fraction = float(gl_VertexID) / count;
  float strand = seed.w - 3.;
  float flare = seed.y;
  float delay = (writing ? destination.x : 1. - source.x) * .16 + seed.x * .1;
  float gather = smoothstep(.07 + delay * .68, .29 + delay * .72, t);
  float land = smoothstep(.5 + delay, .72 + delay * .73, t);
  float n = writing ? .5 * (gather + land) : smoothstep(.075 + delay, .61 + delay, t);
  float pulse = 4. * n * (1. - n);
  float spread = seed.z * (.034 + .87 * flare);
  float arc = min(screen.x * .54, screen.y * .32);
  vec2 a = fromBox.xy + source.xy * fromBox.zw;
  vec2 b = toBox.xy + destination.xy * toBox.zw;
  vec2 position;
  if (writing) {
    float phase = (1. - fraction) * 6.28318530718 + t * 2.4 + strand * .1;
    float loopX = cos(phase);
    vec2 coil = vec2(
      screen.x * (.5 + (.395 + strand * .022) * loopX + spread * .36),
      screen.y * (.51 + (.5 - t) * .94) + arc * (.55 * sin(2. * phase + strand * .15) + spread)
    );
    position = mix(mix(a, coil, gather), b, land);
    position.x += screen.x * .85 * (gather * (1. - gather) + land * (1. - land)) * loopX;
  } else {
    float twist = fraction * 7.8 + t * 4.6 + strand * .235;
    float wave = sin(twist);
    vec2 coil = vec2(
      screen.x * (.035 + .93 * fraction + wave * .123 + spread * .4),
      screen.y * .39 + arc * (.65 * wave + .084 * strand * cos(twist + 1.) + spread)
    );
    float strength = smoothstep(.14, .5, t) * (1. - smoothstep(.5, .84, t));
    position = mix(mix(a, b, n), coil, strength * (.98 + .02 * pulse));
  }

  float base = mix(source.z * radiusScale.x, destination.z * radiusScale.y, n);
  float size = mix(base, .65 + flare * .82, pulse);
  float v = writing ? source.y : destination.y;
  float mask = hasPortrait ? (1. - smoothstep(.61, .93, v)) * smoothstep(0., .105, v) : 1.;
  float tone = mix(source.w, destination.w, n) * mix(1., mask, writing ? 1. - n : n);
  float alpha = light * mix(tone, .67 + flare * .3, pulse);
  vec3 glow = vec3(60., 14., 38.) + vec3(65., 100., 70.) * flare;
  vec3 rgb = mix(fromRGB, toRGB, smoothstep(0., 1., t)) + pulse * glow;
  ink = vec4(min(floor(rgb / 17. + .5) / 15., vec3(1.)), 1.) * alpha;
  vec2 uv = vec2(position.x / screen.x, 1. - position.y / screen.y);
  center = uv * pixels;
  radius = size * pixels.x / screen.x;
  disk = size < 1.24 ? 0. : 1.;
  // Pad the square by a pixel for the coverage calculation, even for subpixel dots.
  gl_PointSize = ceil(2. * radius) + 2.;
  gl_Position = alpha < .012 || size <= 0. ? vec4(2., 2., 0., 1.) : vec4(uv * 2. - 1., 0., 1.);
}`

export const fragmentSource = `#version 300 es
precision highp float;
in vec4 ink;
in vec2 center;
in float radius;
in float disk;
out vec4 color;

void main() {
  vec2 distanceToCenter = abs(gl_FragCoord.xy - center);
  vec2 coverage = clamp(radius + .5 - distanceToCenter, 0., min(1., radius * 2.));
  float circle = clamp(radius + .5 - length(distanceToCenter), 0., 1.);
  color = ink * mix(coverage.x * coverage.y, circle, disk);
}`
