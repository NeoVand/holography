import {Scene, fade, mint, gold, white, ice, tau, sample} from './space.js';

// Parallel arms. The near separation is d. Each mass can move transversely
// by sqrt(3) d, so the long diagonal is 2d. Locations are in units of d.
export const paths = [0,1].map(lab => [0,1].map(i =>
  [lab-.5, (i-.5)*Math.sqrt(3), 0]));
const pairs = ['00','01','10','11'];
export const nearTime = Math.PI * 1.054571817e-34 * 1e-4 / (6.67430e-11 * 1e-28);

// time = T / T*, shifts are in radians, noise is the fraction of I_4 / 4.
// Compare with a fixed target at T* after undoing the local phase changes.
export function spinPair(time, shiftA=0, shiftB=0, noise=0) {
  if (![time,shiftA,shiftB,noise].every(Number.isFinite) || time<0 || time>2 || noise<0 || noise>1)
    throw new RangeError('Choose a duration in [0,2], finite phases and a noise fraction in [0,1].');
  const branches = pairs.map(([i,j])=>{
    const a=paths[0][i], b=paths[1][j];
    const distance=Math.hypot(...a.map((x,k)=>x-b[k]));
    const initial=i*shiftA+j*shiftB;
    return {a,b,distance,initial,phase:initial+Math.PI*time/distance};
  });
  const [p,q,r,s] = branches.map(b=>b.phase);
  const delta=p+s-q-r;
  const idealConcurrence=Math.abs(Math.sin(delta/2));
  const fidelity=(1-noise)*Math.cos((delta-Math.PI)/4)**2+noise/4;
  // Leave the exact boundary inconclusive despite roundoff in cos(pi/4)^2.
  return {branches,delta,idealConcurrence,fidelity,certified:fidelity>.5+1e-12};
}

const steps = [
  {
    title:'Two masses, four possibilities',
    body:`<p>Place a tiny mass in each of two labs, A and B. Give each mass two possible locations, labelled 0 and 1. A spin, a quantum system with two distinguishable settings, keeps track of which path goes with which setting.</p>
      <p>Start each mass in an equal <strong>superposition</strong>. Both alternatives contribute to a single quantum state and can interfere. At the start the two labs are independent.</p>
      <p>Select <strong>00</strong>, then <strong>01</strong>. The first digit picks A’s location and the second picks B’s. Compare the two distances in micrometres (μm). All four possibilities remain in the state.</p>
      <details><summary>Why exactly twice as far?</summary><p>The labs are separated by a distance d. Each pair of paths is √3 d apart. For different path numbers the diagonal measures √(d² + 3d²) = 2d. Choosing a pair here just highlights one term in the state. All four terms are present.</p></details>`,
    challenge:{prompt:'Which pair has the same separation as 01?',answers:[
      ['11','Both masses move together in 11, leaving the short gap.'],
      ['10','Interchanging the two path numbers gives the other long diagonal.'],
      ['00','The two zeros are opposite each other across the short gap.']
    ],correct:1}
  },
  {
    title:'Watch an invisible angle turn',
    body:`<p>Each possibility has a <strong>quantum amplitude</strong>. Picture an arrow whose length squared gives the probability of seeing that pair of path labels. Four equally likely pairs mean four arrows of length ½, since (½)² = ¼.</p>
      <p>The arrow’s angle is its <strong>phase</strong>. Hold the masses still. Gravity turns the arrow at a rate inversely proportional to their separation. Our clock unit T<sub>★</sub> is the time for the nearer pair to turn halfway around.</p>
      <p>Set the hold time to 1 T<sub>★</sub>. Compare <strong>00</strong> with <strong>01</strong>. A half turn is π radians.</p>
      <details><summary>From energy to angle</summary><p>For equal masses m at separation r, Newton’s potential energy is V = −Gm²/r. G is Newton’s constant. An energy V held for time T contributes the phase −VT/ℏ, where ℏ is the reduced Planck constant. The two minus signs give φ = Gm²T/(ℏr).</p><p>Setting φ = π at r = d gives T<sub>★</sub> = πℏd/(Gm²). At m = 10<sup>−14</sup> kg and d = 100 micrometres this is about 4.96 seconds. We neglect motion, interactions during splitting and recombination, and environmental noise.</p></details>`,
    challenge:{prompt:'At fixed time, doubling the distance does what to the accumulated angle?',answers:[
      ['Halves it','The energy magnitude and the turning rate both halve.'],
      ['Quarters it','The inverse square applies to force. Here the angle comes from potential energy, which varies as 1/r.']
    ],correct:0}
  },
  {
    title:'Which angle survives a reset?',
    body:`<p>Read each spiral from bottom to top. Height is elapsed time, with a faint ring every half clock unit. Each arrow turns in a horizontal plane. Their lengths are equal, though the tilted view makes some look shorter.</p>
      <p>Turn the <strong>A1 offset</strong>. This changes the starting angle for every term with A on path 1. Watch 10 and 11 move together.</p>
      <p>Now add the short-path angles and subtract the long ones.</p>
      <p><strong>Δ = φ₀₀ + φ₁₁ − φ₀₁ − φ₁₀</strong></p>
      <p>The extra angle appears once with each sign, so it cancels. A change confined to B cancels too. Δ captures something the two labs cannot remove with their own phase settings.</p>
      <details><summary>Try the arithmetic</summary><p>At 1 T<sub>★</sub>, the angles in order 00, 01, 10, 11 are π, π/2, π/2, π. Add π/2 to A1. Now Δ = π + 3π/2 − π/2 − π = π. Adding a whole turn leaves the same arrow direction.</p></details>`
  },
  {
    title:'Wait twice as long',
    body:`<p>After the two paths in each lab rejoin, the phases can remain in the spins. If their joint pure state can be built by specifying a separate state for each spin, it is a <strong>product state</strong>. Otherwise the spins are entangled.</p>
      <p>For these four equal-length arrows, the degree of entanglement, called <strong>concurrence</strong>, is</p>
      <p><strong>C = |sin(Δ/2)|.</strong></p>
      <p>Try 0, 1 and 2 clock units. C = 0 means a product state. C = 1 means maximal entanglement. Letting gravity act for longer can undo what it just did.</p>
      <details><summary>Where does the sine come from?</summary><p>Call the four complex amplitudes aᵢⱼ. In a product state they factor as uᵢvⱼ, so the two products a₀₀a₁₁ and a₀₁a₁₀ coincide. Conversely, equality makes the two rows of the amplitude matrix proportional, so it factors.</p><p>For two pure qubits, C is twice the magnitude of the difference between those products. Each product is an arrow of length ¼ because multiplying complex numbers multiplies lengths and adds angles. Their angle difference is Δ. The distance between their tips is the chord 2 × ¼ × |sin(Δ/2)|. Double that distance to get C.</p></details>`,
    challenge:{prompt:'At 2 T★ the four arrows point in two different directions. Can the spins still be independent?',answers:[
      ['No, the arrows must all agree.','Separate spin settings can produce different arrow directions. Look for a phase difference that survives both local resets.'],
      ['Yes, Δ is a full turn.','The signs +, −, −, + factor into (+, −) for A times (+, −) for B.']
    ],correct:1}
  },
  {
    title:'What could an experiment certify?',
    body:`<p>In the lab the spins can pick up noise. Use the perfectly entangled state at 1 T<sub>★</sub> as a target. Undo any local offsets. The <strong>fidelity F</strong> is the probability of passing a test for that target.</p>
      <p>Even a random mixture of independent preparations can score at most ½. A result securely above ½ certifies entanglement. A lower score leaves this test inconclusive.</p>
      <p>Here the spirals show the ideal preparation. Afterward, replace a fraction p of the pairs with completely random spins. Try 50% and 75% at 1 T<sub>★</sub>.</p>
      <details><summary>Why half? Why a quarter?</summary><p>For the target, testing A against any pure spin state succeeds with probability ½. Demanding that B pass a second test can only lower this. Thus the squared overlap with any product state is at most ½, and averaging preserves the bound.</p><p>The completely mixed pair assigns ¼ to every one of four orthogonal outcomes. In the ideal preparation the two short arrows and two long arrows give squared overlap cos²((Δ − π)/4) with the target. Weight the two cases to get F = (1 − p) cos²((Δ − π)/4) + p/4. This noise model is illustrative. Real experiments must estimate spin correlations over many runs and account for uncertainty.</p></details>`
  },
  {
    title:'Did gravity do it?',
    body:`<p>We’ve fixed the hold time at one clock unit and removed the noise. Try <strong>Neither</strong>, then compare <strong>Gravity</strong> and <strong>Stray force</strong>. We chose the stray interaction to give the same four phases. Can the spins tell the two stories apart?</p>
      <p>For initially independent systems, local operations and the exchange of classical messages cannot create entanglement. A positive witness would rule out that explanation, provided the labs truly began unentangled.</p>
      <p>Attributing the effect to gravity requires ruling out other interactions. To infer a quantum gravitational field we also need assumptions about <em>local mediation</em>. For example, each mass interacts only with a nearby field that carries the influence between labs. Detecting freely propagating gravitons remains a separate question.</p>
      <details><summary>What would you vary next?</summary><p>Change the masses, distances and hold time. Check that the phases follow the predicted scaling. Bound electromagnetic coupling and matter exchange independently. A joint two-body potential can reproduce the angles without specifying what carries the interaction from one lab to the other.</p></details>`,
    challenge:{prompt:'What does the calculation alone establish?',answers:[
      ['The assumed interaction can entangle these spins.','The phase calculation is conditional on a model. A measurement and careful controls would be needed to make a claim about nature.'],
      ['Only a gravitational field could produce this result.','Try the stray interaction. The same spin state can result from a different cause.']
    ],correct:0}
  }
];

function angle(x){
  const units=Number((x/Math.PI).toFixed(2));
  return units===0?'0':units===1?'π':units+'π';
}
const score = x=>Math.abs(x-.5)<.0005 && Math.abs(x-.5)>1e-12 ? x.toFixed(5) : x.toFixed(3);
function text(c,x,y,s,col=white,sz=12) {
  c.font='600 '+sz+'px Inter, sans-serif';
  c.fillStyle=col;
  c.textAlign='center'; c.textBaseline='middle';
  c.fillText(s,x,y);
}

// Project the physical bench with an orthographic camera. Dots mark possible
// packet centers. A separate, face-on dial keeps the arrow angle readable.
function bench(c,w,h,branch,selected,clock) {
  const s=new Scene(c,w,h,{yaw:.36,pitch:.82},{box:[.7,1.06,0],pad:32,backdrop:false});
  const rim=[[-.6,-1,0],[.6,-1,0],[.6,1,0],[-.6,1,0],[-.6,-1,0]];
  s.line(rim,fade(ice,.24),1,[],fade(ice,.045));
  for (let j=0;j<2;j++){
    const side=rim.slice(j,j+2);
    s.line([...side,...side.slice().reverse().map(([x,y])=>[x,y,-.07])],fade(ice,.28),1,[],fade(ice,.1));
  }
  for (let i=-5;i<=5;i++){
    s.line([[i*.12,-1,0],[i*.12,1,0]],fade(ice,.14));
    s.line([[-.6,i*.2,0],[.6,i*.2,0]],fade(ice,.14));
  }
  paths.forEach((row,i)=>{
    const col=i?gold:mint;
    s.line(row,fade(col,.6),1.3,[4,5]);
    row.forEach(p=>s.curve(u=>[p[0]+.13*Math.cos(tau*u),p[1]+.13*Math.sin(tau*u),0],fade(col,.35),1));
  });
  s.highlight([branch.a,branch.b],white,1.7);
  paths.forEach((row,i)=>row.forEach((p,j)=>{
    const col=i?gold:mint, active=Number(selected[i])===j;
    const [x,y]=s.at(p), r=s.scale*.097;
    c.save(); c.globalAlpha=active?1:.38;
    s.point(p,col,r);
    const sphere=c.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);
    sphere.addColorStop(0,white);sphere.addColorStop(.42,col);
    sphere.addColorStop(.87,i?'#98522a':'#08756c');sphere.addColorStop(1,col);
    c.fillStyle=sphere;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    c.restore();
    s.label(p,(i?'B':'A')+j,active?white:ice,0,(j?-1:1)*(r+15));
  }));
  if (clock) {
    const x=w/2,y=h/2,r=Math.min(h*.145,w*.12);
    c.beginPath(); c.arc(x,y,r,0,tau);c.fillStyle='#0b1828';c.fill();
    c.strokeStyle=ice;c.lineWidth=1.2;c.stroke();
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      const mark=t=>[x+t*r*Math.cos(a),y+t*r*Math.sin(a)];
      s.path([mark(i%6?.93:.84),mark(1)],fade(ice,.6),1);
    }
    const at=(a,t)=>[x+t*r*Math.cos(a),y-t*r*Math.sin(a)];
    const tip=at(branch.phase,.78);
    s.path([[x,y],tip],gold,2.5);
    s.path([at(branch.phase-.16,.57),tip,at(branch.phase+.16,.57)],gold,2);
  }
}

// One column per amplitude. The phase winds in the horizontal plane.
// Every top disk represents the same elapsed time, including T=0.
function spirals(c,w,h,data,time,step) {
  const cx=w/8, r=Math.min(cx*.74,h*.16), flat=.53;
  const top=(step>=4?52:42)+r*flat, floor=h-42-r*flat;
  const head=floor-(floor-top)*time/2;
  const s=new Scene(c,w,h,{yaw:0,pitch:Math.asin(flat)},{backdrop:false});
  const summary=step===2?'Δ = '+angle(data.delta):step===3?'Δ = '+angle(data.delta)+'     C = '+data.idealConcurrence.toFixed(3)
    :'F = '+score(data.fidelity)+(data.certified?'    >  ½':'    ≤  ½');
  text(c,w/2,15,summary,white,15);
  if(step>=4){
    const rail=x=>[w*(.16+.68*x),35];
    s.path([rail(0),rail(1)],fade(ice,.22),5);
    s.path([rail(.5),rail(1)],fade(mint,.58),5);
    s.path([[w/2,29],[w/2,41]],white,1.3);
    c.beginPath();c.arc(...rail(data.fidelity),4.5,0,tau);
    c.fillStyle=data.certified?mint:gold;c.fill();c.strokeStyle='#07101b';c.stroke();
    text(c,w*.16-12,35,'0',ice,11);text(c,w*.84+12,35,'1',ice,11);
  }
  for(let n=0;n<4;n++){
    const b=data.branches[n], col=n===0||n===3?mint:gold, x=(2*n+1)*cx;
    const p=(a,y,z=1)=>[x+z*r*Math.cos(a),y-z*flat*r*Math.sin(a)];
    const circle=y=>sample(72,t=>p(t*tau,y));
    const wash=c.createLinearGradient(x-r,0,x+r,0);
    wash.addColorStop(0,fade(col,.13));wash.addColorStop(.4,fade(col,.02));wash.addColorStop(1,fade(col,.09));
    c.fillStyle=wash;c.fillRect(x-r,head,2*r,floor-head);
    s.path([[x,floor],[x,top]],fade(ice,.43),1,[3,5]);
    for (let j=0;j<=4;j++)s.path(circle(top+(floor-top)*j/4),fade(col,.23),.9);
    s.path([p(0,floor,0),p(b.initial,floor)],fade(col,.54),1.2);
    for(let i=0;i<80;i++){
      const at=t=>p(b.initial+t*(b.phase-b.initial),floor+(head-floor)*t);
      const near=Math.sin(b.initial+i/80*(b.phase-b.initial))<0;
      s.path([at(i/80),at((i+1)/80)],fade(col,near?.94:.51),near?2.45:1.6);
    }
    s.path(circle(head),fade(col,.86),1.2,[],fade(col,.12));
    const tip=p(b.phase,head);
    s.path([[x,head],tip],col,2);
    s.path([p(b.phase-.21,head,.71),tip,p(b.phase+.21,head,.71)],col,2);
    c.beginPath();c.arc(...tip,3,0,tau);c.fillStyle=white;c.fill();
    text(c,x,h-27,pairs[n],col,14);
    text(c,x,h-10,angle(b.phase),white,w<380?11:13);
  }
}

function mount({canvas,controls,caption,step,state,redraw}){
  state.pair??='00';state.hold??=100;state.offset??=0;state.noise??=0;state.cause??='Gravity';
  const select=(key,options,name)=>'<div role="group" aria-label="'+name+'">'+options.map(v=>
    '<button type="button" data-choose="'+key+'" value="'+v+'">'+v+'</button>').join(' ')+'</div>';
  const range=(key,label,max,increment=1)=>'<label for="mass-'+key+'">'+label+' <output for="mass-'+key+'"></output></label>'+
    '<input type="range" id="mass-'+key+'" data-adjust="'+key+'" min="0" max="'+max+'" step="'+increment+'" value="'+state[key]+'">';
  controls.innerHTML=(step<2?select('pair',pairs,'Highlight path pair'):'')+
    (step>0 && step<5?range('hold','Hold time',200,2):'')+
    (step===2?range('offset','A1 offset',200,2):'')+
    (step===4?range('noise','White noise',100):'')+
    (step===5?select('cause',['Gravity','Stray force','Neither'],'Source of phase'):'');
  let data,time;
  function update(){
    time=step===5?1:step===0?0:state.hold/100;
    const offset=step===2?Math.PI*state.offset/100:0;
    data=spinPair(step===5 && state.cause==='Neither'?0:time,offset,0,step===4?state.noise/100:0);
    const values={hold:time.toFixed(2)+' T★',offset:angle(offset),noise:state.noise+'%'};
    for(const input of controls.querySelectorAll('input')){
      const val=values[input.dataset.adjust];
      input.setAttribute('aria-valuetext',val.replace('T★','clock units').replace('π',' times pi radians'));
      controls.querySelector('output[for="'+input.id+'"]').textContent=val;
    }
    for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String(state[b.dataset.choose]===b.value));
    const selected=data.branches[pairs.indexOf(state.pair)];
    const cert=data.certified?'Entanglement certified in the model.':'Inconclusive witness.';
    const phases=data.branches.map((b,i)=>pairs[i]+' at '+angle(b.phase)).join(', ');
    caption.textContent=[
      'Pair '+state.pair+' · '+Math.round(selected.distance*100)+' μm apart. Mint marks A, gold marks B.',
      'Pair '+state.pair+' · '+Math.round(selected.distance*100)+' μm · '+angle(selected.phase)+' radians after '+(nearTime*time).toFixed(2)+' s.',
      'Time runs upward. Mint angles add, gold angles subtract. Δ = '+angle(data.delta)+'.',
      'Offsets reset. Time runs upward. Ideal concurrence C = '+data.idealConcurrence.toFixed(3)+'.',
      'Ideal phases before noise. F = '+score(data.fidelity)+'. '+cert,
      state.cause+' · One clock unit, no noise. F = '+score(data.fidelity)+'. '+cert
    ][step];
    canvas.setAttribute('aria-label',caption.textContent+(step>=2?' Phase angles in radians, '+phases+'.':''));
    redraw();
  }
  for(const input of controls.querySelectorAll('input'))input.oninput=()=>{state[input.dataset.adjust]=Number(input.value);update()};
  for(const b of controls.querySelectorAll('button'))b.onclick=()=>{state[b.dataset.choose]=b.value;update()};
  update();
  return (c,w,h)=>{
    c.save();
    if(step<2) bench(c,w,h,data.branches[pairs.indexOf(state.pair)],state.pair,step===1);
    else spirals(c,w,h,data,time,step);
    c.restore();
  };
}

export default {
  id:'masses',title:'Can gravity entangle two masses?',
  teaser:'Follow four phase arrows and discover which part of the signal two independent clocks cannot erase.',
  status:'Proposed experiment · ideal phase model',steps,mount,
  sources:[
    ['Bose et al. · Spin witness','https://arxiv.org/abs/1707.06050'],
    ['Marletto & Vedral · Quantum mediation','https://arxiv.org/abs/1707.06036'],
    ['Wootters · Concurrence','https://arxiv.org/abs/quant-ph/9709029'],
    ['White et al. · Fidelity witnesses','https://arxiv.org/abs/quant-ph/0308115'],
    ['Galley, Giacomini & Selby · Assumptions','https://arxiv.org/abs/2012.01441'],
    ['Christodoulou et al. · Local field model','https://arxiv.org/abs/2202.03368']
  ],
  links:[['Practice complex phases','practice.html#phase'],['Try interference','practice.html#interference'],['Entanglement in the film','watch.html?part=1&chapter=9&guided=1']]
};
