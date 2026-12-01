// QR encoder round trips: encode, draw, decode with BarcodeDetector, compare.
(async function () {
  "use strict";
  const out = document.getElementById("out");
  if (!("BarcodeDetector" in window)) { out.textContent = "This browser has no BarcodeDetector; open this page in Chrome or Edge."; return; }
  const det = new BarcodeDetector({ formats: ["qr_code"] });
  const rnd = (n) => { const a = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.~$!"; let s = ""; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
  const cases = [["HELLO", "M"], ["https://example.org/", "L"], [`https://example.org/keep.html#v=1&z=${rnd(260)}`, "M"],
                 [rnd(150), "M"], [rnd(500), "L"], [rnd(1200), "L"], [rnd(2500), "L"], ["ünïcødé → ✓ " + rnd(40), "Q"]];
  const lines = [];
  let failed = 0;
  for (const [text, ecl] of cases) {
    const qr = QR.encode(text, ecl);
    const c = document.createElement("canvas");
    QR.draw(c, qr, Math.max(400, (qr.size + 8) * 6));
    const got = (await det.detect(c))[0]?.rawValue;
    const ok = got === text;
    if (!ok) failed++;
    lines.push(`${ok ? "ok  " : "FAIL"}  ${String(text.length).padStart(4)} chars  version ${qr.version}  ECC ${qr.ecl}`);
  }
  lines.push("", failed ? `${failed} failed` : "all QR tests passed");
  out.textContent = lines.join("\n");
  document.title = failed ? "FAIL" : "PASS";
})();
