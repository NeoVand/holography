import {authority as orbit} from './orbits/authority.js';
import {status as collapse} from './labs/collapse.js';
import {status as entanglement} from './labs/entanglement.js';
import {status as reconstruction} from './labs/reconstruction.js';
import {status as code} from './labs/code.js';
import {status as information} from './labs/information.js';

export const methodKinds=Object.freeze({
  exact:{name:'Exact in its model',short:'Exact',description:'A closed identity, theorem or finite calculation. Exact never means assumption-free: the stated model still sets the boundary of the claim.'},
  numerical:{name:'Numerically solved',short:'Numerical',description:'An algorithm estimates a result. Convergence and independent checks can expose errors, but agreement between meshes is evidence rather than a proof.'},
  semiclassical:{name:'Leading semiclassical',short:'Semiclassical',description:'The first controlled term when quantum or finite-c corrections are small. Subleading terms are omitted, not known to vanish.'},
  toy:{name:'Exact toy model',short:'Toy model',description:'A deliberately smaller system that preserves one mechanism. Its internal result may be exact while the analogy to gravity remains limited.'},
  open:{name:'Not established',short:'Open boundary',description:'A conclusion the displayed calculation does not supply. A persuasive animation cannot promote this into evidence.'}
});

const fromStatus=(id,title,chapter,kinds,status)=>Object.freeze({
  id,title,chapter,kinds:Object.freeze(kinds),href:'labs/?lab='+id,
  result:status.result,method:status.method,assumptions:status.assumptions,limits:status.limits,
  sources:Object.freeze([Object.freeze({label:status.sourceLabel,url:status.source})])
});

export const methodLabs=Object.freeze([
  Object.freeze({
    id:'orbit',title:'The orbit lab',chapter:3,kinds:Object.freeze(['exact','numerical']),href:'orbits/',
    result:orbit.exact,
    method:orbit.numerical+' '+orbit.teaching,
    assumptions:'Classical AdS₃ gravity with point defects and the boundary stress-tensor one-point functions specified in the experiment.',
    limits:orbit.limits,
    sources:orbit.sources
  }),
  fromStatus('collapse','Gravitational collapse',9,['exact'],collapse),
  fromStatus('entanglement','Entanglement geometry',11,['exact','semiclassical'],entanglement),
  fromStatus('reconstruction','Bulk reconstruction',12,['exact','numerical'],reconstruction),
  fromStatus('code','Quantum error correction',12,['exact','toy'],code),
  fromStatus('information','Black hole information',14,['exact','semiclassical'],information)
]);

const option=(text,feedback)=>Object.freeze([text,feedback]);
export const claimCases=Object.freeze([
  Object.freeze({
    id:'orbit',kind:'Analytic + numerical classical model',title:'Two bulk stories, one boundary profile',
    observed:'The lab evaluates closed holonomy identities and solves a boundary-value ODE with step-doubling and an independent separation check.',
    calculation:'A solution of the stated point-defect equations, with reported numerical consistency checks.',
    bridge:'Assume classical AdS₃ point defects, the selected solution branch and adequate numerical convergence.',
    boundary:'Uniqueness from complete boundary data, finite-c effects and quantum corrections.',
    next:'Add independent boundary observables or prove injectivity for a specified class of states, then quantify finite-c corrections.',
    correct:0,options:Object.freeze([
      option('Within this classical model, the displayed run satisfies the equations and convergence checks.','That is the earned claim. Closed identities and independent numerical checks support this particular model calculation.'),
      option('The selected boundary one-point functions uniquely determine the bulk pair.','The comparison itself supplies counterexamples. Matching selected one-point data does not establish an injective bulk map.'),
      option('The animation confirms a quantum CFT state dual to this orbit.','The lab supplies a classical inverse problem. It does not construct or measure a complete quantum CFT state.')
    ])
  }),
  Object.freeze({
    id:'collapse',kind:'Exact causal result in a prescribed spacetime',title:'Find the last escaping ray',
    observed:'The lab follows radial null rays through a chosen collapse geometry and locates the threshold between escape and capture.',
    calculation:'The causal fate and limiting ray for the metric and launch family written into the lab.',
    bridge:'Assume the prescribed metric, circular symmetry and test light that does not backreact.',
    boundary:'Quantum stress energy, evaporation, collapse without circular symmetry and the generic interior.',
    next:'Repeat the threshold search across controlled metric families, then include backreaction or a specified semiclassical stress tensor.',
    correct:1,options:Object.freeze([
      option('Every realistic collapse has the same horizon history.','One exact model cannot establish universality across matter profiles, asymmetry and quantum backreaction.'),
      option('For this metric and launch family, the limiting null ray separates escape from capture.','Yes. This is a precise causal statement inside the geometry supplied to the calculation.'),
      option('The threshold explains how Hawking evaporation ends.','The displayed null rays are classical. The endpoint of quantum evaporation is outside their claim.')
    ])
  }),
  Object.freeze({
    id:'entanglement',kind:'Exact geometry + leading semiclassical dictionary',title:'When two wedges become one',
    observed:'The lab compares candidate geodesic lengths exactly in a fixed AdS₃ geometry, then translates the minimum with the Ryu–Takayanagi prescription.',
    calculation:'A geodesic switch in the chosen geometry and its leading large-c entropy interpretation.',
    bridge:'Assume a semiclassical holographic state in the regime where the RT relation applies.',
    boundary:'Exact finite-c entropy, time-dependent interiors and a universal derivation of spacetime from entanglement.',
    next:'Compare with an independently known CFT entropy, then add controlled finite-c or quantum-extremal-surface corrections.',
    correct:0,options:Object.freeze([
      option('The candidate geodesics switch dominance, giving the leading RT entropy transition in this setup.','Exactly. The geometry comparison is exact here; the entropy statement inherits the semiclassical RT assumptions.'),
      option('The picture proves that entanglement universally creates spacetime.','That is a research interpretation far broader than this fixed-geometry calculation.'),
      option('The curves are the exact entropy of every finite-c CFT state.','RT is the leading semiclassical term in the stated regime, not an exact formula for every CFT state.')
    ])
  }),
  Object.freeze({
    id:'reconstruction',kind:'Exact linear map + numerical inversion',title:'Recover a wave from boundary samples',
    observed:'The lab samples a specified linear bulk-to-boundary map and solves the resulting inverse problem with a pseudoinverse.',
    calculation:'Recovery within the selected mode space, together with residual, conditioning and noise diagnostics.',
    bridge:'Assume the linearized field model, sampling geometry and mode truncation displayed on screen.',
    boundary:'Unique nonlinear quantum-gravity reconstruction, state dependence and robustness outside the sampled subspace.',
    next:'Vary the mode cutoff and probes, inspect singular values, inject calibrated noise and test withheld bulk configurations.',
    correct:2,options:Object.freeze([
      option('A small residual alone proves the inverse is stable.','A poorly conditioned inverse can fit the data while amplifying tiny errors. The singular spectrum and noise response matter.'),
      option('These samples uniquely reconstruct the full interacting bulk.','The calculation acts on a finite linear mode space. Full interacting reconstruction is a much larger claim.'),
      option('The chosen linear modes are recovered to the displayed residual and conditioning.','That is the scoped result. It reports fit quality and the numerical authority of this particular inverse problem.')
    ])
  }),
  Object.freeze({
    id:'code',kind:'Exact finite quantum toy model',title:'Erase one share and recover the secret',
    observed:'The lab encodes a qutrit into three shares, erases one share and checks an explicit recovery map.',
    calculation:'Exact correction of the declared one-erasure errors for every input state in the code space.',
    bridge:'Treat the three-qutrit code as a mechanism-level model of redundant bulk encoding.',
    boundary:'The microscopic AdS/CFT encoding map, gravitational dynamics and arbitrary black-hole errors.',
    next:'State a larger error set, compute the code distance, then compare the recovery algebra with a specified holographic model.',
    correct:1,options:Object.freeze([
      option('The three-qutrit circuit is the exact encoding used by every holographic CFT.','The circuit is an exact toy code. Its relation to holography is structural, not an identification with a microscopic CFT map.'),
      option('Within the code space, any one declared share can be erased and the qutrit recovered.','Yes. The finite-dimensional recovery identity can be checked exactly for the stated error set.'),
      option('Successful recovery resolves the black-hole information problem.','It demonstrates a mechanism. It supplies neither an evaporation model nor a decoder for Hawking radiation.')
    ])
  }),
  Object.freeze({
    id:'information',kind:'Exact random-state average + semiclassical saddle comparison',title:'Make the entropy turn around',
    observed:'One view evaluates a proved finite-qubit Page average. The other compares declared generalized-entropy saddles for an island model.',
    calculation:'Two scoped results: an exact toy-model average and a leading semiclassical minimum among the supplied saddles.',
    bridge:'Keep the random-state ensemble separate from the gravitational saddle assumptions and their regimes of control.',
    boundary:'A microscopic evaporation model, a practical radiation decoder and the exact endpoint of semiclassical gravity.',
    next:'Specify the microscopic dynamics, reproduce the entropy independently and construct or bound an explicit recovery map.',
    correct:2,options:Object.freeze([
      option('The island minimum is an algorithm for decoding Hawking radiation.','An entropy calculation can identify an encoded region without providing a practical recovery circuit.'),
      option('The agreement proves one microscopic unitary model of evaporation.','The views compare entropy formulas with different assumptions. They do not construct microscopic evaporation dynamics.'),
      option('The qubit curve is exact for its ensemble; the island curve is leading semiclassical for its stated candidates.','Correct. Keeping these two authorities separate is the central reading skill in this comparison.')
    ])
  })
]);

if(typeof document!=='undefined'){
  const grid=document.getElementById('methodsGrid');
  const filters=document.getElementById('methodFilters');
  const count=document.getElementById('methodCount');
  const sourceLinks=sources=>sources.map(source=>
    `<a href="${source.url}" target="_blank" rel="noopener">${source.label}</a>`).join('');
  grid.innerHTML=methodLabs.map(lab=>`<article class="method-card" data-kinds="${lab.kinds.join(' ')}">
    <header><div><span class="chapter">Part II · Chapter ${lab.chapter}</span><h2><a href="${lab.href}">${lab.title}</a></h2></div>
      <div class="kind-list">${lab.kinds.map(kind=>`<span>${methodKinds[kind].short}</span>`).join('')}</div></header>
    <div class="claim"><h3>Calculated here</h3><p>${lab.result}</p></div>
    <div class="claim"><h3>How it is obtained</h3><p>${lab.method}</p></div>
    <details><summary>Assumptions and the open boundary</summary><div><h3>Assumptions</h3><p>${lab.assumptions}</p><h3>Not established here</h3><p>${lab.limits}</p></div></details>
    <footer><div class="sources"><span>Primary source${lab.sources.length>1?'s':''}</span>${sourceLinks(lab.sources)}</div><a class="open-lab" href="${lab.href}">Open lab →</a></footer>
  </article>`).join('');

  const caseNav=document.getElementById('caseNav');
  const caseOptions=document.getElementById('caseOptions');
  let caseIndex=0;
  caseNav.innerHTML=claimCases.map((item,i)=>`<button type="button" data-case="${i}"><b>0${i+1}</b><span>${methodLabs[i].title}</span></button>`).join('');
  function renderCase(i,focus=false){
    caseIndex=Math.max(0,Math.min(claimCases.length-1,i));
    const item=claimCases[caseIndex], lab=methodLabs.find(x=>x.id===item.id);
    document.getElementById('clinicProgress').textContent='Case '+(caseIndex+1)+' of '+claimCases.length;
    document.getElementById('caseKind').textContent=item.kind;
    document.getElementById('caseTitle').textContent=item.title;
    document.getElementById('caseObserved').textContent=item.observed;
    document.getElementById('pathCalculation').textContent=item.calculation;
    document.getElementById('pathBridge').textContent=item.bridge;
    document.getElementById('pathBoundary').textContent=item.boundary;
    document.getElementById('caseNext').textContent=item.next;
    const open=document.getElementById('caseLab');open.href=lab.href;open.textContent='Open '+lab.title.toLowerCase()+' →';
    document.getElementById('caseFeedback').textContent='Choose the strongest conclusion justified by the calculation.';
    caseOptions.replaceChildren();
    for(const [j,[label,feedback]] of item.options.entries()){
      const button=document.createElement('button');button.type='button';button.innerHTML='<span>'+String.fromCharCode(65+j)+'</span>'+label;
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        const right=j===item.correct;
        for(const [k,choice] of [...caseOptions.children].entries()){
          choice.setAttribute('aria-pressed',String(k===j));
          choice.dataset.result=k===j?(right?'correct':'incorrect'):'';
          choice.firstElementChild.textContent=k===j?(right?'✓':'↻'):String.fromCharCode(65+k);
        }
        document.getElementById('caseFeedback').textContent=(right?'Earned. ':'Check the boundary. ')+feedback;
      };
      caseOptions.append(button);
    }
    for(const [j,button] of [...caseNav.children].entries())button.setAttribute('aria-pressed',String(j===caseIndex));
    if(focus)document.getElementById('caseTitle').focus({preventScroll:true});
  }
  for(const button of caseNav.children)button.onclick=()=>renderCase(Number(button.dataset.case),true);
  document.getElementById('caseTitle').tabIndex=-1;
  renderCase(0);

  const buttons=[...filters.querySelectorAll('button')];
  const cards=[...grid.children];
  function select(kind){
    const active=kind in methodKinds&&kind!=='open'?kind:'all';
    let visible=0;
    for(const card of cards){
      card.hidden=active!=='all'&&!card.dataset.kinds.split(' ').includes(active);
      if(!card.hidden)visible++;
    }
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.kind===active));
    count.textContent=active==='all'?'All six experiments':visible+' experiment'+(visible===1?'':'s')+' using '+methodKinds[active].name.toLowerCase();
  }
  function fromHash(){select(location.hash.slice(1))}
  for(const button of buttons)button.onclick=()=>{
    const kind=button.dataset.kind;
    history.replaceState(null,'',kind==='all'?location.pathname:'#'+kind);
    select(kind);
  };
  addEventListener('hashchange',fromHash);
  fromHash();
}
