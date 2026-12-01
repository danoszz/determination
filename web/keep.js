// The take-home page: a visitor scans the QR code on the gallery wall and their piece opens here.
// The link carries the cells (RLE, optionally deflate-compressed), the rule and the look;
// it sits in the #fragment, which browsers never send to the server.
(function () {
  "use strict";
  const G = window.GameOfLife, R = window.GameOfLifeRender, X = window.GameOfLifeExport;
  const $ = (id) => document.getElementById(id);
  const N = G.SIZE, MS = 90;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // base64url + deflate-raw, matching gallery.js
  async function inflate(b64) {
    const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(stream).text();
  }

  async function start() {
    const p = new URLSearchParams(location.hash.slice(1));
    let rle = p.get("d");
    if (!rle && p.get("z")) { try { rle = await inflate(p.get("z")); } catch (e) { rle = null; } }
    if (p.get("v") !== "1" || !rle) {
      $("content").innerHTML = '<p class="error">This link is incomplete. Scan the code on the wall again, or <a href="gallery.html">open the wall</a>.</p>';
      return;
    }
    const start = G.decodeRLE(rle, N);
    const rule = G.parseRule((p.get("rule") || "B3S23").replace(/S/i, "/S")) || G.CONWAY;
    const look = {
      style: R.STYLES.includes(p.get("st")) ? p.get("st") : "metaballs",
      melt: Math.min(1, Math.max(0, Number(p.get("melt")) || 0)),
      weight: 0,
      palette: R.PALETTES[p.get("pal")] ? p.get("pal") : "night",
      colors: R.decodeColors(p.get("c")),   // the three colours chosen on the wall, if any
    };
    if (!look.colors) delete look.colors;
    if (look.melt === 0 && look.style === "metaballs") look.style = "crisp";
    const frames = G.evolveLifeLike(start, rule, G.LIFE_TIMESTEPS, N, false);
    const fate = G.fate(frames);
    const ruleName = G.ruleName(rule) || G.ruleString(rule);
    // "YYYY-MM-DD" is the wall's local date; read it as a local date, not UTC midnight
    const tm = (p.get("t") || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const when = tm ? new Date(+tm[1], +tm[2] - 1, +tm[3]) : null;
    const dateText = when && !isNaN(when) ? when.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";
    $("caption").textContent = [`Drawn on the wall${dateText ? ", " + dateText : ""}`, ruleName].join(" · ");
    const describe = (f) => ({
      died: `It died at generation ${f.generation}.`,
      still: `It settled into a still life at generation ${f.generation}.`,
      oscillating: `It settled into a period-${f.period} oscillator at generation ${f.generation}.`,
    }[f.kind] || `It is still changing after ${G.LIFE_TIMESTEPS} generations.`);

    const canvas = $("piece");
    const renderer = R.createTileRenderer(canvas, N, 6);
    let t0 = performance.now();
    const last = frames.length - 1;
    function frame(now) {
      const pos = reduceMotion ? last : Math.max(0, Math.min(last, (now - t0) / MS));
      const g = Math.floor(pos), done = g >= last;
      renderer.draw(frames[g], done ? null : frames[g + 1], done ? 0 : pos - g, { ...look, border: false });
      $("status").textContent = done ? describe(fate) : `generation ${g}`;
      if (!done) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    $("replay").addEventListener("click", () => { t0 = performance.now(); requestAnimationFrame(frame); });

    const name = (ext) => `what-determines-us_${tm ? p.get("t") : "piece"}.${ext}`;
    const busy = async (btn, fn) => { btn.disabled = true; await new Promise((r) => setTimeout(r, 30)); try { await fn(); } finally { btn.disabled = false; } };
    const shown = () => frames[Math.min(last, Math.floor((performance.now() - t0) / MS))];
    $("save-png").addEventListener("click", (e) => busy(e.currentTarget, () => X.png(reduceMotion ? frames[last] : shown(), N, look, 34, name("png"))));
    const lifeFrames = () => frames.slice(0, fate.kind !== "changing" ? Math.min(frames.length, fate.generation + (fate.period || 1) * 3 + 2) : frames.length);
    $("save-gif").addEventListener("click", (e) => busy(e.currentTarget, () => X.gif(lifeFrames(), N, look, name("gif"), MS, 4, 2)));
    $("save-video").addEventListener("click", (e) => busy(e.currentTarget, () => new Promise((ok) => X.video(lifeFrames(), N, look, name("webm"), MS, ok))));

    // the full piece, with this drawing in the drawing tile (and its own seed in the other two)
    const digest = G.idDigest("drawing:" + rle);
    const full = new URLSearchParams({ v: "1", h: G.toHex(digest), own: String(G.ruleFromDigest(digest)), rule: G.ruleString(rule).replace("/", ""),
                                       st: look.style, melt: look.melt.toFixed(2), w: "0.00", pal: look.palette, d: rle, run: "1", g: "0" });
    if (look.colors) full.set("c", R.encodeColors(look.colors));
    // the page itself takes on the piece's ground colour around the window
    document.body.style.background = `rgb(${R.paletteOf(look).bg.join(",")})`;
    $("open-full").href = "index.html#" + full.toString();
  }
  start();
})();
