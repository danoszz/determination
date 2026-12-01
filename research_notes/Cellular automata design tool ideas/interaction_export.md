# Interaction design patterns and export for a playful Game of Life webpage and visual creator tool

Context for the report writer: the current piece seeds a pattern from a visitor's browser fingerprint, shows a second tile with a shared start and a per-visitor rule, and offers a random "stranger" and a typed-ID input. These notes catalogue patterns for (a) a fun page for casual visitors and (b) a creator tool for designers. Researched 2026-11-30. Some well-known sites (LifeWiki/conwaylife.com) blocked automated fetches (HTTP 403), so LifeViewer details come only from search snippets. Everything under "Inferences" is my own implementation reasoning, not a sourced claim.

## Drawing and painting seeds (brush, symmetry, stamping, running vs paused, touch)

### Takeaway
Reference tools split into "viewer-first" (copy.sh/life: drag pans, right-click draws, rich keyboard control) and "toy-first" (Weave Silk: your drag *is* the art, with rotational symmetry and mirror toggles). For casual visitors, drawing should be the primary gesture (drag to paint cells, even while running) with symmetry as a one-tap delight. Stamping known patterns (glider, LWSS, R-pentomino) with a ghost preview is the bridge between the two.

### Cited Findings
- copy.sh/life uses left-drag to pan the view, the mouse wheel to zoom, and **right-click to create or delete cells**; arrow keys or H/J/K/L also pan. It has a pattern library (Tetris Processor, Caterpillar, Gemini, Turing Machine, Metapixel), imports RLE, Life 1.06 and Plaintext (upload or paste), and loads patterns through a `?pattern=` URL parameter — [copy.sh/life](https://copy.sh/life/)
- copy.sh/life's Randomize is a dialog that sets width, height and density before generating — [copy.sh/life](https://copy.sh/life/)
- Weave Silk (Yuri Vishnevsky) lets users "weave lattices of light" by dragging; touchpads, styluses and fingers all work. Its main settings are rotational symmetry up to six-fold, a "Mirror across center" toggle and a "Spiral towards center" toggle — [National Math Festival: Silk](https://www.nationalmathfestival.org/resources/silk-interactive-generative-art); [Creative Bloq](https://www.creativebloq.com/art/weave-beautiful-patterns-light-awesome-tool-2132002)
- Silk's shared URL lets others watch an animation of how the image was made (the share link replays the drawing process) — [GIGAZINE on Silk](https://www.gigazine.net/gsc_news/en/20150525-silk-interactive-generative-art)
- Teachers use Silk in symmetry lessons, asking students to vary 2–6 fold symmetry, mirroring and spiralling — [National Math Festival: Silk](https://www.nationalmathfestival.org/resources/silk-interactive-generative-art)
- LifeViewer is a free, open-source, browser-based pattern viewer and editor for Life-like rules, written in plain JavaScript/HTML5 with no external libraries and designed to be embedded in other sites — [rowett/lifeviewer on GitHub](https://github.com/rowett/lifeviewer)
- Multiplayer Life games like Grid Gambit turn drawing into territory placement inside a live Life grid (multiplayer via SpacetimeDB) — [Grid Gambit on itch.io](https://oregonlooney.itch.io/grid-gambit)
- For touch drawing, `touch-action: none` disables the browser's own panning and zooming on an element so single-finger drags reach `pointermove`. Without it, a Pointer Events app gets a `pointercancel` when the browser takes over a gesture. Changes to `touch-action` have no effect once a gesture has started — [MDN: touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action)
- MDN warns: "A declaration of `touch-action: none;` may inhibit operating a browser's zooming capabilities," which hurts low-vision users — [MDN: touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action)

### Inferences
Pattern catalogue (implementation notes):
- **Paint mode decided on pointerdown**: if the first cell touched is dead, the stroke paints live; if alive, it erases. This is the standard "toggle-stroke" convention and needs no eraser tool for casual visitors. Interpolate between successive pointer positions with a Bresenham line so fast strokes do not leave gaps; `PointerEvent.getCoalescedEvents()` gives sub-frame samples for smoother strokes; call `setPointerCapture` so strokes continue past the canvas edge.
- **Brush size**: 1, 3 and 5 cell square or round brushes; a "spray" brush that sets cells with probability p (e.g. 0.3) gives organic seeds that evolve better than solid blobs (solid filled areas mostly die in B3/S23).
- **Symmetry/mirror drawing** (Silk-inspired): modes none / mirror-X / mirror-XY / 4-fold rotation / 8-fold (kaleidoscope). Implement by mapping each painted cell (x,y) relative to the grid centre into its symmetric images. Symmetric seeds in Life tend to stay symmetric and look "designed", a good fit for designers. Under the toroidal wrap, symmetry around the centre is preserved.
- **Stamping**: a palette of 6–10 named patterns (glider, LWSS, pulsar, R-pentomino, acorn, Gosper glider gun) with a translucent ghost preview that follows the cursor; R rotates, F flips, click stamps. Stored as RLE strings (the format copy.sh and LifeViewer import), so users can paste their own RLE.
- **Running vs paused**: let drawing work while running (it is the most "alive" feeling: you poke a running world) but auto-slow or pause while the pointer is down in creator mode so strokes are not immediately eaten. Offer "hold Space to pause" for desktop.
- **Pan/zoom vs draw conflict on touch**: one finger draws, two fingers pan/pinch-zoom (handled in app code via pointer tracking). Scope `touch-action: none` to the canvas only, never the page, so page-level zoom still works for low-vision users (per MDN warning).
- **Fit with the current piece**: let the fingerprint seed be the starting canvas that the visitor can then *edit*, e.g. "this is your pattern; add to it". The typed-ID input could accept an RLE string as well as an ID.
- **Replay as share**: Silk's "the link replays how you drew it" maps well to Life. Store the stroke list (cells + timestamps relative to generation) instead of only the final state.

### Gaps
- Could not fetch LifeWiki/LifeViewer documentation (403), so LifeViewer's exact editing tools (selection, paste modes, rotation keys) are unconfirmed here.
- playgameoflife.com's page text did not describe its drawing or stamping UI (only rules, the Life Lexicon by Stephen Silver, and background videos — [playgameoflife.com](https://playgameoflife.com/)), so I could not confirm its interaction features.
- No source found on user testing of symmetry drawing in CA tools specifically.

## Rule editors (B/S checkboxes, presets, explorers, non-expert understandability)

### Takeaway
The proven pattern is a 2×9 toggle grid (Birth row and Survival row for neighbour counts 0–8), synced both ways with a typed rule string (B3/S23) and a preset dropdown of named rules. For non-experts, named presets with one-line personality descriptions ("Seeds: everything explodes") work better than notation; the grid can sit behind a "show the rule" disclosure.

### Cited Findings
- B/S notation: a dead cell with a listed number of live neighbours is born; a live cell with a listed number survives; everything else dies. B3/S23 is Conway's Life. Other notations (e.g. Mirek's 23/3) exist and are not interchangeable — [Wikipedia: Life-like cellular automaton](https://en.wikipedia.org/wiki/Life-like_cellular_automaton)
- There are 2^18 = 262,144 possible Life-like rules; only a small fraction have been studied in detail — [Wikipedia: Life-like cellular automaton](https://en.wikipedia.org/wiki/Life-like_cellular_automaton)
- Named rules with descriptions from that source: Replicator B1357/S1357 (patterns become copies of themselves); Seeds B2/S (live cells always die; chaotic explosions); Life without Death B3/S012345678 (cells never die; ladder-like growth); HighLife B36/S23 (like Life with a small replicator); Day & Night B3678/S34678 (symmetric under on/off reversal); Morley B368/S245 (slow, high-period spaceships); 2x2 B36/S125 (patterns of 2×2 blocks); Diamoeba B35678/S5678 (big diamonds with chaotic edges); Anneal B4678/S35678 (twisted majority; approximates curve-shortening flow) — [Wikipedia: Life-like cellular automaton](https://en.wikipedia.org/wiki/Life-like_cellular_automaton)
- The Cut-the-knot applet uses two checkbox columns, B on the left and S on the right; checking B3, S2 and S3 reproduces Conway's rules. It needs an old Java VM — [Cut-the-knot: Life-like automaton with definable rules](https://www.cut-the-knot.org/Curriculum/Combinatorics/LifeG.shtml)
- The itch.io "Cellular Automata Explorer" uses a left column for birth and right column for survival, rows 0–8 neighbours top-down — [dearner.itch.io/life](https://dearner.itch.io/life)
- Jason Webb's Cellular Automata Explorer exposes survival/birth counts plus neighbourhood type and range — [About Cellular Automata Explorer](https://jasonwebb.github.io/cellular-automata-explorer)
- copy.sh/life puts a Rule text field in Settings with presets for Conway, HighLife, 2x2 and Replicator — [copy.sh/life](https://copy.sh/life/)
- Wolfram's Demonstration simulates any outer-totalistic, two-state 2D Life-like rule with B/S controls (requires Wolfram Notebook/Player) — [Wolfram Demonstrations: Cellular Automata with Modified Game-of-Life Rules](https://demonstrations.wolfram.com/CellularAutomataWithModifiedGameOfLifeRules/)
- Eppstein's notes on Life-like rules and pattern notation are a reference for notation and rule families — [Eppstein: Lifelike Rules and Pattern Notation](https://ics.uci.edu/~eppstein/ca/lifelike.html)

### Inferences
- **Three layers of rule UI**, progressively disclosed: (1) casual: preset chips with a name, a 1-line personality and a tiny looping thumbnail; (2) curious: the 2×9 grid with a neighbour-count diagram (a 3×3 with the centre cell, showing "3 neighbours → born"); (3) expert: a text field accepting B/S strings (and optionally Generations rules like Brian's Brain, which needs a third "dying" state and so a different engine).
- **Keep string, grid and preset in sync**: editing any one updates the others; if the grid matches a named rule, show the name ("you've found HighLife"). This "discovery" moment is good for casual play.
- **Mutate button**: flip one random bit of the 18-bit rule and restart from the same seed. Paired with the current piece's per-visitor rule, the visitor's rule is just an 18-bit number, so "your rule" can be shown as a grid and a string. Note: rule 2^18 space is mostly boring (die-out or fill), so a curated "interesting" subset or a filter (e.g. reject rules with B0, which flashes the whole grid, or B1/B2 for explosive rules) avoids frustrating visitors.
- **Wolfram code slider** suits a separate 1D elementary CA mode (rules 0–255): a slider plus 8 toggle "pattern tiles" showing each 3-cell neighbourhood and its output. This is a different automaton family from Life-like rules, so it belongs in a separate tab if at all.
- **Explain rules through consequences, not notation**: label the toggles "born with N neighbours" / "survives with N neighbours" and show live consequences immediately (restart from the same seed on change). Red Blob Games/Nicky Case-style explorables use this "change it and see it" loop; I did not fetch those sources in this pass.
- **Accessibility of the grid**: implement the 18 toggles as real `<input type="checkbox">` or `aria-pressed` buttons in a labelled fieldset so they are keyboard and screen-reader operable.

### Gaps
- Brian's Brain and other Generations rules were not covered by the fetched source; their rule strings and UI conventions need a separate check (LifeWiki was blocked).
- Did not fetch Nicky Case, Bret Victor, Red Blob Games or Bartosz Ciechanowski pages in this pass; their explorable-explanation patterns are cited only as general inspiration, not sourced.
- No usability study found on B/S grid comprehension by non-experts.

## Playback controls and time (play/pause/step, speed, scrubbing, rewind, history as image)

### Takeaway
Baseline controls are run/pause, single step, multi-step ("superstep"), rewind, speed up/down and a generation counter, all bound to keys (copy.sh's scheme is a good template). The more expressive moves for a poetic piece are "history as image": trails/long-exposure of cell age in 2D, and a 3D space-time stack where each generation is a layer (Koen van Gilst's Three.js piece is the closest current example).

### Cited Findings
- copy.sh/life controls: Run/pause, Step (one generation), Superstep (configured generation step), Rewind, a generation counter and Clear. Keys: Space = one generation, Tab = many generations, Enter = run/pause, Backspace = rewind, `]`/`[` = faster/slower, Escape = close popups. Settings include Maximum Frames per Second and a Generation step in powers of 2 — [copy.sh/life](https://copy.sh/life/)
- Koen van Gilst's "stacked game of life" (Three.js + TypeScript): when a cell dies it sinks into a glowing 3D history stack and lingers as fading shadows for a few generations — [koenvangilst.nl: stacked game of life](https://koenvangilst.nl/lab/stacked-game-of-life)
- A 1996 abstract (Reiter) visualises Life's time evolution in 3D by stacking the states at each generation, colouring each cell by neighbour count — [Lafayette: Reiter abstract](https://webbox.lafayette.edu/~reiterc/abstracts/mv_1996b.html)
- A 2025 blog post describes a classroom exercise stacking generations in 3D — [pbelmans: Conway's game of life in 3 dimensions](https://pbelmans.ncag.info/blog/2025/06/27/conway/)
- Wolfram's "Game of Life in 3D Layers" plots each step as a distinct layer with cubes/spheres coloured as a gradient — [Wolfram Demonstrations: Game of Life in 3D Layers](https://demonstrations.wolfram.com/GameOfLifeIn3DLayers/)
- Three.js starting points: Marian Pekar's 3D Life with orbit controls and dat-gui ([three.js forum](https://discourse.threejs.org/t/conways-game-of-life-3d-with-orbit-controls-and-datgui/63169), [GitHub](https://github.com/marianpekar/game-of-life-threejs)); Jaume Sánchez's 2011 Chrome Experiment — [Experiments with Google](https://experiments.withgoogle.com/conways-game-of-life-in-3d)

### Inferences
- **Rewind is cheap because Life is deterministic**: store keyframes every N generations (e.g. every 32) plus the seed and rule; scrubbing backward recomputes forward from the nearest keyframe. A bit-packed 256×256 grid is 8 KB, so 1,000 full generations is about 8 MB; a ring buffer of the last ~500 generations is fine in memory.
- **Timeline scrubber**: a range input labelled by generation number, with a population sparkline drawn behind it (population over time is a strong visual summary and shows when the pattern stabilises). Dragging the scrubber pauses playback.
- **Speed as generations/second, not FPS**: a log-scale slider from 1 to ~60 gen/s, then "skip" modes (render every 2^k generations) like copy.sh's superstep. Decouple sim ticks from `requestAnimationFrame` render.
- **Long exposure / trails in 2D**: keep a per-cell "age since death" (or "age alive") Uint8 buffer; render dead cells with alpha decaying by age. Cheaper alternative: draw each frame with a semi-transparent background fill (accumulation). An "exposure" mode that ORs all generations into one image (cells ever alive) makes a strong poster image of a visitor's life.
- **2.5D space-time**: render generations as stacked horizontal slices in isometric projection (Canvas 2D is enough, no WebGL needed), or as a voxel volume in Three.js with InstancedMesh. A 1D elementary CA has the classic 2D space-time diagram for free (time = y axis).
- **Stabilisation detection**: hash each generation; if a hash repeats (period detection) show "your life settled into a period-2 oscillator at generation 412". This is a narrative hook for the casual page.
- **Reduced motion**: start paused or at low speed when `prefers-reduced-motion: reduce` is set (see accessibility section).

### Gaps
- Did not find a well-known web Life tool with a true timeline scrubber UI (copy.sh has rewind, not scrubbing); the scrubber pattern above is my proposal.
- LifeViewer reportedly has 3D/layer views and history features, but its documentation (LifeWiki) blocked fetching, so this is unconfirmed.

## Generative design tool conventions (randomize, lock, presets, undo, shareable URLs, palettes)

### Takeaway
Generative tools converge on: a seeded PRNG so "randomize" is reproducible; randomize-with-locks (per-parameter lock icons); named presets; undo/redo over parameter changes; and a URL that fully encodes state so any image can be recreated and shared. For this piece the whole state (seed or RLE, rule, palette, speed, generation) fits in a short URL hash.

### Cited Findings
- copy.sh/life shares state only via the `?pattern=` parameter for loading patterns; its page does not describe sharing the full current state — [copy.sh/life](https://copy.sh/life/)
- Silk's share URL encodes the drawing so others see an animation of how it was created — [GIGAZINE on Silk](https://www.gigazine.net/gsc_news/en/20150525-silk-interactive-generative-art)
- copy.sh/life's Randomize dialog exposes width, height and density — [copy.sh/life](https://copy.sh/life/)
- Jason Webb's explorer exposes granular controls for birth/survival, neighbourhood type and range — [About Cellular Automata Explorer](https://jasonwebb.github.io/cellular-automata-explorer)

### Inferences
- **URL hash schema** (proposal): `#v=1&r=B36S23&s=<seed or base64url RLE>&p=<palette id or hex list>&g=<generation>&z=<zoom>`. Use the hash (not query) so nothing is sent to the server. Include a version number for forward compatibility. For drawn seeds, RLE plus `CompressionStream('deflate-raw')` plus base64url keeps URLs short. Keep under ~2,000 characters to survive messaging apps.
- **Fingerprint seed and URLs**: never put the raw fingerprint components in the URL; put only a hashed ID (the current "typed-ID" input). This lets a visitor share "their life" without exposing device details. See privacy notes below.
- **Randomize with locks**: a dice button randomizes unlocked parameters (seed, rule, palette, density, symmetry); each parameter has a lock toggle. Keyboard: R = randomize, Shift+R = randomize seed only.
- **Presets**: ship 8–12 curated "looks" combining rule + palette + trail style + symmetry; let designers save their own to `localStorage` (wrapped in try/catch), exported as JSON or URL.
- **Undo/redo**: command stack over parameter changes and drawing strokes (stroke = one undo step). Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z. Running the simulation is not an undoable action; "reset to seed" is.
- **Palettes**: 2-colour (alive/dead) for casual mode; for creator mode map cell age or neighbour count to a gradient (like Reiter's neighbour-count colouring and Wolfram's gradient layers cited in the time section). Offer palette import from a list of hex codes (e.g. pasted from Coolors).
- **Seeded PRNG**: use a small deterministic PRNG (e.g. mulberry32/sfc32) seeded from the hash so "the stranger" and typed IDs always regenerate the same pattern on every device.

### Gaps
- Did not fetch sources on specific generative-design tools' lock/randomize conventions (e.g. fxhash parameter UIs, Coolors' lock pattern); these are described from general practice and should be treated as unsourced.
- No source found on URL length limits across messaging platforms.

## Export for designers (PNG, SVG, GIF, MP4/WebM, sprite sheets, tileable, print)

### Takeaway
For video, the late-2026 path is WebCodecs via a muxing library (Mediabunny, the successor to mp4-muxer/webm-muxer) or the wrapper canvas-record, which steps frame by frame for deterministic output. MediaRecorder via `canvas.captureStream()` is simpler but real-time only. For GIF use gifenc (fast, explicit palette control). For print, generate SVG or tiled PNG because Safari caps canvas area.

### Cited Findings
- `HTMLCanvasElement.captureStream(frameRate)` returns a MediaStream with a CanvasCaptureMediaStreamTrack. With no frameRate a frame is captured whenever the canvas changes; a positive value captures at that rate; `0` captures only when `requestFrame()` is called. Baseline widely available since January 2020. Throws `SecurityError` if the canvas is not origin-clean (tainted by cross-origin content) — [MDN: captureStream](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream)
- canvas-record (MIT) records 2D, WebGL or WebGPU canvases to MP4, WebM, MKV, MOV, GIF, or PNG/JPG sequences. Encoders: WebCodecs (fastest; VP8, VP9, AV1, HEVC), MP4Wasm, H264MP4 (Wasm, no special browser API), FFmpeg (slowest, needs SharedArrayBuffer), GIF, Frame (PNG/JPG via File System Access API), MediaCapture (real-time, mkv/webm) — [canvas-record README](https://unpkg.com/canvas-record@5.5.1/README.md)
- canvas-record has a `start()` / `step()` / `stop()` API with `frame` and `frameTotal` for deterministic, frame-by-frame rendering independent of real time; `isWebCodecsSupported` checks support — [canvas-record README](https://unpkg.com/canvas-record@5.5.1/README.md)
- Limit: WebCodecs and FFmpeg MP4 (AVC) output max frame size is 9,437,184 pixels (a bit more than 4K 16:9); for larger, use H264MP4 (may hit a 4 GB memory limit) or export a PNG sequence and mux with FFmpeg CLI — [canvas-record README](https://unpkg.com/canvas-record@5.5.1/README.md)
- Mediabunny is a JavaScript library for reading, writing and converting media (MP4, WebM, MP3, HLS) in the browser; it is the evolution of the author's mp4-muxer and webm-muxer libraries — [Mediabunny on GitHub](https://github.com/Vanilagy/mediabunny); [mediabunny.dev](https://mediabunny.dev/)
- Mediabunny's `CanvasSource` takes an HTML canvas or OffscreenCanvas and an encoding config (e.g. `codec: 'avc'`); frames are added with `source.add(timestamp, duration)` after `output.start()`. VP9 supports `alpha: 'keep'` for transparent video. Codec support varies by browser; `getFirstEncodableVideoCodec` helps pick one — [Mediabunny quick start](https://mediabunny.dev/guide/quick-start); [Mediabunny: writing media files](https://mediabunny.dev/guide/writing-media-files)
- A WebKit bug report describes export frame-rate problems when rendering canvas frames as fast as possible and encoding with WebCodecs in Safari — [WebKit Bugzilla 255869](https://bugs.webkit.org/show_bug.cgi?id=255869)
- gifenc (Matt DesLauriers) is a fast, lightweight pure-JS GIF encoder, claimed often more than 2× faster than gif.js with similar visuals; quantizer is a PnnQuant port (pairwise nearest neighbour); explicit `quantize` → `applyPalette` → `writeFrame` workflow allows per-frame palettes; supports dithering — [gifenc on GitHub](https://github.com/mattdesl/gifenc)
- gif.js uses NeuQuant quantization and encodes in web workers (gif.worker.js must sit next to gif.js) — [gif.js docs via Algolia DocSearch](https://docsearch.algolia.com/mcp/docs/repo/jnordberg/gif.js); no head-to-head quality benchmark found
- Safari canvas area limit: historically 16,777,216 px ("Canvas area exceeds the maximum limit") — [PQINA: Canvas Area Exceeds The Maximum Limit](https://pqina.nl/blog/canvas-area-exceeds-the-maximum-limit/); a 2025 test suggests iOS 18 raised it to 8192×8192 / 67,108,864 px, undocumented by Apple — [lionpuro: Canvas is finally usable on Safari](https://lionpuro-com.pages.dev/posts/canvas-is-finally-usable-on-safari)
- Limits depend on browser, WebGL settings and hardware; the `canvas-size` npm package detects the max at runtime — [canvas-size](https://npmjs.com/package/canvas-size); [geOps: Determining maximum HTML Canvas sizes](https://geops.com/en/blog/html-canvas-for-raster-exports)
- PQINA also documents a separate Safari "Total canvas memory use exceeds the maximum limit" failure — [PQINA: Total Canvas Memory Use](https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/)

### Inferences
- **Export matrix (proposal)**:
  - PNG: re-render the grid offscreen at N pixels per cell (not upscaling the screen canvas), `imageSmoothingEnabled = false`, then `canvas.toBlob()`. Offer 1×, 4× and "print" presets. Embed the share URL/rule in the filename (e.g. `life_B36S23_g412.png`).
  - Print sizes: A3 at 300 DPI is 3508 × 4961 = 17.4 M px, which exceeds the older 16.7 M px Safari cap, so render print PNGs in horizontal strips and stitch, or offer SVG/PDF instead. A4 at 300 DPI (2480 × 3508 = 8.7 M px) is safe.
  - SVG: cells are on a grid, so vector export is trivial. Merge horizontal runs of live cells into single `<rect>`s, or trace connected regions into one `<path>` per region (marching squares or simple boundary tracing) to cut file size and give designers clean shapes for Illustrator/Figma. Option for rounded "blob" outlines via marching squares with interpolation over a smoothed field. Output size scales with live cell count, so cap or warn at large grids.
  - GIF: gifenc with a fixed 2–16 colour palette (Life palettes are tiny, so quantization is nearly free and lossless if you build the palette yourself instead of quantizing). Loop the exported range; for oscillators, export exactly one period for a seamless loop.
  - MP4/WebM: Mediabunny `CanvasSource` or canvas-record's WebCodecs encoder, stepping one generation per frame for deterministic timing regardless of device speed; fall back to MediaRecorder + `captureStream(0)` + `requestFrame()` where WebCodecs is missing. Pixel-art grids compress badly with chroma subsampling; render at an integer scale and a high bitrate.
  - Sprite sheet: render generations g0..gN into a grid atlas PNG plus a JSON manifest (frame size, count, fps) for game/motion designers.
  - Tileable/seamless: the simulation on a torus (wrap-around edges) is seamless by construction, so exporting the full torus gives a repeating pattern tile; mark this as a "seamless" toggle.
  - Space-time export: the stacked-generations view as SVG (isometric layers) or a PNG "long exposure" poster.
- **Do the export in a worker** with OffscreenCanvas where available so the main animation stays responsive; show progress for long renders.
- **Keep canvases origin-clean** (no cross-origin images or fonts drawn into the canvas) or `captureStream`/export will throw `SecurityError`.

### Gaps
- Did not verify current (late 2026) WebCodecs encode support in Safari/Firefox per codec; Mediabunny's `getFirstEncodableVideoCodec` exists precisely because support varies.
- Did not fetch MDN pages for MediaRecorder, `toBlob`, or `OffscreenCanvas.convertToBlob`; their caveats (supported MIME types per browser, async behaviour) are not sourced here.
- ccapture.js was not researched; canvas-record and Mediabunny appear to supersede it but this was not confirmed.
- No source on SVG export via marching squares specifically for CA tools.

## Social and multiplayer (shared canvases, "your life meets others", galleries, lightweight backends, privacy)

### Takeaway
Multiplayer Life on the web has been done many ways (server-authoritative WebSocket sims, browser-distributed grids, territory games). For a two-person team, a Cloudflare Durable Object per "room" (directly or via PartyKit, which Cloudflare acquired) is the lightest authoritative option and is available on the Workers Free plan; Supabase Realtime Broadcast is an alternative with clear free-tier limits. Because the simulation is deterministic, you only need to sync *inputs* (seeds, stamps, rule), not grid frames.

### Cited Findings
- r/place (2017) was a globally shared 1,000 × 1,000 pixel canvas; the architecture reportedly stored the board as a bitfield, using Redis, WebSockets and RabbitMQ, with Fastly caching; peak placement rate was nearly 200/s against a calculated max of 333/s (figures via third-party summaries of Reddit's post and talk) — [Fastly: Reddit on building and scaling r/place](https://fastly.com/blog/reddit-on-building-scaling-rplace); [bram.us: How Reddit built r/Place](https://www.bram.us/2017/04/24/how-reddit-built-r-place)
- Joseph Gentle's write-up on building an r/place clone in a weekend is a small-team reference — [josephg.com: Building a r/place in a weekend](https://josephg.com/blog/rplace-in-a-weekend)
- Multiplayer Life precedents: MultiLife.live (realtime multiplayer canvas "digital lava lamp") — [pkg.go.dev: multi-life](https://pkg.go.dev/github.com/alex-nicoll/multi-life); "Conway's Game of Life with friends" — [DEV Community](https://dev.to/jmercha/conway-s-game-of-life-with-friends-3jj9); silky/conway, real-time persistent multiplayer Life — [GitHub silky/conway](https://github.com/silky/conway); thomasmktong/game-of-life with Socket.io and shared client/server rule logic — [GitHub](https://github.com/thomasmktong/game-of-life); lifeworld, Life distributed across participants' browsers — [awesome.ecosyste.ms: lifeworld](https://awesome.ecosyste.ms/projects/github.com%2Fhughjonesd%2Flifeworld); Obelisk, a server-run continuous simulation broadcast to observers — [CodeProject](https://www.codeproject.com/Articles/787606/Persistent-Client-Server-Game-of-Life-with-Obelisk)
- Each PartyKit server ("Party") is backed by a Cloudflare Durable Object — [PartyKit docs: How PartyKit works](https://docs.partykit.io/how-partykit-works/); Cloudflare acquired PartyKit — [Cloudflare blog](https://blog.cloudflare.com:8443/zh-cn/cloudflare-acquires-partykit)
- PartyKit's cursor-party adds multiplayer cursors to any site with one script tag — [GitHub partykit/cursor-party](https://github.com/partykit/cursor-party); Cloudflare has a live-cursors tutorial using Durable Objects — [Cloudflare tutorial](https://developers.cloudflare.com:2053/workers/tutorials/live-cursors-with-nextjs-rpc-do)
- Durable Objects became available on the Workers Free plan (SQLite storage) per a 2025-04-07 changelog — [Cloudflare changelog](https://developers.cloudflare.com/changelog/2025-04-07-durable-objects-free-tier); free-tier limits listed as 100,000 requests/day and 13,000 GB-s duration/day — [Cloudflare Durable Objects product page](https://www.cloudflare.com/developer-platform/products/durable-objects/); free storage is listed as 5 GB on the product page but 1 GB in the FAQ (conflict) — [Durable Objects FAQ](https://developers.cloudflare.com/durable-objects/reference/faq)
- With the WebSocket Hibernation API, idle hibernation-eligible Durable Objects are not billed for duration; incoming WebSocket messages count toward requests (a 2024 changelog cited a 20:1 ratio, which may have changed). Paid plan: $5/month minimum, $0.15 per million requests, $12.50 per million GB-s — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing)
- Supabase Realtime free tier: 100 messages/s, 20 presence messages/s, 100 channel joins/s, 200 concurrent connections, 2 million messages/month quota — [Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits); [rate limits](https://supabase.com/docs/guides/realtime/rate-limits); [pricing](https://supabase.com/docs/guides/realtime/pricing)
- tldraw's multiplayer starter uses one Durable Object per room for WebSocket sync — [tldraw multiplayer starter kit](https://tldraw.dev/starter-kits/multiplayer)

### Inferences
- **Lockstep, input-only sync**: since Life is deterministic, clients can run the sim locally and only broadcast events like `{gen, type:'stamp', cells, rule}`. The room (Durable Object) assigns authoritative generation numbers and ordering; late joiners get the latest keyframe + event log. This keeps bandwidth tiny and fits free tiers.
- **"Your life meets others' lives" patterns**:
  1. *Shared arena*: one big toroidal world where each visitor's fingerprint seed is dropped at a position derived from their hash; patterns collide. Colour cells by "lineage" (which visitor's seed they descend from: a born cell inherits the majority colour of its parents), so visitors see their pattern invading or being absorbed.
  2. *Asynchronous encounter* (no realtime server): the current "stranger" button becomes "meet the last N visitors". Store only `{hashedId, rule, timestamp}` (not fingerprints); the client regenerates each pattern from the hash.
  3. *Pairing*: two visitor seeds placed facing each other, half the grid each; outcome (who survives, final population) is a playful "compatibility" result.
  4. *Rule mixing*: average or XOR two visitors' 18-bit rules to make a "child" rule.
- **Gallery without personal data**: store a one-way hash (salted, e.g. SHA-256 of the fingerprint plus a server-side secret) and derived parameters only. Because patterns are regenerated from the hash, the gallery never needs images, and the hash cannot easily be reversed into device attributes. Show a "remove my entry" control keyed to the visitor's own hash.
- **Privacy framing of the fingerprint seed**: tell visitors what is read (e.g. screen size, timezone, user agent) and that only a hash leaves the browser; offer "use a random seed instead". Fingerprinting is commonly treated as personal data under EU privacy rules, so a consent-free design should keep the fingerprint client-side and only ever transmit a non-reversible derived ID (unsourced; verify legally).
- **WebRTC peer-to-peer** is possible for small rooms but still needs a signalling server and TURN for some networks, so a Durable Object/PartyKit room is simpler for two people.
- **Moderation**: shared drawing canvases invite offensive drawings (a known r/place dynamic). Mitigations: allow only stamps of known patterns in the shared world, rate-limit placements (r/place used a cooldown), and let Life itself erase drawings over time.

### Gaps
- Could not fetch Reddit's own "How we built r/place" (2017) or the 2022 RedditEng posts; figures above come from Fastly and bram.us summaries.
- Did not verify current PartyKit pricing or whether PartyKit's hosted platform still runs separately versus being folded into Cloudflare's `partyserver`/Agents tooling as of late 2026.
- No legal source checked for whether a hashed browser fingerprint counts as personal data under GDPR/ePrivacy; this needs verification.
- Liveblocks, Yjs and other CRDT options were not researched (likely overkill for input-only lockstep).

## Accessibility and mobile (reduced motion, keyboard, touch drawing)

### Takeaway
Respect `prefers-reduced-motion` by starting paused or slow and avoiding large pans/zooms; make every control a real labelled form control with keyboard shortcuts (copy.sh's key map is a solid template); scope `touch-action: none` to the canvas only; and add a text/audio layer (generation, population, "settled into period-2") so the piece is not purely visual.

### Cited Findings
- `prefers-reduced-motion` has values `no-preference` and `reduce`; `@media (prefers-reduced-motion)` equals `reduce`. Baseline widely available since January 2020. Animations "can trigger discomfort for those with vestibular motion disorders," and "scaling or panning large objects can be vestibular motion triggers" — [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- OS settings that set it include Windows 11 Accessibility > Visual Effects > Animation Effects, macOS Accessibility > Motion > Reduce motion, iOS Accessibility > Motion, Android 9+ Accessibility > Remove animations — [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- `touch-action: manipulation` keeps panning and pinch zoom but disables double-tap zoom, removing click delay; `touch-action: none` may block browser zoom for low-vision users — [MDN: touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action)
- copy.sh/life demonstrates a full keyboard map (Space, Tab, Enter, Backspace, `[`/`]`, arrows/HJKL, +/-) — [copy.sh/life](https://copy.sh/life/)
- Silk works with touchpads, styluses and fingers, and has an iPhone/iPad app — [Creative Bloq](https://www.creativebloq.com/art/weave-beautiful-patterns-light-awesome-tool-2132002); [Boing Boing](https://boingboing.net/2021/09/11/weave-silk-is-a-relaxing-website-to-play-around-on-when-im-feeling-stressed.html)

### Inferences
- **Reduced motion behaviour**: check `matchMedia('(prefers-reduced-motion: reduce)')` and listen for changes. When set: start paused with a visible Play button, cap speed (e.g. ≤ 4 gen/s), disable trails/flashing, and replace camera orbit in 3D views with static isometric views. Rules like B0 or Day & Night variants that invert the whole grid every step produce full-screen flashing; warn about or exclude them (WCAG 2.3.1 "three flashes" is relevant — not fetched, verify).
- **Always offer pause**: auto-playing animation should have a pause control reachable by keyboard (WCAG 2.2.2 Pause, Stop, Hide — not fetched, verify).
- **Keyboard drawing**: a focusable canvas with an arrow-key cursor cell, Enter/Space to toggle, and stamp placement at the cursor, so drawing is possible without a pointer.
- **Screen reader layer**: an `aria-live="polite"` region announcing state changes at a throttled rate (e.g. on pause, or every few seconds: "Generation 200, 143 cells alive"), plus a text description of the visitor's rule ("cells are born with 3 or 6 neighbours, survive with 2 or 3").
- **Mobile layout**: canvas fills the width; controls in a bottom sheet with ≥44 px touch targets; one-finger draw / two-finger pan and pinch; a draw/pan mode toggle for users who cannot do multi-touch. Use `devicePixelRatio` for crisp cells and cap grid size on low-end phones (or use WebGL/WebGPU for the sim).
- **Battery and background tabs**: pause the sim when `document.hidden` (Page Visibility) and on low-power; requestAnimationFrame already throttles hidden tabs.
- **Colour**: alive/dead must meet contrast; palettes chosen by designers should be checked, and a high-contrast option kept.

### Gaps
- Did not fetch WCAG success criteria (2.2.2, 2.3.1, 2.5.x pointer gestures); they are named in inferences for the report writer to verify.
- No source found on screen-reader accessible cellular automata tools specifically.
- Did not test current mobile performance limits for large grids.
