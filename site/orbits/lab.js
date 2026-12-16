import {turn,clamp,pair,single,binary,split,recover} from './physics.js';
import {bulk,sliceCenter,plot,heatmap,scale,massView} from './render.js';
import {authority,methodFor} from './authority.js';
import {recordMarkdown,downloadRecord} from '../record.js';

const el=id=>document.getElementById(id), group=key=>document.querySelectorAll('[data-'+key+']');
const put=(id,str)=>{if(el(id).textContent!==str)el(id).textContent=str};
const fmt=(x,n=5)=>x.toFixed(n).replace(/^-0\.0+$/,v=>v.slice(1)).replace('-','−');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const params=new URLSearchParams(location.search);
const num=(key,d,a,b)=>params.has(key)&&Number.isFinite(+params.get(key))?clamp(+params.get(key),a,b):d;
const modes=['pair','single','binary'];
const initial=modes.includes(params.get('mode'))?params.get('mode'):'pair';
const pinned={pair:num('ref',.05,.05,.35),single:num('ref',.05,.05,.70)};
const scene={
  fixed:params.get('scale')!=='fit',
  t:num('t',.23,0,turn),probe:num('phi',.5* Math.PI,0,turn),yaw:num('yaw',-.35,-turn,turn),
  tilt:num('tilt',.29,.12,.57),field:params.get('field')==='flux'?'flux':'energy',
  view:params.get('view')==='disk'?'disk':'tube'
};
let model,map,playing=!reduce.matches&&!params.has('t'),frame,visible=true,last=0,mode=initial;
const start=()=>({pair:{r:.5,d:.12},single:{a:0,b:.52,d:.2},binary:{sum:1/3,fraction:.25,D:Math.asinh(Math.sqrt(.5/(2*Math.sin(Math.PI/12)*Math.sin(Math.PI/4))))}});
const choices=start();
const limits={
  pair:{r:['Disk radius r',.15,.75],d:['Mass per particle δ',.05,.35]},
  single:{b:['Right boost b',0,.7],a:['Left boost a',0,.7],d:['Mass δ',.05,.7]},
  binary:{fraction:['Share of A',.18,.82],sum:['Total δ',.10,.70],D:['Distance D',.00001,4]}
};
put('authorityTag',authority.tag);put('authorityTitle',authority.title);
for(const key of ['Exact','Numerical','Teaching','Limits'])put('authority'+key,authority[key.toLowerCase()]);
for(const source of authority.sources){
  const link=document.createElement('a');link.href=source.url;link.textContent=source.label;
  link.target='_blank';link.rel='noopener';el('authoritySources').append(link);
}
for(const [key,[,a,b]] of Object.entries(limits[mode]))choices[mode][key]=num(key,choices[mode][key],a,b);
const adjust=d=>d.D=clamp(d.D,.00001,split(d.sum,d.fraction).Dmax*(1-1e-7));
adjust(choices.binary);
const colorRange=input=>input.style.setProperty('--at',100*(input.value-input.min)/(input.max-input.min)+'%');
function switchUI(){
  for(const key of ['mode','field','view'])for(const btn of group(key)){
    btn.setAttribute('aria-pressed',String(btn.dataset[key]===(key==='mode'?mode:scene[key])));
  }
  const inv=mode==='binary';
  put('question',mode==='single'?'Can one mass produce two peaks in the energy along the rim?':
    inv?'Can different pairs of masses give the same two loop measurements?':
    'How much can you learn about two orbiting masses from the energy along the rim?');
  for(const id of ['field','plot','grad','readout'])el(id).hidden=inv;
  el('equal').hidden=!inv;el('massbar').hidden=inv;
  put('observable',inv?'Two loop measurements':scene.field==='energy'?'Boundary energy':'Energy flux');
  put('key',mode==='single'?'One mass':'Two masses');
  put('wall',inv?'Equal-mass orbit':scene.field==='energy'?'Energy on the rim':'Signed flux on the rim');
  put('method',methodFor(mode));
  put('hint',scene.view==='disk'?'Drag to turn':'Drag to rotate');
}
function playback(on){
  playing=on;last=0;
  peakControls();
  el('toggle').setAttribute('aria-label',playing?'Pause':'Play');
  el('toggle').querySelector('use').setAttribute('href',playing?'#pause':'#play');
  cancelAnimationFrame(frame);
  if(on&&visible&&!document.hidden)frame=requestAnimationFrame(animate);
}
// Use π for the merged peak so the plot's cut at 0 ≡ 2π cannot split it.
const radial=()=>mode==='single' && model?.a>0 && model.a===model.b;
const comparingPeaks=()=>radial() && scene.field==='energy' &&
  Math.abs(Math.cos(scene.t))<1e-10 && !playing;
function peakControls(){
  const hidden=!radial() || scene.field!=='energy';
  if(el('peakTime').hidden!==hidden)el('peakTime').hidden=hidden;
  if(mode!=='single')return;
  const merge=comparingPeaks();
  put('peakTime',merge?'See one peak':'See two peaks');
  put('next',merge?'Bring the peaks together →':'Show the two peaks →');
}
function switchPeaks(){
  const merge=comparingPeaks();
  playback(false);
  scene.t=merge?Math.PI:Math.PI/2;
  scene.probe=scene.t;
  scene.field='energy';
  if(!radial())choices.single={a:.45,b:.45,d:model.d};
}
el('peakTime').onclick=()=>{switchPeaks();draw()};
function draw(){
  if(!model)return;
  bulk(el('bulk'),model,scene);
  if(mode!=='binary'){
    plot(el('plot'),model,scene,map);
    put('value',fmt(model[scene.field](scene.probe,scene.t)));
    put('probe','φ = '+fmt(scene.probe/Math.PI,3)+'π');
  }
  put('phase','τ = '+fmt(scene.t/Math.PI,2)+'π');
  peakControls();
  el('scrub').value=scene.t*2000/turn;
  el('scrub').setAttribute('aria-valuetext',fmt(scene.t/Math.PI,3)+' π');
  colorRange(el('scrub'));
}
function animate(now){
  if(!playing||!visible||document.hidden)return;
  frame=requestAnimationFrame(animate);
  if(!last)last=now;
  if(now-last<1000/30-1)return;
  scene.t=(scene.t+Math.min(150,now-last)*turn/18000*(+el('speed').value))%turn;
  last=now;draw();
}
function inspect(){
  const m=model;
  let rows,title,info,action,tip,head;
  if(mode==='pair'){
    const ok=m.q>-1+1e-7;
    head='The inverse problem';title='How far apart are the masses?';
    tip='Drag the mass slider. The orbit keeps its coordinate radius, while the missing angle and boundary energy change. Pin a mass to compare it with another at the same radius.';
    info='With the two masses known, carry a mathematical frame around the boundary once. Its change reveals a distance D between the masses, measured in AdS radii. The second calculation takes the path through the interior. Both use the same numerical solution.';
    info+=ok?' Now see what happens when you only know the sum of the masses.':' Here one loop is outside the elliptic sector. Reduce the mass or radius to try the inverse experiment.';
    rows=[['D from boundary',fmt(m.D,9)],['D through bulk',fmt(m.Db,9)],['Absolute difference',m.gap.toExponential(2)],
      ['Active half-trace q₊',fmt(m.q,7)],['Accessory parameter K',fmt(m.K,9)],['Mesh change · '+m.steps+' steps',m.error.toExponential(2)]];
    action=ok?'Keep both traces →':'Load an elliptic pair →';
    el('next').onclick=()=>{
      if(ok){choices.binary={sum:2*m.d,fraction:.5,D:m.D};change('binary',true)}
      else{choices.pair=start().pair;change('pair',true)}
    };
  }else if(mode==='single'){
    const ratio=(m.active(0)/m.active(Math.PI))**.25;
    head='A solvable inverse';title='Can one mass make two peaks?';
    tip='Choose Radial and watch the energy. Two contributions travel around the rim in opposite directions. At τ = π/2 the mass crosses the center and the peaks sit at π/2 and 3π/2. At τ = π they meet at angle π. Check that the total energy stays the same.';
    info='The right-moving part of the energy is half the sum of energy and flux. Measure its maximum and minimum around the circle. Their ratio gives the right boost b, even when the left-moving part overlaps it. Two peaks alone do not count the sources.';
    rows=[['Right component · max',fmt(m.active(0),7)],['Right component · min',fmt(m.active(Math.PI),7)],['Fourth root of ratio',fmt(ratio)],['Recovered b',fmt((ratio-1)/(ratio+1))]];
    action='Show the two peaks →';
    el('next').onclick=()=>{switchPeaks();change('single',true)};
  }else{
    head='A limit on reconstruction';title='Same measurements, different orbits';
    tip='The dotted ring marks the equal-mass orbit with the same traces. These closed formulas describe loop data in a local AdS chart centered on the midpoint. A full boundary profile needs a choice of boundary coordinates.';
    info='A holonomy records how a frame changes when carried around both masses. Its two half-traces fix the sum of the rest masses on this branch. Change their split, then solve for a new separation. Both numbers stay the same. More detailed measurements could still distinguish the systems.';
    rows=[['Deficit fraction δ₁',fmt(m.d1)],['Deficit fraction δ₂',fmt(m.d2)],['Active weight h₊*/c',fmt(m.activeWeight,7)],['Quiet weight h₋*/c',fmt(m.quietWeight,7)]];
    action='Try the equal split →';
    el('next').onclick=()=>{choices.binary={sum:m.sum,fraction:.5,D:m.equivalent};change('binary',true)};
    put('qp',fmt(m.q,8));put('qm',fmt(m.quiet,8));put('original','D = '+fmt(m.equivalent));
    put('ratio','A '+Math.round(m.fraction*100)+'%  ·  B '+Math.round(100-m.fraction*100)+'%');
    put('varied','D = '+fmt(m.D));
    document.querySelectorAll('.compare i').forEach((e,i)=>e.style.width=100*(i?m.D:m.equivalent)/m.Dmax+'%');
    put('shares','Distance change  +'+fmt((m.D/m.equivalent-1)*100,2).replace(/^−/,'')+'%');
  }
  put('how',tip);put('category',head);put('resultTitle',title);put('finding',info);put('next',action);
  rows.push([mode==='binary'?'Constant frame · ΔEL/c':'Total energy · ΔEL/c',fmt(m.E,7)],[mode==='binary'?'Constant frame · J/c':'Angular momentum · J/c',fmt(m.J,7)]);
  el('numbers').replaceChildren(...rows.map(([name,value])=>{
    const row=document.createElement('div'),b=document.createElement('b');
    b.textContent=value;row.className='row';row.append(name,b);return row
  }));
}
function updateMap(){
  switchUI();
  if(!model)return;
  if(mode!=='binary'){
    const f=scene.field,flux=f==='flux';
    const {reference,limit}=massView(model,f,pinned[mode],scene.fixed);
    scene.ref=scene.fixed?reference:null;
    scene.limit=limit;
    const lim=limit;
    put('scaling',scene.fixed?'Fixed scale':'Fit curve');
    el('scaling').setAttribute('aria-pressed',String(scene.fixed));
    el('scaling').title=scene.fixed?'Mass scale locked. Click to fit just the current curve.':'Click to compare masses on a fixed scale.';
    el('cone').style.setProperty('--angle',model.d+'turn');
    put('missing',fmt(model.d*360,1)+'°');
    put('energySum',fmt(model.E,5));
    put('change',fmt(model.E/reference.E,2)+'×');
    put('refkey','Reference δ = '+fmt(reference.d,2));
    el('refkey').classList.toggle('noline',!scene.fixed);
    put('pin',Math.abs(model.d-reference.d)<1e-10?'Pinned ✓':'Pin current mass');
    el('pin').disabled=Math.abs(model.d-reference.d)<1e-10;
    map=heatmap(model,f,lim);
    put('low',flux?fmt(-lim,3):'0');put('high',fmt(lim,3));
    put('unit',flux?'flux · 2π/c':'2π/c');
    el('grad').querySelector('i').style.background=flux?'linear-gradient(to right,#f89e73,#0e2835,#82fde0)':'';
  }
  draw();
}
function calculate(){
  const d=choices[mode];
  try{
    model=mode==='pair'?pair(d.r,d.d):mode==='single'?single(d.a,d.b,d.d):binary(d.sum,d.fraction,d.D);
    el('failure').hidden=true;
  }catch(e){
    model=null;playback(false);
    for(const id of ['plot','bulk']){const c=el(id);c.width=c.width}
    put('failure','Calculation stopped. '+e.message+'. Try resetting the experiment.');el('failure').hidden=false;
  }
  for(const element of document.querySelectorAll('.results,.stage,.post,.timeline'))element.style.visibility=model?'':'hidden';
  if(!model)return;
  for(const [key] of Object.entries(limits[mode])){
    const input=el('set-'+key);
    if(key==='D')input.max=model.Dmax*(1-1e-7);
    input.value=d[key];colorRange(input);
    put('show-'+key,key==='fraction'?Math.round(100*d[key])+'%':fmt(d[key],key==='D'?4:key==='sum'?3:2));
  }
  if(mode==='single')el('preset').value=d.a===d.b?(d.a?'Radial':'At rest'):!d.a?'Circular':'Elliptical';
  inspect();updateMap();
}
function change(which,scroll=false){
  mode=which;
  const controls=el('tune'),d=choices[mode];
  controls.replaceChildren();
  if(mode==='single'){
    const select=document.createElement('select');select.id='preset';select.setAttribute('aria-label','Single mass orbit');
    const sets={'At rest':[0,0],Circular:[0,.52],Elliptical:[.22,.54],Radial:[.45,.45]};
    for(const name in sets)select.add(new Option(name,name));
    select.onchange=()=>{[d.a,d.b]=sets[select.value];calculate()};
    controls.append(select);
  }
  for(const [key,[name,min,max]] of Object.entries(limits[mode])){
    const label=document.createElement('label'),value=document.createElement('output'),input=document.createElement('input');
    input.type='range';input.id='set-'+key;input.min=min;input.max=max;
    input.step=['sum','D'].includes(key)?'any':.01;
    input.setAttribute('aria-label',name);
    value.id='show-'+key;value.setAttribute('for',input.id);
    label.append(value,name,input);controls.append(label);
    input.oninput=()=>{
      const val=+input.value;
      if(key==='fraction')d.D=recover(d.sum,val,model.q);
      d[key]=val;if(mode==='binary')adjust(d);calculate();
    };
  }
  calculate();
  if(scroll&&!document.body.classList.contains('wide'))el('lab').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
}
for(const btn of group('mode'))btn.onclick=()=>change(btn.dataset.mode);
for(const btn of group('field'))btn.onclick=()=>{scene.field=btn.dataset.field;updateMap()};
for(const btn of group('view'))btn.onclick=()=>{scene.view=btn.dataset.view;switchUI();draw()};
el('toggle').onclick=()=>playback(!playing);
el('pin').onclick=()=>{pinned[mode]=model.d;scene.fixed=true;updateMap()};
el('scaling').onclick=()=>{scene.fixed=!scene.fixed;updateMap()};
el('scrub').oninput=()=>{playback(false);scene.t=turn*el('scrub').value/2000;draw()};
el('resetAll').onclick=()=>{
  Object.assign(scene,{t:.23,probe:Math.PI/2,yaw:-.35,tilt:.29,view:'tube',field:'energy'});
  scene.fixed=true;if(mode!=='binary')pinned[mode]=.05;el('speed').value='1';choices[mode]=start()[mode];change(mode);
};
el('expandView').onclick=()=>{
  const wide=document.body.classList.toggle('wide');
  el('expandView').title=wide?'Exit expanded view (Esc)':'Expand experiment';
  el('expandView').setAttribute('aria-label',el('expandView').title);
  for(const node of document.querySelectorAll('header, main > :not(#lab)'))node.inert=wide;
};
addEventListener('keydown',e=>{
  if(el('cinema').open)return;
  if(e.key==='Escape'&&document.body.classList.contains('wide'))el('expandView').click();
  if(e.code==='Space'&&!e.repeat&&!/INPUT|BUTTON|SELECT|SUMMARY|A/.test(e.target.tagName)&&visible){e.preventDefault();playback(!playing)}
});
const sensor=e=>{
  const rect=el('plot').getBoundingClientRect();
  scene.probe=turn*clamp((e.clientX-rect.x-38)/(rect.width-48),0,1);draw();
};
el('plot').onpointermove=el('plot').onpointerdown=sensor;
let drag=null;
// The orbit renderer uses azimuth − yaw, opposite to the other cameras.
// On a flat slice, carry the grabbed radius around the centre like a wheel.
function sliceAngle(e){
  const r=el('bulk').getBoundingClientRect();
  const [cx,cy]=sliceCenter(r.width,r.height);
  const dx=e.clientX-r.left-cx,dy=e.clientY-r.top-cy;
  return Math.hypot(dx,dy)<14 ? null : Math.atan2(dy,dx);
}
el('bulk').onpointerdown=e=>{
  if(drag||e.button!==0||!e.isPrimary)return;
  el('bulk').setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:scene.yaw,tilt:scene.tilt,angle:sliceAngle(e)};
};
el('bulk').onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
el('bulk').onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  if(scene.view==='disk'){
    const angle=sliceAngle(e);
    if(angle!==null&&drag.angle!==null)scene.yaw=(scene.yaw+angle-drag.angle)%turn;
    drag.angle=angle;
  }else{
    scene.yaw=(drag.yaw-(e.clientX-drag.x)/115)%turn;
    scene.tilt=clamp(drag.tilt+(e.clientY-drag.y)/240,.12,.57);
  }
  draw();
};
for(const id of ['bulk','plot'])el(id).onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  const dir=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
  if(id==='plot')scene.probe=clamp(scene.probe+dir*turn/120,0,turn);
  else if(/Left|Right/.test(e.key))scene.yaw=(scene.yaw-dir*.12)%turn;
  else if(scene.view!=='disk')scene.tilt=clamp(scene.tilt+dir*.04,.12,.57);
  draw();
};

function viewURL(){
  const u=new URL(location.href);
  u.search='';u.hash='lab';
  for(const [k,v] of Object.entries({mode,...choices[mode],t:scene.t,phi:scene.probe,yaw:scene.yaw,tilt:scene.tilt,field:scene.field,view:scene.view}))u.searchParams.set(k,v);
  if(mode!=='binary'){u.searchParams.set('ref',pinned[mode]);u.searchParams.set('scale',scene.fixed?'fixed':'fit')}
  return u.href;
}
let timer;
function status(s){
  put('notice',s);clearTimeout(timer);timer=setTimeout(()=>put('notice',''),4800);
}
el('share').onclick=async()=>{
  playback(false);const url=viewURL();
  try{await navigator.clipboard.writeText(url);status('Paused view copied. The link includes the parameters, angle and time.')}
  catch{window.prompt('Copy this view',url)}
};
el('record').onclick=()=>{
  playback(false);
  const system=document.querySelector('[data-mode][aria-pressed=true]').textContent;
  const method=methodFor(mode);
  const finding=el('finding').textContent;
  const markdown=recordMarkdown({
    title:'The orbit lab · '+system,
    question:el('resultTitle').textContent,
    url:viewURL(),
    claim:{tag:method,text:finding},
    status:{
      result:finding,
      method:method+'. '+(mode==='pair'?authority.numerical:authority.exact),
      assumptions:'Classical 2+1-dimensional Einstein gravity with Λ = −1/L², point particles represented by conical defects, and the boundary coordinates used by the displayed stress tensor.',
      limits:authority.limits
    },
    sources:authority.sources
  });
  downloadRecord('orbit-'+mode+'-lab-record.md',markdown);
  status('Lab record saved with this paused view, method and claim boundary.');
};
function save(blob,ext){
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download='AdS3-'+mode+'.'+ext;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),15000);
}
el('data').onclick=()=>{
  playback(false);
  const m=model,t=scene.t,lines=[];
  if(mode==='binary'){
    lines.push('sum_delta,fraction_A,D_adS,q_plus,q_minus,h_plus_over_c,h_minus_over_c,D_equal');
    for(let j=18;j<=82;j++){
      const x=binary(m.sum,j/100,recover(m.sum,j/100,m.q));
      lines.push([x.sum,x.fraction,x.D,x.q,x.quiet,x.activeWeight,x.quietWeight,x.equivalent].join(','));
    }
  }else{
    const keys=Object.keys(choices[mode]);
    const extra=mode==='pair'?['K','q_plus','D_boundary','D_bulk']:[];
    const values=mode==='pair'?[m.K,m.q,m.D,m.Db]:[];
    lines.push(['system',...keys,'tau','phi','energy_2pi_over_c','flux_2pi_over_c','delta_EL_over_c','J_over_c',...extra].join(','));
    for(let i=0;i<720;i++){
      const p=turn*i/720;
      lines.push([mode,...keys.map(k=>m[k]),t,p,m.energy(p,t),m.flux(p,t),m.E,m.J,...values].join(','));
    }
  }
  save(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/csv'}),'csv');
};
el('picture').onclick=()=>{
  playback(false);
  const canvas=document.createElement('canvas');canvas.width=2000;canvas.height=1125;
  const c=canvas.getContext('2d');c.scale(1.6,1.6);
  c.fillStyle='#04141c';c.fillRect(0,0,1250,710);
  c.fillStyle='#f4fbf9';c.font='bold 32px Inter';c.fillText('The orbit lab   /   '+document.querySelector('[data-mode][aria-pressed=true]').textContent,45,60);
  const text=(s,x,y,col='#b0c8cc')=>{c.fillStyle=col;c.font='15px Mono';c.fillText(s,x,y)};
  if(mode!=='binary'&&scene.fixed)text('Dashed reference   δ = '+fmt(scene.ref.d,2),686,539,'#cbb8ff');
  text(el('method').textContent+'   ·   AdS₃ / CFT₂',865,55,'#7ef0cf');
  const place=(id,x,y,w,h)=>{
    const a=el(id),g=Math.min(w/a.width,h/a.height);
    c.drawImage(a,x+(w-g*a.width)/2,y+(h-g*a.height)/2,g*a.width,g*a.height);
  };
  place('bulk',15,76,650,515);
  text(el('observable').textContent+'    '+(mode==='binary'?'':el('unit').textContent),686,115,'#83fbe0');
  if(mode==='binary'){
    ['Active q₊   '+el('qp').textContent,'Quiet  q₋   '+el('qm').textContent,
      'Equal masses   '+el('original').textContent,el('ratio').textContent+'   '+el('varied').textContent,
      'Constant frame ΔEL/c = '+fmt(model.E,7),'Constant frame J/c = '+fmt(model.J,7)].forEach((v,i)=>text(v,686,190+55*i));
  }else{
    place('plot',680,135,510,405);
    text('φ = '+fmt(scene.probe/Math.PI,3)+'π     '+scene.field+' = '+el('value').textContent,686,570);
  }
  text('τ = '+fmt(scene.t/Math.PI,4)+'π     '+Object.entries(choices[mode]).map(([k,v])=>(k==='d'?'δ':k)+' = '+fmt(v,4)).join('    '),46,616,'#ffd18a');
  text('neovand.github.io/holography/orbits/    ·    Classical gravity in 2 + 1 dimensions',46,661);
  canvas.toBlob(blob=>save(blob,'png'));
};
const dialog=el('cinema'),video=dialog.querySelector('video');
let resume=false;
el('tour').onclick=()=>{
  resume=playing;playback(false);dialog.showModal();video.play().catch(()=>{});
};
el('close').onclick=()=>dialog.close();
dialog.onclose=()=>{video.pause();playback(resume)};
document.addEventListener('visibilitychange',()=>playback(playing));
reduce.addEventListener('change',()=>{if(reduce.matches)playback(false)});
new IntersectionObserver(([item])=>{visible=item.isIntersecting;playback(playing)}).observe(el('lab'));
new ResizeObserver(draw).observe(el('lab'));
addEventListener('resize',()=>{
  if(window.innerWidth<=800&&document.body.classList.contains('wide'))el('expandView').click();
  draw();
});
change(initial);
document.fonts.ready.then(draw);
playback(playing);


// A fixed-time challenge. Keep these controls separate from the free sandbox.
import {compare} from './render.js';
const one=single(.5,.5,.12),two=pair(.5,.12);
let measure='centered';
function showComparison(){
  const text={
    centered:'The curves overlap to the eye. Their maximum difference is about 0.000063. Try Flux and watch the point at 3π/2.',
    energy:'The two peaks have very similar shapes. The full energy reveals an offset. Its angular average is 0.03133 for one mass and 0.04884 for the pair.',
    flux:'At 3π/2 the readings have opposite signs. One mass gives −0.08356. The pair gives +0.06789. The direction of energy flow separates them.'
  };
  put('observed',text[measure]);
  for(const btn of group('compare'))btn.setAttribute('aria-pressed',String(btn.dataset.compare===measure));
  compare(el('comparison'),one,two,measure);
}
for(const btn of group('compare'))btn.onclick=()=>{measure=btn.dataset.compare;showComparison()};
new ResizeObserver(showComparison).observe(el('comparison'));
el('note3').addEventListener('toggle',showComparison);
el('challenge').onclick=()=>{el('note3').open=true;el('match').scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})};

import {detectorTest} from './detectors.js';
const sliders=Array.from(el('detectors').querySelectorAll('input'));
let first=true, revealed=false;
function measureBoth(){
  const [r,d,clock,eta,offsetA,offsetB]=sliders.map(e=>+e.value);
  const tau=clock===50?'π/2':clock===100?'π':fmt(clock/100,2)+'π';
  put('setupLine','τ = '+tau+'   ·   r = '+fmt(r,2)+'   ·   δ = '+fmt(d,2));
  const options={t:Math.PI*clock/100,phi:Math.PI/2,field:'flux',view:'disk',d};
  el('openOne').href='?'+new URLSearchParams({mode:'single',a:r,b:r,...options})+'#lab';
  el('openPair').href='?'+new URLSearchParams({mode:'pair',r,...options})+'#lab';
  const experiment=detectorTest(r,d,Math.PI*clock/100,eta,first?offsetA:offsetB,first?offsetB:offsetA);
  const {one,two,gap,unique,B}=experiment;
  const readings=first?[one,two]:[two,one];
  for(const [i,id] of ['A','B'].entries()){
    put(id+'1',fmt(readings[i].left,6));
    put(id+'2',fmt(readings[i].right,6));
    put(id+'C',fmt(readings[i].c,6));
  }
  el('workings').hidden=!revealed;el('guess').hidden=revealed;
  el('detectors').classList.toggle('reveal',revealed);
  if(!revealed)return;
  for(const [i,e] of sliders.entries()){
    colorRange(e);
    e.previousElementSibling.textContent=i===2?tau:fmt(+e.value,i>2?3:2);
    e.setAttribute('aria-valuetext',e.previousElementSibling.textContent);
  }
  const domain=B+2*eta;
  for(const [reading,id,line] of [[one,'oc','orange'],[two,'pc','prange']]){
    put(id,'['+fmt(reading.c-eta,5)+', '+fmt(reading.c+eta,5)+']');
    const bar=el(line).firstElementChild;
    bar.style.left=100*reading.c/domain+'%';
    bar.style.width=200*eta/domain+'%';
  }
  put('reliable',(unique?'Separated. ':'Overlap or contact. ')+'The gap is '+fmt(gap,5)+' and 2η is '+fmt(2*eta,5)+'. '+
    (clock===100?'At τ = π both contrasts vanish even for perfect sensors.':unique?'These two models can always be distinguished under this error bound.':'A reading in both intervals would fit either model.'));
}
for(const btn of group('guess'))btn.onclick=()=>{
  const guess=btn.dataset.guess, which=first?'A':'B';
  const lead=guess==='?'?'':guess===which?'Correct. ':'Look at the difference within each run. ';
  put('feedback',lead+'Run '+which+' has one mass. Run '+(first?'B':'A')+' has the pair.');
  revealed=true;measureBoth();el('feedback').tabIndex=-1;el('feedback').focus({preventScroll:true});
};
sliders.forEach(e=>e.oninput=measureBoth);
function resetTrial(random){
  first=!random||Math.random()<.5;
  sliders.forEach(e=>e.value=e.defaultValue);
  if(random){
    el('ar').value=(20+Math.floor(Math.random()*45))/100;
    for(const e of sliders.slice(-2))e.value=(Math.floor(Math.random()*61)-30)*.005;
  }
  revealed=false;measureBoth();el('detectors').scrollIntoView();
  group('guess')[0].focus({preventScroll:true});
}
el('transfer').onclick=()=>{
  el('ar').value=.25;el('ad').value=.12;el('atau').value=50;el('aerr').value=.005;
  measureBoth();el('ar').focus({preventScroll:true});
};
el('blind').onclick=()=>resetTrial(true);
el('resetTrial').onclick=()=>resetTrial(false);
measureBoth();
function openActivity(){
  if(!['#note3','#match','#detectors'].includes(location.hash))return;
  el('note3').open=true;
  const target=el(location.hash.slice(1));
  document.fonts.ready.then(()=>requestAnimationFrame(()=>target.scrollIntoView()));
}
openActivity();
addEventListener('hashchange',openActivity);

