// What the machine says about itself, read without permission prompts, and never sent anywhere.
(function (root) {
  "use strict";
  const G = root.GameOfLife;

  function canvasDrawing() {
    try {
      const c = document.createElement("canvas");
      c.width = 240; c.height = 60;
      const x = c.getContext("2d");
      x.textBaseline = "top";
      x.font = "16px Arial";
      x.fillStyle = "#f60"; x.fillRect(100, 1, 62, 20);
      x.fillStyle = "#069"; x.fillText("what determines us? \u{1F9EC}", 2, 15);
      x.fillStyle = "rgba(102, 204, 0, 0.7)"; x.fillText("what determines us? \u{1F9EC}", 4, 17);
      return G.toHex(G.sha256(new TextEncoder().encode(c.toDataURL()))).slice(0, 12);
    } catch (e) { return "unavailable"; }
  }

  function graphicsCard() {
    try {
      const gl = document.createElement("canvas").getContext("webgl");
      if (!gl) return "unavailable";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch (e) { return "unavailable"; }
  }

  // The order and wording of these values is part of the ID: changing them changes every life.
  function collect() {
    const nav = navigator;
    return [
      ["browser", nav.userAgent || "unknown"],
      ["platform", (nav.userAgentData && nav.userAgentData.platform) || nav.platform || "unknown"],
      ["languages", (nav.languages && nav.languages.length ? nav.languages : [nav.language]).join(", ")],
      ["time zone", Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown"],
      ["screen", `${screen.width} × ${screen.height}, ${screen.colorDepth}-bit colour`],
      ["processor threads", String(nav.hardwareConcurrency || "not shared")],
      ["memory", nav.deviceMemory ? `about ${nav.deviceMemory} GB` : "not shared by this browser"],
      ["touch points", String(nav.maxTouchPoints || 0)],
      ["graphics", graphicsCard()],
      ["how it draws text", canvasDrawing()],
      ["colour scheme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"],
    ];
  }

  const machineId = (signals) => "machine:" + signals.map(([, v]) => v).join("\n");

  // Does this browser add noise to what canvases reveal (Safari 26, Firefox and Brave protections)?
  // Two checks: a flat colour read back exactly, and the text drawing read twice.
  function detectNoise() {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "rgb(10, 200, 30)";
      x.fillRect(0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data;
      let off = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] !== 10 || d[i + 1] !== 200 || d[i + 2] !== 30) off++;
      const twice = canvasDrawing() !== canvasDrawing();
      return { noisy: off > 0 || twice, flatPixelsChanged: off, readsDiffer: twice };
    } catch (e) { return { noisy: false, error: true }; }
  }

  // The lives you'd have had: the same machine, with one signal left out.
  function withoutEach(signals) {
    return signals.map(([label], k) => ({
      label,
      id: machineId(signals.map(([l, v], j) => [l, j === k ? "" : v])),
    }));
  }

  root.GameOfLifeSignals = { collect, machineId, detectNoise, withoutEach };
})(typeof globalThis !== "undefined" ? globalThis : this);
