import {printBook} from './print.js';
import {transfer} from './transfer.js';
import {cameraControls} from '../space.js';
import {pages} from '../atlas-data.js';
import {chapters, leaves, locate, tick, decode} from './catalog.js';

const $ = id => document.getElementById(id);
const two = n => String(n).padStart(2, '0');
function element(tag, value, cls) {
  const el = document.createElement(tag);
  if (value) el.textContent = value;
  if (cls) el.className = cls;
  return el;
}
function link(text, href) {
  const a = element('a', text);
  a.href = href;
  return a;
}
function setLink(id, text, href) {
  $(id).textContent = text;
  $(id).href = href;
}

// One entry per spread so reading in a second tab does not erase other answers.
const prefix = 'holography-book-v1/';
let persistent = true;
function read(key) {
  try { return localStorage.getItem(prefix + key); }
  catch { persistent = false; }
}
function put(key, value) {
  if (!persistent) return;
  try {
    if (value == null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, value);
  } catch { persistent = false; }
}
let last = read('last');
const states = new Map();
function load() {
  if (!persistent && states.size) return;
  for (const {id, page} of leaves) states.set(id, decode(page, read(id)));
}
load();
let active, dispose, playing = false, timer, copyTimer;
function save() {
  put(active.id, JSON.stringify(states.get(active.id)));
}
function updateChoices() {
  const {quiz} = active.page;
  const {choice} = states.get(active.id);
  const right = choice === quiz.correct;
  for (const [i, b] of [...$('answers').children].entries()) {
    b.setAttribute('aria-pressed', String(i === choice));
    b.dataset.result = i !== choice ? '' : right ? 'right' : 'retry';
    b.firstChild.textContent = i !== choice ? String.fromCharCode(65 + i) : right ? '✓' : '↻';
  }
  $('response').replaceChildren();
  delete $('response').dataset.result;
  if (choice !== null) {
    const label = element('strong', right ? 'Yes. ' : 'Try again. ');
    $('response').dataset.result = right ? 'right' : 'retry';
    $('response').append(label, quiz.why[choice]);
  }
}
function challenge({quiz}) {
  $('ask').textContent = quiz.ask;
  $('answers').replaceChildren(...quiz.options.map((text, i) => {
    const b = element('button');
    b.type = 'button';
    const key = element('span');
    key.setAttribute('aria-hidden', 'true');
    b.append(key, text);
    b.onclick = () => {
      states.get(active.id).choice = i;
      save();
      updateChoices();
    };
    return b;
  }));
  updateChoices();
}

function stop() {
  clearTimeout(timer);
  playing = false;
  const b = $('sweep');
  b.setAttribute('aria-label', b.title = 'Play one sweep');
  b.querySelector('path').setAttribute('d','M6 3 21 12 6 21Z');
}
function model({page, id}) {
  const state = states.get(id);
  const {min, max, step, label, format} = page.control;
  const input = $('dial');
  $('variable').textContent = label;
  $('figure-type').textContent = page.status;
  $('legend').textContent = page.legend;
  Object.assign(input, {min, max, step});
  const canvas = element('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',page.title+' Drag or use arrow keys to turn. Home resets the angle.');
  canvas.setAttribute('aria-describedby','legend reading');
  $('model').replaceChildren(canvas);
  $('angle').replaceChildren(element('span','Drag to turn'));
  const ctx = canvas.getContext('2d');
  let frame = 0;
  function draw() {
    frame = 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const r = Math.min(devicePixelRatio || 1, 2.5);
    if (canvas.width !== Math.round(r*w) || canvas.height !== Math.round(r*h)) {
      canvas.width = Math.round(r*w);
      canvas.height = Math.round(r*h);
    }
    ctx.setTransform(r,0,0,r,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    try { page.draw(ctx,w,h,cam,state.x); } finally { ctx.restore(); }
  }
  function schedule() {
    if (!frame && canvas.isConnected) frame = requestAnimationFrame(draw);
  }
  const cam = cameraControls(canvas, $('angle'), schedule, page.camera);
  const observer = new ResizeObserver(schedule);
  observer.observe(canvas);
  document.fonts.ready.then(schedule);

  function measure(x) {
    state.x = tick(page.control, x);
    input.value = state.x;
    input.style.setProperty('--fraction', (state.x-min)/(max-min)*100 + '%');
    const value = format(state.x);
    $('value').textContent = value;
    input.setAttribute('aria-valuetext', value);
    $('reading').textContent = page.readout(state.x);
    const experiment = transfer(id,state.x);
    if (experiment) setLink('lab',experiment.invite+' ↗',experiment.href);
    schedule();
  }
  measure(state.x);
  input.oninput = () => {
    stop();
    measure(input.valueAsNumber);
    save();
  };
  // Animate only on request. Visit allowed settings in order, never interpolate
  // between discrete counts such as the number of emitted qubits.
  $('sweep').onclick = () => {
    if (playing) { stop(); save(); return; }
    const b = $('sweep');
    b.setAttribute('aria-label', b.title = 'Pause sweep');
    b.querySelector('path').setAttribute('d','M5 4h5v16H5zM14 4h5v16h-5z');
    playing = true;
    const count = Math.round((max-min)/step);
    const duration = Math.min(9000, Math.max(4200, count*65));
    const start = performance.now();
    const play = () => {
      const t = Math.min(1, (performance.now()-start)/duration);
      const i = Math.floor(t*count);
      const value = tick(page.control, min+i*step);
      if (value !== state.x) measure(value);
      if (t === 1) { stop(); save(); }
      else timer = setTimeout(play, Math.max(30, Math.min(100, duration/count)));
    };
    play();
  };
  return () => {
    const wasPlaying = playing;
    stop();
    observer.disconnect();
    cancelAnimationFrame(frame);
    if (state === states.get(id) && wasPlaying) put(id, JSON.stringify(state));
  };
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) { stop(); save(); }
});
$('copy').onclick = async () => {
  const leaf = active;
  const url = new URL(location.href);
  url.hash = leaf.id + '?x=' + encodeURIComponent(states.get(leaf.id).x);
  try {
    await navigator.clipboard.writeText(url.href);
    if (active !== leaf) return;
    $('copy').textContent = 'Link copied';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { $('copy').textContent = 'Copy setting'; }, 2000);
  } catch {
    window.prompt('Copy a link with the current slider setting',url.href);
  }
};

function spread({leaf, value}) {
  active = leaf;
  const {page, chapter, i, j, id} = active;
  const n = leaves.indexOf(active);
  if (value !== undefined) states.get(id).x = value;
  last = id;
  put('last',id);
  save();
  $('chapter-name').textContent = two(i+1)+'   /   '+chapter.title;
  $('pages').replaceChildren(...chapter.pages.map((item,k)=>{
    const a = link(k+1,'#'+chapter.id+'/'+(k+1));
    a.title = item.title;
    a.setAttribute('aria-label','Page '+(k+1)+'. '+item.title);
    if (k===j) a.setAttribute('aria-current','page');
    return a;
  }));
  document.title = page.title+' · Quantum gravity';
  $('page-title').textContent = page.title;
  // Only authored chapter content is markup. Bookmarks and URL data stay numeric.
  $('passage').innerHTML = page.text;
  $('equation').innerHTML = page.equation;
  $('derive').open = false;
  $('proof').innerHTML = page.proof;
  $('sources').replaceChildren(...chapter.sources.map(([text,url])=>{
    const a = link(text+' ↗',url);
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }));
  challenge(page);
  const next = leaves[n+1];
  setLink('prev',n?'← Back':'← Chapters',leaves[n-1]?.id || '#index');
  setLink('next', !next?'Review book →':next.i===i?'Continue →':'Next chapter →', next?.id || '#index');
  $('next').title = next?.page.title || 'Chapters and review';
  $('copy').textContent = 'Copy setting';
  const [part, ch] = chapter.film;
  const p = pages[part][ch];
  const [invitation, href] = page.lab || chapter.lab;
  // Keep a linked experiment beside the slider when it can take this value.
  if (transfer(id, page.control.initial)) $('reading').after($('lab'));
  else $('film').before($('lab'));
  setLink('lab',invitation+' ↗',href);
  setLink('film','Film '+(part===1?'I':'II')+' · '+(ch?'Ch. '+ch:'Intro')+' in steps →','watch.html?part='+part+'&chapter='+ch+'&guided=1');
  setLink('pdf','Textbook p. '+p+' ↗','Holography-and-AdS-CFT.pdf#page='+p);
  setLink('atlas','In the atlas →','atlas.html#'+chapter.id);
  dispose = model(active);
}

function shelf() {
  document.title = 'Quantum gravity from first principles';
  const current = locate('',last).leaf;
  let correct=0, missed=[];
  $('chapter-list').replaceChildren(...chapters.map((chapter,i)=>{
    const block = element('section');
    block.append(element('span','Chapter '+two(i+1),'eyeline'),element('h2',chapter.title),element('p',chapter.teaser));
    const ol = element('ol');
    for (const leaf of leaves.filter(item=>item.i===i)) {
      const {id, page, j} = leaf;
      const choice = states.get(id).choice;
      const row=element('li'), a=link('',id);
      const right = choice===page.quiz.correct;
      if (right) correct++;
      else if (choice!==null) missed.push(leaf);
      const status = right ? 'Correct' : choice!==null ? 'Revisit' : last===id ? 'Bookmark' : 'Unanswered';
      const marker = element('span',right?'✓':choice!==null?'↻':last===id?'◆':two(j+1));
      marker.setAttribute('aria-hidden','true');
      a.setAttribute('aria-label',page.title+' · '+status);
      a.dataset.result = right?'right':choice!==null?'retry':'';
      a.append(marker,page.title);
      row.append(a);
      ol.append(row);
    }
    block.append(ol);
    return block;
  }));
  const total = correct + missed.length;
  $('report').textContent = total ? correct+' of '+leaves.length+' correct'+
    (missed.length?' · '+missed.length+' to revisit':'') : chapters.length+' chapters · '+leaves.length+' questions';
  $('device').textContent = persistent ? 'Your place, settings and answers are saved in this browser.' : 'Browser storage is unavailable. Answers stay on this page.';
  setLink('resume',last?'Resume chapter '+two(current.i+1)+' →':'Start reading →',current.id);
  $('retry').hidden = !missed.length;
  $('retry').onclick = () => { location.hash = missed[0].id; };
  $('forget').hidden = !last;
  $('forget').open = false;
}
$('erase').onclick = () => {
  for (const {id,page} of leaves) {
    put(id,null);
    states.set(id,decode(page,null));
  }
  last = null;
  put('last',null);
  shelf();
  $('resume').focus();
};
let paper;
window.addEventListener('beforeprint', () => {
  if (!paper) {
    paper = printBook();
    document.body.append(paper);
  }
});
window.addEventListener('afterprint', () => {
  paper?.remove();
  paper = null;
});
$('print').onclick = async () => {
  await Promise.allSettled(['400 16px LMM', '400 16px Lora', '400 16px Mono',
    '400 16px Inter', '700 16px Inter'].map(font => document.fonts.load(font)));
  window.print();
};

function route(focus) {
  dispose?.();
  dispose = null;
  active = null;
  clearTimeout(copyTimer);
  const index = location.hash === '#index';
  $('spread').hidden = index;
  $('shelf').hidden = !index;
  if (index) shelf();
  else {
    const at = locate(location.hash,last);
    if (!location.hash) history.replaceState(null,'',at.leaf.id);
    spread(at);
  }
  $('loading').hidden = true;
  if (focus) {
    $(index?'book-title':'page-title').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
window.addEventListener('hashchange',()=>route(true));
window.addEventListener('pageshow', event => {
  if (event.persisted && persistent) {
    last = read('last');
    load();
    if ($('spread').hidden) shelf();
    else route(false);
  }
});
route(false);
