// The drawing tile as an editor: brushes, spray, symmetry, stamps of named patterns,
// text as a seed, undo, and keyboard drawing (arrow keys + space).
(function (root) {
  "use strict";
  const G = root.GameOfLife;

  // Well-known patterns as RLE (LifeWiki). Each was checked against its known behaviour.
  const STAMPS = {
    glider: ["glider", "bob$2bo$3o!"],
    lwss: ["lightweight spaceship", "bo2bo$o4b$o3bo$4o!"],
    rpentomino: ["R-pentomino", "b2o$2ob$bo!"],
    acorn: ["acorn", "bo5b$3bo3b$2o2b3o!"],
    diehard: ["diehard (dies at 130)", "6bob$2o6b$bo3b3o!"],
    pulsar: ["pulsar", "2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!"],
    gun: ["Gosper glider gun", "24bo11b$22bobo11b$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o14b$2o8bo3bob2o4bobo11b$10bo5bo7bo11b$11bo3bo20b$12b2o!"],
  };
  const SYMMETRIES = { none: "none", mirror: "mirror", mirror4: "mirror both ways", rot4: "4-fold turn", kaleido8: "8-fold kaleidoscope" };

  const capture = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } };

  function create({ canvas, n, onChange }) {
    const grid = new Uint8Array(n * n);
    const history = [];
    let brush = 1, tool = "paint", symmetry = "none";
    let stamp = null;          // { cells: [[r, c]], width, height }
    let hover = null, cursor = null, stroke = null, last = null;

    const changed = () => onChange && onChange();
    const snapshot = () => { history.push(grid.slice()); if (history.length > 60) history.shift(); };

    function mirrored(r, c) {
      const m = n - 1;
      const pts = {
        none: [[r, c]],
        mirror: [[r, c], [r, m - c]],
        mirror4: [[r, c], [r, m - c], [m - r, c], [m - r, m - c]],
        rot4: [[r, c], [c, m - r], [m - r, m - c], [m - c, r]],
        kaleido8: [[r, c], [r, m - c], [m - r, c], [m - r, m - c], [c, r], [c, m - r], [m - c, r], [m - c, m - r]],
      }[symmetry];
      return pts.filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n);
    }
    const set = (r, c, v) => { for (const [a, b] of mirrored(r, c)) grid[a * n + b] = v; };

    function dab(r, c, value) {
      if (tool === "spray") {
        for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++)
          if (dr * dr + dc * dc <= 10 && Math.random() < 0.18) set(r + dr, c + dc, 1);
        return;
      }
      const rad = (brush - 1) / 2;
      for (let dr = -Math.ceil(rad); dr <= Math.ceil(rad); dr++)
        for (let dc = -Math.ceil(rad); dc <= Math.ceil(rad); dc++)
          if (dr * dr + dc * dc <= (rad + 0.3) * (rad + 0.3)) set(r + dr, c + dc, value);
    }

    // Bresenham line, so fast strokes leave no gaps
    function line([r0, c0], [r1, c1], value) {
      const dr = Math.abs(r1 - r0), dc = Math.abs(c1 - c0), sr = r0 < r1 ? 1 : -1, sc = c0 < c1 ? 1 : -1;
      let err = dc - dr, r = r0, c = c0;
      for (;;) {
        dab(r, c, value);
        if (r === r1 && c === c1) break;
        const e2 = 2 * err;
        if (e2 > -dr) { err -= dr; c += sc; }
        if (e2 < dc) { err += dc; r += sr; }
      }
    }

    function stampCells(r, c) {
      if (!stamp) return [];
      const r0 = r - Math.floor(stamp.height / 2), c0 = c - Math.floor(stamp.width / 2);
      return stamp.cells.map(([a, b]) => [r0 + a, c0 + b]);
    }
    function placeStamp(r, c) {
      snapshot();
      for (const [a, b] of stampCells(r, c)) if (a >= 0 && b >= 0 && a < n && b < n) set(a, b, 1);
      changed();
    }

    function cellAt(e) {
      const rect = canvas.getBoundingClientRect();
      const c = Math.floor((e.clientX - rect.left) / rect.width * n);
      const r = Math.floor((e.clientY - rect.top) / rect.height * n);
      return [Math.max(0, Math.min(n - 1, r)), Math.max(0, Math.min(n - 1, c))];
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      capture(canvas, e);
      const cell = cellAt(e);
      cursor = null;
      if (tool === "stamp") { placeStamp(...cell); return; }
      snapshot();
      stroke = tool === "spray" ? 1 : (grid[cell[0] * n + cell[1]] ? 0 : 1);  // first cell decides paint/erase
      last = cell;
      dab(cell[0], cell[1], stroke);
      changed();
    });
    canvas.addEventListener("pointermove", (e) => {
      hover = cellAt(e);
      if (stroke === null) { if (tool === "stamp") changed(); return; }
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of events.length ? events : [e]) {
        const cell = cellAt(ev);
        line(last, cell, stroke);
        last = cell;
      }
      changed();
    });
    const end = () => { stroke = null; last = null; };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerleave", () => { hover = null; if (tool === "stamp") changed(); });

    // keyboard: arrows move a cursor, space/enter draws or stamps, R/F turn/flip the stamp
    canvas.addEventListener("keydown", (e) => {
      const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (moves[e.key]) {
        e.preventDefault(); e.stopPropagation();
        cursor = cursor || [Math.floor(n / 2), Math.floor(n / 2)];
        const step = e.shiftKey ? 5 : 1;
        cursor = [Math.max(0, Math.min(n - 1, cursor[0] + moves[e.key][0] * step)),
                  Math.max(0, Math.min(n - 1, cursor[1] + moves[e.key][1] * step))];
        hover = cursor;
        changed();
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault(); e.stopPropagation();
        cursor = cursor || [Math.floor(n / 2), Math.floor(n / 2)];
        if (tool === "stamp") placeStamp(...cursor);
        else { snapshot(); dab(cursor[0], cursor[1], grid[cursor[0] * n + cursor[1]] ? 0 : 1); changed(); }
      } else if ((e.key === "z" || e.key === "Z") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault(); e.stopPropagation(); undo();
      } else if (e.key === "r" || e.key === "R") { e.stopPropagation(); rotateStamp(); }
      else if (e.key === "f" || e.key === "F") { e.stopPropagation(); flipStamp(); }
    });
    canvas.addEventListener("blur", () => { cursor = null; changed(); });

    function undo() { if (history.length) { grid.set(history.pop()); changed(); } }
    function clear() { snapshot(); grid.fill(0); changed(); }
    function setGrid(g) { snapshot(); grid.set(g); changed(); }
    function setStamp(key, pattern) {
      if (!key) { stamp = null; tool = "paint"; changed(); return; }
      stamp = pattern || G.parsePattern(STAMPS[key][1]);
      tool = "stamp";
      changed();
    }
    function rotateStamp() {
      if (!stamp) return;
      stamp = { cells: stamp.cells.map(([r, c]) => [c, stamp.height - 1 - r]), width: stamp.height, height: stamp.width };
      changed();
    }
    function flipStamp() {
      if (!stamp) return;
      stamp = { ...stamp, cells: stamp.cells.map(([r, c]) => [r, stamp.width - 1 - c]) };
      changed();
    }

    // Letters as a starting pattern (after Wolfram's "Cellular Automaton Fonts").
    function writeText(text) {
      const t = String(text).trim();
      if (!t) return;
      const c = document.createElement("canvas");
      c.width = c.height = n;
      const x = c.getContext("2d");
      let size = 40;
      x.textAlign = "center"; x.textBaseline = "middle";
      do { x.font = `bold ${size}px Helvetica, Arial, sans-serif`; size--; } while (x.measureText(t).width > n - 6 && size > 6);
      x.fillText(t, n / 2, n / 2 + 1);
      const d = x.getImageData(0, 0, n, n).data;
      snapshot();
      for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 110) grid[i] = 1;
      changed();
    }

    // ghost stamp preview, hover outline and keyboard cursor, drawn over the rendered tile
    function overlay(ctx, s) {
      if (tool === "stamp" && stamp && hover) {
        ctx.fillStyle = "rgba(214, 69, 43, 0.55)";
        for (const [a, b] of stampCells(...hover)) for (const [r, c] of mirrored(a, b)) ctx.fillRect(c * s, r * s, s, s);
      }
      const at = cursor || (tool !== "stamp" && hover);
      if (at) {
        ctx.strokeStyle = "rgba(214, 69, 43, 0.9)";
        ctx.lineWidth = Math.max(1, s / 4);
        const b = tool === "spray" ? 7 : brush;
        const o = Math.floor((b - 1) / 2);
        ctx.strokeRect((at[1] - o) * s, (at[0] - o) * s, b * s, b * s);
      }
    }

    return {
      grid: () => grid, setGrid, clear, undo, writeText, overlay,
      setBrush: (b) => { brush = b; if (tool !== "stamp") tool = "paint"; },
      setSpray: () => { tool = "spray"; },
      setSymmetry: (s) => { symmetry = s; changed(); },
      setStamp, rotateStamp, flipStamp,
      isEmpty: () => !grid.some((v) => v),
      canUndo: () => history.length > 0,
    };
  }

  root.GameOfLifeEditor = { create, STAMPS, SYMMETRIES };
})(typeof globalThis !== "undefined" ? globalThis : this);
