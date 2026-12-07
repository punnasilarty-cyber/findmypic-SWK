// An optional theme: green silk lit pixel by pixel and flowing slowly. Off until the header button is pressed;
// the usual background (bg.svg) stays underneath.
(() => {
  const FRAG = `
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

  function build() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return console.warn('silk', gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return console.warn('silk', gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const res = gl.getUniformLocation(program, 'res');
  const time = gl.getUniformLocation(program, 'T');

  let seconds = 0;
  const draw = () => {
    gl.uniform1f(time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const fit = () => {
    // soft cloth needs no retina pixels; fewer of them keeps the motion smooth
    const scale = Math.min(devicePixelRatio || 1, 1.25);
    const w = Math.round(canvas.clientWidth * scale);
    const h = Math.round(canvas.clientHeight * scale);
    if (!w || !h || (w === canvas.width && h === canvas.height)) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(res, w, h);
    draw();
  };
  canvas.className = 'silk';
  canvas.setAttribute('aria-hidden', 'true');
  document.querySelector('main').append(canvas);
  fit();
  addEventListener('resize', fit);

  // html.fx is the site's own switch for motion; without it the cloth stays still
  let last = 0;
  let slow = 0;
  let running = false;
  const tick = (now) => {
    const gap = now - last;
    if (gap >= 32) {
      // 30 frames a second; a machine that keeps falling behind gets the still picture
      slow = last && gap < 400 && gap > 70 ? slow + 1 : Math.max(0, slow - 1);
      last = now;
      if (document.documentElement.classList.contains('fx')) {
        seconds += Math.min(gap, 100) / 1000;
        fit();
        draw();
      }
    }
    running = slow < 20 && document.documentElement.classList.contains('silk-on');
    if (running) requestAnimationFrame(tick);
  };
  return () => {
    fit();
    if (!running) {
      running = true;
      requestAnimationFrame(tick);
    }
  };
  }

  const KEY = 'findmypic-srw-silk';
  const button = document.getElementById('silk-toggle');
  let start; // made on first use; stays undefined where WebGL is missing
  const set = (on) => {
    if (on) start ??= build();
    if (on && !start) {
      button.hidden = true;
      return;
    }
    document.documentElement.classList.toggle('silk-on', on);
    button.setAttribute('aria-pressed', on);
    if (on) start();
  };
  button.onclick = () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    localStorage.setItem(KEY, on ? 'on' : 'off');
    set(on);
  };
  set(localStorage.getItem(KEY) === 'on');
})();
