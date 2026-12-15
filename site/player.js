import {workedStep} from './film-checks.js';
// Use a single part per page. The other video is never requested in the background.
const params = new URLSearchParams(location.search);
const part = params.get('part') === '2' ? 2 : 1;
const section = part === 1 ? 'foundations' : 'holography';
document.documentElement.dataset.part = String(part);

// The experiments are separate from the 20 chapter exercises in the book.
// The same model can illuminate a different question in each part.
const experiments = {
 branes: ['Strings between branes','Choose two endpoints, multiply their matrices and keep a stretched string’s mass fixed.',
  '<path d="M10 6V58M36 6V58M62 6V58" stroke="#abcaff"/><path d="M10 27H62L54 21M62 27L54 33"/><circle cx="10" cy="27" r="3" fill="currentColor"/>','branes.html'],
 cardy: ['Counting states','Balance two terms to find the entropy. Does the argument survive a smaller horizon?',
  '<path d="M4 53H68M8 46L64 10" opacity=".55"/><path d="M8 10Q18 43 32 43T64 10" stroke="#fff"/><circle cx="32" cy="43" r="3" fill="currentColor"/>','cardy.html'],
 thermalInterval: ['Thermal interval','Widen an interval and see how close its geodesic comes to the horizon.',
  '<path d="M4 10H68M12 10Q12 43 36 43T60 10"/><path d="M4 49H68" stroke="#ffbf84" stroke-dasharray="4 3"/>','atlas.html#thermal-interval'],
 orbit: ['The orbit lab','Measure the energy around the rim as two masses orbit inside.',
  '<g transform="rotate(-26 36 32)"><ellipse cx="36" cy="32" rx="34" ry="14"/><ellipse cx="36" cy="32" rx="25" ry="10" opacity=".38"/><circle cx="14" cy="21" r="3" fill="currentColor"/><circle cx="58" cy="43" r="3" fill="currentColor"/></g><circle cx="36" cy="32" r="3" fill="#ffbf84" stroke="none"/>'],
 collapse: ['Gravitational collapse','Launch light rays at different times and find the last one that escapes.',
  '<circle cx="36" cy="32" r="16"/><circle cx="36" cy="32" r="22" stroke-dasharray="2 5"/><circle cx="36" cy="32" r="12" fill="#050913" stroke="none"/><ellipse cx="36" cy="32" rx="34" ry="6" transform="rotate(-18 36 32)"/>'],
 entanglement: ['Entanglement geometry','Move the ends of two arcs. When do their regions in the disk join?',
  '<circle cx="36" cy="32" r="26"/><path fill="currentColor" fill-opacity=".17" d="M20.7 11A19 19 0 0 0 51.3 11A26 26 0 0 1 51.3 53A19 19 0 0 0 20.7 53A26 26 0 0 1 20.7 11Z"/><path stroke="#ffbf84" stroke-dasharray="3 3" d="M20.7 11A36 36 0 0 1 20.7 53M51.3 11A36 36 0 0 0 51.3 53"/>'],
 reconstruction: ['Bulk reconstruction','Use measurements at the boundary to recover a wave in the interior.',
  '<ellipse cx="36" cy="32" rx="28" ry="22"/><ellipse cx="36" cy="32" rx="20" ry="15" opacity=".5"/><path d="M4 32H20C26 32 25 23 29 23S32 50 36 50S38 14 43 14S46 32 52 32H68" stroke="#ffbf84"/>'],
 code: ['Quantum error correction','Erase one share. Can you recover the original state from the other two?',
  '<path d="M36 10 12 50H60Z" stroke-dasharray="3 4"/><path d="M12 50 36 35 60 50"/><g fill="#101926"><circle cx="12" cy="50" r="7"/><circle cx="60" cy="50" r="7"/><circle cx="36" cy="10" r="7"/></g><circle cx="36" cy="35" r="4" fill="#ffbf84" stroke="none"/>'],
 information: ['Black hole information','Collect the radiation and see when its entropy begins to fall.',
  '<path d="M8 11V53H66" opacity=".45"/><path d="M10 51 62 8" stroke="#ffbf84" stroke-dasharray="3 4"/><path d="M10 51 36 29.5 62 51" stroke-width="2.5"/><circle cx="36" cy="29.5" r="3" fill="currentColor"/>']
};
const chapterRoutes = part === 1 ? {
 0:['orbit'], 3:['code'], 4:['reconstruction'], 6:['information'], 7:['code'],
 8:['reconstruction'], 9:['entanglement','code'], 10:['collapse'], 11:['orbit'],
 12:['collapse'], 13:['reconstruction'], 16:['entanglement'], 17:['branes'], 18:['orbit','reconstruction']
} : {
 0:['orbit'], 1:['collapse'], 2:['information'], 3:['orbit','entanglement'],
 4:['entanglement'], 5:['branes'], 6:['reconstruction'], 7:['reconstruction'], 9:['collapse'],
 10:['cardy','orbit'], 11:['entanglement'], 12:['reconstruction','code'], 13:['information','collapse'],
 14:['information'], 15:['information'], 17:['thermalInterval','entanglement'], 18:['reconstruction'], 19:['orbit']
};

// Offer the slower explanation only where the book actually develops the topic.
const readings = part===1 ? {
  1:['math/1','Follow the missing light'],
  6:['math/4','Count information in bits'],
  7:['quantum/1','Build the odds of a click'],
  9:['quantum/3','Compare two detectors'],
  10:['geometry/1','Follow a flash of light'],
  16:['dictionary/1','Measure a change of scale'],
  18:['dictionary/2','Infer a scaling dimension']
} : {
  3:['geometry/3','Follow light to the AdS boundary'],
  4:['dictionary/1','Measure a boundary correlation'],
  6:['dictionary/3','Work out the mass relation'],
  11:['emergence/1','Count split pairs'],
  12:['emergence/4','Compare two candidate interiors'],
  13:['blackholes/1','Watch the entropy fall'],
  14:['blackholes/4','Find the switch between saddles'],
  18:['dictionary/4','Compare two boundary conditions']
};
const puzzles = part===1 ?
 {6:'bell',7:'bell',8:'clock',9:'bell',10:'diamond',11:'masses',12:'diamond'} :
 {1:'partners',2:'partners',11:'bell',12:'partners',13:'partners',14:'partners',15:'partners'};
const prompts = {
 bell:'Could a coin fake a Bell pair?', clock:'Can a stationary state tell time?',
 diamond:'How far can a reply come from?', masses:'Can gravity entangle two masses?',
 partners:'Can one qubit have two partners?'
};

async function boot() {
 const response = await fetch('assets/' + section + '.json');
 if (!response.ok) throw new Error('Missing lesson data for ' + section);
 const {course, cues} = await response.json();
 const info = window.CATALOG[part-1];
 const labName = {"powers":"Powers and logs","tangent":"Tangent and Taylor","phase":"Complex phases","modes":"Standing waves","action":"Stationary action","thermal":"Thermal odds","interference":"Quantum interference","trace":"Partial trace","cones":"Light cones","gravity":"Gravitational clocks","quanta":"Field quanta","gaussian":"Gaussian sources","gauge":"Loop phases","scale":"Changing scale","geometry":"Geodesics","couplings":"Couplings","dimensions":"Dimensions","waves":"Waves","intervals":"Intervals","page":"Page curve"};
const {chapters,lessons,frames,fps}=course;
const $=id=>document.getElementById(id);
const video=$('video'),nav=$('outline'),query=$('query');
const mediaNarrow=matchMedia('(max-width: 960px)');
const loadedState='NeoVand-holography-'+part+'-v1';
function readState(){
 try{return JSON.parse(localStorage.getItem(loadedState)) || {}}catch(e){return {}}
}
const state=readState();
const {promptFor}=window.HOLOGRAPHY_STUDY;
const bookmarks=new Set(Array.isArray(state.saved)?state.saved.filter(i=>Number.isInteger(i)&&i>=0&&i<lessons.length):[]);
let storedPosition=state.position>0 && state.position<frames-12*fps?state.position:0;
let curr=-1,currentBeat=-1,frame=0,seekTarget=0,ready=false,repeat=false,useSaved=false;
let opening=false,captionTrack=null,clockTick=0,storageTick=0,chosen=0;
let showCC=state.cc===true;
let guided=params.has('guided') ? params.get('guided')==='1' : state.guided===true;
let guideStep=null, stoppedStep=null;
let expanded=new Set([0]);
const pad=n=>String(n).padStart(2,'0');
function clock(f){
 const s=f===frames ? Math.round(f/fps) : Math.floor(f/fps);
 return (s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60):Math.floor(s/60))+':'+pad(s%60);
}
function safe(value){return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function ico(name){return '<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>'}
function normalize(s){
 return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[Δδ]/g,' delta ').replace(/[λΛ]/g,' lambda ').replace(/π/g,' pi ').replace(/β/g,' beta ').replace(/ρ/g,' rho ').replace(/η/g,' eta ').replace(/α/g,' alpha ').replace(/θ/g,' theta ').replace(/[γΓ]/g,' gamma ').replace(/ℓ/g,' ell ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
const wordIndex=lessons.map(l=>{
 let c=chapters[l.ch];
 let shared=normalize([l.title,l.tags,c.title,c.question,'chapter '+l.ch,'chapter '+pad(l.ch)].join(' '));
 return l.steps.map(a=>normalize(shared+' '+a.head+' '+a.latex+' '+a.terms));
});
const chapterEls=[],rowEls=[],gloss=[];
function store(progress){
 if(progress && ready && !video.seeking) storedPosition=frame;
 try{localStorage.setItem(loadedState,JSON.stringify({position:storedPosition,saved:Array.from(bookmarks),rate:$('rate').value,cc:showCC,guided}))}catch(e){}
}
function press(id,bool){$(id).setAttribute('aria-pressed',String(bool))}

// Share the same cue boundaries with the transcript and the pause control.
// Each step ends in silence. Leave the formula visible before the next cut.
let cueIndex=0;
const guideSteps=lessons.map(lesson=>lesson.steps.map((step,j)=>{
 const end=lesson.steps[j+1]?.at ?? lesson.end;
 const first=cueIndex;
 while(cueIndex<cues.length && cues[cueIndex][0]<end/fps)cueIndex++;
 const lines=cues.slice(first,cueIndex);
 const words=lines.map(x=>x[2]).join(' ').replace(/\s+/g,' ').trim();
 const cueEnd=lines.length?lines.at(-1)[1]*fps:end-6;
 return {...step,end,words,stop:Math.min(end-1,cueEnd+fps*.1)};
}));
const check=$('guideCheck');
check.ontoggle=()=>{if(check.open)video.pause()};
$('guideTrial').onclick=()=>video.pause();
function showGuide(){
 press('guided',guided);
 $('guidePanel').hidden=!guided;
 if(!guided){
  check.open=false;
  $('guideHint').textContent='Pause after each explanation to read or replay it.';
  return;
 }
 const lesson=lessons[curr],chapter=chapters[lesson.ch];
 const j=currentBeat<0 ? (frame<lesson.start?0:2) : currentBeat;
 // A pause or replay can refresh this panel several times on the same step.
 // Only a change of step should clear the reader’s open explanation.
 if(guideStep!==guideSteps[curr][j])check.open=false;
 guideStep=guideSteps[curr][j];
 const held=stoppedStep===guideStep && video.paused;
 const final=curr===lessons.length-1 && j===2;
 const finished=final && frame>=lesson.end;
 $('guidePanel').dataset.paused=String(held);
 $('guideHint').textContent=finished?'All explanations complete.':
   (held?'Paused after step ':frame<lesson.start?'Coming up · Step ':'Step ')+(j+1)+' of 3';
 $('guideTitleText').textContent=guideStep.head;
 const worked=workedStep(part,curr,j);
 $('guidePrompt').textContent=worked?.question ?? promptFor(guideStep,j);
 check.hidden=!worked;
 if(worked){
  $('guideAnswer').textContent=worked.answer;
  $('readStep').hidden=j===2 && !workedStep(part,curr+1,0);
  $('readStep').textContent=j===2?'Read next lesson →':'Read next step →';
  $('guideTrial').href=worked.href;
  $('guideTrial').textContent=worked.action+' ↗';
 }
 $('guideWords').textContent=guideStep.words;
 $('guideReplay').textContent=frame<=guideStep.at && video.paused?'Play step':'Replay step';
 $('guideNext').textContent=finished?'Start over':final?'Finish film':j===2?'Next lesson':'Next step';
 $('guideQuiz').hidden=!(chapter.test && j===2 && chapter.lessons.at(-1)===curr);
}
function setGuided(on){
 guided=on;stoppedStep=null;
 if(guided){repeat=false;press('loop',false)}
 showGuide();store(false);
}
function playFrom(target){
 move(target);
 if(video.paused)togglePlayback();
}
$('guided').onclick=()=>setGuided(!guided);
$('guideReplay').onclick=()=>playFrom(guideStep.at);
$('guideNext').onclick=()=>{
 const j=guideSteps[curr].indexOf(guideStep);
 if(j<2)playFrom(guideSteps[curr][j+1].at);
 else if(curr<lessons.length-1){
  const next=lessons[curr+1];
  playFrom(next.num===1?chapters[next.ch].start:next.start);
 }else playFrom(frame>=guideStep.end?0:guideStep.end);
};
// Reading the sequence does not request the film or start playback.
$('readStep').onclick=()=>{
 const j=guideSteps[curr].indexOf(guideStep);
 const next=j===2?guideSteps[curr+1]?.[0]:guideSteps[curr][j+1];
 if(!next)return;
 video.pause();
 move(next.at);
 $('guidePrompt').focus({preventScroll:true});
 $('guidePanel').scrollIntoView({block:'nearest'});
};
$('guideQuiz').onclick=()=>{
 video.pause();
 $('practice').open=true;
 $('practice').scrollIntoView({block:'center'});
 $('practice').querySelector('summary').focus({preventScroll:true});
};
function buildIndex(){
 const out=[];
 chapters.forEach((c,ch)=>{
  const name=pad(ch);
  out.push('<section class="chapter" id="ch'+ch+'"><div class="chrow"><button class="chapterJump" data-ch="'+ch+'" aria-label="'+safe((ch?'Chapter '+ch:'Introduction')+', '+c.title+', '+clock(c.start))+'"><span class="number">'+name+'</span><span class="chName">'+safe(c.title)+'</span><span class="chSub">'+clock(c.start)+' · '+(ch?c.lessons.length+' lessons':'Introduction')+'</span></button><button class="expand" data-expand="'+ch+'" aria-controls="items'+ch+'" aria-label="Show or hide '+safe(c.title)+'" aria-expanded="false">'+ico('down')+'</button></div><div id="items'+ch+'" hidden>');
  c.lessons.forEach(i=>{
   let l=lessons[i];
   out.push('<button id="scene'+i+'" class="scene" data-i="'+i+'"><span class="num">'+pad(l.num)+'</span><span><span class="flag" hidden>'+ico('mark')+'</span>'+safe(l.title)+'<span class="stepsummary" hidden></span></span><time>'+clock(l.start)+'</time></button>');
  });
  out.push('</div></section>');
 });
 out.push('<p id="empty" class="emptystate" hidden></p>');
 nav.innerHTML=out.join('');
 chapters.forEach((c,i)=>chapterEls.push($('ch'+i)));
 lessons.forEach((l,i)=>{rowEls.push($('scene'+i));gloss.push(rowEls[i].querySelector('.stepsummary'))});
}
function openChapter(ch,open){
 $('items'+ch).hidden=!open;
 chapterEls[ch].querySelector('.expand').setAttribute('aria-expanded',String(open));
}
function wordMatch(text,word){return word.length<=3?(" "+text+" ").includes(" "+word+" "):text.includes(word)}
function syncFilter(){
 const words=normalize(query.value).split(' ').filter(Boolean);
 const filter=useSaved || words.length>0;
 let count=0;
 chapters.forEach((ch,i)=>{
  let visible=false;
  ch.lessons.forEach(n=>{
   let hit=-1;
   if(!useSaved || bookmarks.has(n)) hit=wordIndex[n].findIndex(x=>words.every(w=>wordMatch(x,w)));
   let row=rowEls[n],summary=gloss[n];
   row.hidden=hit<0;
   if(hit>=0){
    visible=true; count++;
    const specific=words.length && !wordIndex[n].every(x=>words.every(w=>wordMatch(x,w)));
    summary.hidden=!specific;
    if(specific)summary.textContent=lessons[n].steps[hit].head;
    row.dataset.step=specific?String(hit):'-1';
    row.querySelector('time').textContent=clock(specific?lessons[n].steps[hit].at:lessons[n].start);
   }
   row.querySelector('.flag').hidden=!bookmarks.has(n);
  });
  chapterEls[i].hidden=!visible;
  openChapter(i,filter || expanded.has(i));
 });
 $('savedCount').textContent='Saved'+(bookmarks.size?' · '+bookmarks.size:'');
 $('results').textContent=filter?(count===1?'1 match':count+' matches'):(chapters.length-1)+' chapters · '+lessons.length+' lessons';
 $('empty').textContent=useSaved&&!bookmarks.size?'Use the bookmark beside a lesson title to save it here.':'No matching lesson. Try a shorter topic, such as entropy or thermal.';
 $('empty').hidden=count>0;
}
function locate(force=false){
 if(curr<0)return;
 if(force){
  query.value='';useSaved=false;press('saved',false);
  expanded.add(lessons[curr].ch);syncFilter();
 }
 if(query.value || useSaved)return;
 const r=rowEls[curr],ch=lessons[curr].ch;
 if($('items'+ch).hidden)return;
 if(mediaNarrow.matches){
  if(force){r.scrollIntoView({block:'center'});r.focus({preventScroll:true})}
  return;
 }
 const rect=r.getBoundingClientRect(),view=nav.getBoundingClientRect();
 if(rect.top<view.top+10 || rect.bottom>view.bottom-10 || force)
   nav.scrollTop+=rect.top-view.top-108;
}
function bookmarkUI(){
 let on=bookmarks.has(curr);
 press('mark',on);
 $('mark').title=on?'Remove bookmark  B':'Save lesson  B';
 $('mark').setAttribute('aria-label',on?'Remove bookmark':'Save lesson');
}
function revealAnswer(on){
 $('explanation').hidden=!on;
 $('reveal').textContent=on?'Hide answer':'Reveal answer';
 $('reveal').setAttribute('aria-expanded',String(on));
}
function updatePractice(ch){
 const test=chapters[ch].test;
 $('practice').hidden=!test;
 $('practice').open=false;
 if(!test)return;
 revealAnswer(false);
 $('prompt').textContent=test[0];
 $('explanation').textContent=test[1];
 $('reviewTitle').textContent='Review · '+lessons[test[2]].title;
 $('reviewAt').textContent=clock(lessons[test[2]].start);
}
$('reveal').onclick=()=>revealAnswer($('explanation').hidden);
$('review').onclick=()=>{
 const test=chapters[lessons[curr].ch].test;
 if(!test)return;
 goLesson(test[2],true);
 if(!mediaNarrow.matches){
  $('frame').scrollIntoView({block:'nearest'});
  (ready?video:$('choose')).focus({preventScroll:true});
 }
};
function showLesson(i){
 if(i===curr)return;
 const last=curr,lesson=lessons[i],ch=lesson.ch,c=chapters[ch];
 const oldCh=last>=0?lessons[last].ch:-1;
 if(last>=0)rowEls[last].removeAttribute('aria-current');
 curr=i;currentBeat=-2;transcribe();
 rowEls[i].setAttribute('aria-current','true');
 if(oldCh!==ch){
  updatePractice(ch);related(c);showExperiments(ch);
  const reading=readings[ch];
  $('playable').hidden=!reading;
  if(reading){
   $('playable').href='book.html#'+reading[0];
   $('playable').textContent='In the playable book · '+reading[1]+' →';
  }
  const topic=puzzles[ch];
  $('deepDive').hidden=!topic;
  if(topic){
   $('deepDive').href='guided.html#'+topic+'/1';
   $('deepDive').textContent='Try it yourself · '+prompts[topic]+' →';
  }
  if(oldCh>=0){
   chapterEls[oldCh].classList.remove('active');
   expanded.delete(oldCh);
   if(!query.value&&!useSaved && !chapterEls[oldCh].contains(document.activeElement))openChapter(oldCh,false);
  }
  chapterEls[ch].classList.add('active');
  expanded.add(ch);openChapter(ch,true);
 }
 $('chapterTag').textContent=(ch?'Chapter '+pad(ch)+'  /  ':'Intro  /  ')+c.title;
 $('pages').textContent='Book '+(c.pages[0]===c.pages[1]?'p. '+c.pages[0]:'pp. '+c.pages[0]+'–'+c.pages[1]);
 $('sceneTitle').textContent=lesson.title;
 $('question').innerHTML='<span>Chapter question</span>'+safe(c.question);
 $('prev').disabled=i===0;
 $('next').disabled=i===lessons.length-1;
 bookmarkUI();
 const focused=Array.from($('steps').children).indexOf(document.activeElement);
 $('steps').innerHTML=lesson.steps.map((s,j)=>'<button class="step" data-step="'+j+'" title="Go to '+clock(s.at)+'" aria-label="Step '+(j+1)+', '+safe(s.head)+', '+clock(s.at)+'"><span class="stephead"><span class="minor">Step '+(j+1)+'</span><time>'+clock(s.at)+'</time></span><span class="heading">'+safe(s.head)+'</span><span class="mathink"><img alt="'+safe(s.latex)+'" src="'+safe(s.image)+'" width="1"></span></button>').join('');
 for(const eq of $('steps').querySelectorAll('img')){
  const fit=()=>{eq.width=Math.max(2,Math.ceil(eq.naturalWidth*.265))};
  if(eq.complete)fit();else eq.addEventListener('load',fit,{once:true});
 }
 if(focused!==-1)$('steps').children[focused].focus({preventScroll:true});
 if(!nav.matches(':hover') || oldCh!==ch)locate();
}
function indexAt(f){
 let lo=0,hi=lessons.length;
 while(lo<hi){
   let mid=(lo+hi)>>1,l=lessons[mid],ts=l.num===1?chapters[l.ch].start:l.start;
   if(ts<=f)lo=mid+1;else hi=mid;
 }
 return Math.max(0,lo-1);
}
function sync(f){
 f=Math.min(frames,Math.max(0,Math.floor(f+.02)));frame=f;
 showLesson(indexAt(f));
 let l=lessons[curr],j=f<l.start||f>=l.end?-1:f>=l.steps[2].at?2:f>=l.steps[1].at?1:0;
 let cards=$('steps').children;
 if(j!==currentBeat){
  currentBeat=j;
  for(let k=0;k<3;k++)cards[k].setAttribute('aria-current',String(k===j));
  if(guided)showGuide();
 }
 for(let k=0;k<3;k++){
  let from=l.steps[k].at,to=k===2?l.end:l.steps[k+1].at;
  let value=Math.min(100,Math.max(0,100*(f-from)/(to-from)));
  cards[k].style.setProperty('--step',value.toFixed(2)+'%');
 }
 let stamp=clock(f);
 if($('now').textContent!==stamp)$('now').textContent=stamp;
 if(!ready){
  $('studyText').textContent=f>0?'Study from '+stamp:'Study in steps';
  $('chooseText').textContent=f>0?'Watch from '+stamp:'Watch continuously';
 }
}
// Avoid a black transition frame on a paused seek. The index stays anchored
// to the true frame. These offsets fall before any narration in a new scene.
function previewTime(f){
 if(guided||!video.paused)return f/fps;
 if(chapters.some(c=>c.start===f))return f/fps+.82;
 if(lessons[indexAt(f)].start===f)return (f+8)/fps;
 return f/fps;
}
function move(target,fromNav=false){
 stoppedStep=null;
 target=Math.max(0,Math.min(frames-1,target));
 chosen=1;seekTarget=target;$('resume').hidden=true;
 if(ready){
    target=Math.min(target,video.duration*fps-1);
    video.currentTime=Math.max(0,previewTime(target));
 }
 sync(target);
 if(guided)showGuide();
 if(fromNav && mediaNarrow.matches){
   $('main').scrollIntoView({block:'start'});
   (ready?video:$('choose')).focus({preventScroll:true});
 }else if(fromNav && $('frame').getBoundingClientRect().top<0){
   $('main').scrollIntoView({block:'start'});
 }
}
function goLesson(i,fromNav=false){
 if(i>=0&&i<lessons.length)move(lessons[i].start,fromNav);
}
function message(text){$('notice').textContent=text;$('notice').hidden=!text}
function setCaptions(on){
 showCC=!!on;
 if(captionTrack)captionTrack.mode=showCC?'showing':'disabled';
 press('cc',showCC);
}
function loadCaptions(){
 if(!cues.length||typeof VTTCue==='undefined')return;
 if(!captionTrack){
  captionTrack=video.addTextTrack('captions','English','en');
  captionTrack.mode='hidden';
  cues.forEach(c=>{if(c[1]>c[0])captionTrack.addCue(new VTTCue(c[0],c[1],c[2]))});
  video.textTracks.addEventListener('change',()=>{
   if(!ready)return;
   showCC=captionTrack.mode==='showing';press('cc',showCC);
  });
 }
 setCaptions(showCC);
 $('cc').hidden=false;
}
function mediaReady(){
 if(!isFinite(video.duration)||video.duration<=0){failFile('The browser could not read the duration of this video.');return}
 const wrong=Math.abs(video.duration-frames/fps)>3;
 if(wrong){
    failFile('This video runs '+clock(video.duration*fps)+'. The course outline requires the full '+clock(frames)+' film. Please reload the page.');
    return;
 }
 ready=true;
 $('poster').hidden=true;video.hidden=false;opening=false;
 video.playbackRate=Number($('rate').value);
 loadCaptions();
 if(seekTarget>0)video.currentTime=seekTarget/fps;
 sync(seekTarget);
 $('resume').hidden=true;
 message('');
}
function failFile(text){
 ready=false; opening=false; video.pause(); video.hidden=true;
 $('poster').hidden=false; $('cc').hidden=true;
 $('choose').disabled=$('study').disabled=false;
 $('studyText').textContent='Retry in steps';$('chooseText').textContent='Retry continuously';
 message(text);
}
function startFilm(){
 if (opening) return;
 opening=true; $('choose').disabled=$('study').disabled=true;
 $('chooseText').textContent=$('studyText').textContent='Loading film…';
 message('');
 // Set src and request playback inside the gesture so touch browsers can start.
 video.src=info.film;
 video.play().catch(err=>{
   if (err.name === 'NotAllowedError') {
     video.hidden=false; $('poster').hidden=true;
     message('Press Play in the video controls.');
   }
 });
}
function tick(){
 if(!ready||video.seeking)return;
 let f=video.currentTime*fps;
 if(guided && !video.paused && frame<guideStep.end && guideStep!==stoppedStep && f>=guideStep.stop && f<guideStep.end+fps){
   // Latch once per visit so resuming with the native play button advances.
   stoppedStep=guideStep;
   video.pause();
   if(f>=guideStep.end-.02)video.currentTime=guideStep.stop/fps;
   sync(Math.min(f,guideStep.end-1));
   showGuide();
   return;
 }
 if(repeat&&!video.paused&&f>=lessons[curr].end&&f<lessons[curr].end+2*fps){
    move(lessons[curr].start);return;
 }
 sync(f);
 if(!video.paused&&performance.now()-storageTick>6000){storageTick=performance.now();store(true)}
}
function startClock(){
 cancelAnimationFrame(clockTick);
 let last=0;
 function loop(tm){
    if(!ready||video.paused)return;
    if(tm-last>=52){tick();last=tm}
    clockTick=requestAnimationFrame(loop);
 }
 clockTick=requestAnimationFrame(loop);
}
function togglePlayback(){
 if(!ready){startFilm();return}
 if(!video.paused){video.pause();return}
 video.play().catch(()=>message('Use the video’s play button to start playback.'));
}
$('study').onclick=()=>{setGuided(true);startFilm()};
$('choose').onclick=()=>{setGuided(false);startFilm()};
video.addEventListener('loadedmetadata',mediaReady);
video.addEventListener('error',()=>failFile('The video could not be opened. Retry playback or use the download button to save the original MP4.'));
video.addEventListener('play',()=>{$('resume').hidden=true;if(guided)showGuide();startClock()});
video.addEventListener('pause',()=>{if(ready){tick();store(true);if(guided)showGuide()}});
video.addEventListener('timeupdate',tick);
video.addEventListener('seeking',()=>{
 // A native scrub may send a timeupdate before seeked. Anchor the pause to
 // the new step, including when scrubbing just across a cut during playback.
 if(ready && guided)sync(video.currentTime*fps);
});
video.addEventListener('seeked',()=>{
 if(!ready)return;
 const f=video.currentTime*fps;
 if(stoppedStep && (f<stoppedStep.stop-.1 || f>=stoppedStep.end))stoppedStep=null;
 sync(f);
 if(guided)showGuide();
 if(!video.paused)startClock();
});
video.addEventListener('ratechange',()=>{
 if(!ready)return;
 const opt=Array.from($('rate').options).find(o=>Number(o.value)===video.playbackRate);
 if(opt)$('rate').value=opt.value;
});
window.addEventListener('pagehide',()=>{store(ready);video.pause()});
$('resumeFrom').onclick=()=>{move(storedPosition);if(video.paused)togglePlayback()};
$('resumeClose').onclick=()=>{$('resume').hidden=true};
$('prev').onclick=()=>goLesson(curr-1);
$('next').onclick=()=>goLesson(curr+1);
$('rate').onchange=()=>{if(ready)video.playbackRate=Number($('rate').value);store(false)};
$('loop').onclick=()=>{
 repeat=!repeat;press('loop',repeat);
 if(repeat && guided)setGuided(false);
 if(repeat&&frame>=lessons[curr].end)goLesson(curr);
};
$('cc').onclick=()=>{setCaptions(!showCC);store(false)};
$('mark').onclick=()=>{
 if(bookmarks.has(curr))bookmarks.delete(curr);else bookmarks.add(curr);
 bookmarkUI();syncFilter();store(false);
};
$('saved').onclick=()=>{useSaved=!useSaved;press('saved',useSaved);syncFilter();nav.scrollTop=0};
$('locate').onclick=()=>locate(true);
$('toc').onclick=()=>{$('nav').scrollIntoView({block:'start'});query.focus({preventScroll:true})};
$('steps').onclick=e=>{let step=e.target.closest('[data-step]');if(step)move(lessons[curr].steps[Number(step.dataset.step)].at)};
nav.onclick=e=>{
 const el=e.target.closest('button');if(!el)return;
 if('expand' in el.dataset){
  let ch=Number(el.dataset.expand),open=$('items'+ch).hidden;
  openChapter(ch,open);
  if(open)expanded.add(ch);else expanded.delete(ch);
 }else if('ch' in el.dataset){
  let i=Number(el.dataset.ch);
  expanded.add(i);openChapter(i,true);
  move(chapters[i].start,true);
 }else if('i' in el.dataset){
  let l=lessons[Number(el.dataset.i)],k=Number(el.dataset.step);
  move(k>=0?l.steps[k].at:l.start,true);
 }
};
query.addEventListener('input',()=>{syncFilter();nav.scrollTop=0});
query.addEventListener('keydown',e=>{
 if(e.key==='Enter'){e.preventDefault();let first=nav.querySelector('.scene:not([hidden])');if(first){first.click();query.blur()}}
 if(e.key==='Escape'){e.preventDefault();query.value='';syncFilter();query.blur();locate()}
});
$('keyboard').onclick=()=>$('how').showModal();
$('dismiss').onclick=()=>$('how').close();
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||$('how').open||e.target.closest('input,select,textarea,[contenteditable]'))return;
 const key=e.key.toLowerCase();
 if((key===' '||key.startsWith('arrow')) && e.target.closest('video'))return;
 if(key===' ' && e.target.closest('button,summary'))return;
 switch(key){
  case '/':$('nav').scrollIntoView({block:mediaNarrow.matches?'start':'nearest'});query.focus({preventScroll:true});query.select();break;
  case '?':$('how').showModal();break;
  case ' ':case 'k': togglePlayback();break;
  case 'arrowleft':move(frame-10*fps);break;
  case 'arrowright':move(frame+10*fps);break;
  case '[':goLesson(curr-1);break;
  case ']':goLesson(curr+1);break;
  case '1':case '2':case '3':move(lessons[curr].steps[Number(key)-1].at);break;
  case 'l':$('loop').click();break;
  case 'g':$('guided').click();break;
  case 'b':$('mark').click();break;
  case 'c':if(!$('cc').hidden)$('cc').click();break;
  default:return;
 }
 e.preventDefault();
});
if(Array.from($('rate').options).some(o=>o.value===state.rate))$('rate').value=state.rate;
$('captionHelp').hidden=!cues.length;
$('total').textContent=clock(frames);

function resource(kind,address){
 video.pause();
 const url=kind==='book'?'Holography-and-AdS-CFT.pdf#page='+address:'practice.html#'+encodeURIComponent(address);
 if(kind==='book' && !navigator.pdfViewerEnabled){
  $('pdfNote').hidden=false;
  $('pdfNote').textContent='If the book downloads, go to PDF page '+address+'.';
 }
 window.open(url,'_blank','noopener');
}
function turn(target,chapter=null){
 store(ready);
 const link = new URL('watch.html',location.href);
 link.searchParams.set('part',target);
 if(guided)link.searchParams.set('guided','1');
 if (chapter!=null) link.searchParams.set('chapter',chapter);
 location.assign(link.href);
}
function transcribe(){
 $('pdfNote').hidden=true;
 let markup='';
 for(const a of guideSteps[curr]){
  if(a.words)markup+='<button type="button" class="speak" data-speech="'+a.at+'"><b>'+clock(a.at)+' &nbsp; '+safe(a.head)+'</b><span>'+safe(a.words)+'</span></button>';
 }
 $('transcript').hidden=!markup;$('speech').innerHTML=markup;
 $('speech').querySelectorAll('button').forEach(b=>b.onclick=()=>move(+b.dataset.speech));
}
function showExperiments(ch){
 const list=chapterRoutes[ch] || [], section=$('experiments'), link=$('experimentLink');
 section.hidden=link.hidden=!list.length;
 section.replaceChildren();
 if(!list.length)return;
 link.querySelector('span').textContent=list.length===1?'Experiment':'Experiments';
 section.innerHTML='<div class="sectionLead"><h3>Try the physics</h3><a href="./#experiments">All experiments →</a></div>'+
   list.map(key=>{
     const [name,prompt,graphic,lessonUrl]=experiments[key];
     const target=lessonUrl || (key==='orbit'?'orbits/':'labs/?lab='+key);
     return '<a href="'+target+'" class="experiment" data-lab="'+key+'" target="_blank" rel="noopener">'+
       '<svg class="sketch" aria-hidden="true" viewBox="0 0 72 64" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+graphic+'</svg>'+
       '<span><b>'+safe(name)+'</b><small>'+safe(prompt)+'</small></span>'+ico('arrow')+'</a>';
   }).join('');
}
$('experiments').addEventListener('click',event=>{
 if(event.target.closest('a'))video.pause();
});
function related(c){
  let html='<button class="miniLab" id="tryIt">'+ico('lab')+' Exercise · '+safe(labName[c.lab])+' ↗</button>';
  html+='<span class="minor">'+(part===1?'Continue in Part II':'Review Part I')+'</span>';
  c.see.forEach((n,i)=>{html+='<button data-cross="'+n+'"><b>'+(n?pad(n):'Intro')+'</b>'+safe(c.names[i])+'</button>'});
  $('related').innerHTML=html;
  $('tryIt').onclick=()=>resource('lab',c.lab);
  $('related').querySelectorAll('[data-cross]').forEach(b=>b.onclick=()=>turn(3-part,+b.dataset.cross));
}
function browseResource(kind){
 const c=chapters[lessons[Math.max(curr,0)].ch];resource(kind,kind==='book'?c.page:c.lab)
}
$('read').onclick=$('book').onclick=()=>browseResource('book');
$('lab').onclick=()=>browseResource('lab');
$('side'+(3-part)).onclick=()=>turn(3-part);
$('side'+part).classList.add('currentTab');
$('side'+part).setAttribute('aria-current','page');
$('side'+part).disabled=true;
$('side'+part).style.opacity=1;
$('movieInfo').textContent=info.duration+'   ·   1080p   ·   English captions';
$('downloadFilm').href=info.film;
$('downloadFilm').title='Download '+info.title+' · 1080p MP4 · '+info.size;
$('downloadFilm').setAttribute('aria-label',$('downloadFilm').title);
$('downloadFilm').download=info.film.split('/').pop();
document.title=info.title+' · Holography';
video.setAttribute('aria-label',info.title);
if(part===2){
 $('intro').textContent='Part II   /   Quantum gravity';
 document.querySelector('h1').textContent='Holography';
 document.querySelector('.subtitle').innerHTML='and the <em>AdS/CFT</em><br>correspondence';
}
$('courseView').hidden=false;
$('pending').hidden=true;
buildIndex();syncFilter();sync(0);
const chapter=Number(params.get('chapter'));
const lesson=Number(params.get('lesson'));
if(params.has('lesson') && Number.isInteger(lesson) && lessons[lesson]){
 goLesson(lesson);
} else if(params.has('chapter') && Number.isInteger(chapter) && chapters[chapter]){
 move(chapters[chapter].start);
} else if(storedPosition>fps*10){
 $('resume').hidden=false;
 $('resumeTime').textContent='Continue at '+clock(storedPosition)+' · '+lessons[indexAt(storedPosition)].title;
}
locate();
}
boot().catch(error=>{
 console.error(error);
 document.getElementById('courseView').hidden=true;
 const pending=document.getElementById('pending');
 pending.hidden=false;
 pending.innerHTML='Could not load the lesson list. Reload this page or <a href="./">return to the course</a>.';
});
