import { Scene, cameraControls, fade, gold, ice, mint, polar, sample, tau, white } from './space.js';

// The two occupied joint energy labels are |0,1> and |1,0>.
// Visibility v multiplies the two off-diagonal density-matrix entries.
export function clockReading(tick, v = 1) {
  if (!Number.isInteger(tick) || tick < 0 || tick >= 8 || !Number.isFinite(v) || v < 0 || v > 1)
    throw new RangeError('Expected tick 0 through 7 and coherence 0 through 1.');
  const angle = tau*tick/8;
  const plus = (1 + v*Math.cos(angle))/2;
  return {angle, plus, jointPlus:plus/8, jointMinus:(1-plus)/8};
}

const steps = [
  {
    title:'What if every clock were inside the experiment?',
    body:`<p>Imagine a pile of photographs. Each shows a clock with eight marks and a lamp that reads <strong>+</strong> or <strong>−</strong>. Nobody numbered the photos. Half show +. Could the lamp still follow a pattern?</p>
      <p>Sort the photos by the clock in the frame. Each column shows the chance of + in one group. Move from <strong>tick 0</strong> to <strong>tick 4</strong>. You can see change without knowing when anyone took the photographs.</p>
      <p>Here we calculate those chances for a quantum clock paired with a two-level system, a <strong>qubit</strong>. Each photograph stands for a single measurement of a freshly prepared pair.</p>`,
    challenge:{
      prompt:'If you cover every clock face and mix the photos, what fraction show +?',
      answers:[
        ['All of them','Only the group at tick 0 always gives +. Each of the eight groups has equal weight.'],
        ['Half','Yes. Opposite columns add up to one, so their average is one half.'],
        ['One eighth','Each tick occurs one eighth of the time. That probability concerns the clock alone.']
      ],correct:1
    }
  },
  {
    title:'Hold the total energy fixed',
    body:`<p>Give the pair one unit of energy to share. In <strong>|0,1⟩</strong> the clock has zero units and the qubit has one. In <strong>|1,0⟩</strong> the clock has the energy. These numbers label energies. The clock face measures a different quantity.</p>
      <p>Combine the possibilities in a <strong>superposition</strong>. Each coefficient is a quantum amplitude. Squaring its length gives the chance of measuring that energy assignment, here (1/√2)² = ½.</p>
      <math display="block"><mrow><mo>|</mo><mi>Ψ</mi><mo>⟩</mo></mrow><mo>=</mo><mfrac><mrow><mo>|</mo><mn>0,1</mn><mo>⟩</mo><mo>+</mo><mo>|</mo><mn>1,0</mn><mo>⟩</mo></mrow><msqrt><mn>2</mn></msqrt></mfrac></math>
      <p>Both terms have the same total energy. An outside time shift turns both amplitudes through the same angle. This common phase cancels from every probability. Physicists call the pair <strong>stationary</strong>.</p>
      <details><summary>Why does the phase cancel?</summary><p>An energy E contributes a factor e<sup>−iEt/ℏ</sup> after an external time t. The imaginary unit i squares to −1 and ℏ is the reduced Planck constant. This factor has length one. Multiplying the entire state by it preserves the squared length of every measurement amplitude.</p></details>`
  },
  {
    title:'Read one column of the clock',
    body:`<p>One full turn is 2π radians. Each tick advances the angle by π/4. Call the angle at tick j <strong>θ = jπ/4</strong>.</p>
      <p>Keep only records at that tick. The qubit state for this group is (|0⟩ + e<sup>−iθ</sup>|1⟩) / √2. The + test asks how well it matches the starting state (|0⟩ + |1⟩) / √2.</p>
      <p>Among photos with tick j, what fraction show +? We write this as <strong>P(+ | j)</strong>. Each path gets a factor 1/√2 from the state and another 1/√2 from the test. That halves the combined arrow. Squaring its length gives the factor ¼.</p>
      <math display="block"><mi>P</mi><mo>(</mo><mo>+</mo><mo>|</mo><mi>j</mi><mo>)</mo><mo>=</mo><mfrac><mrow><mo>|</mo><mn>1</mn><mo>+</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>i</mi><mi>θ</mi></mrow></msup><msup><mo>|</mo><mn>2</mn></msup></mrow><mn>4</mn></mfrac></math>
      <p>The inset adds two unit arrows tip to tail. The first points right. The second turns clockwise through θ. At tick 0 they add to length two. At tick 4 they cancel. Square the distance from start to finish and divide by four to get the column height.</p>
      <details><summary>Where did the rotating arrow come from?</summary>
        <p>Choose eight clock energies nℏω, with n from 0 to 7. The qubit energy gap is ℏω, where ω is an angular frequency. A clock reading uses the superposition</p>
        <p>|tick j⟩ = ∑<sub>n=0…7</sub> e<sup>−inθ</sup>|n⟩ / √8.</p>
        <p>The eight readings are orthogonal because the eight phase factors for any difference between distinct readings sum to zero. Projecting the clock part of |Ψ⟩ onto reading j gives (|1⟩ + e<sup>iθ</sup>|0⟩) / 4. Its squared length is 1/8. Normalize it and drop the common phase to get the qubit above.</p>
        <p>With t = θ/ω, this is precisely the qubit’s Schrödinger evolution evaluated at eight times. The probability simplifies to (1 + cos θ) / 2 = cos²(θ/2).</p>
      </details>`,
    challenge:{
      prompt:'At tick 2 the arrows meet at a right angle. What is the chance of +?',
      answers:[
        ['50%','Yes. The sum has length √2. Its square is 2, giving 2/4.'],
        ['25%','The squared length is 1² + 1² by Pythagoras, so the result is 2/4.']
      ],correct:0
    }
  },
  {
    title:'Keep the energy. Lose the pattern.',
    body:`<p>Now prepare a different pair. Flip a fair coin and choose one energy assignment or the other. This lottery has the same total energy and the same probabilities for both energy assignments.</p>
      <p>Slide <strong>coherence</strong> to zero to reach that lottery. The two alternatives can no longer interfere. Restore the coherence and watch the contrast return.</p>
      <p>If a fraction v of pairs use the original superposition and the rest use the lottery, the two predictions mix to give</p>
      <math display="block"><mi>P</mi><mo>(</mo><mo>+</mo><mo>|</mo><mi>j</mi><mo>)</mo><mo>=</mo><mfrac><mrow><mn>1</mn><mo>+</mo><mi>v</mi><mi>cos</mi><mi>θ</mi></mrow><mn>2</mn></mfrac></math>
      <p>Both preparations are stationary. The clock reveals this particular oscillation only when the alternatives retain a phase relationship.</p>`,
    challenge:{
      prompt:'Which measurement separates the two preparations?',
      answers:[
        ['Count the + signs alone','Both give + half the time when you ignore the clock.'],
        ['Measure the total energy','Both have precisely one energy unit.'],
        ['Count + at tick 0','Yes. Over many pairs the coherent state gives 100% at tick 0, while the lottery gives 50%.']
      ],correct:2
    }
  },
  {
    title:'What can this clock tell us about gravity?',
    body:`<p>Return to the fully coherent pair. Try a full turn. The clock can distinguish eight readings, but it cannot tell you which cycle you are in. The qubit repeats too.</p>
      <p>Page and Wootters asked how change could arise within a stationary quantum state. This finite example gives one answer. The correlations between clock and qubit reproduce a sequence of predictions.</p>
      <p>In general relativity, different choices of time slice can describe the same spacetime. How do real clocks in different regions give compatible quantum predictions? Our single, noninteracting clock leaves that question open.</p>
      <details><summary>Connect this to the timeless equation</summary><p>Let H be the total energy operator. Subtracting the occupied energy ℏω gives the constraint (H − ℏω)|Ψ⟩ = 0. For an ideal continuous clock a related model uses (−iℏ∂<sub>t</sub> + H<sub>S</sub>)ψ(t) = 0, where H<sub>S</sub> is the system energy operator. Moving the derivative to the right gives the Schrödinger equation. The eight readings here let us check that evolution at discrete points without assuming a perfect continuous clock.</p></details>`
  }
];

const percent = p => Number((100*p).toFixed(1)) + '%';
const at = (j,r,z) => polar(r, Math.PI/2 - tau*j/8, z);
const base = -.53, height = 1.06;

function drawArrows(c,w,h,angle) {
  const radius=Math.min(40,w*.086,h*.104);
  c.save();
  c.translate(radius+10,radius+10);
  c.beginPath();c.arc(0,0,radius,0,tau);
  c.fillStyle='#071322de';c.fill();c.strokeStyle=fade(ice,.46);c.lineWidth=1;c.stroke();
  function arrow(color) {
    c.strokeStyle=color;c.lineWidth=2.2;
    c.beginPath();c.moveTo(0,0);c.lineTo(radius,0);
    c.lineTo(radius-6,-4);c.moveTo(radius,0);c.lineTo(radius-6,4);c.stroke();
  }
  c.save();c.translate(-radius,0);arrow(mint);c.restore();
  c.rotate(angle);arrow(gold);
  c.restore();
}

function drawClock(c,w,h,cam,tick,v,showArrows) {
  const scene = new Scene(c,w,h,cam,{round:true,box:[1.26,1.26,.56],pad:17,backdrop:false});
  const circle = (r,z) => sample(144,u => polar(r,tau*u,z));
  const readings = Array.from({length:8},(_,j) => clockReading(j,v));
  const top = j => base + height*readings[j].plus;

  // The floor is the zero of the probability axis. Every column has
  // exactly the same footprint, including the zero-height column.
  scene.line(circle(1.1,base),'#689ec970',1,[],'#0c253656');
  for (const r of [.24,.55,.78,.96]) scene.line(circle(r,base),fade(ice,.18));
  for(let i=0;i<80;i++){
    const r=i%10 ? 1.055 : .995;
    scene.line([at(i/10,r,base),at(i/10,1.1,base)],fade(ice,i%10 ? .28 : .87),i%10 ? 1 : 2);
  }
  scene.line([[0,0,base],at(tick,.81,base)],gold,2);
  scene.point([0,0,base],gold,3.5);
  for (let j=0;j<8;j++) {
    const active=j===tick, color=active?gold:mint;
    const point=(u,r,z)=>at(j+(u-.5)*.66,r,z);
    const cap=(r,z)=>sample(20,u=>point(u,r,z));
    if (readings[j].plus>0) {
      for(const r of [.67,.92])
        scene.mesh((u,f)=>point(u,r,base+f*(top(j)-base)),12,1,color,active?.55:.27,.09);
      for(const u of [0,1])
        scene.mesh((q,f)=>point(u,.67+q*.25,base+f*(top(j)-base)),1,1,color,.28,.46);
    }
    scene.mesh((u,f)=>point(u,.67+f*.25,top(j)),12,1,color,active?.96:.62,.1);
    scene.line(cap(.92,base),fade(color,.55),1);
  }
  scene.flush();
  // The dotted halfway ring is a reference. Heights are discrete predictions.
  scene.line(circle(.925,0),fade(white,.42),1,[2,5]);
  for(let j=0;j<8;j++){
    const color=j===tick?gold:mint;
    scene.line(sample(20,u=>at(j+(u-.5)*.66,.92,top(j))),color,1.5);
    const [x,y]=scene.at(at(j,1.235,base));
    scene.notes.push([x,y,8]);
    c.textAlign='center'; c.textBaseline='middle';
    c.font='600 13px Inter, sans-serif';
    c.lineWidth=4; c.strokeStyle='#091827'; c.strokeText(String(j),x,y);
    c.fillStyle=j===tick?gold:ice; c.fillText(String(j),x,y);
  }
  const tip=at(tick,.80,top(tick));
  scene.point(tip,gold,4.5);
  scene.label(tip,percent(readings[tick].plus),white,0,-17);
  if(showArrows)drawArrows(c,w,h,readings[tick].angle);
}

function mount({canvas,controls,caption,step,state,redraw}) {
  state.tick ??= 0;
  state.coherence ??= 100;
  const vary = step===3;
  const visibility = () => vary ? state.coherence/100 : 1;
  controls.innerHTML=`<label for="clock-tick">Clock reading <output id="clock-value" for="clock-tick"></output></label>
    <input id="clock-tick" type="range" min="0" max="7" value="${state.tick}">
    ${vary?`<label for="clock-coherence">Coherence <output for="clock-coherence"></output></label>
    <input id="clock-coherence" type="range" min="0" max="100" value="${state.coherence}">`:''}
    <div><button type="button" data-clock-advance="1">Next tick</button>
    <button type="button" data-clock-advance="4">Half turn</button></div>`;
  const tick=controls.querySelector('#clock-tick');
  const coherence=controls.querySelector('#clock-coherence');
  const group=controls.querySelector('div');
  const cam=cameraControls(canvas,group,redraw,{yaw:-.31,pitch:.54});
  canvas.style.touchAction='none';
  canvas.style.cursor='grab';
  function sync(){
    const j=state.tick, v=visibility(), {plus}=clockReading(j,v);
    tick.value=j;
    controls.querySelector('#clock-value').textContent=step===2 ? j+' · '+j*45+'°' : String(j);
    if(vary)controls.querySelector('output[for="clock-coherence"]').textContent=percent(v);
    caption.innerHTML=`Chance of + at tick ${j} <strong id="clock-plus">${percent(plus)}</strong>. The dotted ring marks 50%. Drag to rotate.`;
    canvas.setAttribute('aria-label',`Clock showing tick ${j}. Column heights give the chance of + at ticks 0 to 7 in order, ${Array.from({length:8},(_,i)=>percent(clockReading(i,v).plus)).join(', ')}. Arrow keys rotate the view. Home resets it.`);
  }
  tick.oninput=()=>{state.tick=Number(tick.value);sync();redraw()};
  if(vary)coherence.oninput=()=>{state.coherence=Number(coherence.value);sync();redraw()};
  for(const btn of group.querySelectorAll('[data-clock-advance]'))btn.onclick=()=>{
    state.tick=(state.tick+Number(btn.dataset.clockAdvance))%8;
    sync();redraw();
  };
  sync();
  return (ctx,w,h)=>drawClock(ctx,w,h,cam,state.tick,visibility(),step===2);
}

export default {
  id:'clock',title:'A clock inside a stationary state',
  teaser:'How can a clock show change when the whole system stays the same?',
  status:'Exact finite quantum model', steps, mount,
  sources:[
    ['Page & Wootters · Evolution without evolution (1983)','https://doi.org/10.1103/PhysRevD.27.2885'],
    ['Favalli & Smerzi · Discrete clock readings, §§2–3 (2020)','https://arxiv.org/abs/2003.09042'],
    ['Chataignier et al. · Relational dynamics with periodic clocks','https://arxiv.org/abs/2409.06479']
  ],
  links:[
    ['Quantum dynamics · Part I, chapter 8','watch.html?part=1&chapter=8&guided=1'],
    ['Why relative phases matter · Quantum error correction','labs/?lab=code&display=diagram']
  ]
};
