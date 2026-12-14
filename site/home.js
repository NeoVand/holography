(() => {
  "use strict";
  if (!Array.isArray(window.CATALOG)) return;

  const search = document.getElementById("search");
  const matches = document.getElementById("matches");
  const parts = document.querySelector(".parts");
  const compact = matchMedia("(max-width:800px)");
  // Chapter-level lesson keywords keep search local without fetching the two film transcripts.
  const topics = {
    "1": [
      "detectors sensors",
      "exponent log units logarithm ratio",
      "calculus slope derivative integrate integral series Taylor",
      "matrices vectors imaginary conjugate eigenvalue eigenvector",
      "Fourier frequency sine harmonic oscillator mechanics",
      "Lagrange Euler Lagrangian variational principle",
      "probability entropy ensemble Boltzmann thermodynamics",
      "QM quantum mechanics Born rule spin complex numbers",
      "Schrodinger dynamics wavefunction Hamiltonian",
      "Schmidt qubit entanglement Alice Bob density matrix partial trace",
      "SR Minkowski metric proper time Einstein",
      "GR general relativity metric curvature Riemann tensor geodesic",
      "GR Einstein equation black hole Schwarzschild",
      "QFT quantum field theory vacuum particle",
      "QFT source Euclidean Wick path integral",
      "QFT Yang Mills gauge symmetry Noether",
      "renormalization group conformal CFT scaling",
      "D branes string theory open closed graviton",
      "power law mass dimension correlator"
    ],
    "2": [
      "",
      "black hole entropy Bekenstein Hawking Euclidean regularity Wick rotation surface gravity",
      "information paradox unitarity Bousso covariant entropy bound lightsheet light sheet",
      "anti de Sitter AdS Poincare patch UV IR",
      "CFT state operator correspondence radial quantization OPE product expansion",
      "D3 branes type IIB supersymmetric Yang Mills SYM strings large N t Hooft coupling Maldacena AdS CFT",
      "GKPW correlator Klein Gordon BF Breitenlohner Freedman mass dimension bulk boundary propagator Witten diagram AdS CFT",
      "RG renormalization group flow null energy condition c theorem a",
      "Weyl anomaly central charges Newton constant Wilson loop Maldacena localization Wigner semicircle Bessel matrix model",
      "thermal black brane plasma entropy KSS viscosity shear Kubo diffusion Hawking Page transition deconfinement",
      "BTZ black hole Cardy Brown Henneaux Virasoro Schwarzian modular torus ABJM Chern Simons Fermi gas",
      "von Neumann density matrix Ryu Takayanagi RT geodesic replica trick twist operators mutual information HRT QES extremal surface",
      "entanglement wedge reconstruction HKLL quantum error correction QEC code relative entropy first law Einstein equations",
      "TFD thermofield double eternal black hole Hawking radiation information paradox firewall AMPS Page curve time",
      "Page curve QES quantum extremal surface information paradox",
      "OTOC out of time order correlator commutator Lyapunov scrambling chaos bound MSS traversable wormhole teleportation complexity action volume",
      "bootstrap crossing locality supersymmetric index black hole microstates BPS celestial holography de Sitter",
      "entanglement entropy finite temperature CFT BTZ geodesic relative modular Hamiltonian",
      " AdS CFT",
      "bibliography references research"
    ]
  };
  const normalize = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const partViews = window.CATALOG.map(({part, title, chapters}) => {
    const section = document.getElementById("part" + part);
    const list = section.querySelector("ol");
    const toggle = section.querySelector("button");
    section.dataset.title = "Part " + (part === 1 ? "I" : "II") + " · " + title;
    list.id = "chapters-part-" + part;
    toggle.setAttribute("aria-controls", list.id);
    const rows = chapters.map(({id, title, time, question}) => {
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.href = "watch.html?part=" + part + "&chapter=" + id;
      link.title = question;
      link.setAttribute("aria-label", (id ? "Chapter " + id : "Introduction") + " · " + title + ", " + time);
      const number = document.createElement("span");
      number.className = "num";
      number.textContent = id ? String(id).padStart(2, "0") : "Intro";
      const timestamp = document.createElement("span");
      timestamp.className = "time";
      timestamp.textContent = time;
      link.append(number, title, timestamp);
      row.append(link);
      list.append(row);
      return {row, text:normalize([title, question, topics[part][id]].join(" "))};
    });

    let expanded = false;
    toggle.addEventListener("click", () => {
      expanded = !expanded;
      update();
      if (!expanded) section.scrollIntoView({block:"start"});
      else rows[4].row.firstElementChild.focus({preventScroll:true});
    });

    return terms => {
      let count = 0;
      rows.forEach(({row, text}, index) => {
        const visible = terms.every(term => term.length < 4 ? text.split(" ").includes(term) : text.includes(term));
        if (visible) count++;
        row.hidden = !visible || (!terms.length && compact.matches && !expanded && index >= 4);
      });
      section.hidden = !count;
      toggle.hidden = Boolean(terms.length) || !compact.matches;
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded ? "Show fewer chapters" : "Show all " + (rows.length - 1) + " chapters";
      return count;
    };
  });

  function update() {
    const terms = normalize(search.value).split(" ").filter(Boolean);
    const count = partViews.reduce((sum, render) => sum + render(terms), 0);
    parts.classList.toggle("filtered", Boolean(terms.length));
    matches.textContent = !terms.length ? "" : count ? count + (count === 1 ? " result" : " results") : "No chapters found. Try a topic like gravity or waves.";
  }
  document.getElementById("searchbox").hidden = false;
  search.addEventListener("input", update);
  compact.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  update();
})();
