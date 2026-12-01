// Space-time in 3D: generations of a Life grid stacked as cubes, oldest at the bottom.
// Used by the gallery's Time window (small, 1-bit dithered) and by the projector page
// (large, in the wall's colours). WebGL2, instanced cubes, no libraries.
(function (root) {
  "use strict";

  const VERT = `#version 300 es
  in vec3 corner; in vec3 normal; in vec4 inst;
  uniform mat4 mvp; uniform float layers, layerH;
  out float shade; out float lineage;
  void main() {
    vec3 p = vec3(inst.x + corner.x * 0.92, (inst.y + corner.y * 0.92) * layerH, inst.z + corner.z * 0.92);
    vec3 L = normalize(vec3(0.5, 0.9, 0.3));
    float light = 0.35 + 0.65 * max(dot(normal, L), 0.0);
    float age = inst.y / max(1.0, layers - 1.0);       // 0 oldest, 1 newest
    shade = light * (0.45 + 0.55 * age);
    lineage = inst.w;
    gl_Position = mvp * vec4(p, 1.0);
  }`;
  // mode 0: 1-bit output with a 4x4 ordered dither (old black-and-white Mac screen)
  // mode 1: the wall's colours, lit
  const FRAG = `#version 300 es
  precision highp float;
  in float shade; in float lineage;
  uniform float dither; uniform int mode; uniform vec3 bg, fg, accent;
  out vec4 o;
  const float M[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  void main() {
    if (mode == 0) {
      ivec2 q = ivec2(mod(floor(gl_FragCoord.xy / dither), 4.0));
      float t = (M[q.x + q.y * 4] + 0.5) / 16.0;
      o = vec4(vec3(step(t, shade * (1.0 - 0.45 * lineage))), 1.0);
    } else {
      vec3 ink = mix(fg, accent, lineage);
      o = vec4(mix(bg, ink, 0.2 + 0.8 * shade), 1.0);
    }
  }`;
  const VERTL = `#version 300 es
  in vec3 p; uniform mat4 mvp; void main() { gl_Position = mvp * vec4(p, 1.0); }`;
  const FRAGL = `#version 300 es
  precision highp float; uniform vec3 color; out vec4 o; void main() { o = vec4(color, 1.0); }`;

  const mat = {
    mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    perspective(fov, aspect, near, far) { const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); },
    lookAt(e, t, u) {
      const sub = (a, b) => a.map((v, i) => v - b[i]), norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const z = norm(sub(e, t)), x = norm(cross(u, z)), y = cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    },
  };

  function compile(g, vs, fs) {
    const p = g.createProgram();
    for (const [type, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
      const s = g.createShader(type);
      g.shaderSource(s, src); g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
      g.attachShader(p, s);
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    return p;
  }

  // opts: { mode: "dither" | "color", interactive, dragScale(): number, onInput() }
  function createTime3D(canvas, opts = {}) {
    const cam = { yaw: 0.7, pitch: 0.55, dist: 1, auto: true, lastInput: 0 };
    // without WebGL2 (or if the shaders fail) the view is simply empty; callers keep working
    const stub = { ok: false, cam, setLayers() {}, draw() {}, autoTurn() { return false; }, count: () => 0 };
    const g = opts.disabled ? null : canvas.getContext("webgl2", { antialias: opts.mode === "color", preserveDrawingBuffer: true });
    if (!g) return stub;
    let prog, progLine;
    try { prog = compile(g, VERT, FRAG); progLine = compile(g, VERTL, FRAGL); }
    catch (err) { console.warn("3D view unavailable:", err.message); return stub; }
    const u = {}, uL = {};
    for (const n of ["mvp", "layers", "layerH", "dither", "mode", "bg", "fg", "accent"]) u[n] = g.getUniformLocation(prog, n);
    for (const n of ["mvp", "color"]) uL[n] = g.getUniformLocation(progLine, n);

    const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
                   [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    const verts = [];
    for (const [n, a1, a2] of faces) {
      const corner = (a, b) => n.map((x, i) => x * 0.5 + a1[i] * a * 0.5 + a2[i] * b * 0.5);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) verts.push(...corner(a, b), ...n);
    }
    const vao = g.createVertexArray();
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(verts), g.STATIC_DRAW);
    const lc = g.getAttribLocation(prog, "corner"), ln = g.getAttribLocation(prog, "normal"), li = g.getAttribLocation(prog, "inst");
    g.enableVertexAttribArray(lc); g.vertexAttribPointer(lc, 3, g.FLOAT, false, 24, 0);
    g.enableVertexAttribArray(ln); g.vertexAttribPointer(ln, 3, g.FLOAT, false, 24, 12);
    const instBuf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, instBuf);
    let capacity = 0;
    g.enableVertexAttribArray(li); g.vertexAttribPointer(li, 4, g.FLOAT, false, 0, 0);
    g.vertexAttribDivisor(li, 1);
    g.bindVertexArray(null);
    const lineBuf = g.createBuffer();

    let inst = new Float32Array(0), count = 0, nLayers = 1, w = 1, d = 1;
    // layers: [{ cells: Uint8Array(w*d), lin: Uint8Array(w*d) }] oldest first
    function setLayers(layers, width, depth) {
      w = width; d = depth; nLayers = Math.max(1, layers.length);
      let n = 0;
      for (const L of layers) for (let i = 0; i < w * d; i++) if (L.cells[i]) n++;
      if (inst.length < n * 4) inst = new Float32Array(Math.ceil(n * 1.25) * 4 + 64);
      let o = 0;
      layers.forEach((L, t) => {
        for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
          const i = z * w + x;
          if (!L.cells[i]) continue;
          inst[o++] = x - w / 2 + 0.5; inst[o++] = t; inst[o++] = z - d / 2 + 0.5; inst[o++] = L.lin ? L.lin[i] / 255 : 0;
        }
      });
      count = n;
      g.bindBuffer(g.ARRAY_BUFFER, instBuf);
      if (inst.byteLength > capacity) { capacity = inst.byteLength; g.bufferData(g.ARRAY_BUFFER, capacity, g.DYNAMIC_DRAW); }
      g.bufferSubData(g.ARRAY_BUFFER, 0, inst, 0, count * 4);
    }

    // colors: { bg, fg, accent } in 0..255 (colour mode); pixelRatio for the dither size
    function draw(pixelRatio = 1, colors = null) {
      const cw = Math.round(canvas.clientWidth * pixelRatio), ch = Math.round(canvas.clientHeight * pixelRatio);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const colorMode = opts.mode === "color" && colors;
      const c01 = (rgb) => rgb.map((v) => v / 255);
      g.viewport(0, 0, canvas.width, canvas.height);
      if (colorMode) { const b = c01(colors.bg); g.clearColor(b[0], b[1], b[2], 1); } else g.clearColor(1, 1, 1, 1);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.enable(g.DEPTH_TEST);
      const span = Math.max(w, d);
      const layerH = Math.max(0.4, Math.min(1, (span * 0.9) / nLayers));
      const top = nLayers * layerH;
      const r = span * 1.2 * cam.dist;
      const target = [0, top * 0.45, 0];
      const eye = [r * Math.cos(cam.pitch) * Math.sin(cam.yaw), target[1] + r * Math.sin(cam.pitch), r * Math.cos(cam.pitch) * Math.cos(cam.yaw)];
      const mvp = mat.mul(mat.perspective(0.75, canvas.width / canvas.height, 1, span * 20), mat.lookAt(eye, target, [0, 1, 0]));
      g.useProgram(prog);
      g.uniformMatrix4fv(u.mvp, false, mvp);
      g.uniform1f(u.layers, nLayers);
      g.uniform1f(u.layerH, layerH);
      g.uniform1f(u.dither, Math.max(1, Math.round(pixelRatio)));
      g.uniform1i(u.mode, colorMode ? 1 : 0);
      if (colorMode) { g.uniform3fv(u.bg, c01(colors.bg)); g.uniform3fv(u.fg, c01(colors.fg)); g.uniform3fv(u.accent, c01(colors.accent)); }
      g.bindVertexArray(vao);
      if (count) g.drawArraysInstanced(g.TRIANGLES, 0, 36, count);
      g.bindVertexArray(null);
      // floor outline and the time axis
      const hw = w / 2, hd = d / 2, y0 = -layerH * 0.5;
      const lines = new Float32Array([-hw, y0, -hd, hw, y0, -hd, hw, y0, -hd, hw, y0, hd, hw, y0, hd, -hw, y0, hd, -hw, y0, hd, -hw, y0, -hd, -hw, y0, -hd, -hw, top, -hd]);
      g.useProgram(progLine);
      g.uniformMatrix4fv(uL.mvp, false, mvp);
      g.uniform3fv(uL.color, colorMode ? c01(colors.fg).map((v, i) => v * 0.5 + c01(colors.bg)[i] * 0.5) : [0, 0, 0]);
      g.bindBuffer(g.ARRAY_BUFFER, lineBuf);
      g.bufferData(g.ARRAY_BUFFER, lines, g.DYNAMIC_DRAW);
      const lp = g.getAttribLocation(progLine, "p");
      g.enableVertexAttribArray(lp);
      g.vertexAttribPointer(lp, 3, g.FLOAT, false, 0, 0);
      g.drawArrays(g.LINES, 0, lines.length / 3);
      g.disableVertexAttribArray(lp);
    }

    if (opts.interactive) {
      const touches = new Map();
      let pinch = null;
      const capture = (e) => { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer gone */ } };
      const scale = () => (opts.dragScale ? opts.dragScale() : 1);
      canvas.addEventListener("pointerdown", (e) => { capture(e); touches.set(e.pointerId, [e.clientX, e.clientY]); cam.auto = false; opts.onInput && opts.onInput(); });
      canvas.addEventListener("pointermove", (e) => {
        const last = touches.get(e.pointerId);
        if (!last) return;
        touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (touches.size >= 2) {
          const [a, b] = [...touches.values()];
          const dd = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) cam.dist = Math.min(2.5, Math.max(0.35, cam.dist * pinch / dd));
          pinch = dd;
        } else {
          cam.yaw -= (e.clientX - last[0]) * 0.01 / scale();
          cam.pitch = Math.min(1.45, Math.max(-0.2, cam.pitch + (e.clientY - last[1]) * 0.01 / scale()));
        }
        cam.lastInput = performance.now();
        opts.onInput && opts.onInput();
      });
      const up = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; cam.lastInput = performance.now(); };
      canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
      canvas.addEventListener("wheel", (e) => { e.preventDefault(); cam.dist = Math.min(2.5, Math.max(0.35, cam.dist * (1 + e.deltaY * 0.001))); opts.onInput && opts.onInput(); }, { passive: false });
    }
    // after 8 s without input, turn slowly on its own
    function autoTurn(now, speed = 0.003) {
      if (cam.auto || now - cam.lastInput > 8000) { cam.auto = true; cam.yaw += speed; return true; }
      return false;
    }

    return { ok: true, cam, setLayers, draw, autoTurn, count: () => count };
  }

  root.Time3D = { create: createTime3D };
})(typeof globalThis !== "undefined" ? globalThis : this);
