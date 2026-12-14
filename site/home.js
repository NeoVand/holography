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

// In the lab's disk coordinates the equal-mass worldlines are z = ±r exp(i τ).
// The upper slice follows them in time. The cylinder is an orthographic
// coordinate diagram, with the disk's vertical scale chosen for readability.
(() => {
  "use strict";
  const plate = document.getElementById("binary");
  const button = document.getElementById("motion");
  const ctx = plate.getContext("2d");
  if (!ctx) return;
  const ground = document.createElement("canvas");
  const pen = ground.getContext("2d");
  const tau = 2 * Math.PI;
  const x0 = 304, y0 = 98, R = 196, tilt = .25, height = 254;
  const r = .50, d = .12;
  const body = R * r;

  const point = (a, radius, y = y0) => [x0 + radius * Math.cos(a), y - tilt * radius * Math.sin(a)];

  // Fixed numerical solution of orbits/pair.js solvePair(.50, .12).
  // K is the accessory coefficient on the refined 256-step mesh.
  // Draw the full excess energy density, including the uniform sector.
  // Each radial bar is proportional to that density, scaled to the peak.
  const K = -0.0005295549306525422;
  const scale = d * (2 - d) / 4 * (1 - r * r) ** 2;
  const quiet = (1 - (1 - 2 * d) ** 2) / 24;
  function energy(a) {
    const c = 2 * r * Math.cos(a);
    const p = 1 / (1 + r * r + c), m = 1 / (1 + r * r - c);
    return quiet + (scale * (p * p + m * m) + K * p * m) / 6;
  }
  const peak = energy(0);

  function line(c, from, to, stroke, width = 1) {
    c.beginPath();
    c.moveTo(...from);
    c.lineTo(...to);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }

  function oval(c, radius, y, color, width = 1, fill) {
    c.beginPath();
    c.ellipse(x0, y, radius, radius * tilt, 0, 0, tau);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  function glow(c, x, y, size, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, size);
    light.addColorStop(0, color + "bd");
    light.addColorStop(.17, color + "5c");
    light.addColorStop(.44, color + "18");
    light.addColorStop(1, color + "00");
    c.fillStyle = light;
    c.fillRect(x - size, y - size, 2 * size, 2 * size);
  }

  function drawGround() {
    // The rim and the spatial slices are fixed in the moving frame.
    const c = pen;
    const bottom = y0 + height;
    c.clearRect(0, 0, 640, 440);
    c.lineJoin = "round";
    const bodyWash = c.createLinearGradient(x0 - R, 0, x0 + R, 0);
    for (const [offset, shade] of [
      [0,"#80efd438"], [.07,"#2f9aaa12"], [.42,"#041020a0"],
      [.8,"#0d425b25"], [.97,"#64e1ea12"], [1,"#80efd438"]
    ]) bodyWash.addColorStop(offset, shade);
    c.beginPath();
    c.ellipse(x0, y0, R, R * tilt, 0, Math.PI, tau);
    c.ellipse(x0, bottom, R, R * tilt, 0, 0, Math.PI);
    c.closePath();
    c.fillStyle = bodyWash;
    c.fill();
    for (let k = 0; k < 40; k++) {
      const a = tau * k / 40;
      line(c, point(a, R), point(a, R, bottom),
        k % 20 === 0 ? "#80dfd69c" : k % 5 === 0 ? "#6cc2c849" : "#6cc2c820", .95);
    }
    for (let k = 1; k <= 16; k++) {
      oval(c, R, y0 + height * k / 16, k === 16 ? "#80dfd694" : k % 4 ? "#79e8de1f" : "#79e8de45", .9);
    }
    c.setLineDash([3,5]);
    line(c, [x0,y0], [x0,bottom], "#79e8de58");
    c.setLineDash([]);
    for (let k = 0; k < 24; k++) {
      const theta = k / 24 * tau;
      line(c,[x0,bottom],point(theta,R,bottom),"#78cfe927",.85);
    }
    for (let k = 1; k < 8; k++) oval(c,R*k/8,bottom,"#78cfe927",.85);
    oval(c, R, y0, "#afeee2", 1.25, "#051e2cb5");
    for (let k = 0; k < 12; k++) {
      line(c, point(tau * k / 12, 6), point(tau * k / 12,R), "#99f9e72e");
    }
    for (let k = 1; k < 8; k++) oval(c,R*k/8,y0,"#99f9e72e",.78);
    oval(c, body, y0, "#c1efe393",1.2);
    c.fillStyle = "#c1efe3";
    c.beginPath();
    c.arc(x0,y0,2.3,0,tau);
    c.fill();

    // Small direct labels stay fixed as the two worldlines move.
    c.font = (plate.clientWidth < 460 ? 23 : 19) + "px Inter, sans-serif";
    c.fillStyle = "#bdd9df";
    c.textAlign = "center";
    c.fillText("Time", 49, 252);
    const arrow = "#afd6dcbb";
    line(c, [49,225], [49,165], arrow, 1.4);
    line(c, [49,165], [43,174], arrow, 1.4);
    line(c, [49,165], [55,174], arrow, 1.4);
    c.fillStyle = "#ffda9a";
    c.fillText("Energy density", 539, 33);
    line(c,[507,42],[487,42],"#ffda9ac9",1.2);
    line(c,[487,42],[460,59],"#ffda9ac9",1.2);
  }

  function drawRim(phase) {
    const n = 192;
    const trace = new Path2D();
    for (let k = 0; k < n; k++) {
      const a = k * tau / n;
      const density = energy(a - phase) / peak;
      const tip = point(a,R + 39 * density);
      line(ctx,point(a,R),tip,"rgba(255,195,110," + (.36 + .62 * density) + ")",1.1);
      if (k) trace.lineTo(...tip);
      else trace.moveTo(...tip);
    }
    trace.closePath();
    ctx.strokeStyle = "#ffb85e22";
    ctx.lineWidth = 5;
    ctx.stroke(trace);
    ctx.strokeStyle = "#ffd594e0";
    ctx.lineWidth = 1;
    ctx.stroke(trace);
  }

  function drawMass(phase, color) {
    const [x,y] = point(phase,body);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx,x,y,58,color);
    glow(ctx,x,y,20,color);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x,y,8.3,0,tau);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x,y,5.7,0,tau);
    ctx.fillStyle = "#fffdf1";
    ctx.fill();
  }

  // Paint successive pieces from the past to the present so that the
  // nearer strand crosses in front of the farther one in projection.
  function drawOrbits(phase) {
    const colors = ["#65f9df","#ffc078"];
    const sections = 36, ticks = 6;
    for (let k = sections; k > 0; k--) {
      const depth = k / sections;
      ctx.globalAlpha = 1 - .65 * depth ** 2;
      for (let j = 0; j < 2; j++) {
        const base = phase + j * Math.PI;
        const path = new Path2D();
        for (let n = 0; n <= ticks; n++) {
          const past = (k - n / ticks) / sections;
          const pt = point(base - tau * past, body, y0 + height * past);
          if (n) path.lineTo(...pt);
          else path.moveTo(...pt);
        }
        ctx.strokeStyle = colors[j] + "0d";
        ctx.lineWidth = 12;
        ctx.stroke(path);
        ctx.strokeStyle = colors[j] + "25";
        ctx.lineWidth = 5;
        ctx.stroke(path);
        ctx.strokeStyle = colors[j];
        ctx.lineWidth = 2.1;
        ctx.stroke(path);
      }
    }
    ctx.globalAlpha = 1;
    drawMass(phase,colors[0]);
    drawMass(phase + Math.PI,colors[1]);
  }

  let position = .32, last = 0, timer = 0, onscreen = false;
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  let paused = reduce.matches;
  function render() {
    ctx.clearRect(0, 0, 640, 440);
    ctx.drawImage(ground,0,0,640,440);
    drawOrbits(position);
    drawRim(position);
  }

  function resize() {
    const width = Math.min(1800, Math.ceil(plate.clientWidth * devicePixelRatio));
    const height = Math.round(width * 440 / 640);
    if (!width || !height) return;
    plate.width = ground.width = width;
    plate.height = ground.height = height;
    for (const c of [ctx,pen]) c.setTransform(width/640,0,0,height/440,0,0);
    drawGround();
    render();
  }
  function tick(now) {
    timer = requestAnimationFrame(tick);
    if (!last) last = now;
    if (now - last < 1000 / 30 - .5) return;
    position = (position + Math.min(now-last,100) * tau / 23000) % tau;
    last = now;
    render();
  }
  function syncMotion() {
    cancelAnimationFrame(timer);
    last = 0;
    button.setAttribute("aria-label", paused ? "Play orbit animation" : "Pause orbit animation");
    button.querySelector("use").setAttribute("href", paused ? "#play" : "#pause");
    if (onscreen && !document.hidden && !paused) timer = requestAnimationFrame(tick);
  }

  plate.closest("figure").hidden = false;
  button.hidden = false;
  button.addEventListener("click", () => { paused = !paused; syncMotion(); });
  reduce.addEventListener("change", () => { paused = reduce.matches; syncMotion(); });
  document.addEventListener("visibilitychange", syncMotion);
  new ResizeObserver(resize).observe(plate);
  new IntersectionObserver(([entry]) => { onscreen = entry.isIntersecting; syncMotion(); }).observe(plate);
  document.fonts.ready.then(resize);
  resize();
  syncMotion();
})();
