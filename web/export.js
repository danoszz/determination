// Exports for designers: PNG (screen, A4, poster, seamless repeat), SVG (cells, melted outlines,
// contours), identity mark, knit/cross-stitch chart, GIF and video.
// Everything is made in the browser; nothing is uploaded. No libraries: the GIF encoder is below.
(function (root) {
  "use strict";
  const R = root.GameOfLifeRender;

  function save(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const hex = (rgb) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const canvasBlob = (canvas) => new Promise((ok) => canvas.toBlob(ok, "image/png"));

  // ---- PNG ----
  // scale: pixels per cell. A4 at 300 dpi ~ 34 px/cell (2414 px); poster ~ 56 (3976 px, under
  // Safari's long-standing 16.7 MP canvas cap).
  async function png(frame, n, opts, scale, filename) {
    const canvas = document.createElement("canvas");
    R.createTileRenderer(canvas, n, scale).draw(frame, null, 0, { ...opts, border: false, overlay: null });
    save(await canvasBlob(canvas), filename);
  }

  // Seamless repeat: only for tiles whose edges wrap (the world is a torus).
  async function seamless(frame, n, opts, filename, repeat = 3, scale = 12) {
    const tile = document.createElement("canvas");
    R.createTileRenderer(tile, n, scale).draw(frame, null, 0, { ...opts, wrap: true, border: false, overlay: null });
    const out = document.createElement("canvas");
    out.width = out.height = tile.width * repeat;
    const ctx = out.getContext("2d");
    for (let y = 0; y < repeat; y++) for (let x = 0; x < repeat; x++) ctx.drawImage(tile, x * tile.width, y * tile.height);
    save(await canvasBlob(out), filename);
  }

  // ---- SVG ----
  const UNIT = 10;  // SVG units per cell
  function svgShapes(frame, n, opts) {
    const pal = R.paletteOf(opts);
    const style = opts.style || "crisp";
    if (style === "crisp") {
      let d = "";
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!frame[r * n + c]) continue;
          let e = c;
          while (e + 1 < n && frame[r * n + e + 1]) e++;
          d += `M${c * UNIT} ${r * UNIT}h${(e - c + 1) * UNIT}v${UNIT}h${-(e - c + 1) * UNIT}z`;
          c = e;
        }
      }
      return `<path fill="${hex(pal.fg)}" d="${d}"/>`;
    }
    const s = 8, m = n * s;
    const field = R.computeField(frame, null, 0, opts, n, s);
    const toPath = (loops) => loops.map((loop) =>
      "M" + loop.map(([x, y]) => `${(x / s * UNIT).toFixed(2)} ${(y / s * UNIT).toFixed(2)}`).join("L") + "Z").join("");
    if (field.lines) {
      return field.lines.map((level) =>
        `<path fill="none" stroke="${hex(pal.fg)}" stroke-width="0.6" stroke-linejoin="round" d="${toPath(R.marchingSquares(field.values, m, level))}"/>`).join("");
    }
    return `<path fill="${hex(pal.fg)}" fill-rule="evenodd" d="${toPath(R.marchingSquares(field.values, m, field.threshold))}"/>`;
  }

  function svg(frame, n, opts, filename, title) {
    const pal = R.paletteOf(opts);
    const size = n * UNIT;
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">` +
      `<title>${esc(title)}</title><rect width="${size}" height="${size}" fill="${hex(pal.bg)}"/>${svgShapes(frame, n, opts)}</svg>`;
    save(new Blob([doc], { type: "image/svg+xml" }), filename);
  }

  // Identity mark: the pattern in a fixed frame, with who / rule / fate set underneath.
  function mark(frame, n, opts, filename, lines) {
    const pal = R.paletteOf(opts);
    const size = n * UNIT, pad = 40, W = size + 2 * pad, H = size + 2 * pad + 22 * lines.length + 10;
    const text = lines.map((t, i) =>
      `<text x="${pad}" y="${size + 2 * pad + 4 + i * 22}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="${i ? 13 : 16}" fill="${hex(pal.fg)}"${i ? ' opacity="0.65"' : ""}>${esc(t)}</text>`).join("");
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<rect width="${W}" height="${H}" fill="${hex(pal.bg)}"/>` +
      `<g transform="translate(${pad} ${pad})"><rect width="${size}" height="${size}" fill="none" stroke="${hex(pal.fg)}" stroke-width="2"/>${svgShapes(frame, n, opts)}</g>${text}</svg>`;
    save(new Blob([doc], { type: "image/svg+xml" }), filename);
  }

  // Knitting / cross-stitch chart: one square per stitch, rows numbered from the bottom right
  // (knitting is read right to left, bottom to top), heavier lines every 10 stitches.
  function chart(frame, n, opts, filename, title) {
    const pal = R.paletteOf(opts);
    const u = 12, pad = 36, W = n * u + 2 * pad, H = n * u + 2 * pad + 40;
    let cells = "", grid = "", labels = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      if (frame[r * n + c]) cells += `<rect x="${pad + c * u}" y="${pad + r * u}" width="${u}" height="${u}"/>`;
    for (let k = 0; k <= n; k++) {
      const heavy = (n - k) % 10 === 0;
      const w = heavy ? 1.2 : 0.4;
      grid += `<line x1="${pad + k * u}" y1="${pad}" x2="${pad + k * u}" y2="${pad + n * u}" stroke-width="${w}"/>`;
      grid += `<line x1="${pad}" y1="${pad + k * u}" x2="${pad + n * u}" y2="${pad + k * u}" stroke-width="${w}"/>`;
    }
    for (let k = 1; k <= n; k++) {
      if (k % 5 && k !== 1) continue;
      labels += `<text x="${pad + n * u + 6}" y="${pad + (n - k) * u + u - 2}">${k}</text>`;
      labels += `<text x="${pad + (n - k) * u + 1}" y="${pad + n * u + 14}">${k}</text>`;
    }
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Helvetica, Arial, sans-serif" font-size="8">` +
      `<rect width="${W}" height="${H}" fill="#fff"/><text x="${pad}" y="22" font-size="12">${esc(title)}</text>` +
      `<g fill="${hex(pal.fg)}">${cells}</g><g stroke="#888">${grid}</g><g fill="#555">${labels}</g>` +
      `<text x="${pad}" y="${H - 10}" font-size="10">filled square = contrast colour, empty = main colour · ${n} × ${n} stitches · row 1 at the bottom, read right to left</text></svg>`;
    save(new Blob([doc], { type: "image/svg+xml" }), filename);
  }

  // ---- GIF (GIF89a, LZW written out here) ----
  function encodeGIF(width, height, frames, palette, delayCs) {
    const bytes = [];
    const u16 = (v) => bytes.push(v & 255, (v >> 8) & 255);
    let bits = 1;
    while ((1 << bits) < palette.length) bits++;
    const size = 1 << bits;
    bytes.push(..."GIF89a".split("").map((c) => c.charCodeAt(0)));
    u16(width); u16(height);
    bytes.push(0x80 | ((bits - 1) << 4) | (bits - 1), 0, 0);
    for (let i = 0; i < size; i++) bytes.push(...(palette[i] || [0, 0, 0]));
    bytes.push(0x21, 0xff, 0x0b, ..."NETSCAPE2.0".split("").map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0);
    const minCode = Math.max(2, bits);
    for (const [k, indices] of frames.entries()) {
      bytes.push(0x21, 0xf9, 4, 0x04); u16(Array.isArray(delayCs) ? delayCs[k] : delayCs); bytes.push(0, 0);
      bytes.push(0x2c); u16(0); u16(0); u16(width); u16(height); bytes.push(0);
      bytes.push(minCode);
      const data = lzw(indices, minCode);
      for (let i = 0; i < data.length; i += 255) {
        const chunk = data.subarray(i, i + 255);
        bytes.push(chunk.length, ...chunk);
      }
      bytes.push(0);
    }
    bytes.push(0x3b);
    return new Uint8Array(bytes);
  }

  function lzw(indices, minCode) {
    const out = [];
    let cur = 0, shift = 0;
    const emit = (code, sizeBits) => {
      cur |= code << shift; shift += sizeBits;
      while (shift >= 8) { out.push(cur & 255); cur >>>= 8; shift -= 8; }
    };
    const clear = 1 << minCode, eoi = clear + 1;
    let codeSize = minCode + 1, next = eoi + 1;
    let table = new Map();
    emit(clear, codeSize);
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 8) | k;
      const hit = table.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      emit(prefix, codeSize);
      if (next === 4096) {
        emit(clear, codeSize);
        next = eoi + 1; codeSize = minCode + 1; table = new Map();
      } else {
        if (next >= (1 << codeSize)) codeSize++;
        table.set(key, next++);
      }
      prefix = k;
    }
    emit(prefix, codeSize);
    emit(eoi, codeSize);
    if (shift > 0) out.push(cur & 255);
    return Uint8Array.from(out);
  }

  // Quantise a rendered RGBA canvas onto a 16-step ramp from background to foreground colour.
  function rampIndices(imageData, pal, levels) {
    const [br, bg, bb] = pal.bg, [fr, fg, fb] = pal.fg;
    const dr = fr - br, dg = fg - bg, db = fb - bb, len2 = dr * dr + dg * dg + db * db || 1;
    const d = imageData.data, out = new Uint8Array(d.length / 4);
    for (let i = 0, p = 0; p < d.length; i++, p += 4) {
      const t = ((d[p] - br) * dr + (d[p + 1] - bg) * dg + (d[p + 2] - bb) * db) / len2;
      out[i] = Math.max(0, Math.min(levels - 1, Math.round(t * (levels - 1))));
    }
    return out;
  }

  // frames: the generations to include; inBetween: blended frames between generations (melt only)
  function gif(frames, n, opts, filename, msPerGeneration, scale = 4, inBetween = 0) {
    const pal = R.paletteOf(opts);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });  // read back every frame
    const renderer = R.createTileRenderer(canvas, n, scale);
    const levels = 16;
    const palette = Array.from({ length: levels }, (_, k) => pal.bg.map((v, i) => Math.round(v + (pal.fg[i] - v) * k / (levels - 1))));
    const out = [];
    const steps = opts.style === "crisp" ? 0 : inBetween;
    for (let g = 0; g < frames.length; g++) {
      for (let k = 0; k <= steps; k++) {
        if (k > 0 && g === frames.length - 1) break;
        renderer.draw(frames[g], k ? frames[g + 1] : null, k / (steps + 1), { ...opts, border: false, overlay: null, age: null, trail: null });
        out.push(rampIndices(ctx.getImageData(0, 0, canvas.width, canvas.height), pal, levels));
      }
    }
    const delay = Math.max(2, Math.round(msPerGeneration / (steps + 1) / 10));
    save(new Blob([encodeGIF(canvas.width, canvas.height, out, palette, delay)], { type: "image/gif" }), filename);
    return out.length;
  }

  // ---- video: the browser's own MediaRecorder, played in real time ----
  function video(frames, n, opts, filename, msPerGeneration, onDone) {
    const type = ["video/webm;codecs=vp9", "video/webm", "video/mp4"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!type) { onDone && onDone("this browser cannot record video"); return; }
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;left:-10000px;top:0";
    document.body.append(canvas);
    const renderer = R.createTileRenderer(canvas, n, 6);
    const stream = canvas.captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 });
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      canvas.remove();
      save(new Blob(chunks, { type }), filename.replace(/\.\w+$/, type.includes("mp4") ? ".mp4" : ".webm"));
      onDone && onDone(null);
    };
    recorder.start();
    const t0 = performance.now(), last = frames.length - 1;
    const total = last * msPerGeneration + 600;  // hold the final frame briefly
    // animation-frame timestamps can be a little earlier than t0, so clamp at generation 0
    (function tick(now) {
      try {
        const pos = Math.max(0, Math.min(last, (now - t0) / msPerGeneration));
        const g = Math.floor(pos);
        renderer.draw(frames[g], g < last ? frames[g + 1] : null, g < last ? pos - g : 0, { ...opts, border: false, overlay: null });
      } catch (err) {
        recorder.stop();
        throw err;
      }
      if (now - t0 < total) requestAnimationFrame(tick); else recorder.stop();
    })(t0);
  }

  root.GameOfLifeExport = { save, png, seamless, svg, mark, chart, gif, video, encodeGIF };
})(typeof globalThis !== "undefined" ? globalThis : this);
