// Game of Life: what determines you? Page logic.
// The canonical seed (ID -> SHA-256 -> starting patch / rule) lives in engine.js and is never
// changed here, so an ID gives the same pattern as the desktop installation.
(function () {
  "use strict";
  const G = window.GameOfLife, R = window.GameOfLifeRender, X = window.GameOfLifeExport;
  const E = window.GameOfLifeEditor, S = window.GameOfLifeSignals;
  const N = G.SIZE, BASE_MS = 70;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- state ----------
  const look = { style: "crisp", melt: 0, weight: 0, palette: "paper", age: false, trails: false, exposure: false };
  let council = G.CONWAY, wrap = false;
  let source = null;        // { kind, label, digest, ownRule }
  const clock = { g: 0, playing: !reduceMotion, speed: 1, lastTime: performance.now() };

  function makeTile(key) {
    return { key, canvas: $(key), status: $(`${key}-status`), renderer: R.createTileRenderer($(key), N),
             frames: null, derived: null, fate: null, announced: false };
  }
  const tiles = { life: makeTile("life"), rule: makeTile("rule"), draw: makeTile("draw") };
  tiles.draw.editing = true;

  // per-generation extras: population, long exposure, cell age, trail strength
  function derive(frames) {
    const pop = [], exposure = [], age = [], trail = [];
    let ex = new Uint8Array(N * N), ag = new Uint16Array(N * N), since = new Uint16Array(N * N).fill(999);
    for (const f of frames) {
      const ex2 = new Uint8Array(N * N), ag2 = new Uint16Array(N * N), si2 = new Uint16Array(N * N), tr = new Float32Array(N * N);
      let p = 0;
      for (let i = 0; i < N * N; i++) {
        const on = f[i];
        p += on;
        ex2[i] = ex[i] | on;
        ag2[i] = on ? ag[i] + 1 : 0;
        si2[i] = on ? 0 : Math.min(999, since[i] + 1);
        tr[i] = on ? 0 : Math.max(0, 1 - si2[i] / 10);
      }
      pop.push(p); exposure.push(ex2); age.push(ag2); trail.push(tr);
      ex = ex2; ag = ag2; since = si2;
    }
    return { pop, exposure, age, trail };
  }

  const ruleLabel = (rule) => G.ruleName(rule) || G.ruleString(rule);
  function describeFate(f) {
    switch (f.kind) {
      case "died": return `died at generation ${f.generation}`;
      case "still": return `settled into a still life at generation ${f.generation}`;
      case "oscillating": return `settled into a period-${f.period} oscillator at generation ${f.generation}`;
      default: return `still changing after ${G.LIFE_TIMESTEPS} generations`;
    }
  }
  const councilSuffix = () => (G.isConway(council) && !wrap ? "" : ` · ${ruleLabel(council)}${wrap ? ", wrapped" : ""}`);
  const tileWraps = (tile) => tile.key === "rule" || wrap;

  function setFrames(tile, frames, doneText) {
    tile.frames = frames;
    tile.derived = derive(frames);
    tile.fate = G.fate(frames);
    tile.doneText = doneText || (() => describeFate(tile.fate) + councilSuffix());
    tile.announced = false;
  }

  function computeIdentityTiles() {
    if (!source) return;
    setFrames(tiles.life, G.evolveLifeLike(G.startFromDigest(source.digest), council, G.LIFE_TIMESTEPS, N, wrap));
    setFrames(tiles.rule, G.evolveRule(source.ownRule), () => `rule ${source.ownRule}`);
    tiles.rule.label = () => `rule ${source.ownRule} · `;
  }
  function computeDrawTile() {
    setFrames(tiles.draw, G.evolveLifeLike(editor.grid().slice(), council, G.LIFE_TIMESTEPS, N, wrap),
              () => describeFate(tiles.draw.fate) + councilSuffix() + " · draw again to change it");
    tiles.draw.editing = false;
  }

  const lastOf = (tile) => (tile.frames ? tile.frames.length - 1 : 0);
  const playable = () => Object.values(tiles).filter((t) => t.frames && !(t.key === "draw" && t.editing));
  const maxLast = () => Math.max(1, ...playable().map(lastOf));

  function restartClock() {
    clock.g = reduceMotion ? maxLast() : 0;
    clock.playing = !reduceMotion;
    clock.lastTime = performance.now();
    for (const t of Object.values(tiles)) t.announced = false;
    drawSpark();
    refreshAllExportButtons();
    requestFrame();
  }

  // ---------- drawing loop ----------
  let frameRequested = false;
  function requestFrame() { if (!frameRequested) { frameRequested = true; requestAnimationFrame(loop); } }

  function tileView(tile) {
    const last = lastOf(tile);
    const tg = Math.min(clock.g, last);
    const gi = Math.floor(tg);
    return { last, gi, blend: gi < last ? tg - gi : 0 };
  }
  const shownFrame = (tile) => {
    if (tile.key === "draw" && tile.editing) return editor.grid().slice();
    const { gi } = tileView(tile);
    return (look.exposure ? tile.derived.exposure : tile.frames)[gi];
  };

  let drawEditFrame = null;
  function drawTile(tile) {
    if (tile.key === "draw" && tile.editing) {
      tile.renderer.draw(drawEditFrame || (drawEditFrame = editor.grid().slice()), null, 0,
                         { ...look, wrap, border: false, age: null, trail: null, overlay: editor.overlay });
      const cells = editor.grid().reduce((a, b) => a + b, 0);
      tile.status.textContent = cells ? `drawing · ${cells} live cells · press run` : "draw on the tile, then press run";
      return;
    }
    if (!tile.frames) return;
    const { last, gi, blend } = tileView(tile);
    const src = look.exposure ? tile.derived.exposure : tile.frames;
    tile.renderer.draw(src[gi], blend > 0 ? src[gi + 1] : null, blend, {
      ...look, wrap: tileWraps(tile), border: gi === last,
      age: look.age ? tile.derived.age[gi] : null, trail: look.trails ? tile.derived.trail[gi] : null, overlay: null,
    });
    const done = gi === last;
    tile.status.textContent = done ? tile.doneText() : `${tile.label ? tile.label() : ""}generation ${gi}`;
    if (done && !tile.announced) {
      tile.announced = true;
      announce(`${tile.canvas.getAttribute("aria-label")}: ${tile.doneText()}`);
    }
  }

  let announceQueue = [];
  function announce(text) {
    announceQueue.push(text);
    clearTimeout(announce.t);
    announce.t = setTimeout(() => { $("announce").textContent = announceQueue.join(". "); announceQueue = []; }, 300);
  }

  let lastSpacetimeGen = -1;
  function loop(now) {
    frameRequested = false;
    const dt = Math.max(0, now - clock.lastTime);  // frame timestamps can trail performance.now()
    clock.lastTime = now;
    if (clock.playing) {
      clock.g += (dt * clock.speed) / BASE_MS;
      if (clock.g >= maxLast()) { clock.g = maxLast(); clock.playing = false; }
    }
    for (const t of Object.values(tiles)) drawTile(t);
    updateTimeline();
    if (!$("spacetime").hidden && Math.floor(clock.g) !== lastSpacetimeGen) drawSpacetime();
    if (clock.playing) requestFrame();
  }

  // ---------- timeline ----------
  function updateTimeline() {
    const max = maxLast();
    $("scrub").max = String(max);
    $("scrub").value = String(Math.floor(clock.g));
    $("gen-label").textContent = `generation ${Math.floor(clock.g)} / ${max}`;
    $("play").textContent = clock.playing ? "pause" : (clock.g >= max ? "replay" : "play");
    $("play").setAttribute("aria-label", $("play").textContent);
  }
  function drawSpark() {
    const c = $("spark");
    const w = c.width = c.clientWidth * devicePixelRatio, h = c.height = c.clientHeight * devicePixelRatio;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    const series = [[tiles.life, "rgba(255,255,255,0.35)"], [tiles.draw, "rgba(214,69,43,0.6)"]];
    const max = maxLast();
    for (const [tile, colour] of series) {
      if (!tile.frames || (tile.key === "draw" && tile.editing)) continue;
      const pop = tile.derived.pop, top = Math.max(1, ...pop);
      ctx.strokeStyle = colour; ctx.lineWidth = devicePixelRatio;
      ctx.beginPath();
      pop.forEach((p, g) => { const x = (g / max) * w, y = h - 3 - (p / top) * (h - 8); g ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }
  }
  function togglePlay() {
    if (clock.playing) clock.playing = false;
    else { if (clock.g >= maxLast()) clock.g = 0; clock.playing = true; clock.lastTime = performance.now(); }
    requestFrame();
  }
  function step(d) {
    clock.playing = false;
    clock.g = Math.max(0, Math.min(maxLast(), Math.floor(clock.g) + d));
    requestFrame();
  }
  $("play").addEventListener("click", togglePlay);
  $("step-back").addEventListener("click", () => step(-1));
  $("step-fwd").addEventListener("click", () => step(1));
  $("scrub").addEventListener("input", (e) => { clock.playing = false; clock.g = Number(e.target.value); requestFrame(); });
  $("speed").addEventListener("change", (e) => { clock.speed = Number(e.target.value); });
  window.addEventListener("resize", drawSpark);

  // ---------- the look ----------
  const paletteGroups = new Map();
  for (const [key, p] of Object.entries(R.PALETTES)) {
    if (!paletteGroups.has(p.group)) {
      const og = document.createElement("optgroup");
      og.label = p.group;
      paletteGroups.set(p.group, og);
      $("palette").append(og);
    }
    const opt = new Option(p.name, key);
    opt.title = p.source;
    paletteGroups.get(p.group).append(opt);
  }
  const PRESETS = {
    "original 2023": { style: "crisp", melt: 0, weight: 0, palette: "paper", age: false, trails: false },
    liquid: { style: "metaballs", melt: 0.7, weight: 0.3, palette: "paper", age: false, trails: false },
    rigid: { style: "rigid", melt: 0.6, weight: 0, palette: "paper", age: false, trails: false },
    topography: { style: "contours", melt: 0.8, weight: 0, palette: "moss", age: false, trails: false },
    blueprint: { style: "metaballs", melt: 0.45, weight: 0.1, palette: "blueprint", age: false, trails: true },
    "riso poster": { style: "metaballs", melt: 0.5, weight: 0.15, palette: "riso", age: true, trails: false },
    "knit swatch": { style: "crisp", melt: 0, weight: 0, palette: "riso", age: false, trails: false },
  };
  $("preset").add(new Option("choose…", ""));
  for (const name of Object.keys(PRESETS)) $("preset").add(new Option(name, name));

  function syncLookInputs() {
    $("style").value = look.style; $("palette").value = look.colors ? "custom" : look.palette;
    $("melt").value = String(Math.round(look.melt * 100)); $("weight").value = String(Math.round(look.weight * 100));
    $("age").checked = look.age; $("trails").checked = look.trails; $("exposure").checked = look.exposure;
  }
  function lookChanged() { syncLookInputs(); requestFrame(); if (!$("spacetime").hidden) drawSpacetime(); }
  $("style").addEventListener("change", (e) => { look.style = e.target.value; lookChanged(); });
  $("palette").addEventListener("change", (e) => {
    if (e.target.value !== "custom") { look.palette = e.target.value; delete look.colors; }
    lookChanged();
  });
  $("melt").addEventListener("input", (e) => {
    look.melt = Number(e.target.value) / 100;
    if (look.style === "crisp" && look.melt > 0) look.style = "metaballs";
    lookChanged();
  });
  $("weight").addEventListener("input", (e) => {
    look.weight = Number(e.target.value) / 100;
    if (look.style === "crisp" && look.weight > 0) look.style = "metaballs";
    lookChanged();
  });
  for (const k of ["age", "trails", "exposure"]) $(k).addEventListener("change", (e) => { look[k] = e.target.checked; lookChanged(); });
  $("preset").addEventListener("change", (e) => {
    if (!e.target.value) return;
    Object.assign(look, PRESETS[e.target.value]);
    delete look.colors;
    e.target.value = "";
    lookChanged();
  });

  // dice: reroll every setting whose "keep" box is not ticked
  const locked = (k) => document.querySelector(`input.lock[data-lock="${k}"]`).checked;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  $("dice").addEventListener("click", () => {
    if (!locked("style")) look.style = pick(["metaballs", "metaballs", "rigid", "contours", "crisp"]);
    if (!locked("palette")) { look.palette = pick(Object.keys(R.PALETTES)); delete look.colors; }
    if (!locked("melt")) look.melt = Math.round(Math.random() * 100) / 100;
    if (!locked("weight")) look.weight = Math.random() < 0.5 ? 0 : Math.round(Math.random() * 50) / 100;
    if (!locked("age")) look.age = Math.random() < 0.35;
    if (!locked("trails")) look.trails = Math.random() < 0.35;
    lookChanged();
  });

  // ---------- everyone's rule (the rule council) ----------
  $("rule-preset").add(new Option("custom", ""));
  for (const [name, r] of G.RULE_PRESETS) $("rule-preset").add(new Option(`${name} (${r})`, r));
  const headRow = document.querySelector(".rule-grid thead tr");
  for (let k = 0; k <= 8; k++) {
    const th = document.createElement("th"); th.scope = "col"; th.textContent = k; headRow.append(th);
    for (const [row, part] of [["rule-born", "birth"], ["rule-survive", "survive"]]) {
      const td = document.createElement("td");
      const box = document.createElement("input");
      box.type = "checkbox"; box.dataset.part = part; box.dataset.n = k;
      box.setAttribute("aria-label", `${part === "birth" ? "born" : "survives"} with ${k} neighbours`);
      box.addEventListener("change", () => {
        const next = { birth: council.birth.slice(), survive: council.survive.slice() };
        next[part][k] = box.checked;
        setCouncil(next);
      });
      td.append(box); $(row).append(td);
    }
  }
  function syncRuleInputs() {
    const s = G.ruleString(council);
    $("rule-text").value = s;
    $("rule-preset").value = G.RULE_PRESETS.some(([, r]) => r === s) ? s : "";
    document.querySelectorAll(".rule-grid input").forEach((b) => { b.checked = council[b.dataset.part][+b.dataset.n]; });
    const hit = G.RULE_PRESETS.find(([, r]) => r === s);
    $("rule-help").innerHTML = hit
      ? (G.isConway(council) ? `<strong>${hit[0]}</strong>: ${hit[2]}. This is the canonical life.` : `You found <strong>${hit[0]}</strong>: ${hit[2]}.`)
      : `An unnamed rule: one of 262,144 Life-like rules.`;
    $("rule-warn").hidden = !G.ruleFlashes(council);
    $("rule-warn").textContent = "This rule switches on every empty cell, so the tiles will flash." +
      (reduceMotion ? " Because you prefer reduced motion, the tiles jump to their last generation." : "");
    $("wrap").checked = wrap;
  }
  function setCouncil(rule) {
    council = rule;
    syncRuleInputs();
    computeIdentityTiles();
    if (!tiles.draw.editing) computeDrawTile();
    restartClock();
  }
  $("rule-preset").addEventListener("change", (e) => { if (e.target.value) setCouncil(G.parseRule(e.target.value)); });
  $("rule-text").addEventListener("change", (e) => {
    const r = G.parseRule(e.target.value);
    if (r) setCouncil(r); else { e.target.value = G.ruleString(council); announce("Rules look like B3/S23: born with 3, survives with 2 or 3."); }
  });
  $("rule-reset").addEventListener("click", () => { wrap = false; setCouncil(G.CONWAY); });
  $("wrap").addEventListener("change", (e) => { wrap = e.target.checked; setCouncil(council); });

  // ---------- drawing tile ----------
  const editor = E.create({
    canvas: tiles.draw.canvas, n: N,
    onChange() {
      if (!tiles.draw.editing) { tiles.draw.editing = true; drawSpark(); refreshAllExportButtons(); }
      drawEditFrame = null;
      requestFrame();
    },
  });
  $("draw-run").addEventListener("click", () => {
    if (editor.isEmpty()) { tiles.draw.status.textContent = "nothing drawn yet: draw on the tile first"; return; }
    computeDrawTile();
    restartClock();
  });
  $("draw-undo").addEventListener("click", () => editor.undo());
  $("draw-clear").addEventListener("click", () => editor.clear());
  $("draw-birth").addEventListener("click", () => { if (source) editor.setGrid(G.startFromDigest(source.digest)); });
  document.querySelectorAll(".brush").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".brush").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $("stamp").value = "";
    editor.setStamp(null);  // back to drawing; then pick the brush
    if (b.dataset.brush === "spray") editor.setSpray(); else editor.setBrush(Number(b.dataset.brush));
  }));
  for (const [k, label] of Object.entries(E.SYMMETRIES)) $("symmetry").add(new Option(label, k));
  $("symmetry").value = "none";
  $("symmetry").addEventListener("change", (e) => editor.setSymmetry(e.target.value));
  for (const [k, [label]] of Object.entries(E.STAMPS)) $("stamp").add(new Option(label, k));
  let pasted = null;
  $("stamp").addEventListener("change", (e) => {
    if (e.target.value === "pasted") editor.setStamp("pasted", pasted);
    else editor.setStamp(e.target.value || null);
    tiles.draw.canvas.focus();
  });
  $("stamp-rotate").addEventListener("click", () => editor.rotateStamp());
  $("stamp-flip").addEventListener("click", () => editor.flipStamp());
  $("text-form").addEventListener("submit", (e) => { e.preventDefault(); editor.writeText($("text-input").value); });
  $("paste-use").addEventListener("click", () => {
    const p = G.parsePattern($("paste-text").value);
    if (!p) { $("paste-status").textContent = "couldn't read that pattern"; return; }
    if (p.width > N || p.height > N) { $("paste-status").textContent = `too big: ${p.width} × ${p.height}, the tile is ${N} × ${N}`; return; }
    pasted = p;
    if (![...$("stamp").options].some((o) => o.value === "pasted")) $("stamp").add(new Option("your pasted pattern", "pasted"));
    $("stamp").value = "pasted";
    editor.setStamp("pasted", p);
    $("paste-status").textContent = `${p.cells.length} cells, ${p.width} × ${p.height}: click the tile to place it`;
  });

  // ---------- whose life ----------
  const btnMe = $("btn-me"), btnStranger = $("btn-stranger");
  const press = (btn) => [btnMe, btnStranger].forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  const signals = S.collect();
  const machineId = S.machineId(signals);
  const machineDigest = G.idDigest(machineId);

  function show(src) {
    source = src;
    $("who").textContent = src.label;
    $("signals-section").hidden = src.kind !== "machine";
    computeIdentityTiles();
    restartClock();
  }
  const fromId = (id, kind, label) => ({ kind, label, digest: G.idDigest(id), ownRule: G.getRule(id) });
  function showMachine() {
    press(btnMe);
    show({ kind: "machine", label: `this machine · fingerprint ${G.toHex(machineDigest).slice(0, 16)}…`, digest: machineDigest, ownRule: G.getRule(machineId) });
  }
  btnMe.addEventListener("click", showMachine);
  btnStranger.addEventListener("click", () => {
    const id = "stranger-" + G.toHex(crypto.getRandomValues(new Uint8Array(8)));
    press(btnStranger);
    show(fromId(id, "stranger", `a stranger · ${id}`));
  });
  $("id-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = G.normalizeId($("id-input").value);
    if (!id) return;
    press(null);
    show(fromId(id, "id", `ID · ${id}`));
    $("id-input").value = "";
  });

  // ---------- share link (in the #fragment, which browsers never send to the server) ----------
  function linkParams() {
    const p = new URLSearchParams();
    p.set("v", "1");
    p.set("h", G.toHex(source.digest));
    p.set("own", String(source.ownRule));
    p.set("rule", G.ruleString(council).replace("/", ""));
    if (wrap) p.set("wrap", "1");
    p.set("st", look.style); p.set("melt", look.melt.toFixed(2)); p.set("w", look.weight.toFixed(2)); p.set("pal", look.palette);
    if (look.colors) p.set("c", R.encodeColors(look.colors));
    if (look.age) p.set("age", "1");
    if (look.trails) p.set("tr", "1");
    if (look.exposure) p.set("ex", "1");
    if (!editor.isEmpty()) { p.set("d", G.encodeRLE(editor.grid())); if (!tiles.draw.editing) p.set("run", "1"); }
    p.set("g", String(Math.floor(clock.g)));
    return p;
  }
  $("btn-link").addEventListener("click", async () => {
    history.replaceState(null, "", "#" + linkParams().toString());
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      $("link-status").textContent = "link copied: it holds a hash of this life's seed, not the details it came from";
    } catch (e) {
      $("link-status").textContent = "copy the address bar: the link is in it";
    }
  });
  function restoreFromLink() {
    const p = new URLSearchParams(location.hash.slice(1));
    const h = p.get("h");
    if (p.get("v") !== "1" || !/^[0-9a-f]{64}$/.test(h || "")) return false;
    const own = Number(p.get("own"));
    council = G.parseRule((p.get("rule") || "B3S23").replace(/S/i, "/S")) || G.CONWAY;
    wrap = p.get("wrap") === "1";
    if (R.STYLES.includes(p.get("st"))) look.style = p.get("st");
    look.melt = Math.min(1, Math.max(0, Number(p.get("melt")) || 0));
    look.weight = Math.min(1, Math.max(0, Number(p.get("w")) || 0));
    if (R.PALETTES[p.get("pal")]) look.palette = p.get("pal");
    const chosen = R.decodeColors(p.get("c"));   // three colours chosen on the gallery wall
    if (chosen) {
      look.colors = chosen;
      if (![...$("palette").options].some((o) => o.value === "custom")) $("palette").add(new Option("colours from the wall", "custom"), 0);
    }
    look.age = p.get("age") === "1"; look.trails = p.get("tr") === "1"; look.exposure = p.get("ex") === "1";
    if (p.get("d")) { editor.setGrid(G.decodeRLE(p.get("d"))); if (p.get("run") === "1") computeDrawTile(); }
    syncLookInputs(); syncRuleInputs();
    press(null);
    show({ kind: "link", label: `a shared life · seed ${h.slice(0, 16)}…`, digest: G.fromHex(h), ownRule: Number.isInteger(own) && own >= 0 && own < 1024 ? own : G.ruleFromDigest(G.fromHex(h)) });
    const g = Number(p.get("g"));
    if (g > 0) { clock.g = Math.min(g, maxLast()); clock.playing = false; requestFrame(); }
    return true;
  }

  // ---------- exports ----------
  const slug = () => (source ? source.kind : "life");
  function exportFrames(tile, loopOnly) {
    const frames = look.exposure ? tile.derived.exposure : tile.frames;
    const f = tile.fate;
    if (loopOnly && f && f.kind === "oscillating") return frames.slice(f.generation, f.generation + f.period);
    const end = f && f.kind !== "changing" ? Math.min(frames.length, f.generation + (f.period || 1) * 3 + 2) : frames.length;
    return frames.slice(0, end);
  }
  function exportLook(tile) { return { ...look, wrap: tileWraps(tile), age: null, trail: null }; }
  const EXPORTS = [
    ["png", "PNG", "picture at screen size"],
    ["a4", "PNG A4", "300 dpi, 2414 px"],
    ["poster", "PNG poster", "3976 px"],
    ["svg", "SVG", "vector: squares, melted outline or contours"],
    ["mark", "identity mark", "SVG with who, rule and fate"],
    ["chart", "knit chart", "one square per stitch"],
    ["seamless", "seamless 3×3", "repeat pattern; needs wrapping edges"],
    ["gif", "GIF", "the whole life"],
    ["gifloop", "GIF loop", "one cycle of an oscillator"],
    ["video", "video", "recorded in real time"],
  ];
  document.querySelectorAll("details.export").forEach((det) => {
    const tile = tiles[det.dataset.tile];
    const grid = document.createElement("div");
    grid.className = "export-grid";
    for (const [kind, label, title] of EXPORTS) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = label; b.title = title; b.dataset.kind = kind;
      b.addEventListener("click", () => runExport(tile, kind, b));
      grid.append(b);
    }
    const note = document.createElement("span");
    note.className = "dim"; note.textContent = "Made in your browser; nothing is uploaded.";
    grid.append(note);
    det.append(grid);
    det.addEventListener("toggle", () => refreshExportButtons(det, tile));
  });
  function refreshAllExportButtons() {
    document.querySelectorAll("details.export").forEach((det) => refreshExportButtons(det, tiles[det.dataset.tile]));
  }
  function refreshExportButtons(det, tile) {
    const running = tile.frames && !(tile.key === "draw" && tile.editing);
    det.querySelectorAll("button").forEach((b) => {
      const k = b.dataset.kind;
      b.disabled = (k === "seamless" && !tileWraps(tile)) ||
        (["gif", "gifloop", "video"].includes(k) && !running) ||
        (k === "gifloop" && !(tile.fate && tile.fate.kind === "oscillating"));
    });
  }
  async function runExport(tile, kind, button) {
    const frame = shownFrame(tile);
    const { gi } = tile.frames && !(tile.key === "draw" && tile.editing) ? tileView(tile) : { gi: 0 };
    const name = (ext, extra = "") => `game-of-life_${tile.key}_${slug()}${extra}_g${gi}.${ext}`;
    const lk = exportLook(tile);
    const ruleText = tile.key === "rule" ? `rule ${source.ownRule} (totalistic)` : ruleLabel(council);
    const fateText = tile.fate && !(tile.key === "draw" && tile.editing) ? (tile.key === "rule" ? `generation ${gi}` : describeFate(tile.fate)) : "a drawn start";
    const label = button.textContent;
    button.disabled = true; button.textContent = "making…";
    await new Promise((r) => setTimeout(r, 30));
    try {
      if (kind === "png") await X.png(frame, N, lk, 6, name("png"));
      else if (kind === "a4") await X.png(frame, N, lk, 34, name("png", "_A4"));
      else if (kind === "poster") await X.png(frame, N, lk, 56, name("png", "_poster"));
      else if (kind === "svg") X.svg(frame, N, lk, name("svg"), `${$("who").textContent} · ${ruleText}`);
      else if (kind === "mark") X.mark(frame, N, lk, name("svg", "_mark"), [$("who").textContent.replace(/ · fingerprint.*| · seed.*/, ""), `${ruleText} · ${fateText}`, "what determines us? · Game of Life"]);
      else if (kind === "chart") X.chart(frame, N, lk, name("svg", "_chart"), `${$("who").textContent} · ${ruleText} · generation ${gi}`);
      else if (kind === "seamless") await X.seamless(frame, N, lk, name("png", "_seamless"));
      else if (kind === "gif") X.gif(exportFrames(tile, false), N, lk, name("gif"), BASE_MS, 4, 2);
      else if (kind === "gifloop") X.gif(exportFrames(tile, true), N, lk, name("gif", "_loop"), BASE_MS * 2, 4, 2);
      else if (kind === "video") {
        button.textContent = "recording…";
        await new Promise((ok) => X.video(exportFrames(tile, false), N, lk, name("webm"), BASE_MS, (err) => { if (err) announce(err); ok(); }));
      }
    } finally {
      button.textContent = label; button.disabled = false;
    }
  }

  // ---------- space-time view ----------
  function drawSpacetime() {
    const tile = tiles[$("spacetime-tile").value];
    const c = $("spacetime-canvas");
    lastSpacetimeGen = Math.floor(clock.g);
    if (!tile.frames || (tile.key === "draw" && tile.editing)) {
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#8a8a8a"; ctx.font = "16px Helvetica, Arial, sans-serif";
      ctx.fillText("run the drawing first", 24, 40);
      return;
    }
    R.drawSpaceTime(c, tile.frames, N, { palette: look.palette, generation: tileView(tile).gi, age: look.age });
  }
  $("spacetime-toggle").addEventListener("click", (e) => {
    const open = $("spacetime").hidden;
    $("spacetime").hidden = !open;
    e.currentTarget.setAttribute("aria-expanded", String(open));
    if (open) { drawSpacetime(); $("spacetime").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }
  });
  $("spacetime-tile").addEventListener("change", drawSpacetime);
  $("spacetime-png").addEventListener("click", () => $("spacetime-canvas").toBlob((b) => X.save(b, `game-of-life_spacetime_${slug()}.png`)));

  // ---------- keyboard ----------
  document.addEventListener("keydown", (e) => {
    // form controls and the drawing tile keep their own keys
    if (e.target.closest && e.target.closest("input, textarea, select, button, summary, canvas.drawable")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === " ") { e.preventDefault(); togglePlay(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if (e.key === "]") { clock.speed = Math.min(4, clock.speed * 2); $("speed").value = String(clock.speed); }
    else if (e.key === "[") { clock.speed = Math.max(0.5, clock.speed / 2); $("speed").value = String(clock.speed); }
    else if (e.key === "Home") { e.preventDefault(); restartClock(); }
  });

  // ---------- what your browser told this page ----------
  const tbody = $("signals");
  for (const [k, v] of signals) {
    const tr = document.createElement("tr");
    const th = document.createElement("th"); th.textContent = k;
    const td = document.createElement("td"); td.textContent = v;
    tr.append(th, td);
    tbody.append(tr);
  }
  $("disclosure").innerHTML =
    `This page reads <strong>${signals.length} things your browser tells every website</strong>. ` +
    `Nothing leaves your device: once the page has loaded it makes no network requests, which you can check in your browser's network panel. ` +
    `A link copied from here holds a hash of the seed, never these values.`;
  const noise = S.detectNoise();
  $("noise").innerHTML = noise.noisy
    ? `<strong>Your browser adds noise to what it reveals</strong>${noise.flatPixelsChanged ? ` (${noise.flatPixelsChanged} pixels of a flat test colour came back changed)` : ""}. ` +
      `Its "how it draws text" value, and with it your life, may change from one visit to the next. Your browser is lying on your behalf, and that is part of what does not determine you.`
    : `This browser read back a flat test colour exactly, so it doesn't seem to blur what canvases reveal. Your life should stay the same between visits unless your setup changes. Some browsers (Safari 26, Firefox and Brave with protections on) add noise instead.`;
  $("twins").innerHTML =
    `<strong>You may have twins.</strong> Anyone whose browser reports these same ${signals.length} values lives exactly this life. ` +
    `How many share it depends on the setup: in Mozilla's 2025 study of about 25 million Firefox users, between 9% and 76% had a fingerprint no one else shared, depending on how it was measured ` +
    `(<a href="https://fingerprinting.study/" rel="noopener">fingerprinting.study</a>). A room of identical laptops is a family of twins.`;
  function drawCertificate() {
    const box = $("certificate");
    box.textContent = "";
    for (const { label, id } of S.withoutEach(signals)) {
      const frames = G.evolveLife(G.startFromId(id));
      const f = G.fate(frames), last = frames[frames.length - 1];
      const c = document.createElement("canvas");
      c.width = c.height = N;
      const ctx = c.getContext("2d"), img = ctx.createImageData(N, N);
      for (let i = 0; i < N * N; i++) { const v = last[i] ? 0 : 255; img.data.set([v, v, v, 255], i * 4); }
      ctx.putImageData(img, 0, 0);
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", `without your ${label}: ${describeFate(f)}`);
      const fig = document.createElement("figure");
      const p = document.createElement("p");
      p.innerHTML = `without your <strong></strong>: `;
      p.querySelector("strong").textContent = label;
      p.append(describeFate(f));
      fig.append(c, p);
      box.append(fig);
    }
  }

  // ---------- start ----------
  syncLookInputs();
  syncRuleInputs();
  if (!restoreFromLink()) showMachine();
  drawCertificate();
  requestFrame();
})();
