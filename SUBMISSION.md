# Journal preparation notes

**Working title** — How many masses made those peaks? Teaching an inverse problem in anti-de Sitter gravity

**Status** — Unsigned educational manuscript for critical human review. No journal submission, editorial assessment, peer review, authorship approval or classroom evaluation has taken place. The lab and paper are public-facing teaching materials. Nothing in this package establishes priority.

## Journal and article type

The proposed venue is the **European Journal of Physics**, published by IOP Publishing for the European Physical Society. The proposed category is **Paper**. The journal explicitly welcomes university-level teaching that brings contemporary research into the classroom, including derivations with general educational significance. Its usual target is at most 4000 words. The draft is a nine-page teaching paper, with a self-contained abstract of about 150 words, two figures, two tables and an optional mathematical extension. The principal PDF includes about 3700 whitespace-delimited tokens in a text extraction that also counts symbols, running heads and references. Recheck the count after revision.

The journal uses single-anonymous peer review. Its first-submission guidance permits a readable PDF in the author's own format with embedded figures. The main text here is 12 point. IOP adds line numbers in its system. The missing author block is deliberate during review of this working draft. An actual submission needs names and affiliations.

### Publisher instructions consulted

- [Journal scope, article types, review model and supplementary materials](https://publishingsupport.iopscience.iop.org/journals/european-journal-of-physics/about-european-journal-physics/)
- [Author guidelines, including readership, format, abstract, references and preprint conditions](https://publishingsupport.iopscience.iop.org/journals/european-journal-of-physics/)
- [Ethical policy, including human authorship, generative AI, disclosure, funding and conflicts](https://publishingsupport.iopscience.iop.org/ethical-policy-journals/)
- [Research data, software citation and availability statements](https://publishingsupport.iopscience.iop.org/iop-publishing-data-availability-policy/)

Consult the current wording again before any submission. The journal may change its policies.

## Editorial argument

The proposed lesson begins with a measurement that looks visually informative and is a poor discriminator under a particular calibration constraint. The learner designs a different measurement. For two specified gravitational configurations an antipodal flux half-difference cancels an unknown common offset. Its separation between hypotheses exceeds the largest pointwise difference of the centred energy profiles by about a factor of 1330 at the worked setting. The uniform bound on their ratio, the error intervals and the failure of the rule at a different phase keep this a quantitative inverse problem. A graduate extension distinguishes exact recoverability of a separation from stability under measurement error.

The application builds on [Hulík, Procházka and Raeymaekers](https://doi.org/10.1007/JHEP03(2017)129) and [Gundlach](https://doi.org/10.1103/PhysRevD.110.045023). The teaching rationale draws on [Crouch and colleagues](https://doi.org/10.1119/1.1707018) and [Kohl and Finkelstein](https://doi.org/10.1103/PhysRevSTPER.1.010104). Their studies concerned introductory physics. They do not establish the effectiveness of this particular task. [Silva's introduction to holographic models](https://doi.org/10.1088/1361-6404/ae4844) is an example of the contemporary university-level instructional setting. A human literature review should also examine other holography teaching materials, inverse-problem activities and interactive relativity demonstrations before characterising the educational contribution.

## Files for review

| Item | Role |
| --- | --- |
| [paper.pdf](site/orbits/paper.pdf) and [paper.tex](site/orbits/paper.tex) | Main paper. All figure coordinates are embedded in the source. |
| [supplement.pdf](site/orbits/supplement.pdf) and [supplement.tex](site/orbits/supplement.tex) | Full gravitational construction, validation and replication instructions. Requires [pair.tex](site/orbits/pair.tex) and [holonomy.tex](site/orbits/holonomy.tex). |
| [students.pdf](site/orbits/students.pdf) and [students.tex](site/orbits/students.tex) | Student-only handout, compiled from the worksheet source with the solutions excluded. |
| [Teaching kit](https://neovand.github.io/holography/orbits/teaching-kit.zip) and [numerical data](research/) | PDFs, TeX sources, worked notebook, numerical tables, verification scripts and a checksum manifest. |
| [worksheet.pdf](site/orbits/worksheet.pdf) and [worksheet.tex](site/orbits/worksheet.tex) | Student pages 1–2 and instructor key on page 3. Separate the answer page before distribution. |
| [Live orbit lab](https://neovand.github.io/holography/orbits/) and [offset activity](https://neovand.github.io/holography/orbits/#detectors) | Interactive companion. The printable activity also works offline. |
| [Verification script](tools/verify_manuscript.py), [complex reference implementation](tools/test_pair.py) and [application checks](tools/test_orbits.mjs) | Numerical replication. Retain the relative directory structure of the repository. |

## Reproduction

Run the following commands from the repository root. The recorded environment used Node.js 24.24.0, Python 3.12.16, NumPy 2.3.5 and SciPy 1.17.0. No web service, random input or external dataset is used for these calculations.

```sh
node --test tools/test_orbits.mjs
python3 tools/test_pair.py
python3 tools/verify_manuscript.py --csv sweep.csv --profiles peaks.csv > summary.json
```

The final command creates three local output files. Choose unused output paths to retain earlier results. Omitting the two output flags prints only a JSON summary. The script runs the released model functions for the numerical pair and uses the formula for one body where the pair radius exceeds the one-body drawing range. The adaptive and oblique checks use the complex integration routine in the Python test module. Their independence concerns the numerical methods and matching condition. They share the physical input model.

- **Figure 1** uses the four signal columns of `peaks.csv` sampled every two degrees at the matched phase. The full-turn endpoint repeats the first detector.
- **Figure 2** plots `100 × ratio` from `sweep.csv` for `d = 0.12` and `d = 0.35` against `r`. The dashed bound is `100 × ratio_bound`.
- **Table 1** uses `reference` in the summary at `r = 0.50` and `d = 0.12`, where `d` is the deficit fraction for each mass.
- **Table 2** reports maxima over 1891 input pairs or the specified twelve cases. The blank cross-check columns on other rows mean that those cases were outside the adaptive sample.
- **Worksheet** values in the two illustrative sensor runs are deterministic model outputs plus an artificial common offset of +0.05 or −0.08. They contain no student measurements.

| Replication check | Recorded value |
| --- | ---: |
| Largest default distance discrepancy | 7.934 × 10⁻¹⁰ |
| Largest discrepancy when both transport meshes are doubled | 4.440 × 10⁻¹¹ |
| Largest absolute change in K with adaptive integration | 2.981 × 10⁻¹³ |
| Largest absolute change in K using a contour and an oblique ray | 3.067 × 10⁻¹³ |
| Largest absolute single-loop trace error | 1.815 × 10⁻¹² |
| Peak centred-energy separation A in the worked case | 0.0000627621 |
| Flux contrast separation B in the worked case | 0.0835556 |

Some last-place differences are expected across numerical libraries and processors. A change near a stopping threshold can alter which mesh is retained. Treat the discrepancies as empirical tests. The default and doubled meshes use the same disk solution, and no certified global error bound is claimed.

For typesetting, use a TeX Live installation with pdfLaTeX, the recommended fonts, LaTeX extras and TikZ. Neither shell escape nor an external plot generator is required. Compile twice in the source directory for references.

```sh
cd site/orbits
pdflatex -halt-on-error paper.tex
pdflatex -halt-on-error paper.tex
pdflatex -halt-on-error supplement.tex
pdflatex -halt-on-error supplement.tex
pdflatex -halt-on-error worksheet.tex
pdflatex -halt-on-error worksheet.tex
pdflatex -halt-on-error students.tex
pdflatex -halt-on-error students.tex
```

## Items for human review before submission

- [ ] **Establish authorship and responsibility.** Identify the humans who made substantive scholarly contributions, agree on order, affiliations, corresponding author and contribution statements, and secure every author's approval. Add the author block and contact information. An AI system cannot be an author.
- [ ] **Revisit the argument and sources.** IOP's ethical policy limits AI involvement in reference lists and places verification of every citation with the human authors. Treat the links in these draft materials as working source notes. Read the originals, independently select and prepare the bibliography, and verify each statement, equation, title, page range and DOI. Review any overlap with prior publications. The listed sources are a starting set, not evidence of priority.
- [ ] **Independently check the physics.** Obtain expert scrutiny of the cone barriers and regularity at the disk boundary, the reflected solution and branch selection, the sign of the lifted monodromy and the interpretation of the developed distance. The existence argument concerns the spatial Liouville solution. It does not classify globally causal extensions. An elliptic angle cannot be inferred by a real inverse cosine if the relevant trace lies outside its domain.
- [ ] **Audit the comparison.** The one- and two-body examples match a shape parameter and individual deficit, with different total energies. Their calibrated means already distinguish them. The error comparison assumes fixed phase, known model family, common flux offset and stated absolute uncertainties. Check that readers understand why comparing independently auto-scaled plots is insufficient. No general source-counting theorem follows.
- [ ] **Check the educational claim.** Ask a relativity instructor to run the sheet without the key. Review what a student could reasonably infer before seeing the formulas, how the activity fits the proposed time and how independent markers would use the rubric. The proposed tasks and time estimates have no classroom validation. If a future study collects student work or identifiable data, determine approvals, consent and reporting requirements in advance.
- [ ] **Complete the AI disclosure.** The draft identifies OpenAI Codex assistance in the methods and acknowledgements. The work included source discovery, analytic reasoning, manuscript and worksheet text, numerical code, verification and data-driven TeX charts. The prospective authors must critically revise the text, verify the calculations and literature, and state what they actually checked. Confirm the tool and model/version details from the working record where available. Retain relevant prompts and outputs as appropriate. Never attest to human review that has not occurred. Do not upload confidential referee reports to generative AI tools.
- [ ] **Obtain declarations.** Confirm all funding, grant numbers, competing interests, acknowledgements, permissions and contribution details with the humans involved. This draft makes no declaration of an absence of conflicts or funding. Confirm the status of earlier web versions, copyright ownership and licences. Check that the work is eligible under the preprint policy and is not under simultaneous consideration elsewhere.
- [ ] **Freeze the computational record.** Select a reviewed source revision and retain the two CSV files, JSON summary, numerical code, licence information and test outputs. The existing source links can change. Deposit a citable snapshot with a persistent identifier or supply it as journal supplementary material. Update the data statement and cite the final software and data records according to the publisher's policy. No archival DOI has been issued in this work.
- [ ] **Prepare the final package.** Rebuild the paper and companions, inspect equation and figure references, verify URLs, check legibility in greyscale, remove draft status once justified, and compare against the current journal instructions. Keep this internal checklist out of the submitted manuscript. A human corresponding author must choose whether to submit.
