# Holography and the AdS/CFT correspondence

[**Start the course**](https://neovand.github.io/holography/) · [Part I](https://neovand.github.io/holography/watch.html?part=1) · [Part II](https://neovand.github.io/holography/watch.html?part=2) · [Textbook](https://neovand.github.io/holography/Holography-and-AdS-CFT.pdf) · [Experiments](https://neovand.github.io/holography/#experiments) · [20 exercises](https://neovand.github.io/holography/practice.html)

[**Quantum gravity from first principles**](https://neovand.github.io/holography/book.html#index) is the shorter, playable route. Start with the [missing light](https://neovand.github.io/holography/book.html#math/1), race a ray to the [AdS boundary](https://neovand.github.io/holography/book.html#geometry/3) and test [what radiation remembers](https://neovand.github.io/holography/book.html#blackholes/1). Each of the 24 pages has a rotatable model, a derivation, sources and a question with feedback. Open **Chapters** to review your answers or print the illustrated companion. Progress stays in your browser. **Copy setting** shares the current page and slider value, leaving your answers private.

[Learning atlas](https://neovand.github.io/holography/atlas.html) · Follow six routes through both films and their textbook pages. In the [thermal interval experiment](https://neovand.github.io/holography/atlas.html#thermal-interval), widen a boundary interval and compare the exact CFT entropy change with the turning depth of a classical BTZ geodesic.

What could two sensors on the edge of a space tell us about gravity in its interior? Work through the mathematics, follow the physics and test the assumptions behind one of quantum gravity’s central conjectures.

| Part | Starting point | Chapters | Lessons | Film |
| --- | --- | ---: | ---: | ---: |
| I · Foundations | Ratios, calculus and complex numbers through quantum mechanics, relativity and field theory | 18 | 152 | 1h 38m 43s |
| II · Holography | Black holes, AdS geometry, the field theory dictionary, entanglement and current research | 19 | 154 | 1h 45m 09s |

Each part also has an introduction. The 250-page book includes worked problems and eight mathematics workshops. Six guided simulations complement the original 20 exercises. Both original 1080p films have synthetic English narration and captions.

## The orbit lab

[Open the experiment](https://neovand.github.io/holography/orbits/) · [Watch the 64-second tour](https://neovand.github.io/holography/orbits/tour.mp4) · [Read the teaching paper](https://neovand.github.io/holography/orbits/paper.pdf) · [Compare the two signals](https://neovand.github.io/holography/orbits/#note3)

Follow two point masses through 2+1-dimensional anti-de Sitter gravity and measure the boundary stress tensor. The single-source family and the loop measurements for circular binaries have closed formulas. The equal-mass profile uses a numerical reduction of the classical field equations. These observables constrain the boundary state but leave its microscopic details open.

- Drag the cylinder to rotate it. Scrub the time slider to freeze a phase. Choose a point on the graph to place a boundary sensor. Both canvases support arrow keys.
- Move **Mass per particle δ** with the fixed scale selected. The graph, rim and history share a calibration as the mass changes. Pin a reference value and compare the total energy. The angular speed in the chosen coordinates stays fixed.
- Compare the distance from the boundary with the distance through the bulk. Vary the mass split in **Same traces** to see a reconstruction ambiguity.
- **Copy view** shares a frozen experiment. The downloads give a PNG and a CSV. The first two tabs sample 720 angles. The last tab gives a family of binaries at fixed traces.
- The numerical construction, limitations and sources are in the review draft. Independent checks of the derivation are welcome. The material makes no priority claim.

The orbit lab is included in the website and local preview. The original standalone HTML player remains a separate edition.

### How many masses made those peaks?

Begin with [the two-sensor exercise](https://neovand.github.io/holography/orbits/#detectors). Guess which run had one mass, then move the offsets and watch the contrast. Change the clock to see why the measurement can fail. The error bars show worst-case bounds. Open **Method and limits** above the orbit workbench to separate its closed formulas, numerical boundary-value solve, teaching comparison and open claims.

- [Teaching kit with notebook and data](https://neovand.github.io/holography/orbits/teaching-kit.zip) · [Student handout without answers](https://neovand.github.io/holography/orbits/students.pdf)
- [Teaching paper](https://neovand.github.io/holography/orbits/paper.pdf) · [Technical supplement](https://neovand.github.io/holography/orbits/supplement.pdf) · [Worksheet and instructor key](https://neovand.github.io/holography/orbits/worksheet.pdf)
- [Replication and journal preparation](SUBMISSION.md). This is an unsigned draft for critical review. No classroom outcomes are claimed.

## Five companion experiments

Each includes a mathematical guide, a 42-second visual explanation, a shareable simulation, figure export and a one-question conceptual check. While watching the film, choose **Explore this frame** to continue the calculation yourself. Open **Method and limits** above each workbench to see what is exact, numerical, semiclassical or only a teaching model—and what the calculation does not establish. A change of screen size can change the layout.

| Experiment | Question | Scope |
| --- | --- | --- |
| [Gravitational collapse](https://neovand.github.io/holography/labs/?lab=collapse) | Can a light pulse be trapped before it meets a shell? | Circular null shell in AdS₃ forming a nonrotating BTZ black hole |
| [Entanglement geometry](https://neovand.github.io/holography/labs/?lab=entanglement) | When does a wedge disconnect? | Two boundary arcs in the vacuum, classical minimal lengths |
| [Bulk reconstruction](https://neovand.github.io/holography/labs/?lab=reconstruction) | What does a single snapshot miss? | Truncated free-field modes with finite sampling and optional noise |
| [Quantum error correction](https://neovand.github.io/holography/labs/?lab=code) | How much of a state survives a lost share? | Three-qutrit erasure code, an analogy for reconstruction |
| [Black hole information](https://neovand.github.io/holography/labs/?lab=information) | How can entropy start to decrease? | Random pure states and a separate island calculation with its own assumptions |

## Reproduce the calculations

The browser runs the solver locally without installing libraries. For the numerical tests use Node.js 22.7 or later. The optional second suite also uses Python, NumPy and SciPy.

```sh
node --test tools/test_*.mjs
python3 tools/test_pair.py
```

The Node suite tests every simulation and checks all five links between film time and model parameters. Orbit tests cover energy conservation, analytic inverse maps, holonomies and the opening comparison. The Python suite tests all 1,891 pairs on the slider grid and checks a sample with independent complex differential-equation integrations. Mesh convergence is an empirical diagnostic. Both distance calculations use the same fitted accessory parameter.

Run pdfLaTeX twice on each of [paper.tex](site/orbits/paper.tex), [supplement.tex](site/orbits/supplement.tex) and [worksheet.tex](site/orbits/worksheet.tex) in their directory. See [the orbit tour renderer](tools/render_tour.py) and [the companion film renderer](tools/render_labs.py) for optional dependencies. The production build serves the finished documents and clips directly. It stages each film's JSON storyboard alongside the video for interactive playback.

## Study online

Open a chapter, then choose **Study in steps** or **Watch continuously**. Study mode pauses after every explanation with a short prediction, equation or claim-boundary prompt; compare your answer with the synchronized transcript and replay only that step when needed. Select any equation or transcript line to cue it directly. Use **Textbook** to read the chapter, **Exercise** for a focused problem and **Experiments** to explore its applications. Part II includes review links to Part I. Search and bookmarks work separately in each part. Progress is stored in the current browser when local storage is available.

- [Watch the two-sensor calculation](https://neovand.github.io/holography/watch.html?part=1&chapter=18)
- [Try the mass–dimension relation](https://neovand.github.io/holography/Holography-Lab.html#dimensions)
- [Study the holographic dictionary](https://neovand.github.io/holography/watch.html?part=2&chapter=6)

## Study offline

Use [Downloads](https://neovand.github.io/holography/#downloads) to save the standalone player and either or both films. Open the downloaded HTML file in a current browser and choose **Open film**. The offline player includes the complete textbook, the original 20 exercises, equations and transcripts. To run the six newer simulations locally, build the full site as described below. Separate subtitle files are also available.

## Build a local copy

Download the [repository ZIP](https://github.com/NeoVand/holography/archive/refs/heads/main.zip) and extract it, or clone this repository. Open a terminal in the project root. The build uses just Python 3.9 or newer. Allow roughly 2 GB of free disk space for the source checkout and generated site.

```sh
python3 tools/course.py preview
```

On Windows use `py -3` in place of `python3`. Visit [the local course](http://127.0.0.1:8000/holography/). This loopback server supports byte ranges for video seeking. Press Ctrl+C to stop. You can also run the two steps independently.

```sh
python3 tools/course.py verify
python3 tools/course.py build
```

The static output is in `_site/`. Serve it over HTTP so the hosted player can fetch the selected lesson list. For a single file that opens directly from disk, use `_site/Holography-Study-Player.html` with the films in `_site/media/`.

### Browser checks

After building the local copy, run the same browser checks as the release workflow with Node, npm and Chrome installed. The test starts a temporary loopback server. Set `CHROME_PATH` if Chrome is outside its default installation location.

```sh
npm ci --prefix tools/browser --ignore-scripts --no-audit --no-fund
node tools/browser/check.mjs
```

The test decodes video in the assembled edition, follows two chapter links, checks the corresponding equations and caption counts, compares the playback and download URLs, and exercises one frame-to-lab transfer per short film. It also tests the homepage mass control, the worksheet and small screens. No npm packages are served to course visitors.

## How publishing works

The [Pages workflow](.github/workflows/pages.yml) validates the scripts and course index, reconstructs each original file, verifies every checksum and publishes only the generated site. Updates to the course source, materials or build tools on the default branch trigger a release. Pull requests run the build checks without deploying. The final job checks the live orbit experiment, paper and course URLs, including byte-range requests on all eight MP4s.

For your own fork, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Run **Actions → Publish the holography course → Run workflow** for the first deployment. Use the URL shown on the deployment job. The app uses relative URLs so a project subpath works. If you rename the project, update the outward-facing source and documentation links.

| Location | Contents |
| --- | --- |
| `site/index.html`, `home.css`, `home.js` | Course home, search, chapter navigation and downloads |
| `site/watch.html`, `player.css`, `player.js` | Browser player, transcripts, timing and review controls |
| `research/` | Reproduction data, instructor notebook and classroom directions |
| `site/labs/` | Companion experiments, mathematical guides and scene players |
| `site/assets/` | Lesson data, cue times, chapter catalog, fonts and artwork |
| `site/orbits/` | Orbit lab, solver, study guide, comparison, paper and companion film |
| `site/media/` | Standalone English SRT tracks |
| `media/manifest.json` | Byte counts and SHA-256 digests for all original materials |
| `media/part-1/`, `media/part-2/` | Exact MP4 bytes in ordered 5 MiB pieces |
| `media/offline/`, `media/textbook/`, `media/equations.zip` | Standalone player, textbook and 918 rendered equation images |
| `tools/` | Reproducible build and local HTTP preview |

The two full-length MP4s exceed [GitHub's individual Git file limit](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github). The build concatenates the pieces in manifest order. It performs no transcoding. Restore missing movie pieces with `python3 tools/course.py import-media /path/to/originals` when both original films are available. The generated site is about 655 MB. Monitor [Pages size and bandwidth limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) if the audience grows.

## Attribution

The textbook lists the sources for each subject. The illustrations, animations and narration were produced with AI assistance. Lora, Inter and DM Mono are distributed with their [SIL Open Font License notices](site/assets/FONT-LICENSES.txt). The orbit lab uses [Latin Modern Math](site/orbits/math-license.txt) for its MathML equations. The standalone applications also include their font notices.

