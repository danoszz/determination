# Landscape of cellular automata art, creative-coding tools and generative design tools (what designers use them for)

Research notes compiled 2026-11-30. Scope: what a designer can reach in a browser, relevant to turning a Conway's Game of Life code-art project into a visual creator for designers. About 17 searches; most findings come from search-result snippets of primary pages (project sites, museum records, papers). Items I could not verify this session are listed under Gaps, not presented as facts.

## 1. Which CA-specific tools and interactive works exist, and what makes them engaging?

### Takeaway
Existing CA tools fall into two groups. Research or hobbyist simulators (Golly, LifeViewer, Lenia, Flow-Lenia, the Neural CA demos, Particle Life) are deep, fast and good at showing emergence, but they export RLE, PNG or video at best and almost nothing aimed at design. Art pieces such as Max Cooper/Raven Kwok's "Rule 110" are one-off authored works. What makes these engaging is a living, self-organising system you can poke: damage and regrowth, "creatures", parameter sliders that tip between order and chaos.

### Cited Findings
**Classic Life simulators**
- Golly: cross-platform open-source Life/CA simulator on SourceForge. The latest release found is Golly 4.3 (May 2024), together with Golly 1.3 for Android. I found no evidence of a "Golly 5" or a newer web build. — [Golly SourceForge](https://golly.sourceforge.io/); [Golly 4.3 release post](https://bostick.github.io/blog/2024/05/golly-released)
- Golly once shipped a web build ("Golly version 3.x for the Web"), documented in Debian's source package. — [Golly 3.3 for the Web, about page](https://sources.debian.org/data/main/g/golly/3.3-1.1/gui-web/Help/about.html)
- LifeViewer by Chris Rowett: an HTML5/JavaScript-only viewer and editor for Life-like CA, built to embed in other web pages. It is used throughout the conwaylife.com forums and LifeWiki. It supports some rule families (e.g. Margolus) that Golly can only run through rule tables. — [LifeViewer GitHub](https://github.com/rowett/lifeviewer); [LifeWiki: LifeViewer](https://conwaylife.njohnston.ca/wiki/Lifeviewer)
- Forum posts describe a paid "LifeViewer Pro" edition as of July 2024. — [conwaylife forum thread](https://conwaylife.com/forums/viewtopic.php?p=201550)
- conwaylife.com is the community hub for Life and related CA (forums, LifeWiki, pattern collections). — [ConwayLife.com](https://www.conwaylife.njohnston.ca/)

**Continuous and "artificial life" CA**
- Lenia (Bert Wang-Chak Chan): a continuous generalisation of Life, with continuous states, space and time. The browser demo is at chakazul.github.io/Lenia/JavaScript/Lenia.html (portal lists v1.3), and the repo has Python, R, Jupyter, Matlab and JavaScript versions. Main paper: "Lenia: Biology of Artificial Life", Complex Systems (2019), arXiv 1812.05433. — [Lenia portal](https://chakazul.github.io/lenia.html); [Lenia JS demo](https://chakazul.github.io/Lenia/JavaScript/Lenia); [GitHub Chakazul/Lenia](https://redirect.github.com/Chakazul/Lenia); [Complex Systems paper](https://www.complex-systems.com/?p=3160)
- Community browser ports exist, e.g. "Lenia Web". — [wartets Lenia Web](https://wartets.github.io/Lenia-Web)
- Flow-Lenia (Plantec, Hamon, Etcheverry, Oudeyer, Moulin-Frier, Chan): a mass-conservative extension of Lenia. Matter is moved across the grid as a flow (reintegration tracking), which keeps nearly all emerging patterns spatially localised. Update-rule parameters are embedded in the state, which allows multi-species worlds. Best Paper Award at ALIFE 2023. A 2025 Artificial Life journal version covers evolutionary dynamics. The project page offers videos and notebooks, not a polished browser tool. — [arXiv 2212.07906](https://arxiv.org/abs/2212.07906); [Flow-Lenia project page](https://sites.google.com/view/flowlenia/); [2025 journal version summary](https://comdig.unam.mx/2025/08/09/flow-lenia-emergent-evolutionary-dynamics-in-mass-conservative-continuous-cellular-automata)

**Neural Cellular Automata**
- "Growing Neural Cellular Automata" (Mordvintsev, Randazzo, Niklasson, Levin; Distill 2020): an end-to-end differentiable CA model of morphogenesis that grows a target image from a seed and regenerates it after damage. — [Google Research listing](https://research.google/pubs/growing-neural-cellular-automata/)
- Follow-ups in the Distill "Differentiable Self-organizing Systems" thread include "Self-Organising Textures" (Feb 2021), which uses NCA as a differentiable image parameterisation for texture synthesis. — [Distill: Self-Organising Textures](https://distill.pub/selforg/2021/textures); [arXiv: Texture Generation with NCA](https://ar5iv.labs.arxiv.org/html/2105.07299)
- 3D follow-up: "Growing 3D Artefacts and Functional Machines with NCA". — [arXiv 2103.08737](https://arxiv.org/pdf/2103.08737)
- "Neural Cellular Automata: From Cells to Pixels" (EPFL + Google Research, 2025) has an in-browser Texture Demo and Growing Demo. The trained models run on-device and produce full-HD output in real time. On Hacker News users described growing a pattern from a seed, damaging it and watching it heal, and making regenerating PBR textures. A requested feature, stamping new targets onto an existing canvas, was not supported. — [cells2pixels site](https://cells2pixels.github.io/); [arXiv 2506.22899](https://arxiv.org/html/2506.22899v2); [HN thread via Brian Lovin](https://brianlovin.com/hn/48567877)

**Particle Life (CA-adjacent)**
- Jeffrey Ventrella's "Clusters" (browser) lets forces between particle types be asymmetric ("allows Newton's law to be broken"). It inspired Tom Mohr's Particle Life (particle-life.com) and many other browser versions: ciphrd's Atomic Clusters, Mordvintsev's SwissGL version with a 3D variant, hunar4321's particle-life, and a WebGPU version by lisyarus. — [Ventrella Clusters](https://ventrella.com/Clusters/intro.html); [Clusters links page](https://ventrella.com/Clusters/links.html); [hunar4321 particle-life](https://hunar4321.github.io/particle-life/); [lisyarus WebGPU blog](https://lisyarus.github.io/blog/posts/particle-life-simulation-in-browser-using-webgpu.html)

**Other browser CA explorers (closer to "creator" UX)**
- WaveSpeed's free browser CA simulator can save PNG, copy or download the pattern as RLE with its rule, share a link, and render MP4. — [WaveSpeed CA simulator](https://wavespeed.ai/free-tools/cellular-automaton-simulator)
- HexLife (hexagonal CA) has a "Capture Studio" that exports PNG/JPEG, WebM or animated GIF. — [HexLife README](https://raw.githubusercontent.com/Sidem/HexLife/main/README.md)
- "CellCosmos", a WebAssembly CA explorer, exports PNG and shares through a URL that encodes the full parameter state. — [dev.to: CA explorer in WebAssembly](https://dev.to/jsamwrites/i-built-a-cellular-automata-explorer-in-webassembly-here-are-21-visual-experiments-376o)
- Observable notebooks implement Wolfram's elementary CA by drawing one SVG rect per cell, which is easy to adapt for SVG export. — [Observable: Wolfram's elementary CA](https://observablehq.com/@parkerziegler/wolframs-elementary-cellular-automata)
- Older or desktop lineage: MCell; Fourmilab's Cellular Automata Laboratory (WebCA). — [MCell](https://mcell.ca/pages/mcell.html); [Fourmilab Cellab WebCA](https://fourmilab.ch/cellab/manual/webca.html)
- Stewart Smith's "Automata" generator: a website that outputs an Adobe Illustrator file of Wolfram-style CA. This is one of the few CA tools with design-file output. — [Stewart Smith: Automata](https://stewartsmith.io/work/automata)
- Wolfram Demonstrations "Cellular Automaton Fonts" (2007): uses letter bitmaps as initial conditions for 2D CA, and the results often stay readable. — [Wolfram Demonstrations](https://demonstrations.wolfram.com/CellularAutomatonFonts/)

**Art and visual music**
- Max Cooper, "Rule 110": official video by Raven Kwok, from the album "One Hundred Billion Sparks". It builds on the 1D Rule 110 CA (Turing-complete) and extends it with colour and 3D, using Processing-based generative visuals. — [Vimeo](https://vimeo.com/286155835); [Stash Media](https://www.stashmedia.tv/max-cooper-rule-110-music-video-raven-kwok/)
- Related Max Cooper videos use growth simulation rather than CA: "Seething" (Andy Lomas, Cellular Forms) and "Order from Chaos" (Maxime Causeret). — [Dezeen on Seething](https://www.dezeen.com/?p=491156); [Colossal on Order from Chaos](https://www.thisiscolossal.com/2016/12/order-from-chaos-video-maxime-causeret/)

### Inferences
- Engagement drivers that recur across these works: (a) "life-likeness": creatures, gliders, regeneration after damage (NCA, Lenia); (b) direct manipulation such as drawing cells, erasing and damaging; (c) a few sliders that move the system between order and chaos (Particle Life force matrix, Lenia kernel parameters); (d) shareable state (LifeViewer embeds, URL-encoded parameters in CellCosmos).
- Golly and LifeViewer serve pattern researchers. Their UX centres on pattern formats (RLE), rule strings and speed (HashLife), not on visual styling or design export.
- Visual quality in the art pieces (Rule 110 video) comes from post-processing the CA output (colour, depth, smoothing, 3D extrusion). The raw grid is rarely the final image. This supports a "melt/smoothing style" layer.

### Gaps
- Could not verify the current status of copy.sh/life (Fabian Hemmer's JS HashLife Life implementation, prior knowledge) or whether it is still online.
- Could not find a specific, notable "Nolan Lawson" web Life implementation. Unverified.
- Did not gather Shadertoy CA examples (Shadertoy hosts many GLSL Life/reaction-diffusion shaders; prior knowledge, not verified this session).
- Wolfram's 2D CA work (A New Kind of Science, Wolfram|Alpha CA explorer): only the Fonts demo was verified.
- Did not confirm feature lists of Tom Mohr's particle-life.com sandbox.

## 2. Which general generative/creative-coding tools do designers use, and what features do they share?

### Takeaway
The tools designers adopt fastest (Haikei and similar SVG generators) have a narrow scope, a dice/randomise button, a constrained sidebar of parameters and one-click SVG/PNG export. Code-first tools (p5.js, Processing, Hydra, cables.gl, TouchDesigner) are more powerful but need programming or node-patching. The shared feature vocabulary is live parameters, randomise/seed, presets, export and shareable links.

### Cited Findings
- Haikei: web app for generating SVG design assets through per-generator settings (blobs, waves, gradients and so on). A dice button generates a new visual each click, constrained by the right-sidebar settings. Export as SVG or PNG; unlimited SVG downloads on the free tier; code-snippet export (SVG, JSX) on a higher tier (pricing page dated 2022). — [Haikei blog: welcome](https://haikei.app/blog/welcome-to-haikei/); [Haikei generators](https://haikei.app/generators); [Haikei pricing](https://www.haikei.app/pricing/)
- Hydra (Olivia Jack): free, open-source, browser-based live-coding video synth. Each browser window can be a node of a distributed modular video synthesizer, sharing video over WebRTC and mixing through multiple framebuffers. — [Hydra GitHub](https://github.com/ojack/hydra); [Hydra README](https://raw.githubusercontent.com/hydra-synth/hydra/main/README.md)
- cables.gl: browser-based visual patching for interactive WebGL visuals. You can export work at any time and embed it on a website. It is now open source with a standalone offline download. — [cables.gl](https://cables.gl/)
- p5.js add-ons for plotter/SVG export exist (Golan Levin's p5.plotSvg), which shows demand for vector output from generative sketches. — [p5.plotSvg generative example](https://raw.githubusercontent.com/golanlevin/p5.plotSvg/main/examples/plotSvg_generative/README.md)
- CA browser tools that export do so as PNG, RLE, MP4, WebM or GIF and as parameter-encoding share links (WaveSpeed, HexLife, CellCosmos, see Q1). SVG is largely missing. — [WaveSpeed](https://wavespeed.ai/free-tools/cellular-automaton-simulator); [HexLife README](https://raw.githubusercontent.com/Sidem/HexLife/main/README.md)

### Inferences
- Common feature set designers expect from a "generator" (from Haikei plus the CA explorers): (1) randomise or dice with a constrained parameter space; (2) visible, labelled sliders; (3) colour inputs and palettes; (4) SVG plus PNG export, with video/GIF for motion; (5) a shareable URL that encodes the seed and parameters; (6) presets as starting points.
- Seeded reproducibility (the same seed gives the same output) is how a generator becomes an identity system, as in MIT Media Lab 2011 shipping the source code for each logo (Q4).
- Code tools (p5.js, Processing, TouchDesigner) are where CA art is made today. Tools like Haikei are where designers fetch assets. A CA creator would fill the space between them.

### Gaps
- Not verified this session (prior knowledge only): p5.js Web Editor features (sketch sharing, no built-in SVG export); TouchDesigner (Derivative, desktop node-based; free non-commercial licence); Processing; Spline (browser 3D design); Rive (interactive vector animation with state machines); Patternico (seamless pattern maker); Figma generative-pattern plugins; the book "Generative Design" (Gross, Bohnacker, Laub, Lazzeroni; Processing and later p5.js editions with an online sketch site). These need separate verification before they are cited.
- Did not verify Hydra's or cables.gl's recording/export formats.

## 3. What do designers use CA and generative systems for?

### Takeaway
Documented design uses cluster in five areas: textiles and knitting (the most mature CA use, since CA rows map directly to knit rows), brand identity systems, typography (CA-grown or CA-deformed letterforms), music videos and motion, and urban modelling, where CA has been a mainstream urban-growth method since the 1990s (SLEUTH, Batty, White and Engelen).

### Cited Findings
**Textiles and knitting**
- KnitYak (Fabienne Serriere) designs and machine-knits one-of-a-kind and small-run elementary-CA scarves on an industrial knitting machine, including Möbius scarves using Rules 105 and 150. — [Make: Hacked machine knits mathematical scarves](https://makezine.com/article/maker-news/hacked-machine-knits-custom-mathematical-scarves); [Aperiodical: KnitYak](https://aperiodical.com/tag/knityak/); [Scientific American blog](https://www.scientificamerican.com/blog/roots-of-unity/help-make-wearable-cellular-automata-a-thing/)
- A CA scarf write-up explains double-knitting: one face shows Rule 110 and the other the inverted pixels (Rule 193). — [csvoss: What is that scarf?](https://csvoss.github.io/cellular-automaton-scarf)
- An online Knitting Pattern Generator turns CA rules (e.g. Rule 30 on a 25×25 grid) into knitting charts. — [krhablutzel Knitting Pattern Generator](https://krhablutzel.github.io/KnittingPatternGenerator)
- Ravelry hosts many CA knitting projects and patterns (e.g. "1d elementary cellular automata 01001001 scarf", "Cellular Automata Cowl"). An older Ravelry "Cellular Automaton Pattern Generator" is reported as no longer working. — [Ravelry project](https://www.ravelry.com/projects/fbz/1d-elementary-cellular-automata-01001001-scarf); [Ravelry generator page](https://ravelry.com/patterns/library/cellular-automaton-pattern-generator)
- MIT knitting page: Rule 30 tea cosy. — [MIT CA tea cozy](https://web.mit.edu/cfox/www/knitting/b.html)
- Bridges/ICERM math-art gallery shows CA scarves. — [Bridges gallery](https://gallery.bridgesmathart.org/exhibitions/2019-icerm-illustrating-mathematics/mobscarves)

**Typography**
- A Moscow student exhibition identity uses a custom typeface deformed by Life-like cellular patterns, in three styles from subtle to nearly illegible. — [World Brand Design](https://worldbranddesign.com/?p=396758)
- Voskhod's branding for Corpus IT School uses CA that turn words into rule sets that change as the pattern grows. — [The Kind Dispatch: CA as a brand](https://buttondown.com/Kind/archive/cellular-automata-as-a-brand/)
- Verrill, Bridges 2022: Life still-life patterns that form letters. — [Bridges 2022 paper](https://archive.bridgesmathart.org/2022/bridges2022-199.pdf)
- Wolfram "Cellular Automaton Fonts": letters as CA initial conditions. — [Wolfram Demonstrations](https://demonstrations.wolfram.com/CellularAutomatonFonts/)
- Generative type history: FF Beowolf (Just van Rossum and Erik van Blokland, LettError) as an early self-varying typeface. — [SVA: Random Characters](https://sva.edu/features/random-characters-the-past-present-and-future-of-generative-typography)

**Brand identity (generative systems)**
- See Q4 for MIT Media Lab 2011 and 2014 and Casa da Música 2007.
- Data-driven identities: Nordkyn (Neue) builds its logo from live weather-station data; TV Asahi's identity reacts to recorded sound. — [UX Planet: From personalized branding to variable logos](https://uxplanet.org/from-personalized-branding-to-variable-logos-52dbaff49704)
- Grapheine's generative visual identity for Bordeaux Métropole. — [Grapheine](https://grapheine.com/en/magazine/generative-visual-identity-for-bordeaux-metropole/)
- Reference book: Irene van Nes, "Dynamic Identities" (BIS Publishers). — [issuu preview](https://issuu.com/bis_publishers/docs/dynamic_identities/8)
- Rune Madsen's "Printing Code" lecture on dynamic logos notes the main difficulty: constraints that make a logo look good but different on every run. — [Printing Code: Dynamic Logos](https://printingcode.runemadsen.com/lecture-logo)

**Motion and music video**
- Raven Kwok's "Rule 110" for Max Cooper (Q1). — [Stash Media](https://www.stashmedia.tv/max-cooper-rule-110-music-video-raven-kwok/)

**Architecture and urban form (relevant to Urban Tech)**
- CA urban models simulate land-use change through local neighbourhood interactions, from which complex urban patterns emerge (Batty 1998). — [UCL Discovery paper](https://discovery-pp.ucl.ac.uk/1360/1/paper15.pdf)
- White and Engelen developed constrained CA with suitability factors and non-local demographic and economic dynamics (1993, 1997, 2000). — [arXiv: City versus wetland (Vecht CA model)](https://arxiv.org/pdf/1304.1609)
- SLEUTH (Keith Clarke et al., mid-1990s; USGS lineage): CA urban growth model coupled with land-cover change. Its name comes from six inputs (Slope, Land cover, Exclusion, Urban extent, Transportation, Hillshade), and it is controlled by five coefficients (diffusion, breed, spread, slope resistance, road gravity). — [Jantz et al., Env. & Planning B](https://www.woodwellclimate.org/wp-content/uploads/2015/09/JantzEnvPlanB.03.pdf); [Silva & Clarke 2005](https://people.geog.ucsb.edu/~kclarke/Silva&Clarke2005.pdf); [SLEUTH Tehran application](https://arxiv.org/pdf/1708.01089)
- Critique: pure CA models recreate urban patterns well but are criticised for weak treatment of underlying processes. — [Jantz et al. JGIS](https://woodwellclimate.org/wp-content/uploads/2015/09/JantzetalJGIS.05.pdf)

### Inferences
- Textiles are the clearest case of CA used as a design material. A grid-native output (stitch and pixel charts) plus a downloadable chart is the core need, and current generators are scattered hobby tools.
- SLEUTH's named coefficients (diffusion, breed, spread, road gravity) could become designer-facing "growth" parameters, giving a technopoetic bridge between urban CA modelling and the visual creator.
- Identity and typography projects tend to use CA as a deformation or texture applied to a base form (letters, words), not as a raw grid. That points to "seed from text or shape" as a key input mode.

### Gaps
- Did not find design-press coverage (It's Nice That, AIGA Eye on Design, Creative Bloq) of CA in posters specifically. Not searched in depth.
- Did not verify architectural (building-scale) CA design projects. Only urban-scale modelling was covered.

## 4. Notable examples of per-person generative identity (with URLs)

### Takeaway
The canonical case is the 2011 MIT Media Lab identity (TheGreenEyl / E Roon Kang, Richard The): an algorithm gave every member a unique logo plus its source code. Pentagram's 2014 redesign returned to a fixed monogram on the same 7×7 grid, a cautionary data point. Other per-person systems exist at universities, alumni networks and conferences, and Casa da Música (2007) is the canonical per-use (not per-person) logo generator.

### Cited Findings
- MIT Media Lab 2011: designers Richard The and E Roon Kang (TheGreenEyl) used a Processing program to generate logos, about 40,000 shapes in 12 colour combinations. Each member got a unique logo, printed on their business card, plus the source code to reproduce it. Sources disagree on whether 40,000 is the count produced or the number of possible permutations. — [Iconeye](https://www.iconeye.com/?p=9420); [Metalocus](https://www.metalocus.es/en/news/mit-media-lab-identity); [Gizmodo: why MIT Media Lab scrapped its logo](https://gizmodo.com/why-mit-media-lab-scrapped-its-old-logo-after-just-thre-1651927638)
- MIT Media Lab 2014 (Pentagram, Michael Bierut and Aron Fay): replaced the generative system with a fixed "ML" monogram on the same 7×7 grid, extended to 23 research-group glyphs, and reinstated Helvetica. — [Pentagram](https://pentagram.com/work/mit-media-lab/story); [Dezeen](https://www.dezeen.com/2014/10/29/pentagram-mit-media-lab-rebrand-visual-identity/); [It's Nice That](https://www.itsnicethat.com/articles/pentagram-mit)
- Casa da Música, Porto (2007): Sagmeister Inc.; designer Matthias Ernstberger, art director Stefan Sagmeister. The logo generator, inspired by Rem Koolhaas's building form, is in MoMA's collection as software ("Casa da Musica Identity, Logo Generator", gift of the designer 2011) and in Cooper Hewitt's. — [MoMA](https://www.moma.org/collection/works/145254); [Cooper Hewitt](https://www-4.collection.cooperhewitt.org/objects/18794271); [Sagmeister](https://sagmeister.com/work/casa-da-musica/)
- Lodz University of Technology: a generative identity system that can create over 1.5 million unique logos and identity elements for employees from their features. — [Corvinus University paper (PDF)](https://unipub.lib.uni-corvinus.hu/7704/1/VEZTUD20221104.pdf)
- Alumni of Lausanne (EPFL alumni): more than 100,000 customised logos, each unique but with a shared overall look. — [UX Planet](https://uxplanet.org/from-personalized-branding-to-variable-logos-52dbaff49704)
- ValueLabs DI Conference 2020: generated a unique image for each registered participant from their name. — [UX Planet](https://uxplanet.org/from-personalized-branding-to-variable-logos-52dbaff49704)
- DFINITY Internet Identity: an open-source "experimental logo generator" npm package (per-identity generative mark). — [npm @dfinity/internet-identity-generative-logo](https://npmjs.com/package/@dfinity/internet-identity-generative-logo)
- Fabric Museum "F generator" (Communication Arts project). — [CommArts](https://www.commarts.com/project/36298/fabric-museum-f-generator)
- Deloitte Digital trade-show booth: visitors generated their own branded orb with generative AI. — [Deloitte Digital](https://www.deloittedigital.com/us/en/insights/perspective/genai-rebrand.html)

### Inferences
- Per-person systems succeed when (a) a shared grid or frame keeps the family resemblance (the Media Lab 7×7 grid survived both versions), (b) the mapping from person to mark is deterministic, and (c) output works as a vector asset (business cards, badges).
- The 2014 reversal suggests that a pure per-person generative mark can weaken recognisability. A creator tool might offer a fixed "master mark" plus per-person CA variations.
- None of the examples found uses Game of Life or Lenia dynamics as the identity engine. A seed (name or ID) → CA → smoothed vector mark appears unoccupied.

### Gaps
- Could not confirm Ralph Ammer's involvement in Casa da Música (the brief suggested it; no source found).
- Did not verify the live URLs or status of the Lodz and Lausanne systems.

## 5. What gaps remain?

### Takeaway
No browser tool was found that combines (a) CA dynamics (Life, Life-like rules, Lenia-style smoothness), (b) seeding from an identity (text, name, image or hash), (c) designer-grade styling such as melt, smoothing, metaballs and contour, and (d) vector (SVG) plus motion export with reproducible share links. Existing tools each cover one or two of these.

### Cited Findings
- A targeted search for a browser CA pattern generator with SVG export found no tool that offers SVG out of the box. The closest are Stewart Smith's Illustrator-file generator (server-side) and code you can adapt (an Observable notebook drawing SVG rects). — [Stewart Smith: Automata](https://stewartsmith.io/work/automata); [Observable notebook](https://observablehq.com/@parkerziegler/wolframs-elementary-cellular-automata)
- CA explorers that do export offer raster/video/RLE (WaveSpeed: PNG, RLE, MP4, link; HexLife: PNG/JPEG/WebM/GIF; CellCosmos: PNG plus parameter URL). — [WaveSpeed](https://wavespeed.ai/free-tools/cellular-automaton-simulator); [HexLife](https://raw.githubusercontent.com/Sidem/HexLife/main/README.md); [CellCosmos dev.to](https://dev.to/jsamwrites/i-built-a-cellular-automata-explorer-in-webassembly-here-are-21-visual-experiments-376o)
- Designer-oriented generators (Haikei) have the right UX (dice, constrained sidebar, SVG/PNG) but no CA or emergent dynamics. — [Haikei](https://haikei.app/blog/welcome-to-haikei/)
- The CA knitting generator ecosystem is fragmented, and at least one Ravelry generator no longer works. — [Ravelry generator page](https://ravelry.com/patterns/library/cellular-automaton-pattern-generator); [krhablutzel generator](https://krhablutzel.github.io/KnittingPatternGenerator)
- The NCA browser demo can't stamp new targets onto an existing canvas, a compositional control users asked for. — [HN via Brian Lovin](https://brianlovin.com/hn/48567877)
- Generative identity work names the main design problem as constraint design ("look good but different every run"). — [Printing Code](https://printingcode.runemadsen.com/lecture-logo)

### Inferences
- Opportunity: a "Haikei for cellular automata", meaning a dice/seed UI over Life-like rules with styling passes (marching-squares contours, blur-threshold "melt", metaballs, Lenia-like smooth kernels) and export to SVG (vector contours), PNG, GIF/MP4 (evolution over time) and stitch/pixel charts (knitting, cross-stitch, LEGO).
- Identity mode: hash(name or email) → initial grid or rule → N generations → smoothed mark inside a fixed frame. Deterministic and reproducible from a URL, which would answer the MIT Media Lab lesson of family resemblance plus a unique variant.
- Urban Tech angle: expose SLEUTH-like parameters (spread, breed, road gravity) or seed from a city footprint, connecting the artwork to CA's urban-modelling heritage.
- Presets worth shipping, based on what recurs in the works found: classic Life patterns (glider gun), Rule 30/110 (textiles, Max Cooper), Lenia "Orbium"-style creatures, a knit-chart mode, and type mode (letters as initial conditions, as in Wolfram's CA Fonts).

### Gaps
- No user-research data was found on which export formats designers most request from generative tools. The preference for SVG plus PNG is inferred from Haikei's tiering and the p5.plotSvg ecosystem, not from surveys.
- No check of Figma Community plugins for CA or Life (a likely place for an existing competitor). This needs a direct search of the Figma Community.
- Could not verify whether any 2025–2026 commercial tool (e.g. AI-assisted pattern generators) has added CA modes.
