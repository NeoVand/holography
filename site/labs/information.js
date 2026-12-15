import {Scene,sample,ice} from "../space.js";
export const title = 'Black hole information';
export const question = 'Why can collecting more Hawking radiation lower its entropy?';
export const scope = 'Exact Haar mean · Semiclassical islands in slow evaporation';
export const status = {
  tag: "Exact + semiclassical",
  title: "Two calculations with different authority",
  result: "The qubit view evaluates Page’s exact finite-dimensional Haar average. The island view evaluates a leading semiclassical saddle formula for a slowly evaporating Schwarzschild black hole.",
  method: "For qubits, use the proved harmonic-number expression. For islands, compare three generalized-entropy candidates and keep the least stationary cost.",
  assumptions: "Random pure qubit states in one view. In the other, slow evaporation, a radial channel of massless fields, perfect transmission and intervals containing many thermal excitations.",
  limits: "The island endpoint is an extrapolation and short intervals can leave the approximation. Neither view gives a decoding algorithm or proves a microscopic AdS/CFT model of evaporation.",
  source: "https://doi.org/10.1007/JHEP11(2021)067",
  sourceLabel: "Hollowood, Kumar, Legramandi and Talwar (2021)"
};
export const checkpoint = {
  prompt: "When the mean radiation entropy turns downward, what has this lab actually supplied?",
  options: ["A practical decoder for the Hawking radiation.", "An entropy calculation, not a recovery algorithm.", "A proof of one microscopic evaporation model."],
  answer: 1,
  explanation: "The exact Haar average and the separate semiclassical island saddle calculate entropies under stated assumptions. A descending curve is consistent with information preservation, but it neither constructs a decoder nor identifies a unique microscopic dynamics."
};

// H_{2^j} for j = 0,...,20. Compensated addition keeps the small finite-size
// correction visible. Only do this work the first time the model is used.
const harmonic = [1];
let sum = 1, correction = 0;
function harmonicPower(j) {
  for (let p = harmonic.length; p <= j; ++p) {
    for (let i = 2 ** (p-1) + 1; i <= 2 ** p; ++i) {
      const increment = 1/i - correction, next = sum + increment;
      correction = (next - sum) - increment;
      sum = next;
    }
    harmonic.push(sum);
  }
  return harmonic[j];
}

// Page's finite-dimensional formula, converted from nats to bits.
export function pageBits(N, k) {
  if (!Number.isInteger(N) || N < 2 || N > 20 || !Number.isInteger(k) || k < 0 || k > N)
    throw new RangeError('Expected an integer 2 ≤ N ≤ 20 and an integer 0 ≤ k ≤ N');
  const u = Math.min(k, N-k), v = N-u;
  if (!u) return 0;
  return (harmonicPower(N) - harmonicPower(v) - (2 ** u - 1) / (2 * 2 ** v)) / Math.LN2;
}

// Leading large-dimension expansion of Page's exact mean. This is a useful
// approximation when both subsystem dimensions are large, not a replacement
// for the finite harmonic-number formula above.
export function pageLeadingBits(N, k) {
  if (!Number.isInteger(N) || N < 2 || N > 20 || !Number.isInteger(k) || k < 0 || k > N)
    throw new RangeError('Expected an integer 2 ≤ N ≤ 20 and an integer 0 ≤ k ≤ N');
  const u = Math.min(k, N-k), v = N-u;
  if (!u) return 0;
  return u - 2 ** u / (2 * 2 ** v * Math.LN2);
}

// Exact entropy accounting for the Haar ensemble. The deficit is the
// relative entropy D(rho_R || I/2^k), measured in bits, averaged over states.
// Mutual information is twice S(R) because the complete R-H state is pure.
// Neither quantity is an operational decoding rate without a message ensemble
// and a recovery task.
export function pageDiagnostics(N, k) {
  const entropy = pageBits(N,k);
  return {
    entropy,
    radiationCapacity:k,
    holeCapacity:N-k,
    deficit:k-entropy,
    mutual:2*entropy,
    conditional:k ? entropy-pageBits(N,k-1) : null
  };
}

// Time is a fraction of the lifetime. Entropies are divided by the initial
// Bekenstein–Hawking entropy. See Hollowood et al., JHEP 11 (2021) 067,
// eqs. (2.4), (2.8)–(2.13), (4.3)–(4.6). b = 1 is the formal limit.
const remaining = t => Math.pow(1-t, 2/3);
export function islandInterval(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < a || b > 1)
    throw new RangeError('Expected 0 ≤ start ≤ observation ≤ 1');
  const first = remaining(a), last = remaining(b);
  const costs = [2 * (first - last), last + 2 * (1 - first), last + first];
  const entropy = Math.min(...costs);
  const winners = [0,1,2].filter(i => Math.abs(costs[i] - entropy) < 1e-12);
  const atTurn = (2 * first - Math.min(first, 2*(1-first))) / 3;
  const turn = 1 - atTurn ** 1.5;
  return { first, last, costs, entropy, winners, turn };
}

// Every number shown in the calculation drawer comes from this single record.
// Keeping it pure makes the explanatory arithmetic independently testable and
// prevents the prose from drifting away from the plotted calculation.
export function informationWorkings(model, state) {
  if (model === 'islands') {
    const a = state.start/100, b = state.at/100;
    const result = islandInterval(a,b);
    return {model,a,b,...result};
  }
  if (model === 'qubits') {
    const N = state.qubits, k = state.emitted;
    const entropy = pageBits(N,k);
    const u = Math.min(k,N-k), v = N-u;
    const smallDimension = 2**u, largeDimension = 2**v;
    return {
      model,N,k,u,v,smallDimension,largeDimension,
      totalDimension:2**N,
      harmonicTotal:harmonicPower(N),
      harmonicLarge:harmonicPower(v),
      correction:(smallDimension-1)/(2*largeDimension),
      entropy,
      leading:pageLeadingBits(N,k)
    };
  }
  throw new RangeError('Expected islands or qubits');
}

const ink = '#f3f5f8', muted = '#a7bacb', mint = '#79edd5', apricot = '#ffbf84', iris = '#ac9aff';
const colors = [apricot, iris, mint];
const names = ['No island', 'Full history', 'Matched'];
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const percent = x => Number((100*x).toFixed(1)) + '%';
const dec = x => x.toFixed(3);
const capacity = n => n===1 ? '1 bit' : n+' bits';
const defaults = {model:'islands', start:0, at:70, qubits:12, emitted:7, compare:1};

export function readSettings(params) {
  const numeric = (key, min, max, digits=0) => {
    const raw = params.get(key);
    const value = raw?.trim() ? Number(raw) : NaN;
    return Number.isFinite(value) ? Number(clamp(value,min,max).toFixed(digits)) : defaults[key];
  };
  const model = params.get('model') === 'qubits' ? 'qubits' : 'islands';
  const qubits = numeric('qubits', 2, 20), start = Math.round(numeric('start', 0, 70, 10)*2)/2;
  return {model, start, at: Math.max(start, numeric('at', 0, 100, 12)), qubits,
    emitted: Math.min(qubits, numeric('emitted',0,qubits)), compare: numeric('compare',0,1)};
}

export function informationClaim(model, at) {
  if (!['islands','qubits'].includes(model) || !Number.isFinite(at) || at < 0 || at > 100)
    throw new RangeError('Expected islands or qubits and 0% to 100% observation time');
  if (model === 'qubits') return {
    tag: 'Exact finite Haar mean', tone: 'exact',
    text: 'The harmonic-number formula is exact for the displayed random pure-state average. It calculates entropy, not a decoder.'
  };
  if (at >= 98) return {
    tag: 'Semiclassical extrapolation', tone: 'caution',
    text: 'Near complete evaporation the slow-evaporation and large-interval assumptions are not controlled. The endpoint is only a formal extrapolation.'
  };
  return {
    tag: 'Leading semiclassical saddle', tone: 'semiclassical',
    text: 'The plotted entropy is the least of three generalized-entropy candidates under the stated slow-evaporation and transmission assumptions.'
  };
}

const swatch = (color, text) => `<span><span aria-hidden="true" style="color:${color}">●</span> ${text}</span>`;
function comparison(labels, values, selected) {
  const row = (label,i) => `<div style="display:flex;justify-content:space-between;gap:.45em;${selected.includes(i) ? 'color:#f3f5f8;font-weight:700' : ''}">
    ${swatch(colors[i],label)}<span style="font-variant-numeric:tabular-nums">${values[i]}</span></div>`;
  return `<div style="font-size:.86rem;line-height:1.65;margin-top:.45rem">${labels.map(row).join('')}</div>`;
}

function workingsHTML(work) {
  if (work.model === 'islands') {
    const winner = work.winners.map(i=>names[i]).join(' = ');
    const candidate = (i,formula) => `<li data-winner="${work.winners.includes(i)}">
      <span>${swatch(colors[i],names[i])}</span>
      <code>${formula} = ${dec(work.costs[i])}</code></li>`;
    return `<p class="workScope"><strong>Leading semiclassical saddle comparison.</strong> Times are fractions of the evaporation lifetime; every entropy is divided by the initial black-hole entropy S₀.</p>
      <div class="workValues">
        <div><span>At collection start</span><code>fₐ = (1 − ${dec(work.a)})<sup>2/3</sup> = ${dec(work.first)}</code></div>
        <div><span>At observation</span><code>fᵦ = (1 − ${dec(work.b)})<sup>2/3</sup> = ${dec(work.last)}</code></div>
      </div>
      <ol class="workCandidates" aria-label="Generalized entropy candidates">
        ${candidate(0,'2(fₐ − fᵦ)')}
        ${candidate(1,'fᵦ + 2(1 − fₐ)')}
        ${candidate(2,'fᵦ + fₐ')}
      </ol>
      <p class="workResult">Take the least stationary cost: <strong>${dec(work.entropy)} S₀</strong> · ${winner}</p>`;
  }
  return `<p class="workScope"><strong>Exact Haar-ensemble average.</strong> Put the smaller subsystem first: u = min(k, N − k) = ${work.u}, v = ${work.v}.</p>
    <div class="workValues">
      <div><span>Hilbert-space dimensions</span><code>m = 2^${work.u} = ${work.smallDimension.toLocaleString('en-US')}, n = 2^${work.v} = ${work.largeDimension.toLocaleString('en-US')}</code></div>
      <div><span>Harmonic numbers</span><code>H<sub>mn</sub> = H<sub>${work.totalDimension.toLocaleString('en-US')}</sub> = ${work.harmonicTotal.toFixed(6)}<br>H<sub>n</sub> = H<sub>${work.largeDimension.toLocaleString('en-US')}</sub> = ${work.harmonicLarge.toFixed(6)}</code></div>
    </div>
    <div class="workFormula"><code>E[S<sub>R</sub>] = [H<sub>mn</sub> − H<sub>n</sub> − (m − 1)/(2n)] / ln 2</code></div>
    <p class="workResult">Correction (m − 1)/(2n) = ${work.correction.toFixed(6)} → <strong>${dec(work.entropy)} bits</strong></p>
    <p class="workCaveat">Leading large-dimension estimate: ${dec(work.leading)} bits. It is a comparison, not the value used above.</p>`;
}

export function pageScene(c,w,h,cam,N,k,compare=false,limit=20,preview=false){
  const s=new Scene(c,w,h,cam,{box:[1,.84,.78],pad:preview?10:35});
  const p=(n,j,e=pageBits(n,j))=>[2*j/limit-1,1.68*n/limit-.84,3*e/limit-.75];
  for(let n=2;n<=limit;n++){
    const row=Array.from({length:n+1},(_,j)=>p(n,j));
    if(n===N)s.highlight(row,mint,2.3);
    else s.line(row,'#87b8ed59',1);
    for(const q of row)s.point(q,n===N?mint:'#84abdf',n===N?3:1.45);
  }
  if(compare)for(const f of [j=>Math.min(j,N-j),j=>pageLeadingBits(N,j)])
    s.line(Array.from({length:N+1},(_,j)=>p(N,j,f(j))),apricot,1.3,[3,4]);
  const hit=p(N,k);
  s.point(hit,ink,5);
  if(!preview){
    s.label(hit,pageBits(N,k).toFixed(3)+' bits',ink,0,-18);
    s.label(p(limit,limit),'k = '+limit,ice,0,17);
    s.label(p(limit,0),'N = '+limit,ice,0,17);
    s.label(p(2,0),'N = 2',ice,0,17);
  }
  return 'This is a parameter-space graph—not a picture of a black hole. Drag to turn. Each row fixes the total N. Dots give the exact Haar mean in bits for integer counts k. Lines guide the eye.'+
    (compare?' Gold dashes show the smaller capacity and the leading estimate.':'');
}

export function islandScene(c,w,h,cam,state,preview=false){
  const a=state.start/100,b=state.at/100;
  const s=new Scene(c,w,h,cam,{box:[1,.8,.72],pad:preview?9:35});
  const p=(x,y,z)=>[2*y-1,1.6*x-.8,1.42*z-.71];
  // Parametrize each row on the two sides of the exact Page turn.
  // This places vertices directly on the crease, even for late starts.
  const row=(x,u)=>{
    const t=islandInterval(x,x).turn;
    const y=u<.5?x+(t-x)*2*u:t+(1-t)*(2*u-1);
    return Math.min(1,Math.max(x,y));
  };
  const surface=(x,y)=>p(x,y,islandInterval(x,y).entropy);
  s.mesh((u,v)=>surface(v,row(v,u)),40,26,(u,v)=>colors[islandInterval(v,row(v,u)).winners[0]],.63,.42);
  s.flush();
  s.curve(x=>surface(x,row(x,.5)),'#e7faffaa',1.6);
  const selected=sample(160,u=>surface(a,row(a,u)));
  s.highlight(selected,ink,2.6);
  const hit=surface(a,b);
  s.line([p(a,b,0),hit],mint,1.5,[3,4]);s.point(hit,mint,5.5);
  if(!preview){
    s.label(hit,dec(islandInterval(a,b).entropy)+' S₀',mint);
    s.label(p(0,0,0),'a = b = 0',ice,0,20);
    s.label(p(0,1,0),'b = 1',ice,0,20);
    s.label(p(1,1,0),'a = b = 1',ice,0,-24);
  }
  return 'This is a parameter-space graph—not a picture of a black hole. Drag to rotate. Height gives the least semiclassical cost. White follows your opening time a as readout time b advances. Gold has no island, violet includes the full history and mint matches the interval. The final edge is an extrapolation.';
}

export default function mount({canvas, controls, readout, params, update, invalidate, claim}) {
  let state = readSettings(params), data, plot;
  readout.setAttribute('aria-live','polite');
  readout.setAttribute('aria-atomic','true');
  const gravity = () => state.model === 'islands';
  controls.innerHTML = `
    <div class="choices" role="group" aria-label="Entropy model" style="margin-top:12px">
      <button type="button" data-model="islands">Islands</button>
      <button type="button" data-model="qubits">Qubits</button>
    </div>
    <div data-part="islands">
      <label for="info-start">Start collecting <output for="info-start"></output></label>
      <input id="info-start" type="range" min="0" max="70" step="0.5">
      <label for="info-at">Observe at <output for="info-at"></output></label>
      <input id="info-at" type="range" min="0" max="100" step="any">
    </div>
    <div data-part="qubits">
      <label for="info-qubits">Initial qubits <output for="info-qubits"></output></label>
      <input id="info-qubits" type="range" min="2" max="20" step="1">
      <label for="info-emitted">Qubits emitted <output for="info-emitted"></output></label>
      <input id="info-emitted" type="range" min="0" max="20" step="1">
    </div>
    <div class="choices" style="margin-top:10px">
      <button type="button" data-jump></button>
      <button type="button" data-example></button>
      <button type="button" data-compare></button>
    </div>
    <p class="hint" data-tip style="margin-top:10px"></p>
    <details class="calculation" data-workings>
      <summary><span>Show the arithmetic</span><span data-work-kind></span></summary>
      <div class="workBody" data-work-body></div>
    </details>`;
  const get = s => controls.querySelector(s);
  const ranges = ['start','at','qubits','emitted'].map(key => [key,get('#info-'+key),get('output[for="info-'+key+'"]')]);
  const jump = get('[data-jump]'), example = get('[data-example]'), compare = get('[data-compare]');
  const models = [...controls.querySelectorAll('[data-model]')];
  const tip = get('[data-tip]'), workBody = get('[data-work-body]'), workKind = get('[data-work-kind]');
  const chartLabel = s => canvas.setAttribute('aria-label', s + ' Use the sliders to move the observation point.');
  const show = (send=true) => {
    const g = gravity();
    const {start,at,qubits:N,emitted:k} = state;
    claim(informationClaim(state.model,at));
    if (g) {
      data = islandInterval(start/100, at/100);
      const {winners, entropy, costs, turn} = data;
      const winner = winners.length === 1 ? names[winners[0]] : winners.length === 2 ? 'Two equal costs' : 'Three equal costs';
      readout.innerHTML = `<div class="caption">Radiation entropy · S / S₀</div>
        <p><strong>${dec(entropy)}</strong> &nbsp; ${winner}</p>${comparison(names,costs.map(dec),winners)}`;
      jump.textContent = 'At the turn';
      example.textContent = start ? 'Keep all' : 'Start late';
      compare.textContent = 'All costs';
      const caution = at === 100 ? 'Formal endpoint. The approximation fails near complete evaporation.'
        : at === start ? 'The collector is empty. Move the observation point to the right.'
        : at >= 98 ? 'Near the endpoint the approximation can break down.'
        : start > 0 ? 'Compare this interval with keeping every earlier packet.'
        : 'In Graph, drag the curve to change the observation time. Try opening the detector late.';
      tip.textContent = `The curve turns at ${percent(turn)} of the lifetime. ${caution}`;
      chartLabel(`Collection starts at ${percent(start/100)} of the lifetime. At ${percent(at/100)}, the minimum is ${dec(entropy)} times the initial entropy. ${winner}.`);
    } else {
      const points = Array.from({length:N+1}, (_,j) => pageBits(N,j));
      const diagnostics = pageDiagnostics(N,k);
      const leading = pageLeadingBits(N,k), residual = diagnostics.entropy-leading;
      data = {points, entropy:diagnostics.entropy, diagnostics};
      const diff = diagnostics.conditional ?? 0;
      const change = !k ? '—' : Math.abs(diff)<1e-12 ? '0.000' : (diff > 0 ? '+' : '−') + dec(Math.abs(diff));
      const finite = (residual < 0 ? '−' : '+') + dec(Math.abs(residual));
      readout.innerHTML = `<div class="caption">Mean radiation entropy</div>
        <p><strong>${dec(diagnostics.entropy)} bits</strong></p>
        <div class="diagnostics">
          <div><span class="caption">Entropy deficit · k − E[S]</span><strong>${dec(diagnostics.deficit)} bits</strong></div>
          <div><span class="caption">R–hole mutual information</span><strong>${dec(diagnostics.mutual)} bits</strong></div>
        </div>${comparison(['Radiation maximum','Hole maximum','Page mean'],[capacity(k),capacity(N-k),dec(diagnostics.entropy)+' bits'],[2])}`;
      jump.textContent = 'Halfway';
      example.textContent = 'Two qubits';
      compare.textContent = 'Bounds + estimate';
      tip.textContent = k ? `Latest change ${change} bits. Leading large-dimension estimate ${dec(leading)} bits; exact minus leading ${finite} bits.`
        : 'All qubits are inside. In Graph, drag the curve to release them one at a time.';
      chartLabel(`${k} of ${N} qubits emitted. Exact mean entropy ${dec(diagnostics.entropy)} bits. Entropy deficit ${dec(diagnostics.deficit)} bits. Radiation–hole mutual information ${dec(diagnostics.mutual)} bits. Leading large-dimension estimate ${dec(leading)} bits.`);
    }
    for (const el of models) el.setAttribute('aria-pressed', String(el.dataset.model === state.model));
    const work = informationWorkings(state.model,state);
    workKind.textContent = g ? 'Semiclassical saddle' : 'Exact Haar mean';
    workBody.innerHTML = workingsHTML(work);
    get('[data-part="qubits"]').hidden = g;
    get('[data-part="islands"]').hidden = !g;
    get('#info-at').min = start;
    get('#info-emitted').max = N;
    for (const [key,input,out] of ranges) {
      input.value = state[key];
      out.textContent = key === 'start' || key === 'at' ? percent(state[key]/100) : String(state[key]);
      input.setAttribute('aria-valuetext', out.textContent + (key === 'start' || key === 'at' ? ' of lifetime' : state[key]===1 ? ' qubit' : ' qubits'));
    }
    compare.setAttribute('aria-pressed',String(!!state.compare));
    if (send) update({...state});
    else invalidate();
  };
  function set(partial) {
    state = {...state,...partial};
    state.at = clamp(state.at,state.start,100);
    state.emitted = clamp(state.emitted,0,state.qubits);
    show();
  }
  for (const el of models) el.addEventListener('click', () => set({model:el.dataset.model}));
  for (const [key,input] of ranges) input.addEventListener('input', () => {
    let v = Number(input.value);
    if (key === 'at') v = Number(v.toFixed(1));
    set({[key]:v});
  });
  jump.addEventListener('click', () => set(gravity() ? {at:Number((data.turn*100).toFixed(12))} : {emitted:Math.floor(state.qubits/2)}));
  example.addEventListener('click', () => set(gravity() ? (state.start ? {start:0} : {start:55,at:95}) : {qubits:2,emitted:1}));
  compare.addEventListener('click', () => set({compare:state.compare ? 0 : 1}));
  let drag = null;
  canvas.style.touchAction='pan-y';
  function scrub(event) {
    const rect = canvas.getBoundingClientRect();
    const p = clamp((event.clientX-rect.left-plot.left)/(plot.right-plot.left),0,1);
    if (gravity()) set({at:Number((100*p).toFixed(1))});
    else set({emitted:Math.round(state.qubits*p)});
  }
  canvas.addEventListener('pointerdown', event => {
    if (!plot || drag !== null || event.button !== 0) return;
    const y = event.clientY - canvas.getBoundingClientRect().top;
    if (y < plot.top-5 || y > plot.bottom+22) return;
    drag = event.pointerId;
    canvas.setPointerCapture(drag);
    scrub(event);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag === event.pointerId) scrub(event);
    if (plot) {
      const y = event.clientY-canvas.getBoundingClientRect().top;
      canvas.style.cursor = y >= plot.top-5 && y <= plot.bottom+22 ? 'ew-resize' : '';
    }
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  show(false);
  return {
    draw(ctx,w,h,time,cam) {
      if(cam)return state.model==="qubits"?pageScene(ctx,w,h,cam,state.qubits,state.emitted,state.compare):islandScene(ctx,w,h,cam,state);

      plot = drawExperiment(ctx,w,h,time,state,data);
    },
    restore(settings) {
      const {model,qubits,emitted,start,at}=readSettings(settings);
      set(model==='qubits' ? {model,qubits,emitted} : {model,start,at});
    },
    reset() { set(defaults); }
  };
}


// The upper drawing is a time record. Its two tracks use the same horizontal
// scale, with aligned ticks for the partners of each interval of radiation.
function drawExperiment(ctx,w,h,time,state,data) {
  const gravity = state.model === 'islands', compact = w < 435;
  const N = state.qubits, k = state.emitted;
  const now = gravity ? state.at/100 : k/N, start = gravity ? state.start/100 : 0;
  const pad = compact ? 11 : 22, fs = compact ? 11 : w > 620 ? 13 : 12;
  const top = Math.round(.465*h), bottom = h - 50, left = compact ? 30 : 41, right = w-pad;
  const yMax = gravity ? state.compare ? 2 : 1 : state.compare ? N : N/2;
  const X = x => left + (right-left)*x, Y = y => bottom - (bottom-top)*y/yMax;
  const TAU = 2*Math.PI;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function text(label,x,y,color=ink,align='left',size=fs,bold=false) {
    ctx.fillStyle=color;
    ctx.font=`${bold ? '700 ' : ''}${size}px Inter,sans-serif`;
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(label,x,y);
  }
  function disk(x,y,r,color) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,TAU);
    ctx.fillStyle=color;
    ctx.fill();
  }
  function halo(x,y,r,color,alpha='60') {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color+alpha);
    gradient.addColorStop(1,color+'00');
    disk(x,y,r,gradient);
  }
  function stroke(color,width=1,dash=[]) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function line(x,y,toX,toY,color,width=1,dash=[]) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(toX,toY);stroke(color,width,dash);
  }
  const sx = Math.min(220,.335*w), ex = right, width = ex-sx;
  const cx = sx*.41, cy = h*.155, radius = Math.min(.097*h,.092*w);
  const scale = gravity ? data.last : 1-now;
  const R = radius*Math.sqrt(scale);
  const y1 = h*.113, y2 = h*.213;
  const valid = gravity && data.winners.length === 1;
  const island = valid && data.winners[0] !== 0;
  const lowerColor = island ? colors[data.winners[0]] : muted;
  const partnerStart = valid && data.winners[0] === 2 ? start : 0;
  const trackX = v => sx+v*width;
  const shell = `${gravity ? percent(scale) : N-k} left`;
  const hot = gravity ? apricot : iris;

  // A stylized horizon. Its enclosed area, unlike the particle trails, is
  // quantitative. Fixed controls fix the thermodynamic snapshot.
  if (R > 0) {
    halo(cx,cy,Math.max(1.9*R,1.32*radius),hot,'58');
    const color = gravity ? mint : apricot;
    // Outgoing waves stop where the interval record begins.
    for(let i=0;i<8;i++) {
      const q = i/7-.5;
      const x0 = cx+R*.80, y0=cy+R*q;
      const yend = gravity ? y1 : cy;
      const amp = Math.sin(time*.72+i*.44)*radius*.14;
      ctx.beginPath();ctx.moveTo(x0,y0);
      ctx.bezierCurveTo(cx+radius*1.5,cy+q*radius*1.25+amp,sx-radius*.53,yend+q*radius*.47-amp,sx,yend);
      stroke(color+'32',.85);
      const p=(time*.29+i*.618)%1;
      const x=(1-p)**3*x0+3*p*(1-p)**2*(cx+radius*1.5)+3*p*p*(1-p)*(sx-radius*.53)+p**3*sx;
      const y=(1-p)**3*y0+3*p*(1-p)**2*(cy+q*radius*1.25+amp)+3*p*p*(1-p)*(yend+q*radius*.47-amp)+p**3*yend;
      halo(x,y,7,color,'4e');
      disk(x,y,(.65+.75*Math.sin(p*Math.PI)),color+'c0');
    }
    // A radial gradient, several drifting tangent arcs and a sharp inner rim.
    const rim=ctx.createRadialGradient(cx,cy,R*.75,cx,cy,R*1.65);
    rim.addColorStop(0,hot+'00');rim.addColorStop(.23,hot+'de');
    rim.addColorStop(.35,hot+'5c');rim.addColorStop(.62,hot+'16');rim.addColorStop(1,hot+'00');
    disk(cx,cy,R*1.65,rim);
    for (let j=0;j<40;j++) {
      const u=((j*.619+time*.044)%1);
      const angle=j*2.4+time*(.12+.1*Math.cos(j));
      ctx.beginPath();
      ctx.arc(cx,cy,R*(1.01+u*u*.56),angle,angle+.16+1.4*(1-u));
      stroke(j%4 ? hot+'48' : ink+'59',.44+.74*(1-u));
    }
    disk(cx,cy,R,'#050912');
    ctx.beginPath(); ctx.arc(cx,cy,R,0,TAU); stroke(hot,1.6);
    const a=time*.29;
    ctx.beginPath(); ctx.arc(cx,cy,R*1.015,a,a+2.5); stroke('#fff5e6',1.2);
  } else {
    halo(cx,cy,radius*1.24,mint,'24');
    ctx.beginPath();ctx.arc(cx,cy,radius*.78,0,TAU);stroke(muted+'55',1,[2,5]);
    text('0',cx,cy,muted,'center',18);
  }
  text(shell,cx,h*.286,ink,'center',fs);
  if (gravity) {
    const label = compact ? 'Collected' : 'Collected radiation';
    const window = (a,b) => percent(a)+' – '+percent(b);
    text(label,sx,h*.047,mint,'left',fs,true);
    text(window(start,now),ex,h*.047,ink,'right');
    text(compact ? 'Partners' : 'Island partners',sx,h*.286,lowerColor,'left',fs,true);
    const choice = !valid ? 'Tie' : island ? window(partnerStart,now) : 'None';
    text(choice,ex,h*.286,ink,'right');
    for (const y of [y1,y2]) line(sx,y,ex,y,muted+'40',1);
    if (island) {
      const grad = ctx.createLinearGradient(0,y1,0,y2);
      grad.addColorStop(0,mint+'27');grad.addColorStop(1,lowerColor+'18');
      ctx.fillStyle = grad;
      ctx.fillRect(trackX(start),y1,width*(now-start),y2-y1);
      line(trackX(partnerStart),y2,trackX(now),y2,lowerColor,2);
    }
    if (start>0) line(sx,y1,trackX(start),y1,muted+'90',1.6,[2,5]);
    line(trackX(start),y1,trackX(now),y1,mint,2);
    const ticks = Math.max(15,Math.floor(width/12));
    for(let j=0;j<ticks;j++) {
      const u=(j+.5)/ticks, x=trackX(u);
      const kept=u>start&&u<now, included=island&&u>partnerStart&&u<now;
      const brightness=.4+.6*(.5+.5*Math.sin(17*u-2*time));
      if(kept&&included) line(x,y1+5,x,y2-5,mint+'41',.8);
      const len=kept?5+3*brightness:3;
      line(x,y1-len,x,y1+len,kept?mint:muted+'76',kept?2:1);
      if(kept) halo(x,y1,11*brightness,mint,'55');
      if(included) {
        disk(x,y2,2+brightness,lowerColor);
        halo(x,y2,10*brightness,lowerColor,'76');
      } else disk(x,y2,1.3,muted+'73');
    }
    for (const u of [start,now]) disk(trackX(u),y1,3.1,ink);
    if (island) for (const u of [partnerStart,now]) disk(trackX(u),y2,3.1,ink);
  } else {
    text(compact ? 'Radiation' : 'Radiation qubits',sx,h*.055,apricot,'left',fs,true);
    text(`${k} of ${N}`,ex,h*.055,ink,'right');
    const pitch=width/N, rad=Math.min(.32*pitch,11);
    line(sx,cy,ex,cy,muted+'60',1);
    for(let j=0;j<N;j++) {
      const x=sx+(j+.5)*pitch;
      const lit=j<k;
      const color=lit?apricot:iris;
      const f=.5+.5*Math.cos(3.5*j/N-1.8*time);
      halo(x,cy,rad*2.1,color,'66');
      disk(x,cy,rad,lit?color:'#14213a');
      ctx.beginPath();ctx.arc(x,cy,rad,0,TAU);stroke(color,1.2);
      disk(x,cy,rad*(.30+.08*f),lit?'#6f4429':color);
    }
    const split=sx+pitch*k;
    line(split,cy-18,split,cy+18,ink,1.4);
    const dims = x => (2**x).toLocaleString('en-US');
    text(compact?'States':'Dimensions',sx,h*.265,muted,'left',fs);
    text(`${dims(k)} × ${dims(N-k)}`,ex,h*.265,ink,'right',fs);
  }

  // Legend. The heavy curve is always the entropy. Comparison curves are
  // dotted so that the minimum remains legible in monochrome.
  const labelY=.358*h;
  const labels=gravity ? names : compact ? ['Radiation','Hole','Exact','Leading'] : ['Radiation cap','Hole cap','Exact Page mean','Leading estimate'];
  const legendColors=gravity ? colors : [apricot,iris,mint,ink];
  if(state.compare) {
    const sizes=labels.map(label=>{
      ctx.font=`${fs}px Inter,sans-serif`;
      return ctx.measureText(label).width+(compact?16:26);
    });
    const gaps=labels.length-1;
    const gap=clamp((w-sizes.reduce((p,q)=>p+q,0)-2*pad)/gaps,3,42);
    let x=(w-sizes.reduce((p,q)=>p+q,0)-gap*gaps)/2;
    labels.forEach((label,i)=>{
      const len=compact?10:18;
      line(x,labelY,x+len,labelY,legendColors[i],i===2?2.6:1.7,gravity||i!==2?[3,4]:[]);
      text(label,x+len+(compact?5:8),labelY,ink);
      x += sizes[i]+gap;
    });
  } else text(gravity?'Minimum generalized entropy':'Mean entropy of radiation',w/2,labelY,ink,'center',fs,true);
  const headerY=top-18;
  text(gravity?'S / S₀':'Bits',left,headerY,muted);
  if (gravity) {
    text('◆ Turn '+percent(data.turn),left+(compact ? 47 : 78),headerY,muted,'left',fs-1);
  }
  text(gravity ? `${percent(now)}   ·   ${dec(data.entropy)} S₀` : `${k} emitted   ·   ${dec(data.entropy)} bits`,right,headerY,ink,'right',fs,true);

  const yTicks=gravity?4:yMax%4===0?4:yMax%3===0?3:2;
  for(let j=0;j<=yTicks;j++) {
    const v=j*yMax/yTicks,y=Y(v);
    line(left,y,right,y,j?muted+'31':muted+'7a',1);
    text(String(v),left-7,y,muted,'right',fs-1);
  }
  const xTicks=gravity?[0,25,50,75,100]:[...new Set([0,Math.round(N*.25),Math.round(N/2),Math.round(N*.75),N])];
  for (const v of xTicks) {
    const x=X(v/(gravity?100:N));
    text(v+(gravity?'%':''),x,bottom+16,muted,v===(gravity?100:N)?'right':'center',fs);
  }
  text(gravity?'Fraction of lifetime':'Qubits emitted',X(.5),h-10,ink,'center',fs);
  const linePath = (points,key) => {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(X(p[0]), Y(p[key]));
  };
  let points;
  if (gravity) {
    const steps=Math.ceil((right-left)/2);
    const grid=[start,now,data.turn,1];
    for (let j=1; j<steps; j++) {
      // Extra samples near t=1 where the analytic curve has a vertical tangent.
      grid.push(1-(1-start)*(1-j/steps)**2);
    }
    grid.sort((a,b)=>a-b);
    points=grid.map(t=>{
      const s=remaining(t), H=2*(data.first-s), F=s+2*(1-data.first), M=s+data.first;
      return [t,Math.min(H,F,M),H,F,M];
    });
    if(start>0) {
      line(X(start),top,X(start),bottom,muted+'7a',1,[2,4]);
      if (X(start)-left>60) text('Skipped',X(start/2),top+.375*(bottom-top),muted,'center',fs-1);
    }
  } else points=data.points.map((p,j)=>[j/N,p,j,N-j,pageLeadingBits(N,j)]);
  const fill = ctx.createLinearGradient(0,top,0,bottom);
  fill.addColorStop(0,mint+'7c');fill.addColorStop(1,mint+'08');
  linePath(points,1);
  ctx.lineTo(right,bottom);ctx.lineTo(X(start),bottom);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if (state.compare) {
    for(let j=0;j<(gravity?3:2);j++) {
      linePath(points,j+2);
      stroke(colors[j]+'bb',1.55,[[7,5],[3,5],[1,4]][j]);
    }
    if(!gravity){linePath(points,4);stroke(ink+'a6',1.45,[2,5])}
  }
  if(gravity) {
    const i=points.findIndex(p=>p[0]===data.turn);
    const color=data.first>2/3?iris:mint;
    for(const [section,tint] of [[points.slice(0,i+1),apricot],[points.slice(i),color]]) {
      linePath(section,1);
      stroke(tint+'39',7);
      stroke(tint,3.3);
    }
    const x=X(data.turn), y=Y(points[i][1]);
    ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y);ctx.lineTo(x,y+5);ctx.lineTo(x-5,y);ctx.closePath();
    ctx.fillStyle=ink;ctx.fill();
  } else {
    linePath(points,1);stroke(mint+'40',7);stroke(mint,2.8);
    for (const p of points) disk(X(p[0]),Y(p[1]),3,mint);
  }
  const mx=X(now),my=Y(data.entropy);
  line(mx,top,mx,bottom,ink+'90',1,[3,5]);
  if(state.compare) {
    const costs=gravity?data.costs:[k,N-k];
    costs.forEach((v,j)=>disk(mx,Y(v),3.2,colors[j]));
    if(!gravity)disk(mx,Y(points[k][4]),2.8,ink);
  }
  halo(mx,my,15+2*Math.sin(time*2),ink,'4a');
  disk(mx,my,6.9,'#061320');disk(mx,my,5.2,ink);
  ctx.restore();
  return {left,top,right,bottom};
}


export const lesson = `
<h2>What did the detector actually keep?</h2>
<p>Imagine collecting every photon from a black hole in a perfectly insulated quantum memory. Each little sample may look hot and random. Could the joint state of all the samples be completely pure? Now imagine that you left the detector switched off for the first half of the evaporation. Those missing photons can change the answer.</p>
<p><strong>Try it.</strong> In <strong>Islands</strong>, leave the start at zero and press <strong>At the turn</strong>. The white diamond marks the maximum. Drag the white dot toward the end of the graph and watch which cost wins. Next press <strong>Start late</strong>, then <strong>Keep all</strong> at the same observation time. The two experiments have the same black hole and different radiation entropies.</p>
<p>In Islands the circle’s area tracks the fraction of the initial black hole entropy S₀ that remains. The top row marks the interval the detector keeps. The bottom row marks the corresponding emission times for the interior partners included by the winning calculation. Each vertical link aligns two labels in time. The moving glints illustrate the flow of radiation at a fixed setting. You control the evaporation clock.</p>

<h3>Why a hot spectrum is only part of the story</h3>
<p><a href="https://doi.org/10.1007/BF02345020">Hawking’s calculation</a> predicts thermal emission from quantum fields near a horizon. This lets the black hole lose energy. The puzzle arises when we also require <em>unitarity</em>, the rule that closed quantum evolution preserves purity. If a pure initial state evaporates completely and the radiation is all that survives, its final state must be pure.</p>
<p>For radiation R, discard everything inaccessible by taking a partial trace of the joint density matrix. Call the result ρ<sub>R</sub>. This matrix encodes the measurement statistics available to the detector. Its eigenvalues p<sub>i</sub> are nonnegative and sum to one. The fine-grained von Neumann entropy in bits is</p>
<math display="block"><mi>S</mi><mo stretchy="false">(</mo><mi>R</mi><mo stretchy="false">)</mo><mo>=</mo><mo>−</mo><munder><mo>∑</mo><mi>i</mi></munder><msub><mi>p</mi><mi>i</mi></msub><msub><mi>log</mi><mn>2</mn></msub><msub><mi>p</mi><mi>i</mi></msub><mo>.</mo></math>
<p>Take a pair of qubits in the pure state (|00⟩ + |11⟩)/√2. The two alternatives for the second qubit are orthogonal. Tracing it out removes the cross terms, leaving equal eigenvalues ½ and ½ for the first qubit, hence one bit. With both qubits the density matrix has a single nonzero eigenvalue, one, so the entropy is zero. A larger collection can include the very correlations needed to purify a smaller one.</p>

<h2>Which part of the interior counts?</h2>
<p>The standard reflecting boundary of anti-de Sitter space can return radiation to the hole. To study evaporation in AdS/CFT, one can let radiation escape into an external system. <a href="https://doi.org/10.1007/JHEP09(2020)002">Penington</a> showed how the surface used to compute the entropy can change abruptly. In gravitational calculations using copies of the system, <a href="https://doi.org/10.1007/JHEP05(2020)013">Almheiri and collaborators</a> found connected geometries that explain how an interior region can enter this calculation.</p>
<p>An <strong>island</strong> I is a region in the gravitating spacetime counted alongside the collected radiation R. In units with ℏ, the speed of light and Boltzmann’s constant equal to one, assign each candidate a generalized entropy</p>
<math display="block"><msub><mi>S</mi><mtext>gen</mtext></msub><mo stretchy="false">(</mo><mi>I</mi><mo stretchy="false">)</mo><mo>=</mo><mfrac><mrow><mi>A</mi><mo stretchy="false">(</mo><mi>∂</mi><mi>I</mi><mo stretchy="false">)</mo></mrow><mrow><mn>4</mn><mi>G</mi></mrow></mfrac><mo>+</mo><msub><mi>S</mi><mtext>bulk</mtext></msub><mo stretchy="false">(</mo><mi>R</mi><mo>∪</mo><mi>I</mi><mo stretchy="false">)</mo><mo>.</mo></math>
<p>A is the area of the island boundary ∂I, G is Newton’s constant, and the second term counts quantum field entropy on the union. Here both terms use natural logarithm units. First find surfaces where small displacements leave this sum stationary. These are quantum extremal surfaces. Then take the least generalized entropy among the admissible stationary candidates, also considering the empty island. A candidate solution is often called a saddle. The thick line follows the least cost, with the individual costs drawn in dashes.</p>

<h3>A clock supplied by the black hole</h3>
<p>The graph uses the analytic approximation of <a href="https://doi.org/10.1007/JHEP11(2021)067">Hollowood, Kumar, Legramandi and Talwar</a>, particularly equations 2.2–2.13 and 4.3–4.6. They solve for the candidate surfaces to leading order. We evaluate their interval formula in the Schwarzschild example, an uncharged, nonrotating hole. The model keeps a radial channel of massless fields with perfect transmission. Evaporation must be slow compared with microscopic thermal times, and the collected interval must contain many thermal excitations.</p>
<p>Let M be the mass, T the temperature and g the number of scalar fields. In this radial model the outgoing power P and thermal entropy flux obey</p>
<math display="block"><mi>P</mi><mo>=</mo><mfrac><mrow><mi>π</mi><mi>g</mi><msup><mi>T</mi><mn>2</mn></msup></mrow><mn>12</mn></mfrac><mo>,</mo><mspace width="1.3em"/><msub><mover accent="true"><mi>S</mi><mo>˙</mo></mover><mtext>rad</mtext></msub><mo>=</mo><mfrac><mrow><mi>π</mi><mi>g</mi><mi>T</mi></mrow><mn>6</mn></mfrac><mo>.</mo></math>
<p>A dot means a time derivative. Energy conservation gives dM/dt = −P. By the first law, dS<sub>BH</sub>/dt = −P/T, so the emitted thermal entropy is <strong>twice</strong> the black hole entropy lost. For a Schwarzschild hole T = 1/(8πGM). Then dM/dt is proportional to −1/M². Multiplying by M² shows that M³ decreases linearly with time.</p>
<p>Let x run from zero to one over the modeled lifetime. Since horizon entropy scales as M², the fraction s of the initial entropy S₀ remaining at x is</p>
<math display="block"><mi>s</mi><mo stretchy="false">(</mo><mi>x</mi><mo stretchy="false">)</mo><mo>=</mo><mfrac><mrow><msub><mi>S</mi><mtext>BH</mtext></msub><mo stretchy="false">(</mo><mi>x</mi><mo stretchy="false">)</mo></mrow><msub><mi>S</mi><mn>0</mn></msub></mfrac><mo>=</mo><msup><mrow><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><mi>x</mi><mo stretchy="false">)</mo></mrow><mrow><mn>2</mn><mo>/</mo><mn>3</mn></mrow></msup><mo>.</mo></math>

<h3>Three ways to account for one interval</h3>
<p>Start the detector at lifetime fraction a and read it at b. Write s₁ = s(a) and s₂ = s(b). The three costs below are divided by S₀. Matched outgoing and interior modes can purify one another. The unmatched modes contribute thermal entropy at this order.</p>
<ol>
<li><strong>No island.</strong> Count all outgoing thermal entropy in the interval. Its cost is 2(s₁ − s₂).</li>
<li><strong>Full history.</strong> Include partners from formation through b. The endpoint at b costs s₂. Partners of the earlier, uncollected radiation add 2(1 − s₁). The formation endpoint has negligible area here.</li>
<li><strong>Matched.</strong> Include just the partners of the collected interval. Both endpoint areas now contribute, giving s₁ + s₂.</li>
</ol>
<p>With the detector on from formation, s₁ = 1. The leading entropy simplifies to</p>
<math display="block"><mfrac><mrow><mi>S</mi><mo stretchy="false">(</mo><mi>R</mi><mo stretchy="false">)</mo></mrow><msub><mi>S</mi><mn>0</mn></msub></mfrac><mo>≈</mo><mi>min</mi><mo>{</mo><mn>2</mn><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><msub><mi>s</mi><mn>2</mn></msub><mo stretchy="false">)</mo><mo>,</mo><msub><mi>s</mi><mn>2</mn></msub><mo>}</mo><mo>.</mo></math>
<p>The costs meet at s₂ = 2/3. This is the <strong>Page time</strong> for the complete record in this model, b = 1 − (2/3)<sup>3/2</sup> ≈ 45.6% of the lifetime. At that point the hole has lost one third of its initial entropy and emitted twice that amount in thermal entropy. A delayed detector has its own turnover time.</p>
<details><summary>Predict the winner if the detector opens at 55% and closes at 95%.</summary>
<p>Here s₁ ≈ 0.587 and s₂ ≈ 0.136. Using unrounded values gives costs 0.903, 0.961 and 0.723. The matched island wins. Now keep <em>all</em> earlier packets. The full-history cost falls to 0.136 because there are no missing partners. You have more radiation and less uncertainty.</p>
<p>For any opening time, subtract the matched cost from the full-history cost. The difference is 2 − 3s₁, independent of b. A detector opened after the original Page time will therefore prefer the matched island whenever an island wins.</p></details>
<p><strong>Limits of the curve.</strong> The endpoint is an extrapolation. The empty interval has zero entropy by definition. The slow-evaporation approximation fails for a very small hole, and very short intervals fall outside the thermodynamic approximation. Scattering, a nonzero residual entropy or other radiating modes change the formulas. The sharp corner is a leading-order prediction. Mapping a radiation label to an island partner does not describe a signal escaping the horizon.</p>

<h2>A second calculation with no gravity</h2>
<p>Switch to <strong>Qubits</strong>. Take N two-level quantum systems in a random pure state chosen with the unitary-invariant Haar measure. Think of shuffling a deck so thoroughly that every ordering is equally likely. Here the possible outcomes form a continuous space of state vectors, and the symmetry is invariance under every unitary rotation. Let the first k systems be radiation. The other N − k describe the remaining hole.</p>
<p>The two Hilbert spaces have dimensions 2<sup>k</sup> and 2<sup>N−k</sup>. Call the smaller dimension m and the larger n. In a pure bipartite state both reduced density matrices have the same nonzero eigenvalues, the squares of the singular values of the coefficient matrix. At most m can be nonzero. Spreading the probabilities equally gives an upper bound of log₂ m bits. The two dashed lines are the separate capacity bounds. The circle’s area in this view tracks the number of qubits still inside.</p>
<p><a href="https://doi.org/10.1103/PhysRevLett.71.1291">Page</a> conjectured the exact mean and <a href="https://doi.org/10.1103/PhysRevLett.72.1148">Foong and Kanno</a> proved it. Write H<sub>j</sub> = 1 + 1/2 + ⋯ + 1/j. The factor ln 2 converts natural-log entropy to bits.</p>
<math display="block"><mi>𝔼</mi><mi>S</mi><mo>=</mo><mfrac><mrow><msub><mi>H</mi><mrow><mi>m</mi><mi>n</mi></mrow></msub><mo>−</mo><msub><mi>H</mi><mi>n</mi></msub><mo>−</mo><mfrac><mrow><mi>m</mi><mo>−</mo><mn>1</mn></mrow><mrow><mn>2</mn><mi>n</mi></mrow></mfrac></mrow><mrow><mi>ln</mi><mn>2</mn></mrow></mfrac><mo>.</mo></math>
<h3>Entropy, deficit and correlation are different</h3>
<p>The two live diagnostics answer different questions. The <strong>entropy deficit</strong> compares the actual radiation state with a perfectly featureless thermal reference on all k qubits:</p>
<math display="block"><msub><mi>Δ</mi><mi>R</mi></msub><mo>=</mo><mi>k</mi><mo>−</mo><mi>𝔼</mi><mi>S</mi><mo stretchy="false">(</mo><mi>R</mi><mo stretchy="false">)</mo><mo>=</mo><mfrac><mrow><mi>𝔼</mi><mi>D</mi><mo stretchy="false">(</mo><msub><mi>ρ</mi><mi>R</mi></msub><mo>∥</mo><mi>I</mi><mo>/</mo><msup><mn>2</mn><mi>k</mi></msup><mo stretchy="false">)</mo></mrow><mrow><mi>ln</mi><mn>2</mn></mrow></mfrac><mo>.</mo></math>
<p>D is quantum relative entropy and I/2<sup>k</sup> is the maximally mixed state. The identity holds for every state; averaging gives the displayed number. Page called this kind of entropy shortfall “information.” It measures how far the radiation is from maximally mixed. It is <em>not</em> automatically accessible classical information, a count of recovered message bits or a decoding protocol.</p>
<p>The <strong>mutual information</strong> measures total correlation between the radiation R and the remaining hole H. Because the complete RH state is pure, S(RH) = 0 and S(R) = S(H), so</p>
<math display="block"><mi>𝔼</mi><mi>I</mi><mo stretchy="false">(</mo><mi>R</mi><mo>:</mo><mi>H</mi><mo stretchy="false">)</mo><mo>=</mo><mi>𝔼</mi><mo>[</mo><mi>S</mi><mo stretchy="false">(</mo><mi>R</mi><mo stretchy="false">)</mo><mo>+</mo><mi>S</mi><mo stretchy="false">(</mo><mi>H</mi><mo stretchy="false">)</mo><mo>−</mo><mi>S</mi><mo stretchy="false">(</mo><mi>R</mi><mi>H</mi><mo stretchy="false">)</mo><mo>]</mo><mo>=</mo><mn>2</mn><mi>𝔼</mi><mi>S</mi><mo stretchy="false">(</mo><mi>R</mi><mo stretchy="false">)</mo><mo>.</mo></math>
<p>These quantities deliberately move in opposite directions after halfway. The radiation entropy and its correlation with the shrinking hole fall, while the deficit from a maximally mixed radiation state rises. Thus “more information in the radiation” can coexist with <em>less</em> radiation entropy. The calculation still does not identify a message or show how to recover one.</p>
<p>When both dimensions are large, expanding the harmonic numbers gives the leading estimate <math display="inline"><mi>𝔼</mi><mi>S</mi><mo>≈</mo><msub><mi>log</mi><mn>2</mn></msub><mi>m</mi><mo>−</mo><mfrac><mi>m</mi><mrow><mn>2</mn><mi>n</mi><mi>ln</mi><mn>2</mn></mrow></mfrac></math>. The white dotted curve shows this approximation. It underestimates the exact two-qubit mean by about 0.202 bits, but at the balanced split of twelve qubits the residual is only about 0.000205 bits. The difference is a finite-size correction, not numerical error.</p>
<p>For <strong>Two qubits</strong> split one each, m = n = 2. The numerator is 1/3 + 1/4 − 1/4 = 1/3. Dividing by ln 2 gives 0.481 bits. A maximally entangled pair reaches one bit. The mean includes weakly entangled pairs too. Each dot evaluates the exact finite formula. The connecting lines guide the eye between integer steps.</p>
<p><strong>Why average in that order?</strong> Each random state is pure, so every individual entropy at k = N vanishes. Averaging the density matrices first instead gives the maximally mixed state by unitary symmetry. Its entropy is N bits. That extra uncertainty comes from forgetting which state we prepared. The curve takes the entropy first, then the average.</p>
<details><summary>Predict the change when the seventh of twelve qubits arrives.</summary>
<p>At six qubits the mean is 5.279 bits. At seven it is 4.820 bits. Their difference, −0.459 bits, is the mean conditional entropy of the new qubit given the previous six. A negative value is possible with quantum entanglement. By symmetry the entropy at seven equals the entropy at five.</p></details>
<p><a href="https://doi.org/10.1103/PhysRevLett.71.3743">Page’s radiation model</a> motivates the partition into emitted and remaining systems. The qubit count and the Schwarzschild lifetime are different clocks. One calculation averages over states, the other compares semiclassical gravitational solutions. Both illustrate why the entropy of all the radiation can fall. Neither supplies an algorithm for reconstructing a message hidden among the correlations.</p>`;


