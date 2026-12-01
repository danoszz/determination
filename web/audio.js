// Optional sound for the gallery wall, made with the browser's Web Audio API (no library, no files).
//   births  -> soft plucked notes on an A minor pentatonic scale: left-to-right position sets pitch
//              and stereo position, so the sound follows the picture
//   life    -> a quiet low drone whose brightness follows how many cells are alive
//   touches -> a light tick, higher near the top of the screen
// Everything passes through a short synthetic reverb and a limiter, at a low level.
// Browsers only allow audio after a touch, so nothing plays before someone interacts.
(function (root) {
  "use strict";

  const SCALE = [0, 3, 5, 7, 10];               // minor pentatonic steps
  const ROOT = 110;                              // A2
  const noteFreq = (k) => ROOT * Math.pow(2, (SCALE[k % 5] + 12 * Math.floor(k / 5)) / 12);

  function create({ volume = 0.18 } = {}) {
    let ctx = null, master, dry, wet, drone, droneGain, droneFilter;
    let enabled = false, level = 1, lastNote = 0, lastTick = 0;

    function build() {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -18; limiter.ratio.value = 6;
      master = ctx.createGain(); master.gain.value = 0;
      master.connect(limiter).connect(ctx.destination);
      // reverb: 2.6 s of decaying stereo noise as the impulse response
      const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      const verb = ctx.createConvolver(); verb.buffer = ir;
      dry = ctx.createGain(); dry.gain.value = 0.7;
      wet = ctx.createGain(); wet.gain.value = 0.45;
      dry.connect(master); wet.connect(verb).connect(master);
      // drone: two slightly detuned saws through a low-pass filter
      droneFilter = ctx.createBiquadFilter(); droneFilter.type = "lowpass"; droneFilter.frequency.value = 220; droneFilter.Q.value = 0.7;
      droneGain = ctx.createGain(); droneGain.gain.value = 0;
      drone = [0, 7].map((cents) => {
        const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = ROOT / 2; o.detune.value = cents;
        o.connect(droneFilter); o.start(); return o;
      });
      droneFilter.connect(droneGain).connect(dry);
      droneGain.connect(wet);
    }

    function setLevel() {
      if (!ctx) return;
      const target = enabled ? volume * level : 0;
      master.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
    }

    function pluck(freq, pan, velocity, length = 1.6) {
      if (!ctx || !enabled || ctx.state !== "running") return;
      const t = ctx.currentTime;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(velocity, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (p) p.pan.value = Math.max(-1, Math.min(1, pan));
      const out = p ? (g.connect(p), p) : g;
      out.connect(dry); out.connect(wet);
      for (const [type, mult, amp] of [["sine", 1, 1], ["triangle", 2, 0.25]]) {
        const o = ctx.createOscillator(), a = ctx.createGain();
        o.type = type; o.frequency.value = freq * mult; a.gain.value = amp;
        o.connect(a).connect(g);
        o.start(t); o.stop(t + length + 0.05);
      }
    }

    return {
      // must be called from a touch/click: browsers only start audio after a gesture
      resume() {
        if (!enabled) return;
        if (!ctx) build();
        if (ctx.state === "suspended") ctx.resume();
        setLevel();
      },
      setEnabled(on) { enabled = on; if (on) this.resume(); else setLevel(); },
      // outside opening hours the wall sleeps: suspend audio entirely
      sleep(asleep) { if (!ctx) return; if (asleep) ctx.suspend(); else if (enabled) ctx.resume(); },
      enabled: () => enabled,
      // quieter while nobody is at the wall
      setResting(resting) { level = resting ? 0.45 : 1; setLevel(); },
      // births: up to a few sampled positions [x01, y01] from this generation; fraction alive 0..1
      generation(births, birthCount, aliveFraction) {
        if (!ctx || !enabled) return;
        const now = ctx.currentTime;
        droneGain.gain.setTargetAtTime(Math.min(0.05, 0.012 + aliveFraction * 0.4), now, 1.5);
        droneFilter.frequency.setTargetAtTime(160 + Math.min(1, aliveFraction * 12) * 900, now, 1.5);
        if (now - lastNote < 0.22 || !births.length) return;     // at most ~4 notes a second
        lastNote = now;
        const vel = Math.min(0.22, 0.05 + Math.log10(1 + birthCount) * 0.05);
        births.slice(0, 2).forEach(([x, y], k) => {
          const step = Math.floor(x * 14);                         // 14 notes, about three octaves
          setTimeout(() => pluck(noteFreq(step), x * 2 - 1, vel * (1 - y * 0.4)), k * 70);
        });
      },
      touch(x01, y01) {
        if (!ctx || !enabled) return;
        if (ctx.currentTime - lastTick < 0.07) return;
        lastTick = ctx.currentTime;
        pluck(noteFreq(10 + Math.floor((1 - y01) * 8)), x01 * 2 - 1, 0.07, 0.35);
      },
    };
  }

  root.GalleryAudio = { create };
})(typeof globalThis !== "undefined" ? globalThis : this);
