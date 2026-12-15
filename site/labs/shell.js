import {filmChecks,guidedFilm} from '../film-checks.js';
import {viewport} from "../space.js";
import {reference,compare} from '../book/transfer.js';
import {recordMarkdown,downloadRecord} from "../record.js";
const $=id=>document.getElementById(id);
const labs=[
  ['orbit','The orbit lab',3],
  ['collapse','Gravitational collapse',9],
  ['entanglement','Entanglement geometry',11],
  ['reconstruction','Bulk reconstruction',12],
  ['code','Quantum error correction',12],
  ['information','Black hole information',14]
];
const params=new URLSearchParams(location.search);
const originLesson=reference(params);
const current=Math.max(1,labs.findIndex(([id])=>id===params.get('lab')));
const [slug,name,chapter]=labs[current];
const href=i=>i?'?lab='+labs[i][0]:'../orbits/';
const statusFields=['tag','title','result','method','assumptions','limits','source','sourceLabel'];
const checkpointFields=['prompt','options','answer','explanation'];
$('selector').textContent='Experiment 0'+(current+1)+' / 06  ⌄';
$('jump').innerHTML=labs.map(([k,title],i)=>'<a href="'+href(i)+'" '+(i===current?'aria-current="page"':'')+'>0'+(i+1)+' &nbsp; '+title+'</a>').join('');
function menu(open){$('jump').hidden=!open;$('selector').setAttribute('aria-expanded',String(open))}
$('selector').onclick=()=>menu($('jump').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#selector,#jump'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('jump').hidden){menu(false);$('selector').focus()}});
const next=(current+1)%labs.length;
$('further').innerHTML='<a href="../watch.html?part=2&chapter='+chapter+'"><span>Part II  /  Chapter '+chapter+'</span>Explore the theory ↗</a><a href="'+href(next)+'"><span>Next experiment</span>'+labs[next][1]+' →</a>';
const canvas=$('board'),ctx=canvas.getContext('2d'),readout=$('readout'),controls=$('controls');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!reduced.matches&&!params.has('clock'),running=true,handle=0,before=0,lab,labMeta,currentClaim;
let space;
const dynamic=slug==='collapse'||slug==='reconstruction';
let time=Math.min(1e6,Math.max(0,Number(params.get('clock'))||0));
function fail(e){console.error(e);$('problem').hidden=false;$('studio').hidden=true;running=false}
function paint(){
  if(!lab)return;
  if(space?.active){try{space.render()}catch(e){fail(e)}return}
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(2.5,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  ctx.save();
  try{
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    lab.draw(ctx,w,h,time);
  }catch(e){fail(e)}finally{ctx.restore()}
}
function tick(now){
  handle=0;
  if(!running||document.hidden||!lab)return;
  if((space?.active&&!dynamic)||!playing||!before||now-before>=32){
    if(before&&playing&&(!space?.active||dynamic))time+=Math.min(.15,(now-before)/1000);
    before=now;paint();
  }
  if(playing&&running&&(!space?.active||dynamic))handle=requestAnimationFrame(tick);
}
function invalidate(){
  for(const e of controls.querySelectorAll('input[type=range]'))e.style.setProperty('--fill',100*(e.value-e.min)/((e.max||100)-e.min)+'%');
  if(!handle&&running&&!document.hidden)handle=requestAnimationFrame(tick);
}
function run(on){
  playing=on;before=0;
  $('play').setAttribute('aria-label',on?'Pause':'Play');
  $('play').querySelector('svg').innerHTML=on?'<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="4"/>':'<path d="M6 4 20 12 6 20Z"/>';
  invalidate();
}
function compareWithBook(){
  if (!originLesson || originLesson.modelChange || !labMeta) return;
  const {same,text}=compare(originLesson,params,labMeta);
  if ($('bookResult').textContent!==text) $('bookResult').textContent=text;
  $('bookRestore').disabled=same;
  $('bookRestore').textContent=same?'Using book setting':'Restore book setting';
}
function update(values){
  if(space&&values?.view)space.show(values.view==='cylinder',false);
  for(const [key,value] of Object.entries(values||{})){
    if(value==null)params.delete(key);else params.set(key,String(value));
  }
  compareWithBook();
  invalidate();
}
$('play').onclick=()=>run(!playing);
$('reset').onclick=()=>{time=before=0;lab.reset();space.reset.click();invalidate()};
controls.addEventListener('input',invalidate);
controls.addEventListener('change',invalidate);
function viewURL(){
  run(false);
  const s=new URLSearchParams(params);s.set('lab',slug);s.set('clock',time.toFixed(4));
  if(space.active){
    s.set('yaw',space.cam.yaw.toFixed(5));s.set('pitch',space.cam.pitch.toFixed(5));
  }else{s.delete('yaw');s.delete('pitch')}
  const url=new URL(location.href);url.search=s;url.hash='workbench';
  return url.href;
}
$('share').onclick=async()=>{
  const url=viewURL();
  try{await navigator.clipboard.writeText(url);$('share').textContent='Copied';setTimeout(()=>$('share').textContent='Copy view',2000)}
  catch{window.prompt('Copy this link',url)}
};
$('record').onclick=()=>{
  if(!labMeta||!currentClaim)return;
  const trial=lab.recordTrial?.();
  const sources=[{label:labMeta.status.sourceLabel,url:labMeta.status.source}];
  const claim={...currentClaim};
  if(trial){
    claim.text+=' '+trial.text;
    sources.push(trial.source);
  }
  const markdown=recordMarkdown({title:name,question:$('question').textContent,url:viewURL(),claim,
    status:labMeta.status,sources});
  downloadRecord(slug+'-lab-record.md',markdown);
  $('record').textContent='Saved ✓';setTimeout(()=>$('record').textContent='Record ↓',2000);
};
$('export').onclick=()=>{
  run(false);paint();
  const canvas=space.active?space.canvas:$('board');
  const c=document.createElement('canvas'),w=c.width=canvas.width,scale=w/canvas.clientWidth;
  c.height=canvas.height+Math.ceil(scale*102);
  const a=c.getContext('2d');a.fillStyle='#09131f';a.fillRect(0,0,w,c.height);
  a.drawImage(canvas,0,Math.round(56*scale));
  a.scale(scale,scale);a.fillStyle='white';a.font='700 20px Inter';a.fillText(name,12,31,canvas.clientWidth-24);
  a.font='12px Mono';a.fillStyle='#79edd5';a.fillText('neovand.github.io/holography/labs/?lab='+slug,12,canvas.clientHeight+81,canvas.clientWidth-24);
  c.toBlob(blob=>{const a=document.createElement('a');a.download=slug+'.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),12000)});
};
new ResizeObserver(invalidate).observe(canvas);
new IntersectionObserver(([e])=>{running=e.isIntersecting;before=0;invalidate()}).observe($('studio'));
document.addEventListener('visibilitychange',()=>{before=0;invalidate()});
reduced.addEventListener('change',()=>{if(reduced.matches)run(false)});
try{
  const mod=await import('./'+slug+'.js');
  if(!mod.status || statusFields.some(key=>typeof mod.status[key]!=='string'||!mod.status[key].trim())) {
    throw new TypeError('Missing result-status description for '+slug);
  }
  if(!mod.checkpoint || checkpointFields.some(key=>!(key in mod.checkpoint)) ||
    typeof mod.checkpoint.prompt!=='string' || !Array.isArray(mod.checkpoint.options) ||
    mod.checkpoint.options.length<2 || !Number.isInteger(mod.checkpoint.answer) ||
    mod.checkpoint.answer<0 || mod.checkpoint.answer>=mod.checkpoint.options.length ||
    typeof mod.checkpoint.explanation!=='string') {
    throw new TypeError('Missing learning checkpoint for '+slug);
  }
  document.title=mod.title+' · Holography';
  labMeta=mod;
  $('title').textContent=mod.title;$('question').textContent=mod.question;
  $('method').textContent=mod.scope;$('lesson').innerHTML=mod.lesson;
  for(const key of ['Tag','Title','Result','Method','Assumptions','Limits']) {
    $('status'+key).textContent=mod.status[key.toLowerCase()];
  }
  $('statusSource').textContent=mod.status.sourceLabel;
  $('statusSource').href=mod.status.source;
  const claimTones=new Set(['exact','numerical','semiclassical','toy','caution','neutral']);
  let claimKey='';
  const claim=value=>{
    if(!value || typeof value.tag!=='string' || typeof value.text!=='string' ||
      !value.tag.trim() || !value.text.trim() || !claimTones.has(value.tone)) {
      throw new TypeError('Invalid live claim for '+slug);
    }
    const key=value.tone+'\n'+value.tag+'\n'+value.text;
    if(key===claimKey)return;
    claimKey=key;
    currentClaim={tag:value.tag,text:value.text};
    $('liveClaim').dataset.tone=value.tone;
    $('liveClaimTag').textContent=value.tag;
    $('liveClaimText').textContent=value.text;
  };
  const label=mod.status.tag.toLowerCase();
  claim({tag:mod.status.tag,text:mod.status.result,tone:
    label.includes('toy')?'toy':label.includes('semiclassical')?'semiclassical':
    label.includes('numerical')?'numerical':label.includes('exact')?'exact':'neutral'});
  $('checkTitle').textContent=mod.checkpoint.prompt;
  for(const [i,option] of mod.checkpoint.options.entries()){
    const button=document.createElement('button');button.type='button';button.textContent=option;
    button.dataset.index=String(i);button.setAttribute('aria-pressed','false');
    button.onclick=()=>{
      const correct=i===mod.checkpoint.answer;
      for(const choice of $('checkOptions').children){
        const chosen=Number(choice.dataset.index)===i;
        choice.setAttribute('aria-pressed',String(chosen));
        choice.dataset.result=Number(choice.dataset.index)===mod.checkpoint.answer?'correct':chosen?'incorrect':'';
      }
      $('checkFeedback').textContent=(correct?'Correct. ':'Not quite. ')+mod.checkpoint.explanation;
      $('checkFeedback').hidden=false;
    };
    $('checkOptions').append(button);
  }
  const review=document.createElement('nav');
  review.id='filmReview';
  review.setAttribute('aria-label','Worked film lessons');
  for(const item of filmChecks.filter(e=>e.lab===slug)){
    const a=document.createElement('a');
    a.href='../'+guidedFilm(item);
    a.textContent='Study in steps · '+item.title+' →';
    review.append(a);
  }
  $('checkpoint').append(review);
  $('checkpoint').hidden=false;
  canvas.setAttribute('aria-label',mod.title+'. '+mod.question);
  lab=mod.default({canvas,controls,readout,params,update,invalidate,claim});
  if(originLesson){
    const back=$('bookReturn');
    back.textContent='← Book '+originLesson.number+' · '+originLesson.label;
    back.href=originLesson.back;
    back.hidden=false;
    $('question').textContent=originLesson.question;
  }
  if(originLesson && !originLesson.modelChange){
    // Keep the comparison beside the controls, ahead of the longer derivation.
    controls.querySelector('[data-workings]').before($('bookCompare'));
    $('bookCompare').hidden=false;
    $('bookRestore').onclick=()=>lab.restore(new URLSearchParams(originLesson.controls));
    compareWithBook();
  }
  const collapse=slug==='collapse';
  space=viewport(canvas,{
    initial:({collapse:{yaw:-.64,pitch:.31},code:{yaw:-1.20,pitch:.76},information:{yaw:-.32,pitch:1.03},
      reconstruction:{yaw:-.46,pitch:.66}})[slug],
    active:collapse?lab.spatial:params.get('display')!=='diagram',
    flat:({code:'Decoder',entanglement:'Disk',information:'Graph',reconstruction:'Probes'})[slug],
    requestDraw:invalidate,
    draw:(c,w,h,cam)=>lab.draw(c,w,h,time,cam),
    onchange:active=>{
      $('play').classList.toggle('space-hidden',active&&!dynamic);
      controls.querySelector('[data-compare]')?.classList.toggle('space-hidden',active);
      before=0;update({display:active?null:'diagram'});
    }
  });
  if(collapse){
    const buttons=controls.querySelector('[aria-label="View"]');
    const views=['cylinder','rings','paths'].map(id=>buttons.querySelector('[data-view='+id+']'));
    space.bar.replaceChildren(...views,space.reset);
    buttons.remove();
  }
  for(const key of ['yaw','pitch']){
    const v=Number(params.get(key));
    if(params.has(key)&&Number.isFinite(v)&&
      (key==='yaw'?Math.abs(v)<=2*Math.PI:v>=.055&&v<=1.53))space.cam[key]=v;
  }
  $('play').classList.toggle('space-hidden',space.active&&!dynamic);
  controls.querySelector('[data-compare]')?.classList.toggle('space-hidden',space.active);
  run(playing);paint();
  document.fonts.ready.then(invalidate);
}catch(e){fail(e)}


// A film is a sequence of real lab configurations. Reopen the current
// frame as a paused simulation using the same time and parameters.
import {shotAt} from './scene.js';
document.addEventListener('focusin',e=>{if(!e.target.closest('#selector,#jump'))menu(false)});
const dialog=$('cinema'), film=$('clip');
let wasPlaying=false, shots;
$('filmTitle').textContent=name;
$('download').href=slug+'.mp4';
$('vtt').href=slug+'.vtt';
function syncClip(){
  if(!shots)return;
  const {i,params,clock}=shotAt(shots,film.currentTime);
  $('captionText').textContent=shots[i].lines.join(' ').replaceAll('|','');
  $('shotName').textContent=(i+1)+' / 6   '+shots[i].title.replaceAll('|','');
  $('tryScene').href='?'+new URLSearchParams({lab:slug,...params,clock,display:'diagram'})+'#workbench';
  $('tryScene').hidden=false;
  for(const [j,btn] of [...$('shots').children].entries())btn.setAttribute('aria-current',String(i===j));
}
film.addEventListener('timeupdate',syncClip);
film.addEventListener('seeked',syncClip);
$('tryScene').addEventListener('click',()=>{film.pause();syncClip()});
$('watch').onclick=async()=>{
  wasPlaying=playing;run(false);
  if(!film.hasAttribute('src')){
    film.querySelector('track').src=slug+'.vtt';
    film.src=slug+'.mp4';
  }
  dialog.showModal();
  film.play().catch(()=>{ /* Native controls remain available. */ });
  if(!shots){
    try{
      const story=await fetch(slug+'.json');
      if(!story.ok)throw new Error('Missing storyboard');
      shots=await story.json();
      for(const [i,shot] of shots.entries()){
        const btn=document.createElement('button');
        btn.type='button';
        btn.textContent='0:'+String(i*7).padStart(2,'0')+'   '+shot.title.replaceAll('|','');
        btn.onclick=()=>{film.currentTime=i*7;syncClip()};
        $('shots').append(btn);
      }
      syncClip();
    }catch{$('shotName').textContent='Scene navigation unavailable'}
  }
};
$('exit').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{film.pause();run(wasPlaying&&!reduced.matches)});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});


