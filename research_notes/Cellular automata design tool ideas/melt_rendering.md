# Melt Rendering: Making Game of Life Cells Blend Into Each Other in the Browser

Context: 71x71 binary grid per tile, up to 32 tiles (~161k cells total), ~20 generations/s, possibly growing to 256x256 to 512x512 per tile. Browser-only, vanilla JS, no build step.

## Q1. Correct terms, and which change the look vs the simulation

### Takeaway
Almost every technique is a render-only "binary image -> smooth scalar field -> threshold (isocontour)" pipeline. The names differ by how the field is built: blur (gooey filter), sum of falloff kernels (metaballs / implicit surfaces), distances (SDF + smooth-min), or interpolation (bilinear/bicubic upscale + threshold, marching squares). Only SmoothLife and Lenia change the simulation itself. Reaction-diffusion is another simulation, which you can only imitate as a look.

### Cited Findings
- **Metaballs / implicit surfaces / isosurfaces:** each ball adds a field f(x,y) = sum r_i^2 / ((x-x_i)^2 + (y-y_i)^2). Points with f >= 1 are inside, and the outline is the contour f = 1. — [Jamie Wong, Metaballs and Marching Squares](https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/)
- The Coding Train describes metaballs as "aka Isosurfaces". — [Coding Train #28 Metaballs](https://thecodingtrain.com/challenges/28-metaballs)
- **Marching squares:** sample the field at cell corners and build a 4-bit case index (16 cases). Cases 0 and 15 have no edge, and the saddle cases 5 and 10 are ambiguous. Without interpolation you only get 45-degree edges. With linear interpolation along each edge, Q_y = B_y + (D_y - B_y)*(1 - f(B))/(f(D) - f(B)), the contours look smooth. — [Jamie Wong](https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/)
- **Gooey effect (Lucas Bebber, CSS-Tricks, Feb 2015):** an SVG filter chain. `feGaussianBlur` (stdDeviation 10) feeds `feColorMatrix`, whose alpha row `0 0 0 18 -7` multiplies alpha by 18 and subtracts 7. That boosts contrast so blurred shapes merge "like liquid". `feBlend` or `feComposite atop` can then put the original back on top. — [CSS-Tricks, The Gooey Effect](https://css-tricks.com/gooey-effect/)
- The older CSS-only method (`filter: blur() contrast()`) distorts colours, needs a solid background and blurs real content. The SVG version touches only alpha, so colour survives, but it needs a transparent background. — [CSS-Tricks](https://css-tricks.com/gooey-effect/)
- **Signed distance fields with smooth minimum (smin):** Inigo Quilez's article gives quadratic, cubic, quartic, exponential, root, sigmoid and circular smin. In his normalisation, k "always maps directly to the thickness of the blended area, in actual distance units". Quadratic is his default: fast, never overestimates distance, close to circular. For example, with K = 4k and h = max(K - |a-b|, 0)/K, smin = min(a,b) - K*h^2/4. — [Inigo Quilez, smooth minimum](https://iquilezles.org/articles/smin/)
- Quadratic, cubic, quartic and circular smin are "rigid": they keep shapes unchanged outside the blend zone. Exponential, root and sigmoid distort shapes everywhere. Only exponential and geometric-circular are associative (order-independent), so blend order matters for quadratic. — [Inigo Quilez](https://iquilezles.org/articles/smin/)
- **Distance-field magnification (bilinear + threshold):** Valve stores a low-res distance field built from a high-res binary image and alpha-tests at 0.5. Plain bilinear filtering of binary alpha gives blurry or stair-stepped edges. Storing distance lets bilinear filtering rebuild crisp curved edges (a 64x64 field in their example). The paper also covers derivative-based antialiasing, outlines and glows. — [Chris Green, Valve, SIGGRAPH 2007 (PDF)](https://cdn.akamai.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf)
- **Jump Flooding Algorithm (JFA):** a GPU method that approximates a distance transform of 2D seeds in a constant number of passes (Rong & Tan 2006). — [NUS JFA page](https://www.comp.nus.edu.sg/~tants/jfa.html); [Wikipedia](https://en.wikipedia.org/wiki/Jump_flooding_algorithm)
- JFA gives an unsigned field. To get signed distance you subtract a small beta or run it on both sides. A Three.js demo builds a realtime screen-space SDF with JFA for outlines and glow. — [three.js forum JFA demo](https://discourse.threejs.org/t/demo-realtime-sdf-effects-with-the-jump-flood-algorithm/88012); [RTSDF paper](https://arxiv.org/pdf/2210.04449)
- **SmoothLife** (Stephan Rafler, arXiv:1111.1567, 2011) is "the generic generalization" of Life to a continuous domain. It integrates over a disk (inner) and an annulus (outer) instead of counting neighbours, with smooth-step birth and survival intervals. Time steps stay discrete in the base model. — [arXiv:1111.1567](https://arxiv.org/abs/1111.1567); [ar5iv HTML](https://ar5iv.arxiv.org/html/1111.1567)
- **Lenia** (Bert Wang-Chak Chan, arXiv:1812.05433): a 2D CA "with continuous space-time-state and generalized local rule". Over 400 species in 18 families were identified. The follow-up "Lenia and Expanded Universe" (arXiv:2005.03742) adds higher dimensions, multiple kernels and multiple channels. — [arXiv:1812.05433](https://arxiv.org/abs/1812.05433); [arXiv:2005.03742](https://arxiv.org/abs/2005.03742)
- **Glaberish** generalises the continuous Lenia framework to arbitrary Life-like CAs. — [arXiv:2205.10463](https://arxiv.org/pdf/2205.10463)

### Inferences
- **Look-only (the B3/S23 state is untouched):** gooey blur+threshold, metaballs, SDF+smin, bilinear/bicubic upscale + threshold, marching squares, d3-contour, temporal interpolation and trails.
- **Changes the simulation:** SmoothLife, Lenia and Glaberish. Their patterns are not Conway patterns: gliders become "smooth gliders" and so on. Pick one only if the project is willing to stop being "Game of Life".
- **"Reaction-diffusion look":** a different PDE simulation (Gray-Scott). You can fake its organic, labyrinthine edges by thresholding a blurred field and adding noise, but you won't get real reaction-diffusion patterns without running one. I did not research this further.
- **Unifying mental model, useful for the team:** every render-only option is (1) build a scalar field F(x,y) from the binary grid, then (2) draw the set F >= T, with a soft edge for antialiasing. The "melt" is the width of the kernel used in step 1.

### Gaps
- I found no single authoritative taxonomy page that names this exact effect for CA grids. "Metaballs", "gooey" and "isosurface/isocontour" are the community terms.

---

## Q2. Per-technique: mechanism, visual character, cost, and best target (Canvas 2D / WebGL / WebGPU / SVG)

### Takeaway
For live display at this grid size, a WebGL fragment shader that samples the state texture with LINEAR filtering (or a small blur) and applies `smoothstep` around a threshold is the cheapest and most flexible option. Marching squares (d3-contour) is the natural route to vector SVG. The Canvas 2D `ctx.filter` gooey approach is easy but is still disabled by default in Safari as of late 2026.

### Cited Findings
- **Metaball cost:** naive per-pixel sampling of 40 balls on a 700x500 canvas is about 14M operations per frame (about 840M/s at 60 fps), too much for plain JS. Marching squares avoids this by sampling only grid corners. — [Jamie Wong](https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/)
- **Gooey SVG filter performance:** CSS-Tricks warns it "can be resource intensive on large areas". Commenters reported stutter on a high-end phone and jank in Firefox Android. Advice: put the filter on the container and leave a bleed area so edges don't show artefacts. — [CSS-Tricks](https://css-tricks.com/gooey-effect/)
- **Canvas 2D `ctx.filter`:** accepts the CSS filter functions, including `blur()` and `contrast()`, plus `url(#svgFilter)` pointing to an SVG filter element. MDN marks it "Limited availability", not Baseline. — [MDN ctx.filter](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/filter)
- **Support:** Chrome 52+, Firefox 49+ and Edge 79+ support it. Safari desktop 18.0 through 27.3 and iOS Safari 18.0 through 27.2 list it as "Disabled by default". — [caniuse](https://caniuse.com/mdn-api_canvasrenderingcontext2d_filter)
- WebKit bug 198416 (Support CanvasRenderingContext2D.filter) and a separate bug for `OffscreenCanvasRenderingContext2D.filter` are on record. — [WebKit 198416](https://bugs.webkit.org/show_bug.cgi?id=198416); [WebKit 275436](https://bugs.webkit.org/show_bug.cgi?id=275436)
- **GPU Life:** state lives in a texture, one texel per cell, with ping-pong framebuffers. NEAREST filtering keeps the display crisp. Rendering off, a 2048x2048 grid ran over 18,000 iterations/s (author's 2014 claim). "The simulation state never leaves the GPU." — [Chris Wellons (skeeto), A GPU Approach to Conway's Game of Life](https://nullprogram.com/blog/2014/06/10/); demo [skeeto.github.io/webgl-game-of-life](https://skeeto.github.io/webgl-game-of-life/)
- **d3-contour:** `d3.contours().size([n,m]).thresholds([...])` takes a flat array and returns one GeoJSON MultiPolygon per threshold. `.smooth(true)` (the default) linearly interpolates vertices. `contours.contour(values, threshold)` gives a single level. Render it with `d3.geoPath()` to an SVG `d` string or to a canvas context. Coordinates are planar, with cell i+jn at (i+0.5, j+0.5). — [d3-contour docs](https://d3js.org/d3-contour/contour)
- The d3 cloud-contours example blurs a noisy image before contouring. That is the same "blur then isocontour" idea. — [d3-contour docs](https://d3js.org/d3-contour/contour)
- **MarchingSquares.js** (Ronny Lorenz / RaumZeit, npm `marchingsquares` v1.3.3): `isoLines`, `isoBands` and a precomputable QuadTree. **License AGPL v3**, which matters for distribution. There is a TypeScript fork, `marching-squares`, and a WASM alternative, `contour-wasm`, whose authors claim it is faster on large data. — [npm marchingsquares](https://npmjs.com/package/marchingsquares); [npm contour-wasm](https://www.npmjs.org/package/contour-wasm)
- **JFA cost:** the RTSDF paper reports realtime approximate SDF generation at 128 and 256 resolution. Stefan Gustavson's public-domain GLSL JFA code is adapted in vispy. — [RTSDF](https://arxiv.org/pdf/2210.04449); [vispy _sdf_gpu.py](https://sources.debian.org/data/main/p/python-vispy/0.6.6-3/vispy/visuals/text/_sdf_gpu.py)

### Comparison table (synthesis; cost figures are my estimates, see Inferences)

| Technique | How it works | Visual character | Canvas 2D | WebGL/WebGL2 | WebGPU | SVG export |
|---|---|---|---|---|---|---|
| Crisp pixels (baseline) | NEAREST upscale | Hard squares | trivial (`imageSmoothingEnabled=false` + drawImage of 71x71 ImageData) | trivial | trivial | `<rect>` or a merged path |
| **Gooey blur + alpha threshold** | Gaussian blur of the cell image, then alpha contrast/threshold | Liquid, droplets bridge, holes close; corners round | `ctx.filter='blur(px) url(#goo)'` works in Chromium/Firefox, **off by default in Safari**; CSS/SVG filter on a `<canvas>` element works but is costly on large areas | 2-pass separable blur + `smoothstep` threshold, very cheap | same as WebGL | Not vector; rasterises |
| **Bilinear (or bicubic) upscale + threshold** | Sample the binary texture with LINEAR filtering, `smoothstep(T-w, T+w, v)` | Bilinear: chamfered/octagonal blobs, diagonals join through corners; bicubic or B-spline: rounder | Possible via `drawImage` smoothing, then threshold with getImageData (slow at full res) | **Best fit**: one texture fetch per pixel (4 if done manually for bicubic) | same | Equivalent vector via marching squares on the same field |
| **Metaballs (per live cell)** | Sum a falloff kernel r^2/d^2 (or a compact polynomial) from nearby live cells, threshold at 1 | Classic blobby, organic, mercury-like; neighbours bulge toward each other | Too slow per pixel at large grids; OK via marching squares on corners | Loop over a fixed neighbourhood (e.g. 5x5 cells) in the shader; cost grows with radius^2 | Compute shader, same | Via marching squares on the summed field |
| **SDF + smooth-min** | Distance to each live square (or a JFA distance field), combined with `smin(k)` | Controllable fillets: sharp squares outside the blend, smooth fillets inside; can do outlines, glows, offsets | Not practical per pixel | Neighbourhood loop with box SDF + smin, or JFA for large radii | Good fit | Vector via marching squares, or SVG offset paths (not researched) |
| **Marching squares / d3-contour** | Isocontour of a scalar field at corners, edges linearly interpolated | Clean contour lines/polygons; with many thresholds, topographic map look | Fine; draw via geoPath to a canvas context | not needed | not needed | **Native**: GeoJSON to `<path d>` |
| **Temporal interpolation / trails** | Blend previous and next state (or an exponentially decaying trail buffer) before thresholding | Blobs grow and shrink and split smoothly; "breathing" morph; trails give ghosting | OK at small sizes | Two state textures + `mix(prev,next,t)` uniform | same | Per-frame vector snapshots only |
| **SmoothLife / Lenia** | Continuous-state CA with disk/annulus kernels | Organic, cellular, "living tissue"; different dynamics | Slow (FFT/convolution) | Feasible with shaders (Shadertoy versions exist) | Compute shaders | Contour the state field |

### Inferences
- **Per-frame cost at the target sizes.** 32 tiles x 71x71 is ~161k cells. At 512x512 x 32 tiles it is ~8.4M cells. A fragment shader doing 1 to 25 texture fetches per output pixel is trivial for any modern GPU at 20 fps. CPU-side Canvas 2D thresholding with `getImageData` over full-resolution output pixels would likely become the bottleneck at 512x512. This is extrapolated from the Jamie Wong per-pixel cost argument, not measured.
- **Bilinear on a binary grid with threshold 0.5:** a single isolated cell becomes a small diamond or rounded square. Two diagonal neighbours touch at a corner. Larger blobs keep their cell outline with chamfered corners. This is the "least melt" setting. Adding a Gaussian or tent pre-blur widens the kernel and moves toward liquid.
- **WebGL vs WebGPU:** WebGL2 is enough for every render-only technique here and has the widest support. WebGPU is attractive mainly if the simulation moves to compute shaders at 512x512+ (the Google codelab does exactly Game of Life). Neither needs a build step.
- **SVG filters on a canvas** (`style="filter:url(#goo)"` on the `<canvas>` element) avoid the Safari `ctx.filter` gap, because CSS filters on elements are widely supported. The browser then filters the whole composited canvas each frame, which CSS-Tricks warns is expensive on large areas. Acceptable for a few tiles; risky for 32 large tiles on mobile.

### Gaps
- I found no published benchmarks comparing SVG gooey filters, Canvas `ctx.filter` and WebGL blur for CA grids of these sizes. The team should measure.
- I did not verify specific Shadertoy shader URLs for "metaball Game of Life" or SmoothLife. The Lenia portal says it links Shadertoy versions.

---

## Q3. A single "melt" slider, and smooth animation between generations

### Takeaway
Use one scalar, melt in [0,1], mapped to a kernel width (blur sigma, metaball radius or smin k, all in cell units). Hold the threshold near 0.5 and use a screen-space antialiasing width. Animate between generations by interpolating the scalar field between the previous and next state (`mix(prev, next, t)`) before thresholding. Trails come from an exponentially decaying accumulation buffer.

### Cited Findings
- In Quilez's normalised smin, k is the blend thickness "in actual distance units", which makes it a natural slider parameter: k=0 gives exact min (crisp union), larger k gives wider fillets. — [Inigo Quilez](https://iquilezles.org/articles/smin/)
- In the gooey filter, `stdDeviation` controls how far shapes reach to merge. The alpha matrix (`18`, `-7`) sets edge sharpness and the effective threshold (alpha*18 - 7). — [CSS-Tricks](https://css-tricks.com/gooey-effect/)
- In metaballs, the radius r_i scales each ball's field, and the threshold 1 defines the boundary. — [Jamie Wong](https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/)
- Valve's method thresholds at 0.5 and uses shader derivatives for antialiasing. That is the standard way to keep edges crisp at any zoom while the field underneath is smooth. — [Valve SIGGRAPH 2007](https://cdn.akamai.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf)
- Life state can stay in GPU textures with ping-pong buffers, so keeping the previous generation for interpolation costs nothing extra. — [nullprogram](https://nullprogram.com/blog/2014/06/10/)

### Inferences (implementation recipes, not sourced)
- **Slider mapping, WebGL:** `sigma = mix(0.0, 1.5, melt)` in cell units. Run a separable Gaussian on the state texture, or for small sigma just use LINEAR sampling plus one 3x3 tent pass. Then `alpha = smoothstep(0.5 - aa, 0.5 + aa, field)` with `aa = fwidth(field)` (WebGL2 or `OES_standard_derivatives`). At melt=0, switch the sampler to NEAREST so you get exact pixels.
- **Keep the threshold at 0.5 and vary only the kernel width.** Lowering the threshold makes everything fatter (dilation), raising it makes everything thinner. A second "weight" slider could expose that, but one slider stays faithful.
- **Metaball variant:** use a compact-support kernel, e.g. (1 - d^2/R^2)^2 for d < R, so each pixel loops over a bounded neighbourhood. R = mix(0.5, 2.5, melt) cells, and the loop radius = ceil(R).
- **SDF+smin variant:** compute distance to the nearest few live cells (box SDF of half-size 0.5), fold with quadratic smin using k = melt * 1.0 cell, fill where d < 0. At k=0 you get exact squares, the crispest possible.
- **Canvas 2D fallback:** draw the 71x71 grid as ImageData to an offscreen canvas, then `drawImage` it upscaled with `imageSmoothingEnabled = true` (bilinear) onto a canvas that has the CSS filter `url(#goo)`. The `stdDeviation` attribute is the slider. Rewriting SVG filter attributes per frame costs extra, so throttle slider updates.
- **Temporal interpolation:** keep the `prev` and `next` state textures. Each display frame, t = (now - lastStep) / stepInterval, field = blur(mix(prev, next, smoothstep(0,1,t))), then threshold. Births swell in, deaths shrink out, and with melt>0 neighbouring blobs pinch and split like fluid. That decouples display (60 fps) from simulation (20 gen/s).
- **Trails:** keep a float texture `trail = max(state, trail * decay)` (or `mix`) per generation, render the trail with a colour ramp under the thresholded live layer. A decay of 0.8 to 0.95 per generation gives short to long ghosting.

### Gaps
- No source found that specifically documents temporal interpolation for binary CAs. The recipe above is standard graphics practice, but I did not find a citable reference.

---

## Q4. Open-source examples and libraries (URLs)

### Takeaway
There are good primary references for every building block: Quilez (smin), Jamie Wong and the Coding Train (metaballs, marching squares), CSS-Tricks (gooey), d3-contour (vector contours), skeeto, Codrops and Observable regl (GPU Life), the Google WebGPU codelab (WebGPU Life), and Chakazul (Lenia/SmoothLife in JS).

### Cited Findings
- Inigo Quilez, smooth minimum: https://iquilezles.org/articles/smin/ — [source](https://iquilezles.org/articles/smin/)
- Jamie Wong, Metaballs and Marching Squares (2014): https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/ — links a Khan Academy metaballs demo https://www.khanacademy.org/cs/Metaballs%21/6209526669246464 — [source](https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/)
- Coding Train #28 Metaballs (Processing, with a p5.js port linked from the video): https://thecodingtrain.com/challenges/28-metaballs — [source](https://thecodingtrain.com/challenges/28-metaballs)
- Coding Train, Coding in the Cabana #5, Marching Squares (p5.js sketches including "metaball interpolation"): https://codingtrain.github.io/website-archive/challenges/coding-in-the-cabana/005-marching-squares.html — [source](https://codingtrain.github.io/website-archive/challenges/coding-in-the-cabana/005-marching-squares.html); topic page https://thecodingtrain.com/challenges/lang/all/topic/marching-squares
- CSS-Tricks, The Gooey Effect (Lucas Bebber): https://css-tricks.com/gooey-effect/ — [source](https://css-tricks.com/gooey-effect/)
- d3-contour: https://d3js.org/d3-contour/contour — [source](https://d3js.org/d3-contour/contour)
- MarchingSquares.js (AGPL-3.0): https://npmjs.com/package/marchingsquares — [source](https://npmjs.com/package/marchingsquares)
- Valve SDF paper: https://cdn.akamai.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf — [source](https://cdn.akamai.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf)
- JFA: https://www.comp.nus.edu.sg/~tants/jfa.html. The Observable GPU Voronoi with JFA (rreusser) is at https://observablehq.com/@rreusser/gpu-voronoi-diagrams-using-the-jump-flooding-algorithm, and the three.js JFA SDF demo at https://discourse.threejs.org/t/demo-realtime-sdf-effects-with-the-jump-flood-algorithm/88012 — [search results](https://discourse.threejs.org/t/demo-realtime-sdf-effects-with-the-jump-flood-algorithm/88012)
- WebGL Game of Life (skeeto): https://nullprogram.com/blog/2014/06/10/, source http://github.com/skeeto/webgl-game-of-life/ — [source](https://nullprogram.com/blog/2014/06/10/)
- More GPU Life examples: regl on Observable https://observablehq.com/@listenzcc/game-of-life; Codrops three.js https://tympanus.net/codrops/2022/11/25/conways-game-of-life-cellular-automata-and-renderbuffers-in-three-js/; James Fisher raw WebGL https://jameshfisher.com/2017/10/22/webgl-game-of-life/ — [search results](https://observablehq.com/@listenzcc/game-of-life)
- Google "Your first WebGPU app" codelab builds Game of Life with WebGPU render and compute, with no dependencies: https://codelabs.developers.google.com/your-first-webgpu-app; checkpoints at GoogleChromeLabs/your-first-webgpu-app-codelab — [source](https://codelabs.developers.google.com/your-first-webgpu-app)
- SmoothLife paper: https://arxiv.org/abs/1111.1567 — [source](https://arxiv.org/abs/1111.1567)
- Lenia paper: https://arxiv.org/abs/1812.05433; Expanded Universe: https://arxiv.org/abs/2005.03742; JS demo (also runs SmoothLife and GoL): https://chakazul.github.io/Lenia/JavaScript/Lenia; portal https://chakazul.github.io/lenia.html; GitHub https://github.com/Chakazul/Lenia — [search results](https://chakazul.github.io/Lenia/JavaScript/Lenia)
- Particle Lenia (Mordvintsev et al.): https://znah.net/lenia/ — [search results](https://znah.net/lenia/)

### Inferences
- twgl.js and regl can both be loaded from a CDN as single UMD scripts with no build step, which fits the constraint. I did not verify current CDN versions.

### Gaps
- I did not locate and verify specific Shadertoy URLs (e.g. a "metaball Game of Life" or "SmoothLife" shader). Search Shadertoy for "smoothlife", "game of life metaball" or "gooey". The Lenia portal links its own Shadertoy versions.
- I did not check an Observable notebook that specifically contours a Life grid with d3-contour, though d3-contour plus any JS Life implementation is straightforward.

---

## Q5. Recommendations: (a) live display, (b) SVG poster, (c) melted but faithful to the binary state

### Takeaway
(a) A WebGL2 fragment shader: state texture, then a small separable blur or LINEAR sample, then a `smoothstep` threshold, with temporal `mix(prev,next,t)`. (b) d3-contour (marching squares, `.smooth(true)`) run on the same blurred field, at threshold 0.5, giving `<path>` output. (c) A blur or metaball field with the threshold fixed at 0.5 and a small kernel (sigma ≤ ~0.6 cell), or SDF+smin, whose rigidity keeps cells exact outside the blend zone.

### Cited Findings
- GPU Life keeps state on the GPU and scales to large grids (2048^2 at more than 18k iterations/s, 2014 claim). Rendering can read the same texture. — [nullprogram](https://nullprogram.com/blog/2014/06/10/)
- d3-contour outputs GeoJSON MultiPolygons with linearly interpolated vertices, which `d3.geoPath()` turns into SVG path strings. — [d3-contour](https://d3js.org/d3-contour/contour)
- The Canvas 2D `ctx.filter` gooey route is not Baseline and is disabled by default in Safari 18 to 27.x. — [caniuse](https://caniuse.com/mdn-api_canvasrenderingcontext2d_filter); [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/filter)
- Rigid smin variants (quadratic, cubic, circular) preserve shapes outside the blend region, so live cells stay squares except where neighbours fuse. — [Inigo Quilez](https://iquilezles.org/articles/smin/)
- Linear interpolation in marching squares removes the 45-degree look and gives smooth contours. — [Jamie Wong](https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/)

### Inferences
- **(a) Live animated web display:** WebGL2 with one shader program per tile, or better, all 32 tiles packed into one texture atlas (for example 8x4 tiles of 71x71 = 568x284) and drawn in a single pass. The melt slider maps to blur sigma, and a time uniform drives prev/next interpolation. The simulation can stay on the CPU at 71x71 (uploaded with `texSubImage2D` as `R8`/`LUMINANCE` at 20 Hz, tiny) and move to GPU ping-pong at 512x512. Provide a Canvas 2D crisp fallback. The gooey SVG-filter-on-canvas is acceptable only for small demos.
- **(b) Crisp vector SVG poster:** on the CPU, build the field (binary grid upsampled ×2 to ×4, then a Gaussian blur with the same sigma as the live slider). Run `d3.contours().size([w,h]).smooth(true).contour(field, 0.5)` and emit one `<path fill-rule="evenodd">`. Multiple thresholds (e.g. 0.3/0.5/0.7) give a topographic poster variant. Use d3-contour (ISC license, permissive) rather than MarchingSquares.js (AGPL) unless AGPL is acceptable. At melt=0, emit merged squares (or contour the raw binary grid with `smooth(false)`) for a pixel-exact poster. Because the live shader and the SVG export use the same "field + threshold 0.5" definition, the poster matches the screen.
- **(c) Melted but faithful to binary Life:** threshold at exactly 0.5 with a symmetric kernel. An isolated live cell then still renders as a visible blob centred on its cell. Dead cells surrounded by live ones may fill in (holes close), which is the main fidelity cost, so cap sigma so that a single dead cell inside a live block stays open (roughly sigma < 0.5 to 0.7 cell; tune empirically). SDF+smin is the most faithful: k bounds exactly how far geometry can change, so every live square stays exactly square outside a band of width k. Avoid SmoothLife and Lenia here, because they change the dynamics.
- Avoid exponential or root smin for faithful rendering, since they distort shapes globally (per Quilez).

### Gaps
- The fidelity thresholds (which sigma closes a 1-cell hole, which dissolves an isolated cell) are inferred, not sourced. A quick test with a Life still-life catalogue (block, beehive, loaf, pond) would settle them.
- No measured performance numbers for 32 tiles at 512x512 on mobile GPUs.
