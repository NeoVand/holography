import {project, polar, tau as turn, fade, mint, ice, gold, white} from './space.js';

// c = 1. Time is in seconds, x and y in light-seconds. The two fixed
// endpoints are not part of the Poisson count. See Johnston (2022), eq. 6.
export function volume(duration) {
  if (!Number.isFinite(duration) || duration <= 0) throw new RangeError('Expected a positive duration');
  return Math.PI * duration**3 / 12;
}
export function cutRadius(duration, time) {
  if (!(duration > 0 && time >= 0 && time <= duration && Number.isFinite(time) && Number.isFinite(duration)))
    throw new RangeError('Time outside the diamond');
  return Math.min(time, duration-time);
}
export function canSignal([x,y,t],[u,v,s]) {
  return s > t && Math.hypot(u-x,v-y) <= s-t;
}
export function estimate(count, density) {
  if (!Number.isInteger(count) || count < 0 || !Number.isFinite(density) || density <= 0)
    throw new RangeError('Expected a nonnegative count and a positive density');
  return Math.cbrt(12 * count / (Math.PI * density));
}

// Seeded Mulberry32. Use open-interval uniforms so log(u) is finite.
function randomSource(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let x = Math.imul(seed ^ seed >>> 15, seed | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) / 4294967296 + 0.5 / 4294967296;
  };
}

// Exponential arrivals on a density axis give nested Poisson samples.
// A half-cone's volume scales as distance from the tip cubed. Conditional
// on time, the disk's cumulative area scales as radius squared.
export function sprinkle(duration, density, seed) {
  const mean = density * volume(duration);
  if (!Number.isFinite(mean) || mean < 0 || mean > 1000 || !Number.isInteger(seed))
    throw new RangeError('Choose a finite mean between 0 and 1000 and an integer seed');
  const random = randomSource(seed), points = [];
  for (let arrival = -Math.log(random()); arrival < mean; arrival -= Math.log(random())) {
    const r = duration / 2 * Math.cbrt(random());
    const t = random() < .5 ? r : duration-r;
    points.push(polar(r * Math.sqrt(random()), turn * random(), t));
  }
  return points;
}

const steps = [
  {
    title:'How far can a reply come from?',
    body:`<p>You stay still in flat spacetime. You send a flash at 0 seconds and switch off your receiver at 4 seconds. Where could someone have seen the flash and still sent a reply in time?</p>
      <p>Time runs upward. Each horizontal slice shows two directions in space. A <strong>light-second</strong> is the distance light travels in one second.</p>
      <p>Slide the bright disk up. It shows where a relay could send its reply at that instant. A relay 1 light-second away receives the flash at 1 second. It can wait until 3 seconds and still reply just in time.</p>
      <p>Waiting is why the disk is filled. Stacking the disks makes a <strong>causal diamond</strong>.</p>`,
    challenge:{
      prompt:'When can the most distant relay reply?',
      answers:[
        ['At 1 second','A reply has ample time, but the outgoing flash has only traveled 1 light-second.'],
        ['At 2 seconds','Exactly. Light can travel 2 light-seconds each way, using all 4 seconds.'],
        ['At 4 seconds','The receiver is closing. Only a relay beside you could answer then.']
      ], correct:1
    }
  },
  {
    title:'Can A reach B?',
    body:`<p>Both events lie inside the diamond. A occurs at 1.5 seconds, B at 2.5 seconds. A signal from A has <strong>one second</strong> to reach B.</p>
      <p>Move B away. Compare the actual distance with how far light can travel. Try turning the picture until A and B look close. Does the answer change?</p>
      <p>Two events can share a past and a future while neither can reach the other. Causal set theory starts with events and a record of who can signal to whom. That record is called a <strong>causal order</strong>.</p>
      <details><summary>Can the order alone fix the scale?</summary><p>Double every distance and every duration. The rule “can light cover this distance in the time available?” still gives the same answers. We need another clue to tell these two worlds apart.</p></details>`,
    challenge:{
      prompt:'At exactly 1 light-second apart, what can get there?',
      answers:[
        ['A light signal','Yes. At the limiting distance the interval is called null. A slower messenger would arrive late.'],
        ['Even a slow messenger','A messenger at half light speed covers only half a light-second in the available second.'],
        ['Nothing','Light covers the full distance in precisely the time available.']
      ], correct:0
    }
  },
  {
    title:'Measure the whole diamond',
    body:`<p>Call the elapsed time on your clock <strong>τ</strong> (tau). At time <em>t</em> the disk radius is the smaller of <em>t</em> and <em>τ − t</em>. Use units where light speed is one.</p>
      <p>Each half is a cone with radius and height τ/2. Multiply its base area by its height, divide by three, then double it for both halves.</p>
      <math display="block"><mi>V</mi><mo>=</mo><mn>2</mn><mo>·</mo><mfrac><mrow><mi>π</mi><msup><mrow><mo>(</mo><mi>τ</mi><mo>/</mo><mn>2</mn><mo>)</mo></mrow><mn>3</mn></msup></mrow><mn>3</mn></mfrac><mo>=</mo><mfrac><mrow><mi>π</mi><msup><mi>τ</mi><mn>3</mn></msup></mrow><mn>12</mn></mfrac></math>
      <p>That spacetime volume counts area times time. Try doubling τ from 2 to 4 seconds.</p>
      <details><summary>What if space had just one direction?</summary><p>Every slice would be a line segment. The diamond would be two triangles, each of base τ and height τ/2. In 1 + 1 dimensions their combined area is τ²/2. Here we have 2 + 1 dimensions, so the cubic rule applies.</p></details>`,
    challenge:{
      prompt:'How does the volume change when τ doubles?',
      answers:[
        ['It quadruples','That accounts for the disk area. The stack of disks also lasts twice as long.'],
        ['It doubles','The duration doubles, and each of two spatial directions doubles as well.'],
        ['It grows eightfold','Yes. Two spatial directions and time each contribute a factor of two.']
      ], correct:2
    }
  },
  {
    title:'Trade the ruler for a count',
    body:`<p>Scatter events uniformly through the diamond. Give disjoint regions independent random counts. Physicists call this <strong>Poisson sprinkling</strong>.</p>
      <p>Density <strong>ρ</strong> (rho) sets the average number of events per square light-second per second. Multiply it by the volume V to predict the mean count <strong>ρV</strong>.</p>
      <p>Sprinkle again. The two tips stay fixed and are excluded from the count. Watch how the number fluctuates around the mean.</p>
      <details><summary>What is random here?</summary><p>For mean μ = ρV, the probability of exactly n events is e<sup>−μ</sup> μ<sup>n</sup>/n!, where n! multiplies the integers from 1 through n and 0! = 1. The count has standard deviation √μ. The simulator uses a repeatable pseudorandom sequence.</p></details>`,
    challenge:{
      prompt:'Two equal diamonds give different counts. What changed?',
      answers:[
        ['The geometry must differ','Equal spacetime volumes have the same expected count. A single draw can fall above or below it.'],
        ['The random sample','Yes. Even at a fixed density and volume the count fluctuates.']
      ], correct:1
    }
  },
  {
    title:'Read time from the dots',
    body:`<p>Now hide the clock. You know the density ρ and count N events between the tips. Replace the expected count in ρπ τ³/12 with N and solve for time. The hat marks an estimate.</p>
      <math display="block"><mover accent="true"><mi>τ</mi><mo>^</mo></mover><mo>=</mo><mroot><mfrac><mrow><mn>12</mn><mi>N</mi></mrow><mrow><mi>π</mi><mi>ρ</mi></mrow></mfrac><mn>3</mn></mroot></math>
      <p>The dots show the first trial. The strip below plots 100 simulated estimates. Repeated values overlap. The gold line is the true duration. Compare densities 1 and 16.</p>
      <p><strong>What remains open?</strong> We supplied a flat geometry to generate the events. Explaining how familiar spacetime could emerge from a quantum theory of causal sets is a much harder problem.</p>
      <details><summary>How accurate is this clock?</summary><p>For many events, a 3% change in count gives about a 1% change in its cube root. The fractional spread in the estimated time is approximately 1/(3√(ρV)). At small counts the estimate is biased low. A count of zero can occur even when time has passed.</p></details>`
  }
];

function batch(state) {
  const {duration, density, seed} = state;
  return Array.from({length:100}, (_, i) => {
    const n = sprinkle(duration,density,seed+i).length;
    return estimate(n,density);
  });
}

function mount({canvas,controls,caption,step,state,redraw}) {
  state.duration ??= 4;
  state.seed ??= 310;
  state.density ??= 1;
  state.cut ??= 1;
  state.gap ??= 1.4;
  const cam = state.cam ??= {yaw:-.58,pitch:.36};
  const range = [
    ['cut','Time of reply',0,4,.1],
    ['gap','Distance from A to B',.5,1.9,.1],
    ['duration','Clock duration',2,4,.1]
  ][step];
  if (range) {
    const [key,name,min,max,increment] = range;
    controls.innerHTML = `<label for="diamond-${key}">${name} <output for="diamond-${key}"></output></label>
      <input id="diamond-${key}" type="range" min="${min}" max="${max}" step="${increment}" value="${state[key]}">`;
  } else {
    controls.innerHTML = `<div role="group" aria-label="Sprinkling density">
      ${[1,4,16].map(n=>`<button type="button" data-density="${n}" aria-label="Density ${n}">ρ = ${n}</button>`).join('')}
      <button type="button" data-sprinkle>${step===3?'Sprinkle again':'New 100 trials'}</button></div>`;
  }
  const slider = controls.querySelector('input');
  const densities = [...controls.querySelectorAll('[data-density]')];
  let points, estimates;
  function refresh() {
    const {duration,density,seed,gap,cut} = state;
    if (slider) {
      const value = Number(slider.value).toFixed(1) + (step===1?' light-s':' s');
      controls.querySelector('output').textContent = value;
      slider.setAttribute('aria-valuetext', value.replace(' light-s',' light-seconds').replace(/ s$/, ' seconds'));
    }
    for (const button of densities) button.setAttribute('aria-pressed',String(density===Number(button.dataset.density)));
    const fmt = n => n.toFixed(2);
    if (step===0) {
      caption.textContent = `At ${cut.toFixed(1)} s, the farthest possible reply comes from ${cutRadius(4,cut).toFixed(1)} light-seconds away.`;
    } else if (step===1) {
      const allowed = canSignal([-.5,0,1.5],[gap-.5,0,2.5]);
      caption.textContent = allowed ? gap===1 ? 'Light from A reaches B just in time.' :
        `A can reach B. Light has ${(1-gap).toFixed(1)} seconds to spare.` :
        `A cannot reach B. Light would arrive ${(gap-1).toFixed(1)} seconds late.`;
    } else if (step===2) {
      caption.textContent = `Volume = ${fmt(volume(duration))} square light-seconds × seconds. The dotted outline marks 4 seconds.`;
    } else {
      points = sprinkle(duration,density,seed);
      const n = points.length;
      if (step===3) {
        caption.textContent = `Count ${n} · Expected ${fmt(density*volume(duration))} · Duration ${duration.toFixed(1)} s`;
      } else {
        estimates = batch(state);
        const mean = estimates.reduce((a,b)=>a+b) / estimates.length;
        const spread = Math.sqrt(estimates.reduce((a,b)=>a+(b-mean)**2,0) / estimates.length);
        caption.textContent = `First trial · ${n} events give ${fmt(estimates[0])} s. True time ${duration.toFixed(1)} s. Standard deviation across 100 trials ${fmt(spread)} s.`;
      }
    }
    canvas.setAttribute('aria-label',`Causal diamond, time upward from emission to reception. ${caption.textContent} Drag or use arrow keys to turn. Home resets the view.`);
  }
  if (slider) slider.oninput = () => {state[range[0]]=Number(slider.value);refresh();redraw()};
  for (const button of densities) button.onclick = () => {state.density=Number(button.dataset.density);refresh();redraw()};
  const next = controls.querySelector('[data-sprinkle]');
  if (next) next.onclick = () => {state.seed+=step===3?1:100;refresh();redraw()};
  canvas.tabIndex=0;
  canvas.style.touchAction='none';
  canvas.style.cursor='grab';
  canvas.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Home');
  function rotate(yaw,pitch) {
    cam.yaw=yaw%turn;
    cam.pitch=Math.max(.05,Math.min(.72,pitch));
    redraw();
  }
  let drag;
  canvas.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,...cam};
  };
  canvas.onpointermove=e=>{
    if (drag?.id===e.pointerId && canvas.hasPointerCapture(e.pointerId))
      rotate(drag.yaw+(drag.x-e.clientX)*.012, drag.pitch+(e.clientY-drag.y)*.008);
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
    if(e.key==='Home') rotate(-.58,.36);
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))
      rotate(cam.yaw+.14*((e.key==='ArrowLeft')-(e.key==='ArrowRight')),cam.pitch+.07*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  refresh();
  return (ctx,w,h)=>draw(ctx,w,h,step,state,points,estimates);
}

// Orthographic rendering of the actual events (x,y,t), with their origin
// translated to the waist. The camera never enters a causal comparison.
function draw(c,w,h,step,state,points,estimates) {
  const {cam,cut,gap} = state;
  const duration = step<2 ? 4 : state.duration;
  const height = h-(estimates?60:0);
  const half = duration/2;
  const scale = Math.min(w/2-13,(height/2-22)/Math.cos(cam.pitch)) / (step===2 ? 2 : half);
  const at = point=>{
    const [x,y,d]=project(point,cam);
    return [w/2+scale*x,height/2+scale*y,d];
  };
  const ring = (r,z)=>Array.from({length:101},(_,j)=>polar(r,j*turn/100,z));
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  function path(points,color,width=1,dash=[],fill) {
    c.beginPath();
    for(const p of points) {
      const [x,y]=at(p);
      c.lineTo(x,y);
    }
    if(fill){c.fillStyle=fill;c.fill()}
    c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();
  }
  function point(p,color,size=4) {
    const [x,y]=at(p);
    const glow=c.createRadialGradient(x,y,0,x,y,size*5);
    glow.addColorStop(0,fade(color,.6));glow.addColorStop(1,fade(color,0));
    c.fillStyle=glow;c.fillRect(x-5*size,y-5*size,10*size,10*size);
    c.beginPath();c.arc(x,y,size,0,turn);c.fillStyle=color;c.fill();
    c.beginPath();c.arc(x,y,.46*size,0,turn);c.fillStyle=white;c.fill();
  }
  function label(text,p,offset,color=white) {
    const [x,y]=at(p);
    c.font='600 12px Inter, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=4;c.strokeStyle='#071322';c.strokeText(text,x,y+offset);
    c.fillStyle=color;c.fillText(text,x,y+offset);
  }
  const p=[0,0,-half], q=[0,0,half];
  if (step===2) {
    path(ring(2,0),fade(ice,.48),1,[1,4]);
    for (let j=0;j<8;j++)path([[0,0,-2],polar(2,turn*j/8,0),[0,0,2]],fade(ice,.34),1,[1,4]);
  }
  path([p,q],fade(white,.56),1,[2,4]);
  for (const sign of [-1,1]) {
    const color=sign<0?mint:ice;
    const tip=[0,0,sign*half], [tx,ty]=at(tip);
    const wash=c.createLinearGradient(tx,ty,w/2,height/2);
    wash.addColorStop(0,fade(color,.26));wash.addColorStop(1,fade(color,.045));
    for(let j=0;j<36;j++){
      const a=turn*j/36, b=turn*(j+1)/36;
      const ray=polar(half,a,0);
      const near=at(ray)[2]>0;
      path([tip,ray,polar(half,b,0)],fade(color,.055),.5,[],wash);
      path([tip,ray],fade(color,near?.33:.14),j%3===0?1:.55);
    }
    for(let i=1;i<12;i++)path(ring(half*i/12,sign*half*(1-i/12)),fade(color,.26),.65);
  }
  const rim=ring(half,0);
  path(rim,fade(gold,.13),6);
  path(rim,gold,1.4);
  if(step===0 || step===2){
    const r=step===0?cutRadius(4,cut):half;
    const z=step===0?cut-half:0;
    const stop=[r,0,z];
    if(step===0){
      path(ring(r,z),white,1.6,[],fade(mint,.20));
      path([p,stop,q],mint,1.8);
    }
    path([[0,0,z],stop],white,1.2,[3,3]);
    point(stop,white,3.3);
  } else if (step===1) {
    const a=[-.5,0,-.5],b=[gap-.5,0,.5];
    const allowed=canSignal(a,b),color=allowed?mint:gold;
    path([a,b],color,2.2,allowed?[]:[4,5]);
    point(a,white,5);point(b,color,5);
    label('A',a,16);label('B',b,-16,color);
  } else {
    const size = points.length>100?1.65:points.length>40?2.25:3;
    const events=points.map(([x,y,t])=>[x,y,t-half]);
    events.sort((a,b)=>at(a)[2]-at(b)[2]);
    for(const event of events)point(event,mint,size*(1+.32*at(event)[2]/half));
  }
  for(const [title,tip,offset] of [['Send',p,14],['Deadline',q,-14]]){
    point(tip,gold,4);label(title,tip,offset,gold);
  }
  if(estimates){
    const limit=Math.max(6,2*Math.ceil(Math.max(...estimates)/2));
    const x=t=>22+(w-44)*t/limit;
    const y=h-32;
    c.setLineDash([]);c.lineWidth=1;c.strokeStyle=fade(ice,.4);
    c.beginPath();c.moveTo(x(0),y);c.lineTo(x(6),y);c.stroke();
    for(const t of estimates){
      c.fillStyle=fade(mint,.3);c.fillRect(x(t)-1,y-7,2,14);
    }
    c.fillStyle=gold;c.fillRect(x(duration)-1,y-15,2,30);
    c.font='12px Inter, sans-serif';c.fillStyle=ice;
    for(let t=0;t<=limit;t+=2)c.fillText(t+' s',x(t),y+23);
  }
  c.restore();
}

export default {
  id:'diamond', title:'Can you build a clock from events?',
  teaser:'Send a flash, trace the possible replies and estimate elapsed time by counting dots.',
  status:'Exact flat geometry · Poisson simulation', steps, mount,
  sources:[
    ['Bombelli, Lee, Meyer & Sorkin · Space-time as a causal set','https://doi.org/10.1103/PhysRevLett.59.521'],
    ['Johnston · Embedding causal sets, equations 5–6','https://arxiv.org/abs/2111.09331'],
    ['Bombelli, Henson & Sorkin · Random sprinklings and Lorentz symmetry','https://arxiv.org/abs/gr-qc/0605006']
  ],
  links:[
    ['Practice with light cones','practice.html#cones'],
    ['Follow a flash in curved spacetime','labs/?lab=collapse'],
    ['Special relativity · Part I','watch.html?part=1&chapter=10&guided=1']
  ]
};
