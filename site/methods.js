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
