// Determinations: the Game of Life simulation, shared by the wall, the take-home page and the tests.
// Mirrors cell.py exactly: same hash, same starting patch, same rules, same frame counts,
// so an ID gives the same pattern in the desktop app and in the browser.
(function (root) {
  "use strict";

  const SIZE = 71;
  const NUMBER_OF_RULES = 1024;   // totalistic, k=2, Moore neighbourhood incl. centre
  const RULE_TIMESTEPS = 36;      // ceil(71 / 2): growth from one cell reaches the edge
  const LIFE_TIMESTEPS = 150;
  const START_QUADRANT = 7;       // 7x7 quadrant mirrored into a 13x13 patch
  const LEGACY_RULES = { "12312": 173, "dv239": 803 };  // from idRuleMap.txt (2023 demo)

  // ---- SHA-256 (sync, no secure-context requirement) ----
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);

  function sha256(bytes) {
    const len = bytes.length;
    const total = ((len + 9 + 63) >> 6) << 6;
    const msg = new Uint8Array(total);
    msg.set(bytes);
    msg[len] = 0x80;
    const bitLen = len * 8;
    const view = new DataView(msg.buffer);
    view.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
    view.setUint32(total - 4, bitLen >>> 0);
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                               0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const W = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i]);
    return out;
  }

  // Python's str.strip() + lower(), close enough for IDs and fingerprints
  const normalizeId = (id) => String(id).trim().toLowerCase();
  const idDigest = (id) => sha256(new TextEncoder().encode(normalizeId(id)));
  const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

  const fromHex = (hex) => Uint8Array.from(hex.match(/../g) || [], (h) => parseInt(h, 16));

  // (int.from_bytes(d[:4], "big") % 512) * 2: lowest 9 bits, doubled -> even rules only,
  // since odd rules switch on every empty cell and the tile goes black or flashes
  const ruleFromDigest = (d) => (((d[2] & 0x01) << 8) | d[3]) * 2;

  function getRule(id) {
    const key = normalizeId(id);
    if (Object.prototype.hasOwnProperty.call(LEGACY_RULES, key)) return LEGACY_RULES[key];
    return ruleFromDigest(idDigest(key));
  }

  // The ID's "place of birth": a mirror-symmetric patch at the centre of the tile.
  const startFromId = (id, size = SIZE) => startFromDigest(idDigest(id), size);

  function startFromDigest(digest, size = SIZE) {
    const q = START_QUADRANT;
    const d = digest.slice(-8);
    const bit = (k) => (d[k >> 3] >> (7 - (k & 7))) & 1;   // np.unpackbits order
    const grid = new Uint8Array(size * size);
    const span = 2 * q - 1;
    const offset = Math.floor(size / 2) - (q - 1);
    for (let i = 0; i < span; i++) {
      const qi = i < q ? i : span - 1 - i;
      for (let j = 0; j < span; j++) {
        const qj = j < q ? j : span - 1 - j;
        grid[(offset + i) * size + offset + j] = bit(qi * q + qj);
      }
    }
    return grid;
  }

  // Conway: born with 3 neighbours, survives with 2 or 3. Outside the tile counts as dead.
  function lifeStep(g, size = SIZE) {
    const next = new Uint8Array(size * size);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) {
          const rr = r + dr;
          if (rr < 0 || rr >= size) continue;
          for (let dc = -1; dc <= 1; dc++) {
            const cc = c + dc;
            if ((dr || dc) && cc >= 0 && cc < size) n += g[rr * size + cc];
          }
        }
        const alive = g[r * size + c];
        next[r * size + c] = (n === 3 || (alive && n === 2)) ? 1 : 0;
      }
    }
    return next;
  }

  // cellpylib totalistic_rule(k=2), Moore incl. centre, edges wrap around.
  function totalisticStep(g, rule, size = SIZE) {
    const next = new Uint8Array(size * size);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let sum = 0;
        for (let dr = -1; dr <= 1; dr++) {
          const rr = (r + dr + size) % size;
          for (let dc = -1; dc <= 1; dc++) sum += g[rr * size + (c + dc + size) % size];
        }
        next[r * size + c] = (rule >> sum) & 1;
      }
    }
    return next;
  }

  function evolveLife(start, timesteps = LIFE_TIMESTEPS, size = SIZE) {
    const frames = [start];
    for (let t = 1; t < timesteps; t++) frames.push(lifeStep(frames[t - 1], size));
    return frames;
  }

  function evolveRule(rule, timesteps = RULE_TIMESTEPS, size = SIZE) {
    const start = new Uint8Array(size * size);
    start[Math.floor(size / 2) * size + Math.floor(size / 2)] = 1;
    const frames = [start];
    for (let t = 1; t < timesteps; t++) frames.push(totalisticStep(frames[t - 1], rule, size));
    return frames;
  }

  // ---- Life-like rules (Bx/Sy): the "everyone's rule" a visitor can change ----
  // rule = { birth: [bool x 9], survive: [bool x 9] }. Conway is B3/S23.
  function parseRule(text) {
    const m = String(text).replace(/\s+/g, "").toUpperCase().match(/^B([0-8]*)\/?S([0-8]*)$/);
    if (!m) return null;
    const birth = Array(9).fill(false), survive = Array(9).fill(false);
    for (const ch of m[1]) birth[+ch] = true;
    for (const ch of m[2]) survive[+ch] = true;
    return { birth, survive };
  }
  const ruleString = (rule) =>
    "B" + rule.birth.map((on, n) => (on ? n : "")).join("") + "/S" + rule.survive.map((on, n) => (on ? n : "")).join("");
  const CONWAY = parseRule("B3/S23");
  const isConway = (rule) => ruleString(rule) === "B3/S23";

  // Named Life-like rules (Wikipedia, "Life-like cellular automaton").
  const RULE_PRESETS = [
    ["Conway's Life", "B3/S23", "the 1970 original"],
    ["HighLife", "B36/S23", "like Life, plus a small replicator"],
    ["Seeds", "B2/S", "every cell dies at once; explodes"],
    ["Day & Night", "B3678/S34678", "live and dead regions behave the same"],
    ["Life without Death", "B3/S012345678", "nothing ever dies"],
    ["Morley", "B368/S245", "many small spaceships"],
    ["2x2", "B36/S125", "patterns built from 2x2 blocks"],
    ["Diamoeba", "B35678/S5678", "large diamond-shaped amoebas"],
    ["Anneal", "B4678/S35678", "majority vote; blobs smooth out"],
    ["Maze", "B3/S12345", "grows into corridors"],
    ["Replicator", "B1357/S1357", "every pattern copies itself"],
  ];
  function ruleName(rule) {
    const s = ruleString(rule);
    const hit = RULE_PRESETS.find(([, r]) => r === s);
    return hit ? hit[0] : null;
  }
  // B0 rules switch on every empty cell: the whole tile flashes.
  const ruleFlashes = (rule) => rule.birth[0];

  function lifeLikeStep(g, rule, size = SIZE, wrap = false) {
    const next = new Uint8Array(size * size);
    const birth = rule.birth, survive = rule.survive;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) {
          let rr = r + dr;
          if (rr < 0 || rr >= size) { if (!wrap) continue; rr = (rr + size) % size; }
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            let cc = c + dc;
            if (cc < 0 || cc >= size) { if (!wrap) continue; cc = (cc + size) % size; }
            n += g[rr * size + cc];
          }
        }
        next[r * size + c] = (g[r * size + c] ? survive[n] : birth[n]) ? 1 : 0;
      }
    }
    return next;
  }

  // Canonical Conway with dead edges uses evolveLife, so JS and Python stay identical.
  function evolveLifeLike(start, rule = CONWAY, timesteps = LIFE_TIMESTEPS, size = SIZE, wrap = false) {
    if (!wrap && isConway(rule)) return evolveLife(start, timesteps, size);
    const frames = [start];
    for (let t = 1; t < timesteps; t++) frames.push(lifeLikeStep(frames[t - 1], rule, size, wrap));
    return frames;
  }

  // Birth, survival, death: how a life ended up after the last generation.
  // Detects still lifes (period 1) and oscillators up to period 30.
  function fate(frames, maxPeriod = 30) {
    const same = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const alive = (f) => f.some((v) => v);
    const last = frames.length - 1;
    if (!alive(frames[last])) {
      let t = last;
      while (t > 0 && !alive(frames[t - 1])) t--;
      return { kind: "died", generation: t };
    }
    for (let period = 1; period <= Math.min(maxPeriod, last); period++) {
      if (same(frames[last], frames[last - period])) {
        let t = last - period;
        while (t - 1 >= 0 && same(frames[t - 1], frames[t - 1 + period])) t--;
        return { kind: period === 1 ? "still" : "oscillating", generation: t, period };
      }
    }
    return { kind: "changing", generation: last };
  }

  // ---- pattern files: RLE (copy.sh, Golly, LifeWiki) and plaintext (.cells) ----
  function parsePattern(text) {
    const lines = String(text).split(/\r?\n/);
    const cells = [];
    const content = lines.filter((l) => l.trim() && !/^\s*[#!]/.test(l));
    const isPlaintext = content.length > 0 && content.every((l) => /^[.O*\s]+$/.test(l));
    if (!isPlaintext) {
      let r = 0, c = 0, count = "";
      const body = content.filter((l) => !/^\s*x\s*=/.test(l)).join("").replace(/\s+/g, "");
      for (const ch of body) {
        if (/\d/.test(ch)) { count += ch; continue; }
        const k = Math.min(count ? parseInt(count, 10) : 1, 10000);   // a crafted link can't ask for millions
        count = "";
        if (ch === "!" || cells.length > 200000) break;
        if (ch === "$") { r += k; c = 0; }
        else if (ch === "b" || ch === ".") c += k;
        else for (let i = 0; i < k; i++) cells.push([r, c++]);  // "o" (or any other state letter)
      }
    } else {
      let r = 0;
      for (const line of lines) {
        if (/^\s*!/.test(line)) continue;
        for (let c = 0; c < line.length; c++) if (line[c] === "O" || line[c] === "*") cells.push([r, c]);
        r++;
      }
    }
    if (!cells.length) return null;
    let height = 0, width = 0;   // a loop, not Math.max(...cells), which overflows on huge inputs
    for (const [r, c] of cells) { if (r + 1 > height) height = r + 1; if (c + 1 > width) width = c + 1; }
    return { cells, width, height };
  }

  // Encode a grid as RLE (used in share links); empty rows/columns around it are trimmed.
  function encodeRLE(grid, size = SIZE) {
    let r0 = size, r1 = -1, c0 = size, c1 = -1;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r * size + c]) {
      r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c);
    }
    if (r1 < 0) return "";
    const rows = [];
    for (let r = r0; r <= r1; r++) {
      let row = "", run = 0, cur = null;
      const flush = () => { if (run) row += (run > 1 ? run : "") + cur; };
      for (let c = c0; c <= c1; c++) {
        const ch = grid[r * size + c] ? "o" : "b";
        if (ch === cur) run++; else { flush(); cur = ch; run = 1; }
      }
      if (cur === "o") flush();
      rows.push(row);
    }
    let out = "", blank = 0;
    rows.forEach((row, i) => {
      if (i > 0) blank++;
      if (row || i === rows.length - 1) { if (blank) out += (blank > 1 ? blank : "") + "$"; blank = 0; out += row; }
    });
    return `${r0}.${c0}.` + out + "!";
  }
  function decodeRLE(text, size = SIZE) {
    const grid = new Uint8Array(size * size);
    const m = String(text).match(/^(\d+)\.(\d+)\.(.*)$/);
    if (!m) return grid;
    const p = parsePattern(m[3]);
    if (p) for (const [r, c] of p.cells) {
      const rr = +m[1] + r, cc = +m[2] + c;
      if (rr < size && cc < size) grid[rr * size + cc] = 1;
    }
    return grid;
  }

  const api = { SIZE, NUMBER_OF_RULES, RULE_TIMESTEPS, LIFE_TIMESTEPS, LEGACY_RULES, sha256, toHex, fromHex,
                normalizeId, idDigest, getRule, ruleFromDigest, startFromId, startFromDigest,
                lifeStep, totalisticStep, evolveLife, evolveRule, fate,
                parseRule, ruleString, ruleName, ruleFlashes, isConway, CONWAY, RULE_PRESETS,
                lifeLikeStep, evolveLifeLike, parsePattern, encodeRLE, decodeRLE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GameOfLife = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
