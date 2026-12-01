# Identity, Fingerprints and Determinism: Precedents for a Fingerprint-Seeded Game of Life

Research notes compiled 2026-11-30. Topic: a code-art piece where a visitor's browser/machine fingerprint (or a university netID) seeds a Conway's Game of Life pattern under one shared rule ("what determines us? what does not?"). Findings are dated where they are older. Unless a line is marked as an inference, every claim carries a source. Legal guidance (regulator text) is kept apart from commentary and opinion.

---

## 1. Browser fingerprinting as a subject of art, activism and public education

### Takeaway
The strongest precedents make an invisible measurement visible and personal, usually with one simple interaction (a button, a scan, a mirror), then hand the visitor a way to act: a score with an explanation (EFF), a detox kit (Tactical Tech), or a discomfort they reflect on (McCarthy, Depoorter). They split into two tones. Playful, game-like works (Moniker's clickclickclick, Levenson's Stealing Ur Feelings) get people in the door. Forensic or diagrammatic works (Joler/Crawford, Moll, Oliver) earn credibility. Depoorter shows the risk of the provocative mode: when real people are exposed without consent, the reaction is mixed. A Life piece seeded locally fits the playful-but-honest middle.

### Cited Findings

**EFF Panopticlick / Cover Your Tracks (2010 to present)**
- EFF launched the project in 2010 as "Panopticlick" and later renamed it Cover Your Tracks. It produces a uniqueness score showing how identifiable you are while browsing — [EFF, About Cover Your Tracks](https://coveryourtracks.eff.org/about)
- It reports results in **bits of identifying information**. A forum quote of EFF's research puts typical browsers at 5 to 15 bits, about 10.5 on average, and explains that 10 bits picks you out of 2^10 = 1,024 people. This is second-hand, so check it against EFF's own text — [ghacks summary](https://www.ghacks.net/2020/12/28/are-you-protected-against-online-tracking-the-effs-cover-your-tracks-site-has-the-answer/); [Dell community thread](https://www.dell.com/community/en/conversations/virus-spyware/cover-your-tracks/647f9739f4ccf8a8dea25ef2)
- An example user result reads: "unique among the 230,807 tested in the past 45 days… at least 17.82 bits of identifying information." Users noticed the score drifts between runs, and EFF says the test does not cover every technique — [Dell community thread](https://www.dell.com/community/Virus-Spyware/Cover-your-tracks/td-p/8057443); [EFF About](https://coveryourtracks.eff.org/about)

**AmIUnique (INRIA) and its research lineage**
- Gómez-Boix, Laperdrix & Baudry (WWW 2018) collected 2,067,942 fingerprints on a top-15 French website. Only **33.6% were unique**, against more than 80% in earlier opt-in studies. They found that non-unique fingerprints are fragile: change a few features and they very probably become unique — [HAL: Hiding in the Crowd](https://hal.archives-ouvertes.fr/hal-01718234)
- Andriamilanto et al. (2021) later reported 81% unique on the same kind of site, so the two results conflict. Collection method strongly affects the findings — [summary in arXiv 2403.15607 / search result](https://arxiv.org/pdf/2403.15607)
- Four large in-the-wild uniqueness studies predate 2025: Eckersley 2010, Laperdrix et al. 2016 (AmIUnique), Gómez-Boix et al. 2018 and Andriamilanto et al. 2021 — [Mozilla extended paper, 2026](https://research.mozilla.org/files/2026/11/large-Scale_measurement_and_real-world_mitigation_of_web_browser_fingerprinting_in_the_wild_extended_version.pdf)

**clickclickclick.click (Moniker for VPRO Medialab, 2016)**
- A browser-event game: visitors land on a plain page with one green button. The site watches and comments on every movement and click, "revealing the hidden mechanics of online tracking." It followed the installation WE ARE DATA — [VPRO Medialab, "Every click means something" (2016)](https://www.vprobroadcast.com/medialab/news/2016/clickclickclick.click.html); [It's Nice That (2016)](https://www.itsnicethat.com/news/moniker-vpro-clickclickclick-browser-game-181116)
- Moniker (Roel Wouters, Luna Maurer, Jonathan Puckey) ran from 2012 to 2023 and researched the social effects of technology — [studiomoniker.com/about](https://studiomoniker.com/about)
- I could not confirm whether the site is still live.

**Dries Depoorter**
- *The Follower* (2022; ZKM dates it 2023–24) used AI to match influencers' Instagram photos with footage from public webcams at landmarks, filmed at the same moment. It was limited to accounts with at least 100k followers. Smithsonian calls it "controversial", with mixed public reaction — [Smithsonian](https://www.smithsonianmag.com/smart-news/the-followers-influencer-photos-surveillance-footage-180980825/); [ZKM](https://zkm.de/en/artwork/the-follower)
- *Die With Me* (2018 to present) is a chat app that works only when your battery is below 5%: "a place to die together… on your way to offline peace." It shows that a device-state constraint can be the whole concept — [driesdepoorter.be/diewithme](https://driesdepoorter.be/diewithme/); [DeepSec 2026 talk listing](https://blog.deepsec.net/deepsec-2026-talk-surveilling-politicians-unmasking-influencers-fake-likes-and-dying-together-dries-depoorter/)
- Depoorter calls himself a "surveillance artist" — [Make: magazine](https://makezine.com/article/craft/fine-art/the-art-of-surveillance-exposed-by-dries-depoorter/)

**Noah Levenson, *Stealing Ur Feelings* (2019)**
- An interactive AR film that uses your own webcam to show how apps can secretly read your facial emotions. It won Mozilla's $50,000 Creative Media Award and a 2020 Webby, and premiered at the Tribeca Immersive Arcade in 2019 — [Wikipedia: Noah Levenson](https://en.wikipedia.org/wiki/Noah_Levenson); [MIT Docubase entry (via proxy)](https://docubase-mit-edu.ezproxy.canberra.edu.au/?p=20758)

**Joana Moll**
- *Carbolytics* (Aksioma, Ljubljana, 2022) aims "to raise awareness and call for action on the environmental impact of pervasive surveillance within AdTech." It turns invisible tracking into a material (carbon) cost — [Aksioma: Carbolytics](https://aksioma.org/carbolytics)

**Julian Oliver**
- *Transparency Grenade* (2012) is a Soviet-F1-shaped device that captures network traffic and audio in closed meetings and streams it out, as "a network intervention and exposure device" — [Science Gallery Dublin](https://dublin.sciencegallery.com/secret-exhibits/transparency-grenade)
- The *Critical Engineering Manifesto* (2011, with Gordan Savičić and Danja Vasiliev) states that "each work of engineering engineers its user, proportional to that user's dependency upon it" and calls for opening black boxes — [criticalengineering.org](https://www.criticalengineering.org/ce.pdf); [ZKM](https://zkm.de/index%2Ephp/en/node/5816)

**Vladan Joler & Kate Crawford, *Anatomy of an AI System* (2018)**
- A map and 21-part essay tracing the resources, labour and data behind one Amazon Echo through "birth, life and death". It is held by the V&A as a record of "obscured, inaccessible digital and corporate processes" — [Ars Electronica](https://ars.electronica.art/outofthebox/anatomy-of-ai); [V&A](https://collections.vam.ac.uk/item/O1500033/anatomy-of-an-ai-system-website-kate-crawford)

**Tactical Tech, *The Glass Room* (2016 to present)**
- A pop-up exhibition, first in New York in 2016 with Mozilla. Its "Data Detox Bar" lets visitors meet advisors, explore their own data traces and take away a Data Detox Kit. Sources disagree on whether the kit runs 7 or 8 days. A portable "Community Edition" has travelled to libraries, universities and community centres — [The Glass Room: Data Detox Bar](https://www.theglassroom.org/object/tactical-tech-data-detox-bar/); [Tactical Tech archive](https://www.archive.tacticaltech.org/items/show/78); [Glass Room Community Edition call](https://www.tacticaltech.org/news/glassroom-partnership-call/)

**Lauren Lee McCarthy**
- *LAUREN* (2017–2020): McCarthy acted as a human Alexa, watching participants through installed cameras and sensors and controlling their devices. It explores "the tension between intimacy and privacy… convenience and agency" — [Google Arts & Culture](https://artsandculture.google.com/asset/lauren-devices/HQGCxtC9pDOVGw); [Hyperallergic](https://hyperallergic.com/417839/lauren-mccarthy-smart-home-assistant-interview/)
- *SOMEONE* extended this to four homes with multiple human operators. *Follower* (2015 to present) let people request a hidden human follower for a day through an app — [NYU course post](https://wp.nyu.edu/ccfall21/?p=404); [Wikipedia](https://en.wikipedia.org/wiki/Lauren_McCarthy)

### Inferences
- **Engagement pattern.** The works that land best (clickclickclick, Stealing Ur Feelings, Cover Your Tracks) give one gesture and an immediate mirror of the visitor's own data, and the reveal arrives within seconds. A fingerprint-seeded Life world gives that instant "this is mine" moment, then a slow unfolding that no other visitor sees the same way.
- **Tone.** Moniker and Levenson use humour and a direct second-person voice ("you just hovered…"), which disarms visitors instead of lecturing them. Joler and Moll use cool, forensic diagrams. EFF uses a plain score plus a "what to do" list. A hybrid seems strongest: a playful reveal (your glider), then a forensic legend that names each signal and how many bits it carries, then agency (spoof it, see what changes).
- **Ethical contrast.** Depoorter's *The Follower* takes data from non-consenting third parties. LAUREN and *Follower* (McCarthy) are opt-in, intimate and consensual. The Life piece should take McCarthy's side: the visitor exposes only themselves, to themselves.
- The Critical Engineering line "each work of engineering engineers its user" works as an epigraph for the piece. The shared rule B3/S23 is the engineering, and the fingerprint is how the user gets engineered.

### Gaps
- I did not fetch AmIUnique's current live statistics page or its 2016 paper, so the often-quoted figure of about 89% unique (Laperdrix et al. 2016) is unverified here.
- I found no source for Data Selfie (Hang Do Thi Duc & Regina Flores Mir, 2017) or Ellie Harrison's self-tracking works. Searches returned nothing relevant.
- I could not confirm whether clickclickclick.click is currently online.

---

## 2. How unique are browser fingerprints today (2024–2026), and what that means for "uniquely you"

### Takeaway
Uniqueness is real but contingent, and falling. The largest study to date (Mozilla, about 25 million Firefox users, data from June 2025, published November 2026) found that the share of users with a unique fingerprint ranged from 18% to 76% depending on which commercial fingerprinter was modelled, and Firefox's 2025 protections roughly halved those figures. Results depend heavily on OS, on who visits (opt-in test sites inflate uniqueness), and on how uniqueness is computed. Safari 26 (September 2025) and Firefox 145 (November 2025) now add noise or standardise values by default or in private modes. The piece should not claim "this pattern is uniquely you". It should treat uniqueness as a question the work investigates.

### Cited Findings
- **Mozilla large-scale study (published Nov 2026; data collected June 2025):** telemetry from almost 25 million Firefox release users. For three modelled fingerprinters, the share of users with a unique fingerprint fell as each Firefox 143 protection was added: **Fingerprint Pro 75.7% → 46.8%, Signifyd 60.9% → 38.5%, Akamai 18.2% → 9.0%** — [fingerprinting.study](https://fingerprinting.study/); [Mozilla extended paper PDF](https://research.mozilla.org/files/2026/11/large-Scale_measurement_and_real-world_mitigation_of_web_browser_fingerprinting_in_the_wild_extended_version.pdf); [Mozilla Security Blog, 10 Nov 2026](https://blog.mozilla.org/security/2026/11/10/open-research-stronger-privacy-making-firefox-users-harder-to-fingerprint/)
- Same study: uniqueness comes from **a small set of high-impact metrics**. For Fingerprint Pro, 80% of unique users were already identified after 8 of more than 50 metrics. On macOS, clamping screen resolution alone removed about 25 percentage points of uniqueness. Image rendering (canvas), Web Audio and math operations on Android were other sources of variation that Mozilla addressed — [fingerprinting.study](https://fingerprinting.study/)
- Same study: **high Shannon entropy did not reliably predict fingerprinting impact**, so the authors used cohort-size measures (Simpson/HHI) alongside uniqueness. They also report that how uniqueness is computed "can significantly affect the results", that results vary a lot by OS, and that standardisation and randomisation must be paired because neither alone gives privacy — [fingerprinting.study](https://fingerprinting.study/)
- **Firefox 145 (Nov 2025):** a second phase of protections in Private Browsing and ETP Strict, with plans for default-on. Mozilla says it "cuts unique fingerprintability from 35% to 20%" under test conditions. Example measure: always reporting 2 CPU cores — [Mozilla blog](https://blog.mozilla.org/en/firefox/fingerprinting-protections/); [Dataconomy, 11 Nov 2025](https://dataconomy.com/2025/11/11/firefox-145-launches-with-next-gen-anti-fingerprinting-protections/). The 35%→20% figure and the 75.7%→46.8% figure come from different metrics and populations, so do not merge them.
- **Safari 26 (iOS 26 / macOS Tahoe 26, Sept 2025):** Advanced Fingerprinting Protection, introduced for Private Browsing in Safari 17, is now **on by default in all tabs**, and users can restrict it to Private Browsing or turn it off. One outlet (ppc.land) contradicts this, apparently by confusing two settings — [9to5Mac, 29 Jul 2025](https://9to5mac.com/2025/07/29/with-ios-26-safari-will-counter-one-of-the-webs-most-invasive-tracking-methods/); [MacRumors guide](https://www.macrumors.com/guide/ios-26-safari-features/); contradicted by [ppc.land](https://ppc.land/safari-26-tracking-changes-to-impact-marketing-measurement/)
- **Chrome User-Agent reduction:** the UA string is reduced and frozen to limit passive fingerprinting. Detailed values move to User-Agent Client Hints, which servers must request explicitly through `Accept-CH`. By default only three hints are sent: brand and major version, a mobile flag, and the OS name. Rollout ran from desktop in May 2021 to Android in May 2023, and reduction was complete from Chrome M110. A Chromium note says reduction is not enabled for Chrome on Apple devices — [Privacy Sandbox: UA reduction](https://privacysandbox.google.com/protections/user-agent); [Chromium docs](https://chromium.googlesource.com/chromium/src.git/+/HEAD/docs/user_agent/); [Senol & Acar, WPES 2023](https://homes.esat.kuleuven.be/~asenol/ua-reduction/user_agent_reduction_wpes_23.pdf)
- **Demographics leak through fingerprints (Berke et al., PoPETs 2025):** with 8,400 US users, gender, age, income level and race can be inferred from browser attributes commonly used for fingerprinting — [PoPETs 2025(1):720–758](https://petsymposium.org/popets/2025/popets-2025-0038.pdf)
- **Industry policy:** Google lifted its ban on fingerprinting for advertisers, effective 16 Feb 2025. The UK ICO (19 Dec 2024) called this "irresponsible", noting that fingerprinting "relies on signals that you cannot easily wipe" — [ICO statement](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/12/our-response-to-google-s-policy-change-on-fingerprinting); [DLA Piper, Jan 2025](https://privacymatters.dlapiper.com/2025/01/googles-u-turn-on-device-fingerprinting-icos-response-and-subsequent-guidance/)
- **Prevalence:** a 2025 Royal Holloway technical report measured fingerprinting across the Tranco top 10k sites (prevalence, not uniqueness) — [RHUL tech report 2025-3](https://www.royalholloway.ac.uk/media/ecbpoqap/techreport-2025-3.pdf)

### Inferences
- **Selection bias matters for the venue.** Opt-in test sites report more than 80% unique, while a general-audience site found 33.6% (2018). A gallery or classroom of Cornell Tech students on near-identical university-issued MacBooks running Safari 26 or Chrome may produce **fingerprint collisions**. Two visitors would get the same Life seed, and so the same fate. That is a feature: "twins" whose machines are the same and whose lives are therefore identical under a deterministic rule.
- **Noise breaks determinism.** With Safari 26 AFP on, canvas and audio values are perturbed, reportedly per session or per site, so a canvas-hash seed may change between reloads. The work can make this explicit: "your browser is lying on your behalf; your Life changes each time it does." That is a literal answer to "what does not determine us": privacy tech adds randomness to a deterministic portrait. (This is an inference from AFP's stated purpose. I did not verify the exact noise scope in WebKit docs.)
- **Don't hash everything into one opaque seed.** Mozilla found entropy doesn't predict real identifiability and that a few metrics dominate. Map named signals to visible regions or features of the initial grid (screen size to grid bounds, timezone to one quadrant, GPU to another), so visitors can see which part of their "birth" came from which trait.
- **Claim language.** Avoid "uniquely you". Use something like "probably shared with about 1 in N visitors like you", or show the bit count as a crowd size (2^bits). The 10 bits ≈ 1,024 people framing from Cover Your Tracks is the established public-education idiom.
- **Demographic proxy.** The PoPETs 2025 result (income and race inferable from browser attributes) ties directly to the Urban Tech framing. Your device is partly a proxy for your class and background, just as place of birth is. Your initial conditions encode social position.

### Gaps
- I found no 2024–2026 per-attribute entropy table (UA, screen, canvas, WebGL, fonts, timezone) beyond Mozilla's qualitative ranking. The Mozilla PDF may contain one, but I did not extract it. Older per-attribute figures are in Laperdrix et al. 2016/2020 (not fetched).
- I did not source Brave's "farbling" (per-session, per-site randomisation of canvas, audio and similar). From background knowledge it randomises rather than standardises, but this is unverified here.
- arXiv 2403.15607 ("Assessing Web Fingerprinting Risk", 2024) came up in results, but I did not read its figures.

---

## 3. Data portraits, generative identity, and cellular automata as philosophy of determinism

### Takeaway
There is a strong lineage to stand on. Salavon's averaged portraits show the individual dissolving into the group, and Felton's annual reports show the self as a dataset. Conway's Life is the canonical toy universe for compatibilist arguments: Dennett uses it to show that deterministic rules produce agents that avoid harm, and Wolfram uses computational irreducibility to explain apparent free will. Conway himself defended free will (the Free Will Theorem) and was ambivalent about Life. Schelling's segregation model, popularised by *Parable of the Polygons*, adds an Urban Tech reading: shared rules plus small individual preferences give large structural outcomes, and changing the rule can reverse them.

### Cited Findings
**Data portraits**
- Jason Salavon, *The Class of 1988* and *The Class of 1967* (1998): custom software averages graduating yearbook photos from his own family history. His other typological averages include Playboy centerfolds and Old Master paintings — [salavon.com/work/Class](https://salavon.com/work/Class/); [MoCP Midwest Photographers Project](https://www.mocp.org/?p=23093); [aphelis on uniqueness vs averageness](https://aphelis.net/uniqueness-averageness-jason-salavons-every-playboy-centerfold-decades-2002/)
- Nicholas Felton, *Feltron Annual Reports* (2005–2014): "translating quotidian data into meaningful objects and experiences", with the series ending in a final report — [Wikipedia: Nicholas Felton](https://en.wikipedia.org/wiki/Nicholas_Felton_(graphic_designer))

**Conway on Life and free will**
- Conway told biographer Siobhan Roberts "I hate the damned Life game" because it overshadowed mathematics he valued more. He mellowed later. Scientific American calls the relationship complicated because he did not consider Life "real mathematics" — [Numberphile](https://numberphile.com/videos/does-john-conway-hate-his-game-of-life); [i-programmer](https://i-programmer.info/news/112-theory/7029-does-john-conway-hate-life.html); [Scientific American](https://www.scientificamerican.com/article/not-just-fun-and-games/)
- Conway and Kochen's Free Will Theorem: if experimenters have a certain freedom to choose, then particles have exactly the same kind of freedom — [Scientific American: Quantum mechanics, free will and the Game of Life](https://www.scientificamerican.com/article/quantum-mechanics-free-will-and-the-game-of-life/)

**Dennett, *Freedom Evolves* (2003)**
- Pages 36–41 use Life to show that deterministic rules generate higher-order patterns (gliders, eaters) that are "completely unmysterious and explicable" yet can be described as acting and exerting control, producing "complex adaptively appropriate structures". This is the basis of his compatibilism — [IIT Kanpur book excerptise](https://cse.iitk.ac.in/users/amit/books/dennett-2004-freedom-evolves.html); [Scientific American](https://www.scientificamerican.com/article/quantum-mechanics-free-will-and-the-game-of-life/)
- Critics dispute whether his evolutionary account succeeds — [Logos Journal, "Daniel Dennett's Choice"](https://logosjournal.com/article/daniel-dennetts-choice/)

**Wolfram, *A New Kind of Science* (2002)**
- Wolfram writes that "the key, I believe, is the phenomenon of computational irreducibility". Cells follow definite rules "with absolutely no freedom at all", but because the outcome can only be found by running every step, irreducibility creates "a tangible separation between the underlying rules… and its overall behavior". That gap is where apparent free will sits (NKS pp. 750–753) — [NKS p.750](https://wolframscience.com/nks/p750/); [NKS p.751](https://wolframscience.com/nks/p751/); [NKS 15-year view](https://writings.stephenwolfram.com/?p=13536)
- Critique: Bringsjord calls it "epistemologically correct" but "metaphysically wrong", and Wolfram gives no exact formalisation — [arXiv 2101.12033](https://arxiv.org/pdf/2101.12033)

**Schelling / *Parable of the Polygons***
- Vi Hart & Nicky Case (2014) built an explorable based on Schelling's *Dynamic Models of Segregation* (1971). Small individual bias gives large segregation. Their key addition is an **"anti-bias"** rule that reverses segregation. Hart wanted to show "how easy it is for systemic bias to exist, even in a world where everyone's actions seem faultless" — [Wikipedia: Parable of the Polygons](https://en.wikipedia.org/wiki/Parable_of_the_Polygons); [FlowingData, 2014](https://flowingdata.com/2014/12/09/understanding-segregation-with-a-simulation/); [Kill Screen](https://killscreen.com/parable-polygons-teaches-us-danger-and-power-individual-bias)

### Inferences
- **Seed vs rule as the core metaphor.** Dennett and Wolfram both locate "freedom" in the gap between simple rules and what you can predict, not in escaping the rules. That supports the piece's two-part question. *What determines us*: the seed (machine/place of birth) and the rule (society). *What does not*: the irreducible unfolding that nobody, not even the author, can shortcut. Life is also chaotically sensitive, so flipping one cell (one bit of fingerprint) can change everything. That echoes Gómez-Boix's finding that non-unique fingerprints become unique when a few features change.
- **Salavon's averaging, inverted.** Add an "average visitor" view, a running pixel-average of all seeds (computed locally from a public baseline distribution, not from stored visitors). Its Life fate can sit beside yours: the crowd's life vs your life.
- **Conway's ambivalence** gives the work a wry voice. Its maker hated being defined by it, just as visitors may resist being defined by their browser.
- **Parable of the Polygons gives the activist turn.** If the piece only says "you're determined", it is fatalistic. Hart and Case's anti-bias move suggests giving visitors the **rule** too: in a separate mode, let them change B3/S23 and watch every visitor's fate change at once. Seeds are individual, rules are collective and changeable. This fits Urban Tech's interest in policy as rule-change.
- **Schelling as a Life sibling.** Schelling's model is itself a cellular-automaton-like agent model on a grid, so a "city" mode where visitor-seeded patterns are placed as neighbourhoods and interact sits naturally in both lineages.

### Gaps
- I did not verify exact *Parable of the Polygons* parameters (for example the 1/3 bias threshold) from the original page.
- I found no sources on per-visitor generative identities in design (identicons, GitHub's identicons, generative brand systems like MIT Media Lab's 2011 identity). These are known from background but unverified here.
- I did not consult Dennett's direct text (the "avoidance" and "evitability" arguments) or Conway & Kochen's papers.

---

## 4. Ethics and law: reading fingerprint signals locally and showing them back

### Takeaway
**Legal guidance (EDPB, binding interpretation rather than law, adopted 7 Oct 2024):** under ePrivacy Art. 5(3), information that web browsers process strictly inside the device is *not* "gaining access" **as long as the information does not leave the device**. Once the information "or any derivation" of it is accessed, for example sent to a server, Art. 5(3) applies, and local generation is no defence. Art. 5(3) does not always mean consent is needed, because exemptions are assessed case by case. So a fully client-side piece that never transmits the fingerprint or its hash sits outside the "gaining access" trigger by the EDPB's own text. Hosting, CDN fonts, analytics and any "share" or "compare" feature can bring it back in. US law is weaker and patchier, but CCPA's "probabilistic identifier" language may cover fingerprints that are transmitted.

### Cited Findings (legal guidance; quoted from the regulator text)
- **EDPB Guidelines 2/2023 on the Technical Scope of Art. 5(3) ePD, v2.0, adopted 7 October 2024** (draft November 2023). They expand WP29 Opinion 9/2014, which "already clarified that fingerprinting falls within the technical scope of Article 5(3)" (para 2) — [EDPB Guidelines 2/2023 v2.0 PDF](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **Para 44 (key for this project):** "...web browsers that process information stored or generated information inside the device (such as cookies, local storage, WebSQL, or even information provided by the users themselves). The use of such information by an application would not constitute a 'gaining of access to information already stored' … **as long as the information does not leave the device**, but when this information or any derivation of this information is accessed, Article 5(3) ePD would apply." — [EDPB 2/2023 v2.0](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **Para 33:** JavaScript where "the accessing entity instructs the browser of the user to send asynchronous requests with the targeted information" clearly falls within Art. 5(3) — [EDPB 2/2023 v2.0](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **Para 43:** relying on protocol mechanisms such as HTTP headers ("accept" field, user agent) or ETags "to collect information (for example in the context of fingerprinting…) can lead to the application of Article 5(3)" — [EDPB 2/2023 v2.0](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **Para 53 (local processing):** if locally processed information "is made available to a third-party, for example sent back over the network to a server", that is gaining access. "The fact that this information is being produced locally does not preclude the application of Article 5(3)." — [EDPB 2/2023 v2.0](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **Paras 4, 40, 56:** the guidelines do not address exemptions (for example "strictly necessary for a service explicitly requested"). "The applicability of this article does not systematically mean that consent needs to be collected." Exemptions are case by case under national transposition — [EDPB 2/2023 v2.0](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **UK ICO (Dec 2024):** "businesses do not have free rein to use fingerprinting"; it must be "lawfully and transparently deployed". The ICO published draft guidance on storage and access technologies covering fingerprinting, scripts and local storage — [ICO statement](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/12/our-response-to-google-s-policy-change-on-fingerprinting); [Freevacy](https://www.freevacy.com/news/ico/ico-slams-googles-u-turn-on-fingerprinting-releases-pecr-guidance/6030)
- **US / California (statute; interpretation is commentary):** CCPA "personal information" includes information "capable of being associated with… a particular consumer or household" and lists "device identifiers, cookies… probabilistic identifiers". A "probabilistic identifier" is identification "to a degree of certainty of more probable than not" — [Cal. Civ. Code §1798.140](https://california.public.law/codes/ca_civ_code_section_1798.140); [NAI analysis](https://thenai.org/wp-content/uploads/2021/07/naianalysis_verifiableconsumerrequests9_2019.pdf). A blogger (opinion, not a regulator) argues fingerprinting could fall under this, but notes that "device" is defined as a physical object — [John D. Cook, 2019](https://www.johndcook.com/blog/2019/02/04/probabilisitic-identifiers-in-ccpa/)

**Disclosure patterns at comparable educational sites**
- Mozilla's own research collection was opt-in, carried no client ID, was sent over Oblivious HTTP, was seen raw by only four employees, kept for 90 days and suppressed values seen fewer than 100 times. This is a model of data minimisation to cite — [fingerprinting.study](https://fingerprinting.study/)
- EFF's Cover Your Tracks explicitly scopes its claims ("does not cover all tracking and fingerprinting techniques") and frames results as estimates — [EFF About](https://coveryourtracks.eff.org/about)

### Inferences (opinion / design judgement, not legal advice)
- **Client-only architecture keeps the piece inside para 44.** Read signals in JS, hash and seed locally, render locally. No fetch or beacon carrying signals, no analytics, no third-party fonts or CDN scripts at runtime (each request sends IP and UA in HTTP headers to that third party, which para 43 flags as a fingerprinting vector if relied on). Self-host all assets. Normal server access logs from static hosting are a separate, ordinary GDPR question (legitimate interest, short retention) and not specific to this work.
- **The netID path is cleaner.** Para 44 explicitly lists "information provided by the users themselves" as outside "gaining access" if it stays local. Hashing a typed netID locally avoids passive collection entirely. But a netID is directly identifying personal data, so never transmit it, never store it in localStorage without telling the user, and say so on screen.
- **Any "compare with a stranger" or "Schelling city of visitors" feature that sends seeds to a server changes the legal posture** under para 53: hashes are "derivations". Options: (a) compare against a pre-computed, synthetic or published baseline distribution shipped with the page; (b) explicit opt-in to contribute a coarse, non-unique bucket (for example k-anonymised with Mozilla's "seen fewer than 100 times" suppression rule); (c) an in-gallery local network or single shared screen where visitors enter by choice.
- **Disclosure pattern to adopt:** a one-line banner such as "This page reads N things your browser tells every website. Nothing leaves your device," with a "show me" toggle listing each signal and its value, plus a "verify" link pointing to the devtools Network tab or the source code. Making the verification itself part of the work is in keeping with the Critical Engineering ethos of opening black boxes.
- **Ethical stance.** Because the ICO's core worry is that fingerprints are "signals that you cannot easily wipe", the work should end with an exit: how to reduce your fingerprint (Safari 26 AFP, Firefox ETP Strict, Tor/Mullvad), in the style of Tactical Tech's Data Detox.

### Gaps
- I did not retrieve national DPA guidance on what counts as "strictly necessary" for an artwork, or any case law on purely client-side fingerprint display. I found no regulator statement on art or education uses specifically.
- I did not find the final text of the ICO's storage-and-access guidance (it was a draft in Dec 2024) or check whether Google's February 2025 policy was later revised.
- US state laws beyond California (Colorado, Connecticut, Virginia, and the Washington My Health My Data Act) were not researched. The CCPA text retrieved may predate later amendments (for example AB 1008, 2024).
- Note for Cornell context: institutional IRB or FERPA questions around netIDs were not researched.

---

## 5. Concrete feature ideas suggested by the precedents

### Takeaway
The precedents point to features that make the seed legible (which trait made which cells), make determinism testable (spoof a trait, rerun the world), make uniqueness relative (crowd size, twins, collisions), and make the rule collective and changeable (Schelling and Parable-style rule edits). All of these can run client-side.

### Cited Findings (the evidence each idea builds on)
- Bits as crowd size is EFF's established public metric — [EFF About](https://coveryourtracks.eff.org/about)
- A few metrics dominate identifiability; screen resolution alone is worth about 25 points on macOS — [fingerprinting.study](https://fingerprinting.study/)
- Non-unique fingerprints become unique when a few features change — [Gómez-Boix et al. 2018](https://hal.archives-ouvertes.fr/hal-01718234)
- Browsers now standardise (Firefox reports 2 cores) or add noise (Safari 26 AFP) — [Mozilla blog](https://blog.mozilla.org/en/firefox/fingerprinting-protections/); [9to5Mac](https://9to5mac.com/2025/07/29/with-ios-26-safari-will-counter-one-of-the-webs-most-invasive-tracking-methods/)
- Demographics are inferable from fingerprint attributes — [Berke et al., PoPETs 2025](https://petsymposium.org/popets/2025/popets-2025-0038.pdf)
- Schelling plus an anti-bias rule reverses segregation — [Wikipedia: Parable of the Polygons](https://en.wikipedia.org/wiki/Parable_of_the_Polygons)
- One-button, every-gesture-is-measured interaction — [VPRO: clickclickclick](https://www.vprobroadcast.com/medialab/news/2016/clickclickclick.click.html)
- Constraint-based device-state art (battery below 5%) — [Die With Me](https://driesdepoorter.be/diewithme/)

### Inferences (feature proposals)
1. **Legible seed / "birth certificate".** Divide the initial grid into labelled regions, one per signal (timezone, language, screen, GPU or WebGL renderer, canvas hash, core count, touch support). Hovering a region shows the raw value and its approximate bits. This replaces an opaque single hash and teaches which traits matter.
2. **"Spoof yourself" sliders.** Change one trait (timezone, screen width, language) and rerun from the same rule. Show a diff overlay and a "divergence after N generations" readout. This makes chaos and irreducibility felt: one bit changes a life.
3. **Twin finder / collision counter.** Estimate how many people share your seed, as "1 in ~2^bits", using a shipped baseline distribution. In a gallery or classroom, show actual collisions on a shared screen (opt-in), where identical machines live identical lives.
4. **Privacy-noise mode.** Detect when canvas or audio values change across two reads (as Safari AFP or Brave may do) and show your world flickering between futures: "your browser is defending you by lying." Here the protection becomes the "what does not determine us".
5. **Rule as politics (Parable twist).** Everyone's seed is theirs, but the rule (B3/S23) is shared. Offer a "rule council" mode where changing birth and survival numbers changes all lives at once, and contrast individual seed edits (small effect) with rule edits (systemic effect).
6. **Schelling city.** Place many seeds (yours plus synthetic or opt-in others) as neighbourhood tiles on one grid and let them interact. Measure how quickly "your" cells mix or die at the borders, then add a Schelling-style preference parameter to show sorting emerge.
7. **Average visitor (Salavon).** Overlay the average seed of a baseline population and its life, beside yours.
8. **Clickclickclick-style live narration.** Second-person captions as signals are read ("you have 8 cores," "your clock says New York"), with humour, followed by the forensic legend.
9. **NetID vs fingerprint toggle.** Compare a chosen identity (the netID you typed: institutional, assigned) with a passive one (machine traits: bought or inherited). Two seeds, one rule, two lives. This dramatises assigned vs ascribed identity.
10. **Exit / detox panel.** End with steps to shrink your fingerprint, then rerun: "your life after leaving fewer traces."
11. **Demographic-proxy caution card.** A short note that device traits correlate with income and race (PoPETs 2025), linking machine-of-birth to place-of-birth determinism. Show it as text, without inferring anything about the visitor.

### Gaps
- No user-testing evidence was found on which tone (playful vs forensic) works better for fingerprinting education specifically. The tone guidance above is inferred from the precedents, not from evaluation studies.

---

## Pitfalls to avoid (synthesised; inferences unless cited)
- **Overclaiming uniqueness.** "This pattern is uniquely you" is false for many visitors, especially on Safari 26, Firefox private modes, standard-issue machines or iPhones. Uniqueness depends on population and method — [Gómez-Boix 2018](https://hal.archives-ouvertes.fr/hal-01718234); [fingerprinting.study](https://fingerprinting.study/)
- **Treating entropy as identity.** High-entropy signals are not always the identifying ones — [fingerprinting.study](https://fingerprinting.study/)
- **Silent transmission.** Any network call carrying signals or hashes triggers Art. 5(3) under EDPB para 53. Third-party assets leak IP and UA — [EDPB 2/2023](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- **Exposing others.** The Follower-style controversy comes from non-consenting subjects. Compare features must use synthetic or opt-in data — [Smithsonian](https://www.smithsonianmag.com/smart-news/the-followers-influencer-photos-surveillance-footage-180980825/)
- **Fatalism.** A pure "you're determined" message contradicts Dennett, Wolfram and Hart/Case alike. Include irreducibility (unpredictable unfolding) and changeable rules.
- **Demographic inference.** Never display inferred demographics about the visitor, even as a joke. It reproduces the harm being critiqued — [PoPETs 2025](https://petsymposium.org/popets/2025/popets-2025-0038.pdf)
- **Unstable seeds.** Canvas/audio noise (Safari AFP, Brave) and Chrome's frozen UA mean some signals are constant across millions of users and others change on every visit. Either design for this or choose stable signals deliberately — [Privacy Sandbox UA reduction](https://privacysandbox.google.com/protections/user-agent)
- **Storing netIDs.** Keep them in memory only, unless the visitor opts in with a clear statement.
