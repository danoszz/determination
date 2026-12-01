// Drawing a tile. Only the look changes here, never the life: every style is drawn from the
// same binary Life frames.
//
// Styles (each builds a smooth "field" from the grid and draws where it passes a threshold):
//   crisp     squares, as computed
//   metaballs each live cell sends out a normalised Gaussian glow; glows add up and are cut at
//             0.5, so cells flow together but outlines stay on the true cell boundary. A small
//             dot per live cell keeps lone cells visible at high melt.
//   rigid     signed distance to each square, joined with a smooth minimum (Inigo Quilez):
//             squares stay exact, only the gaps between neighbours fill in.
//   contours  topographic lines through the metaball field.
// "weight" lowers the threshold, for a deliberately fat, liquid look.
(function (root) {
  "use strict";

  // Palettes: background, ink, accent (age colouring on the page, a visitor's lineage on the wall).
  // "source" says where each one comes from.
  const PALETTES = {
    // the piece's own
    paper:     { name: "paper",     group: "classic", bg: [255, 255, 255], fg: [0, 0, 0],       accent: [214, 69, 43],  source: "the 2023 tiles: black cells on white" },
    night:     { name: "night",     group: "classic", bg: [0, 0, 0],       fg: [255, 255, 255], accent: [255, 210, 63], source: "the 2023 slides: white on black" },
    blueprint: { name: "blueprint", group: "classic", bg: [31, 63, 168],   fg: [242, 245, 255], accent: [158, 201, 255], source: "engineering blueprints" },
    riso:      { name: "riso",      group: "classic", bg: [244, 239, 228], fg: [255, 62, 138],  accent: [27, 77, 216],  source: "risograph fluorescent pink and blue" },
    moss:      { name: "moss",      group: "classic", bg: [233, 236, 223], fg: [35, 64, 43],    accent: [180, 138, 44], source: "lichen and moss" },
    // neon
    neon:      { name: "neon",        group: "neon", bg: [7, 1, 15],    fg: [255, 43, 214], accent: [0, 240, 255],  source: "neon tubes: magenta and cyan" },
    acid:      { name: "acid",        group: "neon", bg: [4, 4, 4],     fg: [198, 255, 0],  accent: [255, 46, 136], source: "acid-house flyers: lime and hot pink" },
    vapor:     { name: "vapor",       group: "neon", bg: [27, 10, 51],  fg: [60, 245, 255], accent: [255, 122, 217], source: "vaporwave dusk" },
    laser:     { name: "laser",       group: "neon", bg: [0, 0, 0],     fg: [255, 31, 61],  accent: [255, 225, 77], source: "laser shows: red beams, yellow sparks" },
    uv:        { name: "ultraviolet", group: "neon", bg: [12, 0, 38],   fg: [157, 77, 255], accent: [57, 255, 20],  source: "black light and fluorescent green" },
    // science
    phosphor:  { name: "P1 phosphor", group: "science", bg: [1, 10, 3],     fg: [57, 255, 106], accent: [214, 255, 224], source: "green P1 phosphor of oscilloscopes and early terminals" },
    amber:     { name: "P3 amber",    group: "science", bg: [20, 9, 0],     fg: [255, 176, 0],  accent: [255, 240, 194], source: "amber P3 phosphor terminals" },
    cyanotype: { name: "cyanotype",   group: "science", bg: [18, 58, 115],  fg: [242, 246, 251], accent: [168, 200, 236], source: "Anna Atkins's cyanotype photograms of algae, 1843" },
    viridis:   { name: "viridis",     group: "science", bg: [68, 1, 84],    fg: [253, 231, 37], accent: [33, 145, 140], source: "viridis, the perceptual colour map used in scientific plots (2015)" },
    inferno:   { name: "inferno",     group: "science", bg: [0, 0, 4],      fg: [252, 255, 164], accent: [249, 142, 9], source: "inferno, a perceptual colour map for heat and intensity" },
    // early computer art, after H. W. Franke, "Computers and Visual Art", Leonardo 4 (1971)
    oscillograph: { name: "oscillograph", group: "computer art 1952–70", bg: [4, 6, 10],     fg: [232, 244, 255], accent: [127, 184, 255], source: "Laposky's Oscillons (1952) and Franke's oscilloscope graphics (1961/62)" },
    plotter:   { name: "plotter",     group: "computer art 1952–70", bg: [243, 239, 228], fg: [22, 22, 22],   accent: [179, 38, 30],   source: "pen-plotter drawings by Nake and Nees: black ink on paper, a red pen" },
    lattice:   { name: "lattice",     group: "computer art 1952–70", bg: [239, 233, 200], fg: [29, 47, 138],  accent: [201, 181, 42],  source: "A. Lecci, 'Lattice' (1969): blue and ochre plotter lines on cream" },
    shift:     { name: "shift",       group: "computer art 1952–70", bg: [10, 10, 15],    fg: [159, 182, 224], accent: [217, 160, 168], source: "A. Lecci, 'Shift' (1970): pale blue and rose on black" },
    // graphic arts
    bauhaus:   { name: "Bauhaus",     group: "graphic arts", bg: [239, 231, 212], fg: [20, 20, 20],  accent: [208, 40, 30],  source: "Bauhaus print: black and red on cream" },
    destijl:   { name: "De Stijl",    group: "graphic arts", bg: [246, 243, 234], fg: [27, 27, 27],  accent: [42, 85, 166],  source: "De Stijl: black lines, primary blue" },
    ukiyoe:    { name: "ukiyo-e",     group: "graphic arts", bg: [239, 228, 204], fg: [28, 58, 99],  accent: [212, 72, 42],  source: "ukiyo-e woodblock prints: Prussian blue and vermilion" },
    swiss:     { name: "Swiss",       group: "graphic arts", bg: [255, 255, 255], fg: [0, 0, 0],     accent: [227, 6, 19],   source: "International Typographic Style: black, white and signal red" },
  };
  // A piece uses at most three colours: ground, life and accent. opts.colors (chosen freely)
  // overrides a named palette.
  const paletteOf = (opts) => opts.colors || PALETTES[opts.palette] || PALETTES.paper;
  const toHex = (rgb) => rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const fromHex = (hex) => /^[0-9a-f]{6}$/i.test(hex || "") ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null;
  // "0b0221-ff2bd6-00f0ff" <-> { bg, fg, accent }, used in share and take-home links
  const encodeColors = (c) => [c.bg, c.fg, c.accent].map(toHex).join("-");
  function decodeColors(text) {
    const parts = String(text || "").split("-").map(fromHex);
    return parts.length === 3 && parts.every(Boolean) ? { name: "custom", group: "custom", bg: parts[0], fg: parts[1], accent: parts[2], source: "chosen colours" } : null;
  }
  const STYLES = ["crisp", "metaballs", "rigid", "contours"];
  const DOT_RADIUS = 0.32;           // cells
  const SLOPE = 0.96;                // field units per cell for dots and distances
  const CONTOUR_LEVELS = [0.2, 0.35, 0.5, 0.65, 0.8];

  const sigmaFor = (melt) => 0.3 + 0.6 * melt;           // glow width in cells
  const blendFor = (melt) => 0.6 * melt;                 // smooth-min width in cells
  const thresholdFor = (weight) => 0.5 - 0.35 * weight;
  const edgeFor = (s) => 0.08 * 6 / s;                   // anti-aliasing band, ~1 px wide

  // ---- metaball glow: normalised, separable Gaussian ----
  function weightTable(n, s, sigma, wrap) {
    const reach = Math.ceil(3 * sigma);
    let z = 0;
    for (let k = -reach; k <= reach; k++) z += Math.exp(-k * k / (2 * sigma * sigma));
    const table = [];
    for (let i = 0; i < n * s; i++) {
      const u = (i + 0.5) / s - 0.5;
      const cells = [], weights = [];
      for (let c = Math.ceil(u - reach); c <= Math.floor(u + reach); c++) {
        let cc = c;
        if (cc < 0 || cc >= n) { if (!wrap) continue; cc = ((cc % n) + n) % n; }
        const d = u - c;
        cells.push(cc);
        weights.push(Math.exp(-d * d / (2 * sigma * sigma)) / z);
      }
      table.push({ cells: Int32Array.from(cells), weights: Float32Array.from(weights) });
    }
    return table;
  }

  function glowField(frame, n, s, table) {
    const m = n * s;
    const tmp = new Float32Array(n * m), out = new Float32Array(m * m);
    for (let r = 0; r < n; r++) {
      const row = r * n;
      for (let i = 0; i < m; i++) {
        const { cells, weights } = table[i];
        let v = 0;
        for (let k = 0; k < cells.length; k++) v += frame[row + cells[k]] * weights[k];
        tmp[r * m + i] = v;
      }
    }
    for (let j = 0; j < m; j++) {
      const { cells, weights } = table[j];
      const o = j * m;
      for (let k = 0; k < cells.length; k++) {
        const w = weights[k], t = cells[k] * m;
        if (!w) continue;
        for (let i = 0; i < m; i++) out[o + i] += tmp[t + i] * w;
      }
    }
    return out;
  }

  // ---- rigid: smooth union of square distance fields, as a field (0.5 on the outline) ----
  function rigidField(frame, n, s, k, wrap) {
    const m = n * s;
    const out = new Float32Array(m * m);
    for (let y = 0; y < m; y++) {
      const v = (y + 0.5) / s - 0.5, rc = Math.round(v);
      for (let x = 0; x < m; x++) {
        const u = (x + 0.5) / s - 0.5, cc = Math.round(u);
        let sd = 2, first = true;
        for (let r = rc - 1; r <= rc + 1; r++) {
          let rr = r;
          if (rr < 0 || rr >= n) { if (!wrap) continue; rr = (rr + n) % n; }
          for (let c = cc - 1; c <= cc + 1; c++) {
            let cw = c;
            if (cw < 0 || cw >= n) { if (!wrap) continue; cw = (cw + n) % n; }
            if (!frame[rr * n + cw]) continue;
            const qx = Math.abs(u - c) - 0.5, qy = Math.abs(v - r) - 0.5;
            const b = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
            if (first) { sd = b; first = false; }
            else if (k > 0) {
              const h = Math.max(k - Math.abs(sd - b), 0) / k;
              sd = Math.min(sd, b) - h * h * k * 0.25;
            } else sd = Math.min(sd, b);
          }
        }
        out[y * m + x] = 0.5 - sd * SLOPE;
      }
    }
    return out;
  }

  // Field cache per renderer, keyed by frame object + settings.
  function makeCache(limit) {
    const map = new Map();
    return (frame, sig, build) => {
      const key = frame;
      const hit = map.get(key);
      if (hit && hit.sig === sig) return hit.value;
      const value = build();
      map.delete(key);
      map.set(key, { sig, value });
      if (map.size > limit) map.delete(map.keys().next().value);
      return value;
    };
  }

  // The scalar field a style draws from, at s samples per cell. Shared by screen and SVG export.
  // Returns { values, threshold, lines } where lines = contour levels (for "contours").
  function computeField(frameA, frameB, blend, opts, n, s, cache) {
    const m = n * s;
    const style = opts.style || "crisp";
    const wrap = !!opts.wrap;
    const threshold = thresholdFor(opts.weight || 0);
    const cached = cache || ((f, sig, build) => build());
    const mix = (fa, fb) => {
      if (!fb || blend <= 0) return fa;
      const out = new Float32Array(fa.length);
      for (let i = 0; i < fa.length; i++) out[i] = fa[i] + (fb[i] - fa[i]) * blend;
      return out;
    };
    if (style === "rigid") {
      const k = blendFor(opts.melt || 0);
      const sig = `rigid:${k}:${wrap}:${s}`;
      const fa = cached(frameA, sig, () => rigidField(frameA, n, s, k, wrap));
      const fb = frameB && blend > 0 ? cached(frameB, sig, () => rigidField(frameB, n, s, k, wrap)) : null;
      return { values: mix(fa, fb), threshold };
    }
    if (style === "metaballs" || style === "contours") {
      const sigma = sigmaFor(opts.melt || 0);
      const sig = `glow:${sigma}:${wrap}:${s}`;
      let table = null;
      const build = (f) => () => glowField(f, n, s, table || (table = weightTable(n, s, sigma, wrap)));
      const ga = cached(frameA, sig, build(frameA));
      const gb = frameB && blend > 0 ? cached(frameB, sig, build(frameB)) : null;
      const g = mix(ga, gb);
      if (style === "contours") return { values: g, threshold: 0.5, lines: CONTOUR_LEVELS };
      // union with a small dot per live cell (shrinking/growing while cells die/are born)
      const values = g === ga ? new Float32Array(ga) : g;
      for (let y = 0; y < m; y++) {
        const r = (y / s) | 0, dy = (y + 0.5) / s - 0.5 - r;
        for (let x = 0; x < m; x++) {
          const c = (x / s) | 0, cell = r * n + c;
          const a = frameA[cell], b = frameB ? frameB[cell] : a;
          if (!a && !(b && blend > 0)) continue;
          const rho = DOT_RADIUS * (a && (!frameB || b) ? 1 : a ? 1 - blend : blend);
          const d = Math.hypot((x + 0.5) / s - 0.5 - c, dy);
          const dot = threshold + (rho - d) * SLOPE;
          const i = y * m + x;
          if (dot > values[i]) values[i] = dot;
        }
      }
      return { values, threshold };
    }
    // crisp
    const values = new Float32Array(m * m);
    for (let y = 0; y < m; y++) {
      const r = (y / s) | 0;
      for (let x = 0; x < m; x++) values[y * m + x] = frameA[r * n + ((x / s) | 0)];
    }
    return { values, threshold: 0.5, crisp: true };
  }

  function createTileRenderer(canvas, n, scale = 6) {
    const s = scale, m = n * s;
    canvas.width = canvas.height = m;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(m, m);
    const px = img.data;
    const cache = makeCache(6);

    // opts: { style, melt, weight, palette, wrap, border, age, ageMax, trail, overlay }
    function draw(frameA, frameB, blend, opts) {
      const pal = paletteOf(opts);
      const field = computeField(frameA, frameB, blend, opts, n, s, cache);
      const { values, threshold, lines, crisp } = field;
      const e = edgeFor(s);
      const age = opts.age, ageMax = opts.ageMax || 30, trail = opts.trail;
      const [br, bg_, bb] = pal.bg, [fr, fg, fb] = pal.fg, [ar, ag, ab] = pal.accent;
      for (let y = 0; y < m; y++) {
        const r = (y / s) | 0;
        const edgeRow = opts.border && (r === 0 || r === n - 1);
        for (let x = 0; x < m; x++) {
          const i = y * m + x, c = (x / s) | 0, cell = r * n + c;
          const f = values[i];
          let a;
          if (crisp) a = f;
          else if (lines) {
            a = 0;
            for (const level of lines) {
              const dist = Math.abs(f - level);
              const t = 1 - Math.min(1, Math.max(0, (dist - 0.018) / e));
              if (t > a) a = t;
            }
          } else {
            let t = (f - threshold + e) / (2 * e);
            a = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
          }
          if (edgeRow || (opts.border && (c === 0 || c === n - 1))) a = 1;
          let R = br, Gc = bg_, B = bb;
          if (trail && trail[cell] > 0) {
            const k = 0.22 * trail[cell];
            R += (fr - R) * k; Gc += (fg - Gc) * k; B += (fb - B) * k;
          }
          let FR = fr, FG = fg, FB = fb;
          if (age) {
            const k = Math.min(1, age[cell] / ageMax);
            FR += (ar - FR) * k; FG += (ag - FG) * k; FB += (ab - FB) * k;
          }
          const p = i * 4;
          px[p] = R + (FR - R) * a; px[p + 1] = Gc + (FG - Gc) * a; px[p + 2] = B + (FB - B) * a; px[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (opts.overlay) opts.overlay(ctx, s);
    }

    return { draw, canvas, scale: s, size: n };
  }

  // ---- marching squares: closed outlines of field >= threshold, for SVG ----
  // Samples sit at pixel centres; outside the grid counts as empty, so every loop closes.
  function marchingSquares(values, m, threshold) {
    const at = (i, j) => (i < 0 || j < 0 || i >= m || j >= m) ? -1 : values[i * m + j];
    const pos = (i, j) => [j + 0.5, i + 0.5];
    const lerp = (a, b, va, vb) => {
      const t = (threshold - va) / (vb - va);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const segments = new Map();  // edge key -> [segment ids]
    const segs = [];
    const add = (k1, p1, k2, p2) => {
      const id = segs.length;
      segs.push([k1, p1, k2, p2]);
      for (const k of [k1, k2]) { const l = segments.get(k); l ? l.push(id) : segments.set(k, [id]); }
    };
    for (let i = -1; i < m; i++) {
      for (let j = -1; j < m; j++) {
        const tl = at(i, j), tr = at(i, j + 1), brv = at(i + 1, j + 1), bl = at(i + 1, j);
        const idx = (tl >= threshold ? 8 : 0) | (tr >= threshold ? 4 : 0) | (brv >= threshold ? 2 : 0) | (bl >= threshold ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const P = { tl: pos(i, j), tr: pos(i, j + 1), br: pos(i + 1, j + 1), bl: pos(i + 1, j) };
        const E = {
          t: [`h${i},${j}`, () => lerp(P.tl, P.tr, tl, tr)],
          r: [`v${i},${j + 1}`, () => lerp(P.tr, P.br, tr, brv)],
          b: [`h${i + 1},${j}`, () => lerp(P.bl, P.br, bl, brv)],
          l: [`v${i},${j}`, () => lerp(P.tl, P.bl, tl, bl)],
        };
        const link = (x, y) => add(E[x][0], E[x][1](), E[y][0], E[y][1]());
        const centre = (tl + tr + brv + bl) / 4 >= threshold;
        switch (idx) {
          case 1: case 14: link("l", "b"); break;
          case 2: case 13: link("b", "r"); break;
          case 3: case 12: link("l", "r"); break;
          case 4: case 11: link("t", "r"); break;
          case 6: case 9: link("t", "b"); break;
          case 7: case 8: link("l", "t"); break;
          case 5: if (centre) { link("l", "t"); link("b", "r"); } else { link("l", "b"); link("t", "r"); } break;
          case 10: if (centre) { link("l", "b"); link("t", "r"); } else { link("l", "t"); link("b", "r"); } break;
        }
      }
    }
    const used = new Uint8Array(segs.length);
    const loops = [];
    for (let s0 = 0; s0 < segs.length; s0++) {
      if (used[s0]) continue;
      used[s0] = 1;
      const loop = [segs[s0][1]];
      let key = segs[s0][2], pt = segs[s0][3];
      for (;;) {
        loop.push(pt);
        const next = (segments.get(key) || []).find((id) => !used[id]);
        if (next === undefined) break;
        used[next] = 1;
        const sg = segs[next];
        if (sg[0] === key) { key = sg[2]; pt = sg[3]; } else { key = sg[0]; pt = sg[1]; }
      }
      loops.push(loop);
    }
    return loops;
  }

  // ---- space-time stack: generations piled up isometrically (Canvas 2D) ----
  function drawSpaceTime(canvas, frames, n, opts = {}) {
    const pal = paletteOf(opts);
    const upTo = Math.min(opts.generation ?? frames.length - 1, frames.length - 1);
    const step = Math.max(1, Math.ceil((upTo + 1) / 90));
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    // zoom to the part of the grid this life ever used, with a small margin
    let r0 = n, r1 = -1, c0 = n, c1 = -1;
    for (let g = 0; g <= upTo; g++) {
      const f = frames[g];
      for (let i = 0; i < n * n; i++) if (f[i]) {
        const r = (i / n) | 0, c = i % n;
        if (r < r0) r0 = r; if (r > r1) r1 = r; if (c < c0) c0 = c; if (c > c1) c1 = c;
      }
    }
    if (r1 < 0) { r0 = c0 = 0; r1 = c1 = n - 1; }
    const k0 = Math.max(r1 - r0, c1 - c0) + 3;
    const rb = Math.max(0, Math.floor((r0 + r1 - k0) / 2)), cb = Math.max(0, Math.floor((c0 + c1 - k0) / 2));
    const layers = Math.floor(upTo / step) + 1;
    // split the height between the floor and the stack of layers
    const cw = Math.min(W / (2 * k0 + 4), (H * 0.45) / k0), ch = cw / 2;
    const layerH = Math.max(1, (H - k0 * ch * 2 - 30) / Math.max(1, layers));
    const ox = W / 2, oy = H - k0 * ch - 12;
    const rgb = (c, k = 1) => `rgb(${c.map((v, i) => Math.round(pal.bg[i] + (v - pal.bg[i]) * k)).join(",")})`;
    ctx.fillStyle = rgb(pal.bg);
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = rgb(pal.fg, 0.3);
    ctx.beginPath();
    ctx.moveTo(ox, oy - k0 * ch); ctx.lineTo(ox + k0 * cw, oy); ctx.lineTo(ox, oy + k0 * ch); ctx.lineTo(ox - k0 * cw, oy); ctx.closePath();
    ctx.stroke();
    for (let L = 0, g = 0; g <= upTo; g += step, L++) {
      const f = frames[g];
      const k = 0.25 + 0.75 * (L / Math.max(1, layers - 1));
      ctx.fillStyle = opts.age ? rgb(pal.accent.map((v, i) => v + (pal.fg[i] - v) * k)) : rgb(pal.fg, k);
      const lift = L * layerH;
      for (let r = rb; r < Math.min(n, rb + k0); r++) {
        for (let c = cb; c < Math.min(n, cb + k0); c++) {
          if (!f[r * n + c]) continue;
          const x = ox + (c - cb - (r - rb)) * cw, y = oy + (c - cb + r - rb - k0) * ch - lift;
          ctx.beginPath();
          ctx.moveTo(x, y); ctx.lineTo(x + cw, y + ch); ctx.lineTo(x, y + 2 * ch); ctx.lineTo(x - cw, y + ch);
          ctx.fill();
        }
      }
    }
  }

  root.GameOfLifeRender = { PALETTES, STYLES, createTileRenderer, computeField, marchingSquares, drawSpaceTime,
                            sigmaFor, thresholdFor, paletteOf, encodeColors, decodeColors };
})(typeof globalThis !== "undefined" ? globalThis : this);
