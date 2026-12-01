// The projector view: open projection.html in a second window of the same browser (on the
// projector's display, fullscreen). The gallery wall sends each generation over a
// BroadcastChannel, which stays inside this browser on this computer.
//   ?layers=96   how many generations to stack     ?ui=1.5   label scale     ?mode=dither   1-bit look
(function () {
  "use strict";
  const P = new URLSearchParams(location.search);
  const LAYERS = Math.max(8, Math.min(200, Number(P.get("layers")) || 96));
  const ui = Number(P.get("ui")) || Math.max(1, Math.min(2, innerWidth / 1600));
  document.documentElement.style.setProperty("--ui", ui);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);

  const t3 = window.Time3D.create($("stack"), { mode: P.get("mode") === "dither" ? "dither" : "color" });
  t3.cam.pitch = 0.42; t3.cam.dist = 0.9;
  if (!t3.ok) $("waiting").textContent = "This browser has no WebGL2, which the projector view needs.";

  const layers = [];
  let size = [1, 1], colors = { bg: [0, 0, 0], fg: [255, 255, 255], accent: [255, 210, 63] };
  let last = { generation: 0, birthsToday: 0, rule: "" }, lastMessage = 0, dirty = false;

  if ("BroadcastChannel" in window) {
    new BroadcastChannel("what-determines-us").onmessage = (e) => {
      const m = e.data;
      if (!m || m.type !== "generation") return;
      if (m.w !== size[0] || m.h !== size[1]) { layers.length = 0; size = [m.w, m.h]; }   // the wall was resized
      layers.push({ cells: m.cells, lin: m.lin });
      if (layers.length > LAYERS) layers.shift();
      colors = m.colors; last = m; lastMessage = performance.now(); dirty = true;
    };
  } else {
    $("waiting").textContent = "This browser can't receive the wall (no BroadcastChannel).";
  }

  function frame(now) {
    const live = now - lastMessage < 3000;
    $("waiting").hidden = live;
    if (dirty) { t3.setLayers(layers, size[0], size[1]); dirty = false; }
    if (!reduceMotion) t3.cam.yaw += 0.0015;
    document.body.style.background = `rgb(${colors.bg.join(",")})`;
    t3.draw(Math.min(devicePixelRatio || 1, 2), colors);
    $("stats").textContent = live
      ? `${layers.length} generations · ${last.rule} · ${last.birthsToday.toLocaleString("en-US")} births by hand today`
      : "";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // a lost graphics context (driver reset) or repeated errors: start over
  $("stack").addEventListener("webglcontextlost", (e) => { e.preventDefault(); setTimeout(() => location.reload(), 2000); });
})();
