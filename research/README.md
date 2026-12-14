# How many masses made those peaks?

A 45-minute investigation for students who understand travelling waves. The starting point is a measurement at the edge of a space. It has two peaks. Does that establish that two masses move inside?

[Download the full teaching kit](https://neovand.github.io/holography/orbits/teaching-kit.zip) · [Live comparison](https://neovand.github.io/holography/orbits/#match) · [Two-sensor activity](https://neovand.github.io/holography/orbits/#detectors)

All paths below start at the root of the extracted kit or the course repository. The paper is an unsigned draft. The observations are calculations using two specific gravitational preparations. The activity has yet to be evaluated in a classroom.

## Before class

Give students only `site/orbits/students.pdf`. Print single-sided if you want to withhold the second page until after the prediction. Keep `site/orbits/worksheet.pdf` for the instructor. Its third page has the answers and scoring guide. Students can complete the activity with paper and pencil. The live experiment needs a browser and a connection to the course.

| Time | Prompt | What to look for |
| --- | --- | --- |
| 0–5 min | Can you rule out either source from the picture? | A prediction with a reason and a proposed observation |
| 5–20 min | What changes if the two peaks exchange places? | Distinguish the sum of the two travelling profiles from their difference |
| 20–35 min | Can you remove the same unknown shift from both readings? | Show the algebra before revealing the two-sensor activity. Advance the clock to π and try again. |
| 35–45 min | How much error could a decision tolerate? | An explicit decision threshold and one assumption that would invalidate it |

The strongest misconception to listen for is that a peak identifies a particle. Ask learners to draw left-moving and right-moving components separately. If somebody points out that the absolute mean energy distinguishes these two examples, they are right. The loss of that mean during calibration is part of the question.

## After class

The instructor notebook `research/measurements.ipynb` uses the included data. Open it with a Python 3 kernel from the research folder. Matplotlib 3.5 or newer is optional for drawing the figures. `site/orbits/paper.pdf` gives the lesson and its analytic argument. `site/orbits/supplement.pdf` develops the geometry, the numerical method and its limitations.

### Data guide

- `research/peaks.csv` has 181 rows from 0° to 360° in 2° steps. The last point closes the curve. Omit it when taking a mean. The column `phi` is in radians. Energy columns have their angular mean subtracted and flux columns keep their signs. The time is τ = π/2, the shape is r = 0.50 and the deficit fraction per particle is δ = 0.12.
- `research/sweep.csv` has 61 choices of r and 31 choices of δ, stored as `r` and `d`. The single-source expression is evaluated analytically above the drawing control’s upper limit of 0.70. The columns `f1a, f1b, f2a, f2b` are the two unshifted flux readings for source families 1 and 2. The suffixes a and b denote angles π/2 and 3π/2. The shifted readings in the worksheet add 0.05 for one mass and subtract 0.08 for the pair.
- `A` is the maximum absolute difference of the centred energy curves. `B` is the separation of the two half-differences. `C1` and `C2` are the individual half-differences. `ratio` is A/B, so invert it for the factor of about 1,331 discussed in the paper. The two quantities share the normalisation given in the supplement.
- `K` and `lambda` parameterise the numerical geometry. `D` and `Db` give the developed separation in units of the AdS radius from loop transport and the interior solution. The suffix 2 denotes a doubled transport mesh. Empty adaptive and oblique check columns indicate cases outside the twelve sampled configurations.
- `research/summary.json` records the reference row, software versions and discrepancies. The comparisons test a calculation within a model. They cannot establish independent experimental confirmation of AdS/CFT or the effectiveness of this lesson.

## Reproduce the numbers

Use Node.js 24, Python 3, NumPy and SciPy. The recorded versions, plotting instructions, sources and journal review questions are in `SUBMISSION.md`. From the extracted root run

```sh
node --test tools/test_orbits.mjs tools/test_paper.mjs
python3 tools/test_pair.py
python3 tools/verify_manuscript.py --csv sweep.csv --profiles peaks.csv > summary.json
```

Compare the new files with those under `research/`. Numerical libraries can change the last digits. On systems with GNU coreutils, `sha256sum -c SHA256SUMS` checks the integrity of the extracted files. The manifest covers every file other than itself. To build a fresh kit under a new name run `python3 tools/teaching_kit.py copy.zip`.

The source of this package is [NeoVand/holography](https://github.com/NeoVand/holography). The archive contains a portable numerical subset of the project. The live classroom links and the source repository provide access to the course player and interactive graphics.

