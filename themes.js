// Optional animated backgrounds, drawn pixel by pixel with WebGL. Chosen from the header menu;
// nothing is built until one is picked.
(() => {
  const SILK = `
precision highp float;
uniform vec2 res;
uniform float T;
float px, A, s, y, x;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// a ribbon's middle line: two waves, lifting at the right (rise) and the left (lift)
float line(float t, float base, float amp, float freq, float ph, float rise, float lift) {
  float p = ph + T * (0.17 + 0.12 * fract(ph * 1.7));
  return base + amp * sin(freq * t + p) + amp * 0.32 * sin(freq * 2.2 * t + p * 1.7)
       + rise * exp((t - 1.0) * 4.5) + lift * exp(-t * 5.0);
}

// one satin ribbon laid over col
void ribbon(inout vec3 col, vec4 wave, vec2 ends, float width, float twist, float turn,
            vec3 deep, vec3 body, vec3 shine, float soft, float rim, float shadow) {
  float c = line(s, wave.x, wave.y, wave.z, wave.w, ends.x, ends.y);
  float slope = (line(s + 0.004, wave.x, wave.y, wave.z, wave.w, ends.x, ends.y) - c) / (0.004 * A);
  float lean = sqrt(1.0 + slope * slope);
  float face = cos(twist * s + turn - T * 0.16);
  float half_ = width * (0.16 + 0.84 * sqrt(face * face + 0.012));
  float d = (y - c) / lean;
  float v = d / half_;

  float below = max(abs((y - c + 0.04) / lean) - half_ * 0.9, 0.0);
  col *= 1.0 - shadow * exp(-below * below / 0.0011) * smoothstep(0.0, 0.02, abs(d) - half_);

  float a = 1.0 - smoothstep(half_ - soft - px, half_ + soft + px, abs(d));
  if (a > 0.0) {
    // folds running along the cloth give it body
    float fold = v * 2.1 * clamp(face * 3.0, -1.0, 1.0) + 1.4 * sin(s * 5.3 + wave.w) + s * 4.0;
    float tone = 0.5 + 0.5 * sin(fold + 0.7 * sin(v * 3.0 + s * 8.0));
    vec3 c3 = mix(deep, body, smoothstep(0.05, 0.75, tone));
    c3 += shine * (pow(tone, 7.0) * 0.85 + pow(tone, 40.0) * 0.45);
    c3 += shine * 0.10 * pow(abs(sin(v * 30.0 + s * 5.0)), 14.0) * tone;
    c3 *= 0.78 + 0.22 * sqrt(max(1.0 - v * v, 0.0));
    c3 *= mix(0.42, 1.0, smoothstep(-0.25, 0.25, face));
    col = mix(col, c3, a);
  }
  float run = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(s * 9.0 + wave.w * 2.0 - T * 0.9), 2.0);
  float top = abs(d - half_), low = abs(d + half_);
  vec3 gold = vec3(1.0, 0.80, 0.30);
  col += rim * run * gold * (exp(-top / (px * 1.1 + soft)) * 0.95 + exp(-top / 0.011) * 0.20);
  col += rim * (1.0 - run * 0.5) * vec3(0.75, 1.0, 0.7) * exp(-low / (px * 0.9 + soft)) * 0.30;
}

// a sheaf of hair-thin light between two lines
void threads(inout vec3 col, float c0, float c1, float count, vec3 tint, float power) {
  float lo = min(c0, c1), hi = max(c0, c1);
  if (y < lo || y > hi || hi - lo < 0.004) return;
  float t = (y - c0) / (c1 - c0);
  float gap = (hi - lo) / count;
  float off = abs(fract(t * count) - 0.5) * gap;
  float edge = abs(t - 0.5) * 2.0;
  col += tint * power * exp(-off / (px * 0.8)) * (0.25 + 0.75 * edge * edge) * smoothstep(0.004, 0.05, hi - lo);
}

void star(inout vec3 col, vec2 at, float size) {
  vec2 d = abs(vec2((s - at.x) * A, y - at.y));
  size *= 0.72 + 0.34 * sin(T * 1.6 + at.x * 31.0);
  float cross_ = exp(-d.x / (px * 0.9) - d.y / size) + exp(-d.y / (px * 0.9) - d.x / size);
  col += vec3(1.0, 0.97, 0.78) * (cross_ + exp(-length(d) / (size * 0.28)) * 0.8);
}

// scattered points of light; bigger cells, softer dots = out of focus
vec3 dust(float cells, float seed, float keep, float radius, float blur) {
  vec2 g = vec2(s * A - T * 0.003, y - T * 0.006) * cells;
  vec2 id = floor(g);
  float r = hash(id + seed);
  if (r < keep) return vec3(0);
  vec2 at = vec2(hash(id + seed + 3.1), hash(id + seed + 7.7)) * 0.6 + 0.2;
  float d = length(fract(g) - at);
  float size = radius * (0.5 + hash(id + seed + 1.3));
  return mix(vec3(0.75, 1.0, 0.65), vec3(1.0, 0.86, 0.38), hash(id + seed + 9.2))
       * (1.0 - smoothstep(size * (1.0 - blur), size, d)) * (0.35 + 0.65 * hash(id + seed + 5.0));
}

void main() {
  vec2 uv = gl_FragCoord.xy / res;
  A = res.x / res.y;
  px = 1.0 / res.y;
  s = uv.x; y = uv.y; x = (s - 0.5) * A;

  vec3 col = mix(vec3(0.002, 0.095, 0.045), vec3(0.008, 0.300, 0.135), smoothstep(0.0, 0.75, y));
  col = mix(col, vec3(0.004, 0.165, 0.075), smoothstep(0.78, 1.0, y));
  vec2 q = vec2(x * 0.82, y - 0.66);
  col += vec3(0.07, 0.31, 0.11) * exp(-dot(q, q) * 3.6);
  // slow clouds of light so the empty part is never flat
  float n = noise(vec2(x * 2.2, y * 3.4)) * 0.6 + noise(vec2(x * 5.0 + 4.0, y * 7.0)) * 0.4;
  col += vec3(0.0, 0.11, 0.055) * (n - 0.5);
  float beam = noise(vec2((x * 0.8 - y * 0.55) * 5.0, 1.0));
  col += vec3(0.04, 0.14, 0.05) * beam * beam * smoothstep(0.35, 1.0, y) * 0.55;
  col *= 1.0 - 0.55 * smoothstep(0.35, 1.15, length(vec2((s - 0.5) * 1.55, (y - 0.55) * 1.1)));
  col += vec3(0.20, 0.27, 0.02) * exp(-pow((y - 0.02) / 0.17, 2.0)) * exp(-x * x * 1.2);

  col += dust(9.0, 11.0, 0.90, 0.20, 0.55) * 0.16;
  col += dust(34.0, 2.0, 0.965, 0.07, 0.7) * 0.8;

  // far corners
  ribbon(col, vec4(1.015, 0.030, 5.0, 2.2), vec2(-0.05, -0.02), 0.052, 6.5, 0.4,
         vec3(0.0, 0.10, 0.06), vec3(0.03, 0.34, 0.19), vec3(0.35, 0.85, 0.55), 0.004, 0.45, 0.25);
  threads(col, line(s, 0.93, 0.035, 4.6, 1.9, -0.03, 0.04), line(s, 0.97, 0.025, 6.4, 4.4, 0.05, -0.03), 16.0, vec3(0.8, 0.95, 0.5), 0.17);

  vec2 w = vec2((s - 0.93) * A, y - 0.36);
  col += vec3(0.20, 0.15, 0.02) * exp(-dot(w, w) * 9.0) * (0.85 + 0.15 * sin(T * 0.5));

  // the bottom weave, back to front
  threads(col, line(s, 0.27, 0.050, 6.4, 0.3, 0.38, 0.02), line(s, 0.13, 0.095, 5.2, 3.0, 0.20, 0.03), 26.0, vec3(0.85, 1.0, 0.45), 0.34);
  ribbon(col, vec4(0.185, 0.050, 5.9, 3.5), vec2(0.34, 0.12), 0.070, 6.4, 1.9,
         vec3(0.0, 0.09, 0.055), vec3(0.02, 0.36, 0.18), vec3(0.30, 0.78, 0.46), 0.007, 0.25, 0.40);
  ribbon(col, vec4(0.125, 0.065, 6.6, 0.5), vec2(0.27, 0.06), 0.092, 5.8, -0.4,
         vec3(0.0, 0.14, 0.055), vec3(0.20, 0.60, 0.13), vec3(0.72, 0.98, 0.25), 0.0, 0.85, 0.50);
  ribbon(col, vec4(0.128, 0.058, 6.1, 2.6), vec2(0.37, 0.14), 0.026, 10.6, 0.9,
         vec3(0.30, 0.17, 0.0), vec3(0.86, 0.60, 0.07), vec3(0.95, 0.82, 0.42), 0.0, 0.75, 0.45);
  threads(col, line(s, 0.12, 0.070, 7.2, 4.8, 0.31, 0.08), line(s, 0.045, 0.045, 5.8, 1.2, 0.22, 0.0), 12.0, vec3(0.95, 1.0, 0.75), 0.30);
  ribbon(col, vec4(-0.005, 0.045, 7.5, 3.9), vec2(0.15, 0.05), 0.078, 7.0, 2.7,
         vec3(0.0, 0.11, 0.045), vec3(0.09, 0.47, 0.14), vec3(0.62, 0.96, 0.30), 0.002, 0.9, 0.60);

  // gold dust over the weave, and a few bright stars
  float near = exp(-pow((y - 0.21 - 0.30 * exp((s - 1.0) * 4.5)) / 0.13, 2.0));
  col += (dust(48.0, 21.0, 0.86, 0.09, 0.8) + dust(22.0, 31.0, 0.93, 0.07, 0.6) + dust(11.0, 41.0, 0.93, 0.17, 0.75) * 0.35) * near;
  star(col, vec2(0.145, 0.255), 0.022);
  star(col, vec2(0.824, 0.318), 0.030);
  star(col, vec2(0.925, 0.640), 0.017);
  star(col, vec2(0.074, 0.750), 0.012);
  star(col, vec2(0.628, 0.125), 0.013);
  star(col, vec2(0.872, 0.862), 0.010);

  col += (hash(gl_FragCoord.xy) - 0.5) / 200.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  // what the four other themes share: p is the screen in units of its height, y up
  const COMMON = `
precision highp float;
uniform vec2 res;
uniform float T;
float px, A;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
// twinkling stars: one possible star in each cell
vec3 stars(vec2 p, float cells, float keep, float size, float seed) {
  vec2 g = p * cells, id = floor(g);
  float r = hash(id + seed);
  if (r < keep) return vec3(0);
  vec2 at = vec2(hash(id + seed + 1.7), hash(id + seed + 4.2)) * 0.7 + 0.15;
  float d = length(fract(g) - at) / cells;
  float tw = 0.6 + 0.4 * sin(T * (1.0 + 2.0 * hash(id + 9.0)) + 6.28 * hash(id + 3.0));
  vec3 tint = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.9, 0.65), hash(id + seed + 8.0));
  return tint * tw * (exp(-d / (px * size)) + 0.25 * exp(-d / (px * size * 4.0))) * (0.4 + 0.6 * hash(id + seed + 2.0));
}
`;

  const SPACE = COMMON + `
void main() {
  A = res.x / res.y; px = 1.0 / res.y;
  vec2 p = gl_FragCoord.xy / res.y;
  vec2 q = p - vec2(A * 0.5, 0.5);
  vec3 col = mix(vec3(0.004, 0.012, 0.028), vec3(0.010, 0.030, 0.055), p.y);

  // nebula: noise bent by more noise, emerald into gold
  vec2 w = vec2(fbm(q * 1.6 + T * 0.012), fbm(q * 1.6 + 7.3 - T * 0.010));
  float n = fbm(q * 2.1 + w * 1.8);
  float band = exp(-pow((q.y - q.x * 0.30 - 0.05) / 0.34, 2.0));
  vec3 neb = mix(vec3(0.0, 0.30, 0.22), vec3(0.10, 0.55, 0.28), smoothstep(0.35, 0.65, w.x));
  neb = mix(neb, vec3(0.85, 0.62, 0.18), smoothstep(0.50, 0.80, w.y) * 0.85);
  col += neb * pow(max(n - 0.24, 0.0) * 2.9, 2.0) * (0.40 + 1.1 * band);
  col += neb * 0.16 * band;
  col *= 1.0 - 0.35 * smoothstep(0.55, 0.75, fbm(q * 4.0 + w * 2.0)) * band * 0.9; // dust lanes

  col += stars(p + vec2(T * 0.0016, 0.0), 46.0, 0.90, 0.9, 1.0) * 0.55;
  col += stars(p + vec2(T * 0.0034, 0.0), 22.0, 0.90, 1.2, 11.0) * 0.8;
  col += stars(p + vec2(T * 0.0060, 0.0), 8.0, 0.86, 1.8, 23.0);

  // now and then a shooting star
  float k = floor(T / 6.0), age = fract(T / 6.0) * 6.0;
  if (age < 1.2) {
    vec2 from = vec2(A * (0.15 + 0.7 * hash(vec2(k, 1.0))), 0.80 + 0.16 * hash(vec2(k, 2.0)));
    vec2 dir = normalize(vec2(hash(vec2(k, 3.0)) > 0.5 ? 1.0 : -1.0, -0.45));
    vec2 head = from + dir * age * 0.55;
    vec2 d = p - head;
    float along = clamp(-dot(d, dir), 0.0, 0.24);
    float off = length(d + dir * along);
    col += vec3(1.0, 0.95, 0.75) * exp(-off / (px * 1.2)) * (1.0 - along / 0.24) * sin(age / 1.2 * 3.14159);
  }

  // the edge of a planet, with a thin glowing air around it
  float R = 1.9;
  vec2 c = vec2(A * 0.5, 0.215 - R);
  float d = length(p - c) - R;
  if (d < 0.0) {
    vec2 s = (p - c) / R;
    float land = fbm(s * 11.0 + vec2(T * 0.01, 0.0));
    vec3 ground = mix(vec3(0.004, 0.030, 0.045), vec3(0.010, 0.095, 0.055), smoothstep(0.45, 0.62, land));
    ground += vec3(0.9, 0.7, 0.25) * step(0.992, hash(floor(p * 260.0))) * smoothstep(0.50, 0.70, land) * 0.7; // city lights
    ground += vec3(0.08, 0.45, 0.32) * exp(d / 0.045);
    col = mix(col, ground, smoothstep(0.0, -px * 1.5, d));
  }
  float sunAt = exp(-pow((p.x - A * 0.72) / 0.42, 2.0));
  vec3 rim = mix(vec3(0.15, 0.85, 0.55), vec3(1.0, 0.82, 0.35), sunAt);
  col += rim * (exp(-abs(d) / (px * 1.6)) * (0.55 + 0.6 * sunAt) + exp(-max(d, 0.0) / 0.030) * 0.38 * step(0.0, d) + exp(-max(d, 0.0) / 0.12) * 0.12 * step(0.0, d));

  col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  const AURORA = COMMON + `
// one hanging curtain of light: sharp along its lower hem, fading upward, ribbed by rays
vec3 curtain(vec2 p, float base, float seed, float speed, float power) {
  float x = p.x + seed;
  float hem = base + 0.10 * sin(x * 2.1 + T * speed) + 0.16 * (fbm(vec2(x * 1.3 + T * speed * 0.35, seed)) - 0.5);
  float h = p.y - hem;
  float up = smoothstep(-0.018, 0.012, h) * exp(-max(h, 0.0) / 0.19);
  float rays = 0.45 + 0.9 * pow(noise(vec2(x * 34.0 + 2.0 * fbm(vec2(x * 3.0, T * 0.12)), T * 0.35)), 2.0);
  float fold = 0.35 + 0.65 * pow(fbm(vec2(x * 2.6 - T * speed * 0.6, seed * 3.0)), 1.4) * 1.6;
  vec3 tint = mix(vec3(0.10, 1.00, 0.48), vec3(0.08, 0.62, 0.85), smoothstep(0.02, 0.18, h));
  tint = mix(tint, vec3(0.48, 0.25, 0.80), smoothstep(0.16, 0.40, h));
  return tint * up * rays * fold * power;
}
float ridge(float x, float base, float amp, float seed) {
  return base + amp * (fbm(vec2(x * 2.2 + seed, seed)) - 0.5) + amp * 0.35 * (fbm(vec2(x * 9.0, seed)) - 0.5);
}
void main() {
  A = res.x / res.y; px = 1.0 / res.y;
  vec2 p = gl_FragCoord.xy / res.y;
  vec3 col = mix(vec3(0.015, 0.085, 0.100), vec3(0.004, 0.012, 0.045), smoothstep(0.1, 0.85, p.y));
  col += stars(p, 40.0, 0.90, 0.9, 3.0) * 0.7 + stars(p, 11.0, 0.90, 1.5, 17.0);
  col += curtain(p, 0.62, 4.1, 0.050, 0.42);
  col += curtain(p, 0.46, 1.3, 0.085, 0.80);
  col += curtain(p, 0.33, 7.7, 0.065, 0.50);

  float far = ridge(p.x, 0.235, 0.22, 5.0);
  float near = ridge(p.x, 0.125, 0.17, 12.0);
  col = mix(col, vec3(0.012, 0.070, 0.080), smoothstep(px, -px, p.y - far));
  col += vec3(0.10, 0.60, 0.40) * exp(-abs(p.y - far) / (px * 1.5)) * 0.35;
  col = mix(col, vec3(0.004, 0.026, 0.030), smoothstep(px, -px, p.y - near));
  col += vec3(0.08, 0.40, 0.28) * exp(-abs(p.y - near) / (px * 1.2)) * 0.25;
  col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  const SUNSET = COMMON + `
float ridge(float x, float base, float amp, float seed, float drift) {
  x += T * drift;
  return base + amp * sin(x * 2.3 + seed) * 0.5 + amp * (fbm(vec2(x * 2.0 + seed, seed)) - 0.5);
}
void main() {
  A = res.x / res.y; px = 1.0 / res.y;
  vec2 p = gl_FragCoord.xy / res.y;
  float horizon = 0.30;
  vec3 col = mix(vec3(0.98, 0.50, 0.20), vec3(0.78, 0.22, 0.38), smoothstep(horizon, 0.50, p.y));
  col = mix(col, vec3(0.30, 0.09, 0.36), smoothstep(0.46, 0.70, p.y));
  col = mix(col, vec3(0.055, 0.040, 0.170), smoothstep(0.66, 0.98, p.y));
  col += stars(p, 26.0, 0.93, 1.0, 5.0) * smoothstep(0.66, 0.9, p.y) * 0.8;

  vec2 sun = vec2(A * 0.5, horizon + 0.055);
  float d = length(p - sun);
  col += vec3(1.0, 0.55, 0.20) * exp(-d / 0.20) * 0.45;
  col = mix(col, mix(vec3(1.0, 0.52, 0.20), vec3(1.0, 0.90, 0.55), smoothstep(-0.11, 0.11, p.y - sun.y)), smoothstep(px * 1.5, -px * 1.5, d - 0.125));

  // long streaks of cloud drifting, lit from below
  float c = fbm(vec2(p.x * 1.7 + T * 0.014, p.y * 11.0));
  float where = smoothstep(horizon, 0.45, p.y) * (1.0 - smoothstep(0.66, 0.85, p.y));
  float cloud = smoothstep(0.48, 0.74, c) * where;
  vec3 lit = mix(vec3(1.0, 0.62, 0.36), vec3(0.55, 0.20, 0.42), smoothstep(0.38, 0.72, p.y));
  col = mix(col, lit, cloud * 0.80);
  col += vec3(1.0, 0.68, 0.35) * smoothstep(0.46, 0.54, c) * (1.0 - smoothstep(0.54, 0.62, c)) * where * 0.20;

  // layers of hills, hazier the farther away
  vec3 hills[4];
  hills[0] = vec3(0.50, 0.17, 0.31); hills[1] = vec3(0.30, 0.09, 0.27);
  hills[2] = vec3(0.155, 0.050, 0.200); hills[3] = vec3(0.055, 0.022, 0.095);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    float top = ridge(p.x, horizon - 0.015 - f * 0.068, 0.085 + f * 0.012, 3.0 + f * 4.7, 0.002 + f * 0.0025);
    float in_ = smoothstep(px, -px, p.y - top);
    vec3 tone = mix(hills[i], hills[i] * 0.62, smoothstep(0.0, 0.14, top - p.y));
    col = mix(col, tone, in_);
    col += vec3(1.0, 0.52, 0.28) * exp(-abs(p.y - top) / (px * 1.3)) * (0.34 - f * 0.07);
  }
  col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  // one sheet of falling petals: returns shade in x, coverage in y
  const PETALS = `
vec2 petals(vec2 p, float cells, float speed, float size, float keep, float seed) {
  vec2 q = p * cells;
  q.y += T * speed * cells;
  q.x += sin(q.y * 0.55 + seed) * 0.35 - T * speed * cells * 0.35;
  vec2 id = floor(q);
  if (hash(id + seed) < keep) return vec2(0.0);
  vec2 l = fract(q) - 0.5 - (vec2(hash(id + seed + 1.0), hash(id + seed + 2.0)) - 0.5) * 0.35;
  float a = T * (hash(id + 3.0) - 0.5) * 2.4 + 6.28 * hash(id + 4.0);
  l = mat2(cos(a), -sin(a), sin(a), cos(a)) * l;
  float flip = 0.35 + 0.65 * abs(sin(T * (0.8 + hash(id + 5.0)) + 6.28 * hash(id + 6.0)));
  vec2 e = vec2(l.x / (size * 0.66 * flip), l.y / size);
  float d = length(e) - 1.0;
  float notch = length(vec2(l.x / (size * 0.22 * flip), (l.y - size) / (size * 0.34))) - 1.0;
  float soft = px * cells / size * 1.6;
  return vec2(0.65 + 0.35 * clamp(e.y * 0.6 + 0.5, 0.0, 1.0), smoothstep(soft, -soft, d) * smoothstep(-soft, soft, notch));
}
// a five petalled flower: distance-like value, negative inside
float flower(vec2 l, float r, float turn) {
  float a = atan(l.y, l.x) + turn;
  return length(l) - r * (0.72 + 0.28 * abs(cos(a * 2.5)));
}
`;

  const SAKURA = COMMON + PETALS + `
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
void main() {
  A = res.x / res.y; px = 1.0 / res.y;
  vec2 p = gl_FragCoord.xy / res.y;
  vec3 col = mix(vec3(0.62, 0.26, 0.38), vec3(0.28, 0.10, 0.30), smoothstep(0.05, 0.55, p.y));
  col = mix(col, vec3(0.085, 0.045, 0.165), smoothstep(0.50, 1.0, p.y));
  vec2 m = vec2(A * 0.74, 0.70);
  float md = length(p - m);
  col += vec3(1.0, 0.72, 0.70) * exp(-md / 0.12) * 0.32;
  col = mix(col, vec3(1.0, 0.91, 0.86), smoothstep(px * 1.5, -px * 1.5, md - 0.072));
  col += stars(p, 22.0, 0.93, 1.0, 2.0) * smoothstep(0.55, 0.9, p.y) * 0.6;

  // two boughs reaching in from the top corners
  for (int side = 0; side < 2; side++) {
    float sx = side == 0 ? p.x : A - p.x;
    vec2 b = vec2(sx, p.y);
    float sway = 0.006 * sin(T * 0.7 + float(side) * 2.0);
    float reach = min(A * 0.46, 0.62);
    vec2 k0 = vec2(-0.05, side == 0 ? 0.97 : 0.90);
    vec2 k1 = vec2(reach * 0.45, (side == 0 ? 0.875 : 0.955) + sway);
    vec2 k2 = vec2(reach, (side == 0 ? 0.90 : 0.85) + sway * 2.0);
    float wood = min(seg(b, k0, k1) - 0.011, seg(b, k1, k2) - 0.0045);
    wood = min(wood, seg(b, k1, k1 + vec2(reach * 0.22, -0.09)) - 0.0035);
    col = mix(col, vec3(0.095, 0.035, 0.065), smoothstep(px, -px, wood));
    float around = min(seg(b, k0, k1), min(seg(b, k1, k2), seg(b, k1, k1 + vec2(reach * 0.22, -0.09))));
    if (around < 0.085) {
      vec2 g = b * 30.0, id = floor(g);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 c = id + vec2(float(i), float(j));
        float r = hash(c + float(side) * 17.0);
        vec2 at = (c + vec2(hash(c + 1.0), hash(c + 2.0))) / 30.0;
        float near = min(seg(at, k0, k1), min(seg(at, k1, k2), seg(at, k1, k1 + vec2(reach * 0.22, -0.09))));
        if (near > 0.055 - 0.03 * r) continue;
        vec2 l = b - at - vec2(sway * r * 2.0, 0.0);
        float rad = 0.012 + 0.012 * r;
        float d = flower(l, rad, r * 6.28);
        vec3 pink = mix(vec3(0.95, 0.42, 0.60), vec3(1.0, 0.80, 0.85), r);
        pink = mix(vec3(0.80, 0.20, 0.42), pink, smoothstep(0.0, rad * 0.7, length(l)));
        col = mix(col, pink, smoothstep(px, -px, d));
      }
    }
  }
  vec2 far = petals(p, 17.0, 0.030, 0.17, 0.62, 3.0);
  col = mix(col, vec3(0.92, 0.55, 0.68) * far.x, far.y * 0.65);
  vec2 mid = petals(p, 9.0, 0.052, 0.17, 0.66, 11.0);
  col = mix(col, vec3(1.0, 0.68, 0.78) * mid.x, mid.y * 0.92);
  vec2 near = petals(p, 4.5, 0.090, 0.15, 0.72, 29.0);
  col = mix(col, vec3(1.0, 0.76, 0.83) * near.x, near.y * 0.85);
  col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  const SHADERS = { silk: SILK, space: SPACE, aurora: AURORA, sunset: SUNSET, sakura: SAKURA };
  const KEY = 'findmypic-srw-bg';
  const root = document.documentElement;
  const button = document.getElementById('bg-button');
  const menu = document.getElementById('bg-menu');
  // old browsers without popover would show the menu in the header: no button there at all
  const supported = 'popover' in HTMLElement.prototype;

  let stage; // canvas and WebGL, made on first use
  function open() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return null;
    canvas.className = 'bg-art';
    canvas.setAttribute('aria-hidden', 'true');
    document.querySelector('main').append(canvas);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    return { canvas, gl, programs: {} };
  }
  function program(name) {
    const { gl, programs } = stage;
    if (name in programs) return programs[name];
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, SHADERS[name]]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn('theme', name, gl.getShaderInfoLog(shader));
      gl.attachShader(p, shader);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    programs[name] = gl.getProgramParameter(p, gl.LINK_STATUS) ? { p, res: gl.getUniformLocation(p, 'res'), T: gl.getUniformLocation(p, 'T') } : null;
    return programs[name];
  }

  let shown = null; // the program being drawn
  let seconds = 0;
  function draw() {
    const { canvas, gl } = stage;
    // soft pictures need no retina pixels; fewer of them keeps the motion smooth
    const scale = Math.min(devicePixelRatio || 1, 1.25);
    const w = Math.round(canvas.clientWidth * scale);
    const h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return;
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.useProgram(shown.p);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(shown.res, w, h);
    gl.uniform1f(shown.T, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // html.fx is the site's own switch for motion; without it the picture stays still
  let last = 0;
  let slow = 0;
  let running = false;
  const tick = (now) => {
    const gap = now - last;
    if (shown && gap >= 32) {
      // 30 frames a second; a machine that keeps falling behind gets the still picture
      slow = last && gap < 400 && gap > 70 ? slow + 1 : Math.max(0, slow - 1);
      last = now;
      if (root.classList.contains('fx')) {
        seconds += Math.min(gap, 100) / 1000;
        draw();
      }
    }
    running = Boolean(shown) && slow < 20;
    if (running) requestAnimationFrame(tick);
  };

  // 'plain' is the usual background (bg.svg), which always stays underneath
  function set(name) {
    shown = null;
    if (name in SHADERS) {
      stage ??= open();
      if (stage) shown = program(name);
    }
    if (!shown) name = 'plain';
    root.classList.toggle('bg-on', Boolean(shown));
    for (const item of menu.querySelectorAll('[data-bg]')) item.setAttribute('aria-pressed', item.dataset.bg === name);
    if (!shown) return;
    slow = 0;
    draw();
    if (!running) {
      running = true;
      requestAnimationFrame(tick);
    }
  }

  if (!supported) {
    button.hidden = true;
    menu.hidden = true;
    return;
  }
  menu.onclick = (e) => {
    const name = e.target.closest('[data-bg]')?.dataset.bg;
    if (!name) return;
    localStorage.setItem(KEY, name);
    set(name);
    menu.hidePopover();
  };
  addEventListener('resize', () => shown && draw());
  // whoever switched the silk on with the first button keeps it
  set(localStorage.getItem(KEY) ?? (localStorage.getItem('findmypic-srw-silk') === 'on' ? 'silk' : 'plain'));
})();
