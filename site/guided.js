import bell from './bell.js';
import partners from './partners.js';
import masses from './masses.js';
import clock from './clock.js';
import diamond from './diamond.js';

export const lessons = [bell, partners, masses, clock, diamond];
const topics = ['Two qubits','Black holes','Two masses','Quantum clocks','Causal diamonds'];
const questions = [
  ['Could random radiation be part of a pure state?', 'Yes. One qubit in a Bell pair has the same local statistics as a fair lottery. A joint measurement on fresh pairs can tell those preparations apart. The unresolved question for radiation is which other degrees of freedom carry the correlations.'],
  ['Where does the black hole contradiction enter?', 'For distinct systems A, B and R the two conditional entropies of B cannot both be negative. Check whether you counted the same information twice before concluding that the horizon must be violent.'],
  ['Would entangled masses prove we saw gravitons?', 'The inference depends on isolating the masses and specifying how they interact. Entanglement can rule out a purely local classical communication model under those assumptions. A radiative graviton would require a different test.'],
  ['How can a stationary state record change?', 'Group results by the reading of an internal clock. The conditional probabilities can vary even when the joint state stays the same. A working model with one clock leaves open how to compare clocks in a dynamical spacetime.'],
  ['Does a finite count establish that spacetime is discrete?', 'We sampled events in a spacetime we already supplied. At known density, counts can estimate a volume with statistical scatter. Deriving a smooth spacetime from fundamental causal order is a separate research problem.']
];
const key = 'holography-guided-v1';
const $ = id => document.getElementById(id);
const address = (i,j=0) => '#'+lessons[i].id+'/'+(j+1);
const num = n => String(n).padStart(2,'0');

export function route(hash) {
  if(hash==='#review') return {review:true};
  const [,slug,n] = /^#([a-z]+)(?:\/(\d+))?$/.exec(hash) || [];
  const i = Math.max(0,lessons.findIndex(l=>l.id===slug));
  const j = lessons[i].id===slug && lessons[i].steps[Number(n)-1] ? Number(n)-1 : 0;
  return {i,j};
}

function start(){
  const state=lessons.map(()=>({}));
  let position={}, storage=true, observer, version=0;
  try{
    const seen=JSON.parse(localStorage.getItem(key));
    for (const l of lessons) if (Number.isInteger(seen?.[l.id]) && l.steps[seen[l.id]]) position[l.id]=seen[l.id];
  }catch{storage=false}
  const menu=$('menu');
  function remember(){
    try{localStorage.setItem(key,JSON.stringify(position))}catch{storage=false}
  }
  function outline(){
    $('topics').innerHTML=lessons.map((l,i)=>{
      const step=position[l.id];
      const at=step===undefined?l.steps.length+' steps':'Step '+(step+1)+' of '+l.steps.length;
      return '<a href="'+address(i,step)+'"><b>'+num(i+1)+'</b><strong>'+l.title+'</strong><span>'+l.teaser+'</span><span>'+at+'</span></a>';
    }).join('');
    $('saved').textContent=storage?'Last step in each lesson saved on this device.':'Progress is kept in this tab.';
    $('clear').hidden=!Object.keys(position).length;
  }
  $('clear').onclick=()=>{position={};remember();outline();$('saved').textContent='Saved steps cleared.'};
  $('outline').onclick=()=>{outline();menu.showModal()};
  menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.close()});
  $('recall').innerHTML=questions.map(([q,a],i)=>'<details><summary>'+q+'</summary><p>'+a+'</p><a href="'+address(i)+'">Revisit '+topics[i].toLowerCase()+' →</a></details>').join('');
  function quiz(task){
    const area=$('challenge');
    area.style.removeProperty('--choice');
    area.hidden=!task;
    area.replaceChildren();
    if(!task)return;
    area.innerHTML='<p id="prompt"></p><div class="answers"></div><p id="feedback" role="status"></p>';
    $('prompt').textContent=task.prompt;
    const buttons=task.answers.map(([label,feedback],i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.innerHTML='<span aria-hidden="true">'+String.fromCharCode(65+i)+'</span>'+label;
      b.setAttribute('aria-pressed','false');
      b.onclick=()=>{
        const right=i===task.correct;
        area.style.setProperty('--choice',right?'var(--mint)':'var(--peach)');
        for(const other of buttons)other.setAttribute('aria-pressed',String(other===b));
        b.firstChild.textContent=right?'✓':'↻';
        buttons.forEach((o,k)=>{if(o!==b)o.firstChild.textContent=String.fromCharCode(65+k)});
        $('feedback').textContent=(right?'Correct. ':'Try again. ')+feedback;
      };
      area.querySelector('.answers').append(b);
      return b;
    });
  }
  function experiment(lesson,step,s){
    $('bench').innerHTML='<canvas role="img" aria-describedby="caption"></canvas><figcaption id="caption" aria-live="polite" aria-atomic="true"></figcaption><div id="controls"></div><p id="status"></p>';
    $('status').textContent=lesson.status;
    const canvas=$('bench').querySelector('canvas'), ctx=canvas.getContext('2d');
    const instance=version;
    let frame,draw;
    function redraw(){
      if(frame || instance!==version)return;
      frame=requestAnimationFrame(()=>{
        frame=null;
        if(instance!==version)return;
        const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio||1,3);
        if(!w||!h)return;
        if(canvas.width!==Math.round(w*r))canvas.width=Math.round(w*r);
        if(canvas.height!==Math.round(h*r))canvas.height=Math.round(h*r);
        ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
        ctx.clearRect(0,0,w,h);ctx.save();
        try{draw(ctx,w,h)}finally{ctx.restore()}
      });
    }
    draw=lesson.mount({canvas,step,state:s,controls:$('controls'),caption:$('caption'),redraw});
    observer=new ResizeObserver(redraw);
    observer.observe(canvas);
    document.fonts.ready.then(redraw);
    redraw();
  }
  const links=rows=>rows.map(([label,url])=>{
    const a=document.createElement('a');
    a.textContent=label+' ↗';
    a.href=url;
    return a;
  });
  function render(focus=true){
    version++;
    observer?.disconnect();
    if(menu.open)menu.close();
    const {review,i,j}=route(location.hash);
    $('pending').hidden=true;
    for(const el of ['stage','steps','notes'])$(el).hidden=!!review;
    $('finish').hidden=!review;
    if(review)document.title='Five questions · Quantum gravity';
    else{
      const lesson=lessons[i],step=lesson.steps[j],count=lesson.steps.length;
      position[lesson.id]=j;
      remember();
      document.title=step.title+' · Quantum gravity';
      $('question').textContent=step.title;
      $('part').textContent=num(i+1)+'  /  '+topics[i]+'  ·  Step '+(j+1)+' of '+count;
      $('body').innerHTML=step.body;
      $('sources').replaceChildren(...links(lesson.sources));
      $('links').replaceChildren(...links(lesson.links));
      for(const d of document.querySelectorAll('#notes details'))d.open=false;
      $('previous').href=j?address(i,j-1):i?address(i-1,lessons[i-1].steps.length-1):'./';
      $('previous').textContent=i||j?'← Back':'← Course';
      $('continue').href=j+1<count?address(i,j+1):i+1<lessons.length?address(i+1):'#review';
      $('continue').textContent=(j+1<count?'Continue':topics[i+1]||'Review')+' →';
      $('timeline').innerHTML=lesson.steps.map((st,k)=>'<a href="'+address(i,k)+'" aria-label="Step '+(k+1)+'" '+(k===j?'aria-current="step"':k<j?'class="done"':'')+'></a>').join('');
      [...$('timeline').children].forEach((a,n)=>a.title=lesson.steps[n].title);
      $('restart').onclick=()=>{
        state[i]={};
        if(location.hash===address(i))render();
        else location.hash=address(i);
      };
      quiz(step.challenge);
      experiment(lesson,j,state[i]);
    }
    if(focus){
      $(review?'endTitle':'question').focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  window.addEventListener('hashchange',()=>render());
  render(false);
}
if(typeof document!=='undefined')start();
