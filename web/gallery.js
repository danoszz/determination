// what determines us? — fullscreen gallery installation for a large touchscreen.
// One continuous world (edges wrap) running a shared Life-like rule. Every touch is a birth;
// the toucher's colour ("lineage") passes to the cells their cells give birth to, fading.
// Nothing is fingerprinted or stored, and nothing is sent anywhere.
//
// URL options (all optional):
//   ?cell=12     cell size in CSS px            ?ui=2        window scale (default: from screen width)
//   ?ms=110      milliseconds per generation    ?idle=45     seconds without touch before strangers arrive
//   ?reset=180   seconds without touch before settings and windows reset
//   ?rule=B3/S23 starting rule                  ?palette=night   ?melt=0.45   ?cursor=1 (show the mouse cursor)
//   ?share=https://example.org/what-determines-us/   public address of this web folder, used for the
//                take-home QR code (defaults to wherever this page is served from)
//   ?colors=0b0221-ff2bd6-00f0ff   ground, life and touch colours (overrides ?palette)
//   ?rest=90     seconds without touch before the windows fade away (they return on the next touch)
//   ?hours=10-18 opening hours; outside them the screen sleeps (black) until someone touches it
//   ?reload=6    hours between automatic reloads, done only while nobody is touching the wall
//   ?sound=1     start with sound on                ?print=receipt|a6   show 'Print a card' (kiosk printer)
//   ?mount=75&screenh=120   screen bottom height above the floor and screen height, in cm: keeps the
//                Controls and the QR code within wheelchair reach (122 cm, change with ?reach=)
(function () {
  "use strict";
  const G = window.GameOfLife, R = window.GameOfLifeRender;
  // keep following a finger that leaves the element; harmless if the browser refuses
  const capture = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } };
  const $ = (id) => document.getElementById(id);
  const P = new URLSearchParams(location.search);
  const num = (k, d, lo, hi) => { const v = Number(P.get(k)); return P.has(k) && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const startPalette = R.PALETTES[P.get("palette")] ? P.get("palette") : "night";
  const copyColors = (p) => ({ bg: p.bg.slice(), fg: p.fg.slice(), accent: p.accent.slice() });
  const DEFAULTS = {
    rule: G.parseRule(P.get("rule") || "") || G.CONWAY,
    colors: copyColors(R.decodeColors(P.get("colors")) || R.PALETTES[startPalette]),
    melt: num("melt", 0.45, 0, 1),
    brush: 2, mirror: false,   // visitors draw exactly what they touch; mirroring is opt-in
  };
  const hours = (P.get("hours") || "").match(/^(\d{1,2})(?::(\d\d))?-(\d{1,2})(?::(\d\d))?$/);
  const CFG = { cell: num("cell", 12, 4, 60), genMs: num("ms", 110, 30, 2000), idle: num("idle", 45, 5, 3600) * 1000,
                reset: num("reset", 180, 10, 86400) * 1000, rest: num("rest", 90, 10, 86400) * 1000,
                reload: num("reload", 6, 0, 168) * 3600 * 1000, showCursor: P.get("cursor") === "1",
                open: hours ? (+hours[1]) * 60 + (+hours[2] || 0) : null, close: hours ? (+hours[3]) * 60 + (+hours[4] || 0) : null,
                sound: P.get("sound") === "1", noGL: P.get("nogl") === "1", print: ["receipt", "a6"].includes(P.get("print")) ? P.get("print") : null,
                mount: num("mount", NaN, 0, 300), screenH: num("screenh", NaN, 10, 1000), reach: num("reach", 122, 50, 250) };
  // the part of the screen (in px from the bottom) that a seated visitor can reach, or null if unknown
  const reachPx = () => Number.isFinite(CFG.mount) && Number.isFinite(CFG.screenH)
    ? Math.max(120, innerHeight * Math.min(1, (CFG.reach - CFG.mount) / CFG.screenH)) : null;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // window scale: from the screen width unless set; shrunk further if windows would overlap (see layoutWindows)
  const uiWanted = P.has("ui") ? num("ui", 1, 0.5, 4) : Math.max(0.85, Math.min(1.6, innerWidth / 2000));
  let ui = uiWanted;
  const setUi = (v) => { ui = v; document.documentElement.style.setProperty("--ui", v); };
  setUi(ui);

  // the colour grid: 30 colours drawn from the palettes (neon, science, early computer art, print)
  const COLOR_GRID = [
    "000000", "04060a", "1b0a33", "440154", "0c0026", "123a73", "1f3fa8", "2a55a6", "1c3a63", "23402b",
    "ffffff", "f4efe4", "efe9c8", "8a8a8a", "a8c8ec", "9fb6e0", "00f0ff", "21918c", "39ff6a", "c6ff00",
    "fde725", "ffb000", "c9b52a", "f98e09", "d4482a", "e30613", "ff1f3d", "ff2e88", "ff2bd6", "9d4dff",
  ];

  const RULES = [["Conway's Life", "B3/S23"], ["HighLife", "B36/S23"], ["Day & Night", "B3678/S34678"],
                 ["Maze", "B3/S12345"], ["Anneal", "B4678/S35678"], ["Life without Death", "B3/S012345678"]];

  // ---------------- state ----------------
  const state = { rule: DEFAULTS.rule, colors: copyColors(DEFAULTS.colors), melt: DEFAULTS.melt, brush: DEFAULTS.brush,
                  mirror: DEFAULTS.mirror, playing: !reduceMotion };
  // optional sound (Web Audio); browsers only start it after a touch
  const sound = window.GalleryAudio ? window.GalleryAudio.create() : { resume() {}, setEnabled() {}, enabled: () => false, setResting() {}, generation() {}, touch() {} };
  let W = 0, H = 0;
  let cur, prev, lin, prevLin, trail, prevTrail;
  let population = 0, generation = 0;
  let dirty = true;
  const HISTORY = 64;                 // generations kept for the Time window
  let history = [];                   // [{ cells, lin }] oldest first
  let exposure = null;                // decaying count of life per cell
  const popHistory = [];
  let focus = null;                   // [x, y] of the latest touch, centre of the 3D view

  function allocate() {
    const w = Math.max(16, Math.ceil(innerWidth / CFG.cell)), h = Math.max(16, Math.ceil(innerHeight / CFG.cell));
    const old = cur ? { W, H, cur, lin } : null;
    W = w; H = h;
    cur = new Uint8Array(W * H); prev = new Uint8Array(W * H);
    lin = new Uint8Array(W * H); prevLin = new Uint8Array(W * H);
    trail = new Uint8Array(W * H); prevTrail = new Uint8Array(W * H);
    exposure = new Float32Array(W * H);
    history = [];
    if (old) {  // keep what fits after a resize
      for (let y = 0; y < Math.min(H, old.H); y++) for (let x = 0; x < Math.min(W, old.W); x++) {
        cur[y * W + x] = prev[y * W + x] = old.cur[y * old.W + x];
        lin[y * W + x] = prevLin[y * W + x] = old.lin[y * old.W + x];
      }
    }
    focus = [W >> 1, H >> 1];
    dirty = true;
  }

  // One generation on a torus. Births inherit 92% of the strongest lineage among their parents;
  // living cells keep theirs, fading by 1 a generation. Trails mark where cells just died.
  const birthSamples = [];
  let birthsThisStep = 0;
  function step() {
    const birth = state.rule.birth, survive = state.rule.survive;
    const n2 = new Uint8Array(W * H), l2 = new Uint8Array(W * H), t2 = new Uint8Array(W * H);
    let pop = 0, n = 0, best = 0, born = 0;
    birthSamples.length = 0;
    const look = (j) => { if (cur[j]) { n++; if (lin[j] > best) best = lin[j]; } };
    for (let y = 0; y < H; y++) {
      const up = ((y - 1 + H) % H) * W, mid = y * W, down = ((y + 1) % H) * W;
      for (let x = 0; x < W; x++) {
        const l = x === 0 ? W - 1 : x - 1, r = x === W - 1 ? 0 : x + 1;
        n = 0; best = 0;
        look(up + l); look(up + x); look(up + r); look(mid + l);
        look(mid + r); look(down + l); look(down + x); look(down + r);
        const i = mid + x, alive = cur[i];
        if (alive ? survive[n] : birth[n]) {
          n2[i] = 1; pop++;
          l2[i] = alive ? (lin[i] > 0 ? lin[i] - 1 : 0) : (best * 0.92) | 0;
          if (!alive) {   // keep a few random births (reservoir sampling) for the sound
            born++;
            if (birthSamples.length < 3) birthSamples.push([x / W, y / H]);
            else if (Math.random() * born < 3) birthSamples[(Math.random() * 3) | 0] = [x / W, y / H];
          }
        } else {
          t2[i] = alive ? 255 : (trail[i] > 28 ? trail[i] - 28 : 0);
        }
      }
    }
    prev = cur; prevLin = lin; prevTrail = trail;
    cur = n2; lin = l2; trail = t2;
    population = pop; generation++;
    birthsThisStep = born;
    afterGeneration();
  }

  function afterGeneration() {
    history.push({ cells: cur, lin });
    if (history.length > HISTORY) history.shift();
    for (let i = 0; i < W * H; i++) exposure[i] = exposure[i] * 0.985 + cur[i];
    popHistory.push(population);
    addToDay();
    broadcast();
    sound.generation(birthSamples, birthsThisStep, population / (W * H));
    if (popHistory.length > 400) popHistory.shift();
    timeDirty = true;
  }

  // ---------------- drawing into the world ----------------
  function setAlive(x, y, value, lineage) {
    x = ((x % W) + W) % W; y = ((y % H) + H) % H;
    const i = y * W + x;
    cur[i] = prev[i] = value;
    lin[i] = prevLin[i] = value ? lineage : 0;
    trail[i] = prevTrail[i] = 0;
  }
  function dab(x, y) {
    sound.touch(x / W, y / H);
    const r = state.brush, rr = (r + 0.35) * (r + 0.35);
    const spots = state.mirror ? [[x, y], [W - 1 - x, y], [x, H - 1 - y], [W - 1 - x, H - 1 - y]] : [[x, y]];
    for (const [sx, sy] of spots)
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
        if (dx * dx + dy * dy <= rr && (r < 2 || Math.random() < 0.82)) setAlive(sx + dx, sy + dy, 1, 255);
    dirty = true;
  }
  function line([x0, y0], [x1, y1]) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (;;) {
      dab(x, y);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  // a stranger: the canonical starting patch of a random name, dropped somewhere on the wall
  function addStranger(cx, cy) {
    const grid = G.startFromId("stranger-" + Math.random().toString(36).slice(2));
    const n = G.SIZE, o = (n >> 1) - 6;
    cx = cx ?? Math.floor(Math.random() * W); cy = cy ?? Math.floor(Math.random() * H);
    for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++)
      if (grid[(o + r) * n + o + c]) setAlive(cx - 6 + c, cy - 6 + r, 1, 0);
    focus = [((cx % W) + W) % W, ((cy % H) + H) % H];
    dirty = true;
  }

  const world = $("world");
  const pointers = new Map();
  const toCell = (e) => [Math.floor(e.clientX / innerWidth * W), Math.floor(e.clientY / innerHeight * H)];
  world.addEventListener("pointerdown", (e) => {
    capture(world, e);
    const c = toCell(e);
    pointers.set(e.pointerId, c);
    dab(...c);
    focus = c;
    interacted();
  });
  world.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") showCursorBriefly();
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    let prevCell = last;
    for (const ev of evs.length ? evs : [e]) { const c = toCell(ev); line(prevCell, c); prevCell = c; }
    pointers.set(e.pointerId, prevCell);
    focus = prevCell;
    interacted();
  });
  const lift = (e) => pointers.delete(e.pointerId);
  world.addEventListener("pointerup", lift);
  world.addEventListener("pointercancel", lift);
  for (const ev of ["contextmenu", "gesturestart", "dblclick"]) document.addEventListener(ev, (e) => e.preventDefault());

  // ---------------- main renderer: WebGL2 metaballs, Canvas 2D fallback ----------------
  const VERT = `#version 300 es
  in vec2 pos; out vec2 uv;
  void main() { uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`;
  // Same idea as render.js: normalised Gaussian glow per live cell, cut at 0.5, plus a dot per
  // live cell so lone cells never vanish; blended from the previous generation to the current one.
  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D A, B;
  uniform vec2 grid;
  uniform float blend, sigma, invZ2, melt;
  uniform vec3 bg, fg, accent;
  in vec2 uv; out vec4 o;
  ivec2 wrapc(ivec2 c) { ivec2 g = ivec2(grid); return (c + g * 2) % g; }
  void main() {
    vec2 p = vec2(uv.x, 1.0 - uv.y) * grid;
    ivec2 base = ivec2(floor(p));
    vec4 a0 = texelFetch(A, wrapc(base), 0), b0 = texelFetch(B, wrapc(base), 0);
    float alpha, lineage;
    float trail = mix(a0.b, b0.b, blend);
    if (melt <= 0.0) {
      vec4 s = blend < 0.5 ? a0 : b0;
      alpha = s.r; lineage = s.g;
    } else {
      float fa = 0.0, fb = 0.0, la = 0.0, lw = 0.0;
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
        ivec2 c = base + ivec2(i, j);
        vec2 d = p - (vec2(c) + 0.5);
        float w = exp(-dot(d, d) / (2.0 * sigma * sigma));
        vec4 ca = texelFetch(A, wrapc(c), 0), cb = texelFetch(B, wrapc(c), 0);
        fa += ca.r * w; fb += cb.r * w;
        float wl = mix(ca.r, cb.r, blend) * w;
        la += mix(ca.g, cb.g, blend) * wl; lw += wl;
      }
      float f = mix(fa, fb, blend) * invZ2;
      float ra = step(0.5, a0.r), rb = step(0.5, b0.r);
      float rho = 0.32 * (ra * rb + ra * (1.0 - rb) * (1.0 - blend) + (1.0 - ra) * rb * blend);
      if (rho > 0.0) f = max(f, 0.5 + (rho - length(p - (vec2(base) + 0.5))) * 0.96);
      float aa = max(fwidth(f) * 0.75, 1e-4);
      alpha = smoothstep(0.5 - aa, 0.5 + aa, f);
      lineage = lw > 0.0 ? la / lw : 0.0;
    }
    vec3 back = mix(bg, fg, 0.16 * trail);
    vec3 ink = mix(fg, accent, lineage);
    o = vec4(mix(back, ink, alpha), 1.0);
  }`;

  let gl = null, prog, texA, texB, uni = {};
  const fallback = { canvas: document.createElement("canvas") };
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
  function initGL() {
    try {
      gl = CFG.noGL ? null : world.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error("no webgl2");
      prog = compile(gl, VERT, FRAG);
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const n of ["A", "B", "grid", "blend", "sigma", "invZ2", "melt", "bg", "fg", "accent"]) uni[n] = gl.getUniformLocation(prog, n);
      const mk = () => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
                              [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
      };
      texA = mk(); texB = mk();
      gl.uniform1i(uni.A, 0); gl.uniform1i(uni.B, 1);
    } catch (err) {
      console.warn("WebGL2 unavailable, using Canvas 2D:", err.message);
      // a canvas that already has a WebGL context can't give a 2D one: draw on a fresh canvas on top
      if (gl) {
        canvas2d = document.createElement("canvas");
        canvas2d.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:0";
        world.after(canvas2d);
      }
      gl = null;
    }
  }
  let canvas2d = null;
  let packBuf = null;
  function upload(tex, cells, lineage, tr) {
    if (!packBuf || packBuf.length !== W * H * 4) packBuf = new Uint8Array(W * H * 4);
    for (let i = 0, p = 0; i < W * H; i++, p += 4) { packBuf[p] = cells[i] * 255; packBuf[p + 1] = lineage[i]; packBuf[p + 2] = tr[i]; packBuf[p + 3] = 255; }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, packBuf);
  }
  let uploadedGeneration = -1;
  function render(blend) {
    const pal = state.colors;
    const dpr = Math.min(devicePixelRatio || 1, 2) * quality;   // lowered if frames run slow
    const cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
    if (world.width !== cw || world.height !== ch) { world.width = cw; world.height = ch; }
    if (!gl) return render2D(pal);
    if (dirty || uploadedGeneration !== generation) {
      upload(texA, prev, prevLin, prevTrail);
      upload(texB, cur, lin, trail);
      uploadedGeneration = generation; dirty = false;
    }
    gl.viewport(0, 0, cw, ch);
    gl.useProgram(prog);
    const sigma = 0.3 + 0.6 * state.melt;
    let z = 0;
    for (let k = -2; k <= 2; k++) z += Math.exp(-k * k / (2 * sigma * sigma));
    gl.uniform2f(uni.grid, W, H);
    gl.uniform1f(uni.blend, Math.max(0, Math.min(1, blend)));
    gl.uniform1f(uni.sigma, sigma);
    gl.uniform1f(uni.invZ2, 1 / (z * z));
    gl.uniform1f(uni.melt, state.melt);
    gl.uniform3fv(uni.bg, pal.bg.map((v) => v / 255));
    gl.uniform3fv(uni.fg, pal.fg.map((v) => v / 255));
    gl.uniform3fv(uni.accent, pal.accent.map((v) => v / 255));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function render2D(pal) {
    const c = fallback.canvas;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; fallback.img = c.getContext("2d").createImageData(W, H); }
    const d = fallback.img.data;
    for (let i = 0, p = 0; i < W * H; i++, p += 4) {
      const k = lin[i] / 255, t = 0.16 * trail[i] / 255;
      for (let ch = 0; ch < 3; ch++) {
        const back = pal.bg[ch] + (pal.fg[ch] - pal.bg[ch]) * t;
        const ink = pal.fg[ch] + (pal.accent[ch] - pal.fg[ch]) * k;
        d[p + ch] = cur[i] ? ink : back;
      }
      d[p + 3] = 255;
    }
    c.getContext("2d").putImageData(fallback.img, 0, 0);
    const target = canvas2d || world;
    if (target.width !== world.width || target.height !== world.height) { target.width = world.width; target.height = world.height; }
    const ctx = target.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = state.melt > 0;
    ctx.drawImage(c, 0, 0, target.width, target.height);
  }

  // ---------------- windows: drag, roll up, close to a desktop icon ----------------
  const wins = [...document.querySelectorAll(".win")];
  let zTop = 10;
  const front = (win) => { win.style.zIndex = String(++zTop); };
  function placeDefault(win) {
    win.hidden = false; win.classList.remove("collapsed");
    win.querySelector(".shade").setAttribute("aria-expanded", "true");
    const m = 24, w = win.offsetWidth * ui, h = win.offsetHeight * ui;
    const pos = win.dataset.pos;
    let left = pos.includes("r") ? innerWidth - w - m : m;
    let top = pos.includes("b") ? innerHeight - h - m : m;
    if (pos === "c") { left = (innerWidth - w) / 2; top = reachPx() ? innerHeight - h - m : (innerHeight - h) / 2; }
    win.style.left = `${Math.max(0, left)}px`; win.style.top = `${Math.max(0, top)}px`;
    if (win.dataset.transient) win.hidden = true;   // only opened on request
  }
  function clampWin(win) {
    const r = win.getBoundingClientRect();
    const left = Math.min(Math.max(parseFloat(win.style.left) || 0, 60 - r.width), innerWidth - 60);
    const top = Math.min(Math.max(parseFloat(win.style.top) || 0, 0), innerHeight - 24 * ui);
    win.style.left = `${left}px`; win.style.top = `${top}px`;
  }
  function setCollapsed(win, collapsed) {
    win.classList.toggle("collapsed", collapsed);
    win.querySelector(".shade").setAttribute("aria-expanded", String(!collapsed));
    if (!collapsed && win.id === "win-time") timeDirty = true;
  }
  // On a phone the windows can't sit side by side: they become title bars stacked at the bottom,
  // and opening one rolls up the others.
  const isCompact = () => innerWidth < 600 && !P.has("ui");
  function stackCompact(open) {
    let bottom = innerHeight - 12;
    for (const win of wins) {
      if (win.hidden || win.dataset.transient) continue;
      setCollapsed(win, win !== open);
      bottom -= win.offsetHeight * ui;
      win.style.left = `${Math.max(0, (innerWidth - win.offsetWidth * ui) / 2)}px`;
      win.style.top = `${Math.max(0, bottom)}px`;
      bottom -= 10;
    }
  }
  function toggleWin(win) {
    const open = win.classList.contains("collapsed");
    if (isCompact() && !win.dataset.transient) stackCompact(open ? win : null);
    else setCollapsed(win, !open);
  }
  function closeWin(win) {
    win.hidden = true;
    if (win.dataset.transient) return;   // no desktop icon for the take-home window
    const icon = document.createElement("button");
    icon.type = "button"; icon.className = "icon"; icon.dataset.for = win.id;
    icon.innerHTML = "<i></i><span></span>";
    icon.querySelector("span").textContent = win.dataset.title;
    icon.setAttribute("aria-label", `open ${win.dataset.title}`);
    icon.addEventListener("click", () => { win.hidden = false; front(win); clampWin(win); icon.remove(); if (isCompact()) stackCompact(win); timeDirty = true; interacted(); });
    $("desktop").append(icon);
  }
  for (const win of wins) {
    const bar = win.querySelector(".titlebar");
    let drag = null, lastTap = 0;
    win.addEventListener("pointerdown", () => { front(win); interacted(); });
    bar.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".box")) return;
      const now = performance.now();
      if (now - lastTap < 350) { toggleWin(win); lastTap = 0; return; }
      lastTap = now;
      if (drag) return;   // a second finger on the same title bar is ignored
      capture(bar, e);
      drag = { id: e.pointerId, x: e.clientX - (parseFloat(win.style.left) || 0), y: e.clientY - (parseFloat(win.style.top) || 0) };
      win.classList.add("dragging");
    });
    bar.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      win.style.left = `${e.clientX - drag.x}px`; win.style.top = `${e.clientY - drag.y}px`;
      clampWin(win);
      interacted();
    });
    const end = (e) => { if (drag && e.pointerId !== drag.id) return; drag = null; win.classList.remove("dragging"); };
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
    win.querySelector(".shade").addEventListener("click", () => toggleWin(win));
    win.querySelector(".close").addEventListener("click", () => closeWin(win));
  }
  // Default layout without overlaps: place every window in its corner; if any two visible windows
  // overlap, shrink them all a step (down to 0.65) and try again; as a last resort roll up Time.
  const overlaps = (a, b) => {
    const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(), m = 8;
    return r.left < s.right + m && s.left < r.right + m && r.top < s.bottom + m && s.top < r.bottom + m;
  };
  function layoutWindows() {
    $("desktop").textContent = "";
    document.body.classList.toggle("compact", isCompact());
    if (isCompact()) {
      setUi(1);
      for (const win of wins) placeDefault(win);
      stackCompact(null);
      return;
    }
    for (let scale = uiWanted; ; scale = Math.round((scale - 0.05) * 100) / 100) {
      setUi(Math.max(0.65, scale));
      for (const win of wins) placeDefault(win);
      const shown = wins.filter((w) => !w.hidden);
      const clash = shown.some((a, i) => shown.slice(i + 1).some((b) => overlaps(a, b)));
      const reach = reachPx();
      const tooHigh = reach && $("win-controls").getBoundingClientRect().top < innerHeight - reach;
      if (!clash && !tooHigh) return;
      if (ui <= 0.65) break;
    }
    setCollapsed($("win-time"), true);
    placeDefault($("win-time"));
    setCollapsed($("win-time"), true);
  }
  const resetWindows = layoutWindows;

  // ---------------- controls ----------------
  const rulesBox = $("rules");
  for (const [name, text] of RULES) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "radio"; b.setAttribute("role", "radio"); b.dataset.rule = text; b.textContent = name;
    b.addEventListener("click", () => { state.rule = G.parseRule(text); syncControls(); });
    rulesBox.append(b);
  }
  // ---- three colours: ground, life, touch ----
  const hexOf = (rgb) => rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
  const rgbOf = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ROLE_NAMES = { bg: "Ground", fg: "Life", accent: "Touch" };
  let pickingRole = null;
  const picker = $("picker");
  for (const hex of COLOR_GRID) {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "option"); b.dataset.hex = hex;
    b.style.background = `#${hex}`;
    b.setAttribute("aria-label", `#${hex}`);
    b.addEventListener("click", () => {
      if (!pickingRole) return;
      const chosen = rgbOf(hex);
      // keep three distinct colours: picking another role's colour swaps the two
      const clash = Object.keys(ROLE_NAMES).find((r) => r !== pickingRole && hexOf(state.colors[r]) === hex);
      if (clash) state.colors[clash] = state.colors[pickingRole];
      state.colors[pickingRole] = chosen;
      closePicker();
      syncControls();
    });
    picker.append(b);
  }
  function closePicker() { pickingRole = null; picker.hidden = true; syncControls(); }
  document.querySelectorAll(".well").forEach((w) => w.addEventListener("click", () => {
    if (pickingRole === w.dataset.role) { closePicker(); return; }
    pickingRole = w.dataset.role;
    picker.hidden = false;
    syncControls();
    // the open grid makes Controls taller: keep the whole window on screen
    const win = $("win-controls"), r = win.getBoundingClientRect();
    if (r.bottom > innerHeight - 8) win.style.top = `${Math.max(0, (parseFloat(win.style.top) || 0) - (r.bottom - innerHeight + 16))}px`;
  }));
  // named sets fill all three at once
  const sets = $("sets");
  sets.add(new Option("your own colours", ""));
  const setGroups = new Map();
  for (const [key, p] of Object.entries(R.PALETTES)) {
    if (!setGroups.has(p.group)) { const og = document.createElement("optgroup"); og.label = p.group; setGroups.set(p.group, og); sets.append(og); }
    setGroups.get(p.group).append(new Option(p.name, key));
  }
  sets.addEventListener("change", () => {
    if (sets.value) state.colors = copyColors(R.PALETTES[sets.value]);
    closePicker();
  });
  const matchingSet = () => Object.keys(R.PALETTES).find((k) => {
    const p = R.PALETTES[k];
    return ["bg", "fg", "accent"].every((r) => hexOf(p[r]) === hexOf(state.colors[r]));
  }) || "";
  $("melt").addEventListener("input", (e) => { state.melt = Number(e.target.value) / 100; });
  document.querySelectorAll(".brush").forEach((b) => b.addEventListener("click", () => { state.brush = Number(b.dataset.brush); syncControls(); }));
  $("mirror").addEventListener("click", () => { state.mirror = !state.mirror; syncControls(); });
  $("play").addEventListener("click", () => { state.playing = !state.playing; lastStep = performance.now(); syncControls(); });
  $("stranger").addEventListener("click", () => addStranger());
  $("clear").addEventListener("click", () => { for (const a of [cur, prev, lin, prevLin, trail, prevTrail]) a.fill(0); exposure.fill(0); history = []; dirty = true; timeDirty = true; });
  $("fullscreen").addEventListener("click", toggleFullscreen);
  $("save").addEventListener("click", saveArtwork);
  $("take-home").addEventListener("click", takeHome);

  $("sound").addEventListener("click", () => { sound.setEnabled(!sound.enabled()); syncControls(); });
  window.addEventListener("pointerdown", () => sound.resume(), true);
  if (CFG.sound) sound.setEnabled(true);   // actually starts on the first touch

  // ---------------- how it works: the shared rule as before/after panels ----------------
  // For the current rule, show one example each of birth, survival and the two ways to die.
  const RING = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0]];   // neighbours, clockwise
  let diagramAfter = false, diagramFlip = 0;
  function ruleExamples(rule) {
    const ex = [];
    const born = rule.birth.findIndex((b, n) => b && n > 0);
    if (born > 0) ex.push({ label: `born · ${born}`, alive: false, n: born, after: true });
    const surv = rule.survive.findIndex((b) => b);
    if (surv >= 0) ex.push({ label: `lives · ${surv}`, alive: true, n: surv, after: true });
    if (surv > 0) { const lonely = surv - 1; ex.push({ label: `alone · ${lonely}`, alive: true, n: lonely, after: rule.survive[lonely] }); }
    const lastSurv = 8 - [...rule.survive].reverse().findIndex((b) => b);
    const crowd = rule.survive.findIndex((b, n) => !b && n > lastSurv);
    if (crowd > 0) ex.push({ label: `crowded · ${crowd}`, alive: true, n: crowd, after: false });
    return ex.slice(0, 4);
  }
  function drawRuleDiagram() {
    const c = $("rule-diagram");
    if (!c || !c.clientWidth) return;
    const dpr = Math.min(devicePixelRatio || 1, 2) * ui;
    c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    const ex = ruleExamples(state.rule);
    const cols = Math.min(ex.length, 2), rows = Math.ceil(ex.length / cols) || 1;
    const pw = c.width / Math.max(1, cols), ph = c.height / rows;
    const cs = Math.min(pw / 4.2, (ph - 16 * dpr) / 3.3);
    ctx.font = `${Math.round(10 * dpr)}px Geneva, Tahoma, Verdana, sans-serif`;
    ctx.textAlign = "center";
    ex.forEach((e, k) => {
      const col = k % cols, row = Math.floor(k / cols);
      const ox = col * pw + (pw - cs * 3) / 2, oy = row * ph + 5 * dpr;
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
        const isCentre = r === 1 && q === 1;
        const ring = RING.findIndex(([a, b]) => a === r && b === q);
        const on = isCentre ? (diagramAfter ? e.after : e.alive) : ring >= 0 && ring < e.n;
        ctx.fillStyle = on ? (isCentre ? "#000" : "#555") : "#fff";
        ctx.fillRect(ox + q * cs, oy + r * cs, cs, cs);
        ctx.strokeStyle = "#000"; ctx.lineWidth = isCentre ? 2 * dpr : 1;
        ctx.strokeRect(ox + q * cs + 0.5, oy + r * cs + 0.5, cs - 1, cs - 1);
      }
      ctx.fillStyle = "#000";
      ctx.fillText(e.label, col * pw + pw / 2, row * ph + ph - 4 * dpr);
    });
    const list = (arr) => arr.map((on, n) => (on ? n : null)).filter((n) => n !== null);
    const b = list(state.rule.birth), sv = list(state.rule.survive);
    const words = (ns) => ns.length ? ns.join(ns.length === 2 ? " or " : ", ") : "never";
    $("rule-diagram-text").textContent =
      `Each cell counts its 8 neighbours. Born with ${words(b)}; lives on with ${words(sv)}; otherwise it dies. ` +
      (diagramAfter ? "(next generation)" : "(now)");
  }

  // ---------------- print station: a card with the piece and its QR code ----------------
  if (CFG.print) { $("print-row").hidden = false; if (CFG.print === "a6") document.body.classList.add("print-a6"); }
  function buildPrintCard(grid, url) {
    const piece = document.createElement("canvas");
    R.createTileRenderer(piece, G.SIZE, 8).draw(grid, null, 0, { style: state.melt > 0 ? "metaballs" : "crisp", melt: state.melt, colors: state.colors });
    $("print-piece").src = piece.toDataURL("image/png");
    const qrCanvas = document.createElement("canvas");
    QR.draw(qrCanvas, QR.encode(url, "M"), 600);
    $("print-qr").src = qrCanvas.toDataURL("image/png");
    $("print-caption").textContent = `${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} · ${G.ruleName(state.rule) || G.ruleString(state.rule)}`;
  }
  $("print-card-btn").addEventListener("click", () => window.print());

  // ---------------- take it home: a QR code carrying the cells around the last touch ----------------
  // The phone opens keep.html, which keeps the piece living. The cells travel in the link's
  // #fragment (RLE, deflate-compressed when that is shorter), so nothing is uploaded or stored.
  const shareBase = (() => {
    try { return new URL(P.get("share") || "./", location.href); } catch (e) { return new URL("./", location.href); }
  })();
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(shareBase.hostname) || shareBase.protocol === "file:";
  async function deflate(text) {
    if (!window.CompressionStream) return null;
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function captureAroundFocus() {
    const n = G.SIZE, half = n >> 1, grid = new Uint8Array(n * n);
    const [fx, fy] = focus || [W >> 1, H >> 1];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const x = ((fx - half + c) % W + W) % W, y = ((fy - half + r) % H + H) % H;
      grid[r * n + c] = cur[y * W + x];
    }
    return grid;
  }
  let homeTimer = null;
  async function takeHome() {
    const grid = captureAroundFocus();
    const rle = G.encodeRLE(grid, G.SIZE) || "35.35.o!";
    const params = new URLSearchParams({ v: "1", rule: G.ruleString(state.rule).replace("/", ""), c: R.encodeColors(state.colors),
                                         st: state.melt > 0 ? "metaballs" : "crisp", melt: state.melt.toFixed(2), t: localDate() });
    const z = await deflate(rle);
    // compressed only for big pieces: older phones (iOS before 16.4) can't decompress
    if (rle.length > 900 && z && z.length < rle.length) params.set("z", z); else params.set("d", rle);
    const url = new URL("keep.html", shareBase);
    url.hash = params.toString();
    const qr = QR.encode(url.toString(), "M");
    const win = $("win-home");
    win.hidden = false;
    QR.draw($("qr"), qr, 600);
    $("home-link").href = url.toString();   // shown on phones only, which can't scan their own screen
    $("home-warn").hidden = !localHost;
    $("home-warn").textContent = localHost
      ? "This wall is running on this computer only, so a phone can't open the link yet. Put the web folder online and add ?share=https://your-address/ to the wall's address."
      : "";
    placeDefault(win); win.hidden = false; front(win);
    clearTimeout(homeTimer);
    homeTimer = setTimeout(() => { win.hidden = true; }, 90000);   // close after 90 s
    lastHome = { url: url.toString(), version: qr.version, length: url.toString().length };
    if (CFG.print) buildPrintCard(grid, url.toString());
  }
  let lastHome = null;
  window.__galleryLastHome = () => lastHome;   // for testing
  $("save-time").addEventListener("click", saveTimeView);

  function syncControls() {
    const rs = G.ruleString(state.rule);
    rulesBox.querySelectorAll(".radio").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.rule === rs)));
    const hit = G.RULE_PRESETS.find(([, r]) => r === rs);
    $("rule-note").textContent = hit ? `${rs}: ${hit[2]}.` : rs;
    document.querySelectorAll(".well").forEach((w) => {
      w.querySelector("i").style.background = `#${hexOf(state.colors[w.dataset.role])}`;
      w.setAttribute("aria-expanded", String(pickingRole === w.dataset.role));
      w.setAttribute("aria-label", `${ROLE_NAMES[w.dataset.role]} colour, #${hexOf(state.colors[w.dataset.role])}`);
    });
    picker.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(!!pickingRole && b.dataset.hex === hexOf(state.colors[pickingRole]))));
    const setKey = matchingSet();
    sets.value = setKey;
    $("palette-note").textContent = pickingRole
      ? `Choose the ${ROLE_NAMES[pickingRole].toLowerCase()} colour.`
      : setKey ? `${R.PALETTES[setKey].name}: ${R.PALETTES[setKey].source}.` : "Three colours of your own.";
    $("melt").value = String(Math.round(state.melt * 100));
    document.querySelectorAll(".brush").forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.brush) === state.brush)));
    $("mirror").setAttribute("aria-checked", String(state.mirror));
    $("play").textContent = state.playing ? "Pause" : "Play";
    $("sound").setAttribute("aria-checked", String(sound.enabled()));
    drawRuleDiagram();
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  // ---------------- export ----------------
  // local calendar date and time (the gallery's day, not UTC)
  const pad2 = (v) => String(v).padStart(2, "0");
  const localDate = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const stamp = (d = new Date()) => `${localDate(d)}-${pad2(d.getHours())}-${pad2(d.getMinutes())}`;
  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function saveArtwork() {
    render(1);  // draw the current generation, then read the canvas back in the same task
    world.toBlob((b) => b && download(b, `what-determines-us_${stamp()}_g${generation}.png`), "image/png");
  }
  function saveTimeView() {
    if (view === "day") { saveDayPoster(); return; }
    drawTime(true);
    const c = view === "3d" ? $("time-3d") : view === "how" ? $("rule-diagram") : $("time-2d");
    c.toBlob((b) => b && download(b, `what-determines-us_${view}_${stamp()}.png`), "image/png");
  }

  // ---------------- Time window: rotatable 3D space-time, exposure, pulse, day ----------------
  let view = "3d", timeDirty = true;
  const REGION = 48;
  const t3 = window.Time3D.create($("time-3d"), { mode: "dither", interactive: true, dragScale: () => ui, disabled: CFG.noGL,
                                                 onInput: () => { interacted(); timeDirty = true; } });
  const cam = t3.cam;
  const VIEW_NOTES = {
    "3d": `The last ${HISTORY} generations around the latest touch or stranger, oldest at the bottom. Drag to turn.`,
    exposure: "Where life has been on the whole wall: a long exposure that slowly fades.",
    pulse: "How many cells are alive, generation by generation.",
    day: "Today on the wall: everywhere life has been since opening. Saved as a poster at closing time.",
    how: "",
  };
  document.querySelectorAll(".segmented button").forEach((b) => b.addEventListener("click", () => {
    view = b.dataset.view;
    document.querySelectorAll(".segmented button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    $("time-3d").hidden = view !== "3d"; $("time-2d").hidden = view === "3d" || view === "how";
    $("rule-diagram").hidden = view !== "how"; $("rule-diagram-text").hidden = view !== "how";
    $("time-note").hidden = view === "how";
    $("time-note").textContent = VIEW_NOTES[view];
    $("save-time").textContent = view === "day" ? "Save today's poster" : "Save this view";
    timeDirty = true;
  }));

  // the last generations around the focus, cropped for the 3D stack (buffers reused)
  const cropBufs = Array.from({ length: HISTORY }, () => ({ cells: new Uint8Array(REGION * REGION), lin: new Uint8Array(REGION * REGION) }));
  function cropLayers() {
    const [fx, fy] = focus, half = REGION >> 1;
    return history.map((g, t) => {
      const out = cropBufs[t];
      for (let dz = 0; dz < REGION; dz++) {
        const y = ((fy - half + dz) % H + H) % H;
        for (let dx = 0; dx < REGION; dx++) {
          const x = ((fx - half + dx) % W + W) % W, i = y * W + x, o = dz * REGION + dx;
          out.cells[o] = g.cells[i]; out.lin[o] = g.lin[i];
        }
      }
      return out;
    });
  }
  function sizeCanvas(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2) * ui;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }
  let layersKey = "";
  function draw3D() {
    if (!t3.ok) return;
    const key = `${generation}:${focus}:${history.length}`;   // re-crop only when the stack changed
    if (key !== layersKey) { layersKey = key; t3.setLayers(cropLayers(), REGION, REGION); }
    t3.draw(Math.min(devicePixelRatio || 1, 2) * ui);
  }

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function draw2D() {
    const c = $("time-2d");
    sizeCanvas(c);
    const ctx = c.getContext("2d");
    if (view === "exposure") {
      const img = ctx.createImageData(c.width, c.height), d = img.data;
      for (let py = 0; py < c.height; py++) {
        const y = Math.floor(py / c.height * H);
        for (let px = 0; px < c.width; px++) {
          const x = Math.floor(px / c.width * W);
          const v = Math.min(1, exposure[y * W + x] / 10);
          const t = (BAYER[(px & 3) + (py & 3) * 4] + 0.5) / 16;
          const ink = v > t ? 0 : 255, p = (py * c.width + px) * 4;
          d[p] = d[p + 1] = d[p + 2] = ink; d[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    } else if (view === "day") {
      const poster = renderDayImage();   // cell-resolution image of the day, in the wall's colours
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = `rgb(${state.colors.bg.join(",")})`; ctx.fillRect(0, 0, c.width, c.height);
      const s = Math.min(c.width / poster.width, c.height / poster.height);
      ctx.drawImage(poster, (c.width - poster.width * s) / 2, (c.height - poster.height * s) / 2, poster.width * s, poster.height * s);
    } else {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      const s = c.width / 320;
      const max = Math.max(1, ...popHistory);
      ctx.strokeStyle = "#000"; ctx.lineWidth = Math.max(1, Math.round(s));
      ctx.beginPath(); ctx.moveTo(10 * s, c.height - 18 * s); ctx.lineTo(c.width - 6 * s, c.height - 18 * s); ctx.stroke();
      ctx.beginPath();
      popHistory.forEach((p, k) => {
        const x = 10 * s + (k / 399) * (c.width - 16 * s), y = c.height - 18 * s - (p / max) * (c.height - 34 * s);
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = "#000"; ctx.font = `bold ${Math.round(11 * s)}px Geneva, Tahoma, Verdana, sans-serif`;
      ctx.fillText(`${population.toLocaleString("en-US")} alive · ${birthsToday.toLocaleString("en-US")} births by hand today`, 10 * s, c.height - 5 * s);
    }
  }
  let last2D = 0;
  function drawTime(force) {
    const win = $("win-time");
    if (!force && (win.hidden || win.classList.contains("collapsed") || document.body.classList.contains("resting"))) return;
    if (view === "3d") draw3D();
    else {
      const now = performance.now();   // the flat views redraw at most twice a second
      if (!force && now - last2D < 500) return;
      last2D = now;
      if (view === "how") drawRuleDiagram(); else draw2D();
    }
    timeDirty = false;
  }

  // ---------------- poster of the day ----------------
  // Every generation adds to a count of where life has been today, and remembers the strongest
  // visitor colour seen in each cell. At closing time (with ?hours) the poster saves itself.
  let dayAlive = null, dayLin = null, dayGenerations = 0, dayDate = null;
  function resetDay() {
    dayAlive = new Uint32Array(W * H); dayLin = new Uint8Array(W * H); dayGenerations = 0; dayDate = localDate();
  }
  function addToDay() {
    if (!isOpen()) return;   // staff waking the wall at night doesn't count towards the day
    if (!dayAlive || dayAlive.length !== W * H) resetDay();
    for (let i = 0; i < W * H; i++) if (cur[i]) { dayAlive[i]++; if (lin[i] > dayLin[i]) dayLin[i] = lin[i]; }
    dayGenerations++;
  }
  let lastPersist = performance.now();
  function persistDay() {
    if (!dayAlive) return;
    try {
      let bin = "";
      const bytes = new Uint8Array(dayAlive.buffer);
      for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
      let lb = "";
      for (let i = 0; i < dayLin.length; i += 8192) lb += String.fromCharCode.apply(null, dayLin.subarray(i, i + 8192));
      localStorage.setItem("wdu-day", JSON.stringify({ W, H, dayDate, dayGenerations, savedAt: Date.now(), alive: btoa(bin), lin: btoa(lb) }));
    } catch (e) { /* storage full or blocked: the poster then covers the time since the reload */ }
  }
  function restoreDay() {
    try {
      const d = JSON.parse(localStorage.getItem("wdu-day") || "null");
      if (!d || d.W !== W || d.H !== H || Date.now() - d.savedAt > 30 * 60 * 1000) return;   // only after a recent reload
      const a = Uint8Array.from(atob(d.alive), (c) => c.charCodeAt(0));
      dayAlive = new Uint32Array(a.buffer);
      dayLin = Uint8Array.from(atob(d.lin), (c) => c.charCodeAt(0));
      dayDate = d.dayDate; dayGenerations = d.dayGenerations;
    } catch (e) { /* start a fresh day */ }
  }
  window.addEventListener("pagehide", () => persistDay());
  function renderDayImage() {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d"), img = ctx.createImageData(W, H), d = img.data;
    let max = 1;
    for (let i = 0; i < W * H; i++) if (dayAlive && dayAlive[i] > max) max = dayAlive[i];
    const { bg, fg, accent } = state.colors;
    for (let i = 0; i < W * H; i++) {
      const v = dayAlive ? Math.sqrt(dayAlive[i] / max) : 0, k = dayLin ? dayLin[i] / 255 * 0.85 : 0;
      for (let ch = 0; ch < 3; ch++) {
        const ink = fg[ch] + (accent[ch] - fg[ch]) * k;
        d[i * 4 + ch] = bg[ch] + (ink - bg[ch]) * v;
      }
      d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
  function saveDayPoster() {
    const band = 120, cell = Math.max(1, Math.min(8, Math.floor(Math.sqrt(16e6 / (W * H)))));
    const art = renderDayImage();
    const c = document.createElement("canvas");
    c.width = W * cell; c.height = H * cell + band;
    const ctx = c.getContext("2d");
    const { bg, fg } = state.colors;
    ctx.fillStyle = `rgb(${bg.join(",")})`; ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(art, 0, 0, W * cell, H * cell);
    const when = new Date();
    const dateText = when.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    ctx.fillStyle = `rgb(${fg.join(",")})`;
    ctx.font = "bold 40px Geneva, Tahoma, Verdana, sans-serif";
    ctx.fillText("What determines us?", 48, H * cell + 62);
    ctx.font = "26px Geneva, Tahoma, Verdana, sans-serif";
    ctx.fillText(`${dateText} · ${birthsToday.toLocaleString("en-US")} births by hand · ${dayGenerations.toLocaleString("en-US")} generations · ${G.ruleName(state.rule) || G.ruleString(state.rule)}`, 48, H * cell + 100);
    ctx.textAlign = "right";
    ctx.fillText("Daan van der Zwaag", c.width - 48, H * cell + 62);
    c.toBlob((b) => b && download(b, `what-determines-us_day_${dayDate || localDate()}.png`), "image/png");
  }

  // ---------------- projector: send each generation to projection.html (same computer) ----------------
  // BroadcastChannel only reaches other windows of this browser on this computer; nothing leaves it.
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("what-determines-us") : null;
  function broadcast() {
    if (!channel) return;
    const f = Math.max(1, Math.ceil(W / 160)), pw = Math.ceil(W / f), ph = Math.ceil(H / f);
    const cells = new Uint8Array(pw * ph), l = new Uint8Array(pw * ph);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!cur[i]) continue;
      const o = ((y / f) | 0) * pw + ((x / f) | 0);
      cells[o] = 1; if (lin[i] > l[o]) l[o] = lin[i];
    }
    channel.postMessage({ type: "generation", w: pw, h: ph, cells, lin: l, colors: state.colors, generation, birthsToday,
                          rule: G.ruleName(state.rule) || G.ruleString(state.rule) });
  }

  // ---------------- gallery behaviour: idle strangers, reset, hint, cursor ----------------
  let lastInteraction = performance.now(), lastStranger = 0, didReset = true, lowSince = null;
  let wakeUntil = 0, wasOpen = null, posterSavedOn = null;   // wasOpen: unknown until the first check   // a touch outside opening hours wakes the wall for a few minutes
  function interacted() {
    const now = performance.now();
    lastInteraction = now;
    didReset = false;
    $("hint").classList.remove("show");
    document.body.classList.remove("resting");
    sound.setResting(false);
    sound.resume();
    // out of hours, every touch keeps the wall awake for five more minutes
    if (!isOpen()) { wakeUntil = now + 5 * 60 * 1000; $("sleep").hidden = true; }
  }
  // births by hand today (a stroke counts once); kept on this computer only, no personal data
  const todayKey = () => "wdu-births-" + localDate();
  const readBirths = () => { try { return Number(localStorage.getItem(todayKey()) || 0); } catch (e) { return 0; } };
  let birthsToday = readBirths(), birthsKey = todayKey();
  function countBirth() {
    birthsToday++;
    try { localStorage.setItem(todayKey(), String(birthsToday)); } catch (e) { /* storage full or blocked */ }
  }
  window.addEventListener("pointerdown", (e) => { if (e.target === world) countBirth(); }, true);

  const minutesNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const isOpen = () => {
    if (CFG.open === null) return true;
    const m = minutesNow();
    return CFG.open <= CFG.close ? m >= CFG.open && m < CFG.close : m >= CFG.open || m < CFG.close;
  };

  // keep static window pixels from burning into the screen: drift every window a few pixels now and then
  let lastDrift = performance.now();
  function drift(now) {
    if (now - lastDrift < 4 * 60 * 1000) return;
    lastDrift = now;
    for (const win of wins) {
      if (win.hidden || win.classList.contains("dragging")) continue;
      win.style.left = `${(parseFloat(win.style.left) || 0) + Math.round(Math.random() * 8 - 4)}px`;
      win.style.top = `${(parseFloat(win.style.top) || 0) + Math.round(Math.random() * 8 - 4)}px`;
      clampWin(win);
    }
  }

  // self-healing: reload after repeated errors, a lost graphics context, or every few hours while idle
  const bootTime = performance.now();
  let errorTimes = [];
  window.addEventListener("error", () => {
    const now = performance.now();
    errorTimes = errorTimes.filter((t) => now - t < 60000).concat(now);
    if (errorTimes.length >= 3) setTimeout(() => location.reload(), 3000);
  });
  world.addEventListener("webglcontextlost", (e) => { e.preventDefault(); setTimeout(() => location.reload(), 2000); });
  $("sleep").addEventListener("pointerdown", () => interacted());
  let cursorTimer = null;
  function showCursorBriefly() {
    if (CFG.showCursor) return;
    document.body.classList.remove("hide-cursor");
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(() => document.body.classList.add("hide-cursor"), 3000);
  }
  function resetAll() {
    Object.assign(state, { rule: DEFAULTS.rule, colors: copyColors(DEFAULTS.colors), melt: DEFAULTS.melt, brush: DEFAULTS.brush, mirror: DEFAULTS.mirror, playing: !reduceMotion });
    cam.yaw = 0.7; cam.pitch = 0.55; cam.dist = 1; cam.auto = true;
    pickingRole = null; picker.hidden = true;
    document.querySelector('.segmented button[data-view="3d"]').click();   // back to the 3D view
    syncControls();
    resetWindows();
  }
  function gallery(now) {
    const idle = now - lastInteraction;
    if (!reduceMotion && now - diagramFlip > 1400) { diagramFlip = now; diagramAfter = !diagramAfter; drawRuleDiagram(); }
    // opening hours: sleep outside them unless someone woke the wall
    const open = isOpen();
    if (CFG.close !== null) {
      if (open && wasOpen === false) resetDay();   // a new opening is a new day (works for hours past midnight)
      if (!open && wasOpen === true && posterSavedOn !== localDate()) { saveDayPoster(); posterSavedOn = localDate(); }
    } else if (dayDate && localDate() !== dayDate) resetDay();   // no hours set: the day ends at midnight
    if (birthsKey !== todayKey()) { birthsKey = todayKey(); birthsToday = readBirths(); }
    wasOpen = open;
    const asleep = !open && now > wakeUntil;
    if (asleep !== !$("sleep").hidden) $("sleep").hidden = !asleep;
    if (asleep !== asleepNow) { asleepNow = asleep; sound.sleep(asleep); }
    if (asleep) {
      // with opening hours, the scheduled reload happens at night, after the poster was saved
      if (CFG.reload && now - bootTime > CFG.reload) location.reload();
      return;
    }
    if (open && now - lastPersist > 120000) { persistDay(); lastPersist = now; }
    if (idle > CFG.rest && !document.body.classList.contains("resting")) { document.body.classList.add("resting"); sound.setResting(true); }
    drift(now);
    if (CFG.close === null && CFG.reload && now - bootTime > CFG.reload && idle > 120000) { persistDay(); location.reload(); }
    if (idle > 15000) $("hint").classList.add("show");
    const sparse = population < W * H * 0.004;
    lowSince = sparse ? (lowSince ?? now) : null;
    const lonely = lowSince !== null && now - lowSince > 8000;
    if ((idle > CFG.idle || lonely) && now - lastStranger > 5000 && state.playing) { addStranger(); lastStranger = now; }
    if (idle > CFG.reset && !didReset) { resetAll(); didReset = true; }
    if (!reduceMotion && t3.autoTurn(now) && view === "3d") timeDirty = true;
  }

  document.addEventListener("keydown", (e) => {   // for gallery staff with a keyboard
    if (e.target.closest && e.target.closest("input, button")) return;
    const k = e.key.toLowerCase();
    if (k === "f") toggleFullscreen();
    else if (k === "h") { const hide = !wins.every((w) => w.hidden); wins.forEach((w) => { w.hidden = hide; }); }
    else if (k === " ") { e.preventDefault(); $("play").click(); }
    else if (k === "s") saveArtwork();
    else if (k === "r") { resetAll(); }
  });
  window.addEventListener("resize", () => { allocate(); layoutWindows(); });

  // ---------------- main loop ----------------
  // adaptive resolution: if frames average over ~28 ms for two seconds, render the wall at a lower
  // pixel density (down to half); the cells stay the same size
  let quality = 1, frameTimes = [], lastFrame = performance.now();
  function adapt(now) {
    const dt = now - lastFrame; lastFrame = now;
    if (dt > 250) return;   // a pause (hidden tab, sleeping screen), not a slow frame
    frameTimes.push(dt);
    if (frameTimes.length < 120) return;
    const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
    frameTimes = [];
    if (avg > 28 && quality > 0.5) { quality = Math.max(0.5, quality - 0.25); fastWindows = 0; }
    else if (avg < 18 && quality < 1 && ++fastWindows >= 4) { quality = Math.min(1, quality + 0.25); fastWindows = 0; }
  }
  let fastWindows = 0;
  let lastStep = performance.now();
  let asleepNow = false, loopErrors = 0;
  function frame(now) {
    requestAnimationFrame(frame);   // scheduled first: an error below must never stop the wall
    try {
      gallery(now);                 // idle, opening hours, strangers, resets; sets asleepNow
      if (asleepNow) { lastStep = now; return; }   // closed: no simulation, no drawing, no sound
      if (state.playing) {
        let steps = 0;
        while (now - lastStep >= CFG.genMs && steps < 3) { step(); lastStep += CFG.genMs; steps++; }
        if (now - lastStep > CFG.genMs * 3) lastStep = now;   // after a pause or a slow frame, don't race
      }
      const blend = state.playing && !reduceMotion ? (now - lastStep) / CFG.genMs : 1;
      adapt(now);
      render(blend);
      if (timeDirty || view === "3d") drawTime(false);
    } catch (err) {
      console.error(err);
      if (++loopErrors === 1) recoverByReload();
    }
  }
  // reload to recover, but at most 3 times in 10 minutes, so a broken setup can't loop forever
  function recoverByReload() {
    let times = [];
    try { times = JSON.parse(sessionStorage.getItem("wdu-recover") || "[]"); } catch (e) { /* ignore */ }
    const t = Date.now();
    times = times.filter((x) => t - x < 600000);
    if (times.length >= 3) return;
    try { sessionStorage.setItem("wdu-recover", JSON.stringify(times.concat(t))); } catch (e) { /* ignore */ }
    persistDay();
    setTimeout(() => location.reload(), 5000);
  }

  // ---------------- start ----------------
  allocate();
  initGL();
  syncControls();
  resetWindows();
  if (!CFG.showCursor) document.body.classList.add("hide-cursor");
  restoreDay();
  for (let k = 0; k < 6; k++) addStranger();    // never open on an empty wall; the 3D view follows the last one
  requestAnimationFrame(frame);
})();
