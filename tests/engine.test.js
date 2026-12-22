// Engine tests (Node, no dependencies): known Life patterns, rules, RLE, fates, ID seeds.
//   node tests/engine.test.js
const path = require("path");
const G = require(path.join(__dirname, "..", "web", "engine.js"));
const N = G.SIZE;
let failed = 0;
const check = (name, ok) => { console.log(`${ok ? "ok  " : "FAIL"}  ${name}`); if (!ok) failed++; };
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const pop = (g) => g.reduce((a, b) => a + b, 0);
function place(rle, r0 = 30, c0 = 30, size = N) {
  const g = new Uint8Array(size * size);
  for (const [r, c] of G.parsePattern(rle).cells) g[(r0 + r) * size + c0 + c] = 1;
  return g;
}

// patterns behave as they are known to
const glider = place("bob$2bo$3o!");
check("glider moves one cell diagonally in 4 generations", eq(G.evolveLife(glider, 5)[4], place("bob$2bo$3o!", 31, 31)));
const pulsar = G.fate(G.evolveLife(place("2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!"), 40));
check("pulsar is a period-3 oscillator", pulsar.kind === "oscillating" && pulsar.period === 3);
const diehard = G.fate(G.evolveLife(place("6bob$2o6b$bo3b3o!"), 140));
check("diehard dies at generation 130", diehard.kind === "died" && diehard.generation === 130);
const gun = G.evolveLife(place("24bo11b$22bobo11b$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o14b$2o8bo3bob2o4bobo11b$10bo5bo7bo11b$11bo3bo20b$12b2o!", 5, 5, 100), 121, 100);
check("Gosper gun adds a glider (5 cells) every 30 generations", [0, 30, 60, 90, 120].map((t) => pop(gun[t])).join() === "36,41,46,51,56");
check("blinker has period 2", G.fate(G.evolveLife(place("3o!"), 20)).period === 2);

// Life-like rules
let same = true;
for (let k = 0; k < 20; k++) {
  const g = Uint8Array.from({ length: N * N }, () => (Math.random() < 0.3 ? 1 : 0));
  same = same && eq(G.lifeLikeStep(g, G.CONWAY, N, false), G.lifeStep(g, N));
}
check("lifeLikeStep with B3/S23 equals the canonical lifeStep", same);
check("rule strings parse and name", G.ruleString(G.parseRule("b36/s23")) === "B36/S23" && G.ruleName(G.parseRule("B3678/S34678")) === "Day & Night");
check("B0 rules are flagged as flashing", G.ruleFlashes(G.parseRule("B0123/S")) && !G.ruleFlashes(G.CONWAY));

// RLE
let roundTrip = true;
for (let k = 0; k < 30; k++) {
  const g = Uint8Array.from({ length: N * N }, () => (Math.random() < 0.06 ? 1 : 0));
  roundTrip = roundTrip && eq(G.decodeRLE(G.encodeRLE(g)), g);
}
check("RLE encode/decode round-trips random grids", roundTrip);
check("plaintext (.cells) patterns parse", G.parsePattern("!Name: glider\n.O.\n..O\nOOO\n").cells.length === 5);
const t0 = Date.now();
const crafted = G.decodeRLE("0.0.9999999o!");
check("a crafted link asking for millions of cells is clamped quickly", Date.now() - t0 < 1000 && crafted.length === N * N);

// ID seeds
check("IDs are trimmed and case-insensitive", eq(G.startFromId(" DV239 "), G.startFromId("dv239")));
check("legacy 2023 IDs keep their rule", G.getRule("dv239") === 803 && G.getRule("12312") === 173);
let even = true;
for (let k = 0; k < 500; k++) even = even && G.getRule("stranger-" + k) % 2 === 0;
check("hashed IDs only get even rules", even);
const a = G.startFromId("ab123");
let mirror = true;
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) mirror = mirror && a[r * N + c] === a[(N - 1 - r) * N + (N - 1 - c)];
check("starting patch is symmetric about the tile centre", mirror);
check("SHA-256 matches a known value", G.toHex(G.sha256(new TextEncoder().encode("abc"))) === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");

console.log(failed ? `\n${failed} failed` : "\nall engine tests passed");
process.exit(failed ? 1 : 0);
