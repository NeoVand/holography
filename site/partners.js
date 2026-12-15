import {Scene, fade, gold, mint, ice, white, sample} from './space.js';

const h = p => p <= 0 || p >= 1 ? 0 : -p*Math.log2(p) - (1-p)*Math.log2(1-p);
const rad = degrees => {
  if (!Number.isFinite(degrees) || degrees < 0 || degrees > 90)
    throw new RangeError('Expected a rotation from 0 to 90 degrees.');
  return degrees * Math.PI / 180;
};

// Basis order here is A, B, R. Only 100, 010 and 001 occur. After a full
// dephasing, either pair of digits uniquely identifies the classical outcome.
export function partners(degrees, coherent=true) {
  const theta = rad(degrees);
  const p = degrees===45 ? .5 : Math.sin(theta)**2;
  const a = h((1-p)/2), r = h(p/2);
  const lottery = 1 + h(p)/2;
  const ab = coherent ? r : lottery, br = coherent ? a : lottery;
  return {a, r, b:1, ab, br, withA:ab-a, withR:br-r};
}

// B, R₁, R₂ start in (000 + 111)/√2. Conditional on R₁=1, a real
// rotation sends |1> to sin θ |0> + cos θ |1>. R₂'s two possible vectors
// have overlap sin θ, so their equal mixture has eigenvalues (1±sin θ)/2.
export function decodePartner(degrees) {
  const r2 = h((1+Math.sin(rad(degrees)))/2);
  return {r2, withOne:r2-1, withBoth:-1};
}

const steps = [
  {
    title:'Where is B’s partner?',
    body:`<p>Imagine three one-qubit memories, A, B and R. At 0°, A and B form a Bell pair. We flipped one digit compared with the <a href="#bell/2">first puzzle</a>, so they always give opposite digits when read along Z. R just holds a zero.</p>
      <p>The graph shows <strong>entropy</strong>, a measure of how mixed each memory is. A qubit in a definite pure state has zero entropy. A qubit that gives a fair split along every axis has one bit.</p>
      <p>Slide to 90°. Now B and R form the pair. Watch the middle curve as you drag the graph to tilt it. B stays one bit above the floor. Even a perfect test on B alone misses the change.</p>
      <details><summary>How does the dial prepare the state?</summary>
      <p>Read the digits in A, B, R order. The dial sets the angle θ in this superposition.</p>
      <math display="block"><mfrac><mrow><mo>|</mo><mn>010</mn><mo>⟩</mo><mo>+</mo><mi>cos</mi><mi>θ</mi><mo>|</mo><mn>100</mn><mo>⟩</mo><mo>+</mo><mi>sin</mi><mi>θ</mi><mo>|</mo><mn>001</mn><mo>⟩</mo></mrow><msqrt><mn>2</mn></msqrt></mfrac></math>
      <p>Square each coefficient for the chance of that string. Only 010 has B = 1. Its chance stays ½. The other two strings have different A,R records from 010, so tracing out A and R removes every off-diagonal entry of B’s state.</p></details>`,
    challenge:{prompt:'Can a measurement on B alone tell you which end of the dial you chose?',correct:1,
      answers:[['Yes, by changing basis','The full state of B is the same in every basis. Its density matrix is half the identity.'],['No, even in a new basis','B has the same maximally mixed state at both ends. The difference lives in joint measurements.']]}
  },
  {
    title:'A packet that removes a bit',
    body:`<p>Set the angle to 0°. You have A. Its entropy S(A) is one bit. Now someone hands you B. Together AB form a pure state with entropy zero.</p>
      <p>The change, <strong>zero minus one</strong>, is called the quantum conditional entropy of B given A.</p>
      <math display="block"><mi>S</mi><mo>(</mo><mi>B</mi><mo>|</mo><mi>A</mi><mo>)</mo><mo>=</mo><mi>S</mi><mo>(</mo><mi>A</mi><mi>B</mi><mo>)</mo><mo>−</mo><mi>S</mi><mo>(</mo><mi>A</mi><mo>)</mo></math>
      <p>The difference can be negative even though both entropies are positive or zero. Move to 90°. A now holds a definite zero, so adding B <em>increases</em> entropy by one bit.</p>`
  },
  {
    title:'Can both collectors win?',
    body:`<p>Two collectors have different memories. One has A, the other R. For each, ask how much the entropy would change if they received B. These are two possible experiments on fresh preparations.</p>
      <p>Try to put both markers below the zero plane. At 45° both changes vanish. B itself still has one bit of entropy.</p>
      <details><summary>Why are the changes opposite?</summary>
      <p>In a pure state, a part and its complement have equal entropy. So S(AB) = S(R) and S(BR) = S(A). The two changes are S(R) − S(A) and its negative.</p>
      <p>To compute either number, use h(p) = −p log₂ p − (1 − p) log₂(1 − p), with 0 log₂ 0 taken as zero. The chances of reading a 1 are cos²(θ)/2 on A and sin²(θ)/2 on R. Their density matrices are diagonal, so applying h gives their entropies.</p></details>`,
    challenge:{prompt:'At 45°, what does a zero change mean?',correct:0,
      answers:[['S(AB) equals S(A)','Exactly. Both are about 0.811 bits. Adding B leaves the entropy unchanged.'],['B has become pure','B is still maximally mixed. The zero belongs to a difference of two entropies.'],['A and B have no correlations','For independent systems the entropy would increase by S(B), which is one bit here.']]}
  },
  {
    title:'Does the rule survive noise?',
    body:`<p>At 45°, switch to <strong>Lottery</strong>. We now draw 010, 100 or 001 with the same probabilities as before. Each memory separately looks identical to its quantum counterpart. The pair entropies change.</p>
      <p>Even for a mixed state, three distinct quantum registers obey <strong>weak monotonicity</strong>.</p>
      <math display="block"><mi>S</mi><mo>(</mo><mi>B</mi><mo>|</mo><mi>A</mi><mo>)</mo><mo>+</mo><mi>S</mi><mo>(</mo><mi>B</mi><mo>|</mo><mi>R</mi><mo>)</mo><mo>≥</mo><mn>0</mn></math>
      <p>The sum can rise above zero. Both changes can never be negative together as long as A and R are separate registers. They may be correlated.</p>
      <details><summary>Check the lottery and the general proof</summary>
      <p>At 45° the chances are ½, ¼ and ¼. Either pair of digits identifies the draw, so each pair has 1.5 bits of entropy. Subtract 0.811 bits for either single collector to get about +0.689 bits.</p>
      <p>For the general result, add a memory E that makes the whole ABRE state pure. Strong subadditivity says that giving E to A cannot increase conditional entropy, so S(B|A) ≥ S(B|AE). By purity, S(BAE) = S(R) and S(AE) = S(BR). Subtracting gives S(B|AE) = −S(B|R).</p></details>`
  },
  {
    title:'What does a horizon demand?',
    body:`<p>Collect the radiation escaping from a black hole. Call your collection R and plot its entropy as each packet arrives. The graph over time is the <strong>Page curve</strong>.</p>
      <p>On a falling stretch, choose a late packet B that lowers the collection’s entropy. That requires <strong>S(B|R) &lt; 0</strong>.</p>
      <p>A smooth horizon in the usual quantum field description gives B a nearly purifying interior partner A. This asks for <strong>S(B|A) &lt; 0</strong> too. Try satisfying each requirement in turn.</p>
      <p>Almheiri, Marolf, Polchinski and Sully (AMPS) exposed a conflict. The entropy theorem rules out the two demands <em>together</em> for separate registers. This three-qubit model illustrates the logic. It leaves the physics of the horizon open.</p>
      <details><summary>Where does the falling curve come from?</summary>
      <p>A Page curve tracks the entropy of all radiation collected over time. Imagine a pure initial state, unitary evolution and complete evaporation with only the radiation left. The final radiation must be pure. If its entropy rose at first, it must come down again. A decrease over a stretch need not mean a decrease for every single quantum.</p>
      <p>Our angle compares possible states at one stage of evaporation. It does not track time. For the horizon argument we idealize an outgoing field mode and its interior partner as two qubits in a Bell pair.</p></details>`,
    challenge:{prompt:'If adding B to R removes 0.4 bits, what must adding it to a separate A do?',correct:1,
      answers:[['Remove at least 0.4 bits','That would make the sum negative. Weak monotonicity requires the other change to offset the decrease.'],['Add at least 0.4 bits','The two changes must sum to at least zero. This conclusion holds even for a mixed state.'],['Add exactly 0.4 bits','A pure three-register state saturates the bound. A mixed state can have a strictly positive sum.']]}
  },
  {
    title:'Count the same memory twice',
    body:`<p>Change one assumption. R now consists of two qubits, R₁ and R₂. Encode B’s partner in them jointly. Start at 0° with the state (|000⟩ + |111⟩)/√2 in B, R₁, R₂ order.</p>
      <p>Slide the decoder to 90°. It turns 111 into 110, leaving 000 alone. Now B and R₁ form a Bell pair and R₂ holds zero. <strong>Both changes are negative.</strong> R₁ is part of R, so these two collectors would need the same memory.</p>
      <p>In some semiclassical models of evaporation, an interior region called an <em>island</em> can be encoded in radiation. Counting it again as a separate register would make a similar mistake. How the full interior emerges for realistic black holes remains open.</p>
      <details><summary>Follow the decoder through one angle</summary>
      <p>When R₁ is 1, rotate R₂ so that |1⟩ becomes cos θ |1⟩ + sin θ |0⟩. When R₁ is 0, do nothing. The entire operation acts within R, so S(B|R) stays at −1 bit.</p>
      <p>R₂ is an equal mixture of two states with overlap sin θ. Its eigenvalues are (1 ± sin θ)/2. The whole state is pure, so S(BR₁) = S(R₂). Subtract S(R₁) = 1 bit to get the other curve.</p></details>`,
    challenge:{prompt:'At 90°, how many independent Bell pairs did we make?',correct:0,
      answers:[['One','The pair is B and R₁. Including the blank R₂ in the bookkeeping leaves that same pair intact.'],['Two','The labels R₁ and R overlap. Access to R already includes access to R₁.']]}
  }
];

const signed = x => (Math.abs(x)<.0005 ? '0.000' : (x<0?'−':'+')+Math.abs(x).toFixed(3));

// The depth tracks identify which systems enter each entropy. Height is
// in bits, the horizontal coordinate is the preparation or decoding angle.
function draw(c,w,h,step,current,coherent,view) {
  const first = step < 2, decoder = step===5;
  const names = [
    ['S(A)','S(B)','S(R)'], ['S(A)','S(AB)'], ['S(B|A)','S(B|R)'], ['S(B|R₁)','S(B|R)']
  ][first ? step : decoder ? 3 : 2];
  const data = theta => {
    if(decoder){const q=decodePartner(theta);return [q.withOne,q.withBoth]}
    const q=partners(theta,coherent);
    return step===0?[q.a,q.b,q.r]:step===1?[q.a,q.ab]:[q.withA,q.withR];
  };
  const tracks = names.length===3 ? [gold,ice,mint] : [gold,mint];
  const n=tracks.length;
  const header = w>420?57:47, bottom=30;
  const s=new Scene(c,w,h-header-bottom,view,{y:header,pad:7,box:[1.72,.69,first?.67:1],backdrop:false});
  const at=(t,i,h)=>[3.14*(t/90-.5),.61*(1-2*i/(n-1)),first?1.26*(h-.5):h];
  const plane = (t,i)=>at(t,i,0);
  s.line([plane(0,0),plane(90,0),plane(90,n-1),plane(0,n-1)],'#88c6f073',1,[],'#8ccbf115');
  for(let i=0;i<=12;i++)s.line([plane(7.5*i,0),plane(7.5*i,n-1)],'#beeaff30',.8);
  for(let i=0;i<=6;i++)s.line([plane(0,i*(n-1)/6),plane(90,i*(n-1)/6)],'#beeaff30',.8);
  if(!first)s.label(plane(0,n-1),'0',ice,-13,0);
  const values=data(current);
  for(let i=0;i<n;i++){
    const color=tracks[i];
    const points=sample(90,u=>at(u*90,i,data(u*90)[i]));
    for(let k=0;k<90;k++){
      s.line([plane(k,i),points[k],points[k+1],plane(k+1,i)],null,0,[],fade(color,.135));
      if(k%5===0)s.line([plane(k,i),points[k]],fade(color,.22),.8);
    }
    s.line([plane(0,i),plane(90,i)],fade(color,.76),1.4,[4,3]);
    s.highlight(points,color,w>400?2.5:2);
  }
  s.line([plane(current,0),plane(current,n-1)],white,1.4);
  for(let i=0;i<n;i++){
    const hit=at(current,i,values[i]);
    s.line([plane(current,i),hit],white,1.35,[3,3]);
    s.point(plane(current,i),ice,2.3);
    s.point(hit,tracks[i],w>400?5.8:4.7);
  }
  c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<n;i++){
    const x=w*(i+.5)/n;
    c.fillStyle=tracks[i];
    c.font=(w>380?14:12)+'px Inter, sans-serif';
    c.fillText(names[i],x,12);
    c.font='700 '+(w>420?18:13)+'px Inter, sans-serif';
    c.fillText((first?values[i].toFixed(3):signed(values[i]))+' bits',x,header-13);
  }
  c.font='12px Inter,sans-serif';c.fillStyle=ice;
  for(const a of [0,45,90])c.fillText(a+'°',s.at(plane(a,(n-1)/2))[0],h-12);
}

function mount({canvas,controls,caption,step,state,redraw}) {
  const decoder=step===5;
  const slot=state[step]??={angle:[0,0,45,45,90,0][step],coherent:true};
  const view={yaw:-.34,pitch:.46};
  controls.innerHTML=`<label for="partner-angle">${decoder?'Decoder rotation':'Pair rotation'} <output for="partner-angle"></output></label>
    <input id="partner-angle" type="range" min="0" max="90" step="1" value="${slot.angle}">
    <div>${[0,45,90].map((a,i)=>`<button type="button" data-angle="${a}">${(decoder?['Encoded','Halfway','Decoded']:['AB end','Balance','BR end'])[i]}</button>`).join('')}</div>
    ${step===3?'<div><button type="button" data-coherence="1">Superposition</button><button type="button" data-coherence="0">Lottery</button></div>':''}`;
  const slider=controls.querySelector('input'), output=controls.querySelector('output');
  function update() {
    output.textContent=slot.angle+'°';
    slider.value=slot.angle;
    slider.setAttribute('aria-valuetext',slot.angle+' degrees');
    controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(
      b.hasAttribute('data-angle')?Number(b.dataset.angle)===slot.angle:Number(b.dataset.coherence)===Number(slot.coherent))));
    const q=partners(slot.angle,slot.coherent), d=decodePartner(slot.angle);
    const numbers = step===0 ? `S(A) = ${q.a.toFixed(3)}, S(B) = 1, S(R) = ${q.r.toFixed(3)} bits.`
      : step===1 ? `S(AB) − S(A) ≈ ${q.ab.toFixed(3)} − ${q.a.toFixed(3)} ≈ ${signed(q.withA)} bits.`
      : decoder ? `Adding B to R₁ changes entropy by ${signed(d.withOne)} bits. For all of R the change is −1 bit.`
      : `With A, ${signed(q.withA)} bits. With R, ${signed(q.withR)} bits. Sum ${slot.coherent?'= 0':'≈ '+(q.withA+q.withR).toFixed(3)} bits.`;
    const hint=step<2?'Height gives entropy.':decoder?'R includes R₁.':'Below the plane means adding B lowers entropy.';
    caption.textContent=numbers+' '+hint;
    canvas.setAttribute('aria-label',`${slot.angle}°. ${numbers} ${hint} Drag or use arrow keys to tilt. Home resets the view.`);
  }
  slider.oninput=()=>{slot.angle=Number(slider.value);update();redraw()};
  controls.querySelectorAll('button').forEach(b=>b.onclick=()=>{
    if(b.hasAttribute('data-angle'))slot.angle=Number(b.dataset.angle);
    else slot.coherent=b.dataset.coherence==='1';
    update();redraw();
  });
  // Keep the two tracks legible and increasing from left to right.
  const tilt=(yaw,pitch)=>{
    view.yaw=Math.min(.75,Math.max(-.75,yaw));
    view.pitch=Math.min(.86,Math.max(.25,pitch));
    redraw();
  };
  canvas.tabIndex=0;
  canvas.style.touchAction='pan-y';
  canvas.style.cursor='grab';
  let origin;
  canvas.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    origin={id:e.pointerId,x:e.clientX,y:e.clientY,...view};
  };
  canvas.onpointermove=e=>{
    if(e.pointerId===origin?.id)tilt(origin.yaw+(e.clientX-origin.x)*.006,origin.pitch+(e.clientY-origin.y)*.006);
  };
  canvas.onlostpointercapture=()=>{origin=null};
  canvas.onkeydown=e=>{
    if(e.key==='Home')tilt(-.34,.46);
    else if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))
      tilt(view.yaw+.08*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),view.pitch+.07*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
    else return;
    e.preventDefault();
  };
  update();
  return (ctx,w,h)=>draw(ctx,w,h,step,slot.angle,slot.coherent,view);
}

export default {
  id:'partners', title:'Can one qubit have two partners?',
  teaser:'Try to lower two entropies at once. Then change who holds the memory.',
  status:'Exact toy model · Conditional horizon argument',
  steps, mount,
  sources:[
    ['Lieb & Ruskai · Strong subadditivity','https://doi.org/10.1063/1.1666274'],
    ['Linden & Winter · Weak monotonicity, §2','https://arxiv.org/abs/quant-ph/0406162'],
    ['Almheiri et al. · The firewall argument, Eq. 2.3','https://arxiv.org/abs/1207.3123'],
    ['Penington · Interior reconstruction','https://arxiv.org/abs/1905.08255'],
    ['Almheiri et al. · Islands and the Page curve','https://arxiv.org/abs/1908.10996']
  ],
  links:[
    ['A partner counted twice · Film II with pauses','watch.html?part=2&lesson=107&guided=1'],
    ['Follow the Page curve','labs/?lab=information&model=qubits&qubits=12&emitted=7'],
    ['Compare island candidates','labs/?lab=information&model=islands'],
    ['Recover a qutrit','labs/?lab=code']
  ]
};
