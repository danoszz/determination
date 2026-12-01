"""Cross-checks that need Python:
  1. the browser engine (web/engine.js) and the desktop app (cell.py) give identical patterns
  2. the hand-written GIF encoder (web/export.js) produces files Pillow decodes pixel for pixel

    .venv/bin/python tests/parity_and_gif.py      (needs node, numpy and pillow)
"""
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import cell  # noqa: E402

failed = 0


def check(name, ok):
    global failed
    print(f"{'ok  ' if ok else 'FAIL'}  {name}")
    failed += 0 if ok else 1


IDS = ["DV239", "gs729", "12312", "stranger-00ff", "machine:Mozilla/5.0 (Macintosh) | en-US | Europe/Amsterdam", "  Ünïcødé ID  "]
JS = r"""
const G = require(process.argv[1] + "/web/engine.js");
const ids = JSON.parse(process.argv[2]);
process.stdout.write(JSON.stringify(ids.map((id) => ({ id, hex: G.toHex(G.idDigest(id)), rule: G.getRule(id),
  life: Array.from(G.evolveLife(G.startFromId(id)).at(-1)), rule36: Array.from(G.evolveRule(G.getRule(id)).at(-1)) }))));
"""
out = json.loads(subprocess.run(["node", "-e", JS, str(ROOT), json.dumps(IDS)], capture_output=True, text=True, check=True).stdout)
legacy = type("A", (), {"legacyRules": cell.loadLegacyRules()})()
for o in out:
    i = o["id"]
    same = (o["hex"] == hashlib.sha256(cell.normalizeId(i).encode()).hexdigest()
            and o["rule"] == cell.App.getRule(legacy, i)
            and (np.array(o["life"]).reshape(71, 71) == cell.evolveLife(cell.startFromId(i, 71), 150)[-1]).all()
            and (np.array(o["rule36"]).reshape(71, 71) == cell.evolveRule(o["rule"], 71, 36)[-1]).all())
    check(f"JS == Python for {i[:24]!r}", bool(same))

GIF_JS = r"""
require(process.argv[1] + "/web/render.js"); require(process.argv[1] + "/web/export.js");
const fs = require("fs"), E = globalThis.GameOfLifeExport;
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const W = 284, H = 284;
const frames = [Uint8Array.from({ length: W * H }, () => Math.floor(rnd() * 16)),
                Uint8Array.from({ length: W * H }, (_, i) => ((i % W) >> 4) % 16), new Uint8Array(W * H)];
const pal = Array.from({ length: 16 }, (_, k) => [k * 17, k * 17, 255 - k * 17]);
fs.writeFileSync(process.argv[2] + "/t.gif", E.encodeGIF(W, H, frames, pal, 7));
fs.writeFileSync(process.argv[2] + "/t.json", JSON.stringify({ frames: frames.map((f) => Array.from(f)), pal }));
"""
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["node", "-e", GIF_JS, str(ROOT), tmp], check=True)
    want = json.load(open(f"{tmp}/t.json"))
    im = Image.open(f"{tmp}/t.gif")
    pal = [tuple(c) for c in want["pal"]]
    ok = True
    for k, fr in enumerate(ImageSequence.Iterator(im)):
        f = fr.copy()
        px = list(f.getdata()) if f.mode == "P" else [pal.index(p[:3]) if p[:3] in pal else -1 for p in f.convert("RGB").getdata()]
        ok = ok and px == want["frames"][k]
    check("GIF encoder: 3 frames (incl. table resets) decode pixel for pixel", ok and im.n_frames == 3)

print(f"\n{failed} failed" if failed else "\nall parity and GIF tests passed")
sys.exit(1 if failed else 0)
