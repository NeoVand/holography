# Holography and the AdS/CFT correspondence

[**Start the course**](https://neovand.github.io/holography/) · [Part I](https://neovand.github.io/holography/watch.html?part=1) · [Part II](https://neovand.github.io/holography/watch.html?part=2) · [Textbook](https://neovand.github.io/holography/Holography-and-AdS-CFT.pdf) · [Interactive lab](https://neovand.github.io/holography/Holography-Lab.html)

What could two sensors on the edge of a space tell us about gravity in its interior? Work through the mathematics, follow the physics and test the assumptions behind one of quantum gravity’s central conjectures.

| Part | Starting point | Chapters | Lessons | Film |
| --- | --- | ---: | ---: | ---: |
| I · Foundations | Ratios, calculus and complex numbers through quantum mechanics, relativity and field theory | 18 | 152 | 1h 38m 43s |
| II · Holography | Black holes, AdS geometry, the field theory dictionary, entanglement and current research | 19 | 154 | 1h 45m 09s |

Each part also has an introduction. The 250-page book includes worked problems and eight mathematics workshops. The lab has 20 experiments. Both original 1080p films have synthetic English narration and captions.

## The orbit lab

[Open the experiment](https://neovand.github.io/holography/orbits/) · [Watch the 64-second tour](https://neovand.github.io/holography/orbits/tour.mp4) · [Read the technical draft](https://neovand.github.io/holography/orbits/paper.pdf) · [Compare the two signals](https://neovand.github.io/holography/orbits/#note3)

Follow two point masses through 2+1-dimensional anti-de Sitter gravity and measure the boundary stress tensor. The single-source family and the loop measurements for circular binaries have closed formulas. The equal-mass profile uses a numerical reduction of the classical field equations. These observables constrain the boundary state but leave its microscopic details open.

- Drag the cylinder to rotate it. Scrub the time slider to freeze a phase. Choose a point on the graph to place a boundary sensor. Both canvases support arrow keys.
- Compare the distance from the boundary with the distance through the bulk. Vary the mass split in **Same traces** to see a reconstruction ambiguity.
- **Copy view** shares a frozen experiment. The downloads give a PNG and a CSV. The first two tabs sample 720 angles. The last tab gives a family of binaries at fixed traces.
- The numerical construction, limitations and sources are in the review draft. Independent checks of the derivation are welcome. The material makes no priority claim.

The orbit lab is included in the website and local preview. The original standalone HTML player remains a separate edition.

### Reproduce the calculations

The browser runs the solver locally without installing libraries. For the numerical tests use Node.js 22.7 or later. The optional second suite also uses Python, NumPy and SciPy.

```sh
node --test tools/test_orbits.mjs
python3 tools/test_pair.py
```

The Node suite checks energy conservation, analytic inverse maps, holonomies and the opening comparison. The Python suite tests all 1,891 pairs on the slider grid and checks a sample with independent complex differential-equation integrations. Mesh convergence is an empirical diagnostic. Both distance calculations use the same fitted accessory parameter.

Run pdfLaTeX twice on [paper.tex](site/orbits/paper.tex) in its directory to rebuild the four vector figures and technical note. [The tour renderer](tools/render_tour.py) documents its optional dependencies. The production build serves the finished PDF and silent MP4 directly.

## Study online

Open a chapter. Select any equation or transcript line to cue that step, then press **Play**. Use **Book** for the chapter and **Lab** for a related experiment. Part II includes review links to Part I. Search and bookmarks work separately in each part. Progress is stored in the current browser when local storage is available.

- [Watch the two-sensor calculation](https://neovand.github.io/holography/watch.html?part=1&chapter=18)
- [Try the mass–dimension relation](https://neovand.github.io/holography/Holography-Lab.html#dimensions)
- [Study the holographic dictionary](https://neovand.github.io/holography/watch.html?part=2&chapter=6)

## Study offline

Use [Downloads](https://neovand.github.io/holography/#downloads) to save the standalone player and either or both films. Open the downloaded HTML file in a current browser and choose **Open film**. The offline player includes the complete textbook, lab, equations and transcripts. Separate subtitle files are also available.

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

## How publishing works

The [Pages workflow](.github/workflows/pages.yml) validates the scripts and course index, reconstructs each original file, verifies every checksum and publishes only the generated site. Updates to the course source, materials or build tools on the default branch trigger a release. Pull requests run the build checks without deploying. The final job checks the live orbit experiment, paper and course URLs, including byte-range requests on all three MP4s.

For your own fork, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Run **Actions → Publish the holography course → Run workflow** for the first deployment. Use the URL shown on the deployment job. The app uses relative URLs so a project subpath works. If you rename the project, update the outward-facing source and documentation links.

| Location | Contents |
| --- | --- |
| `site/index.html`, `home.css`, `home.js` | Course home, search, chapter navigation and downloads |
| `site/watch.html`, `player.css`, `player.js` | Browser player, transcripts, timing and review controls |
| `site/assets/` | Lesson data, cue times, chapter catalog, fonts and artwork |
| `site/orbits/` | Orbit lab, solver, study guide, comparison, paper and companion film |
| `site/media/` | Standalone English SRT tracks |
| `media/manifest.json` | Byte counts and SHA-256 digests for all original materials |
| `media/part-1/`, `media/part-2/` | Exact MP4 bytes in ordered 5 MiB pieces |
| `media/offline/`, `media/textbook/`, `media/equations.zip` | Standalone player, textbook and 918 rendered equation images |
| `tools/` | Reproducible build and local HTTP preview |

The two full-length MP4s exceed [GitHub's individual Git file limit](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github). The build concatenates the pieces in manifest order. It performs no transcoding. Restore missing movie pieces with `python3 tools/course.py import-media /path/to/originals` when both original films are available. The generated site is about 640 MB. Monitor [Pages size and bandwidth limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) if the audience grows.

## Attribution

The textbook lists the sources for each subject. The illustrations, animations and narration were produced with AI assistance. Lora, Inter and DM Mono are distributed with their [SIL Open Font License notices](site/assets/FONT-LICENSES.txt). The orbit lab uses [Latin Modern Math](site/orbits/math-license.txt) for its MathML equations. The standalone applications also include their font notices.
