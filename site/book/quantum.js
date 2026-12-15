import {Scene, sample, polar, tau, mint, gold, ice, white, fade} from '../space.js';

const {sin, cos, sqrt, log2} = Math;
const number = (n, places=2) => String(Number(n.toFixed(places)));
const percent = p => number(100*p)+'%';
const angle = degrees => degrees*tau/360;

// Choose the H amplitude real and nonnegative. In this convention the Bloch
// coordinates encode the imbalances for diagonal, circular and H/V tests.
export function polarization(q, degrees) {
  const radius = 2*sqrt(q*(1-q));
  return [radius*cos(angle(degrees)), radius*sin(angle(degrees)), 1-2*q];
}

// Project (HH + exp(iφ) VV)/√2 on the four diagonal outcomes. The signs of
// the two V overlaps multiply. Keep the local alternatives separate here.
export function diagonalPairs(degrees) {
  const c = cos(angle(degrees));
  return [(1+c)/4, (1-c)/4, (1-c)/4, (1+c)/4];
}

export function entropy(q) {
  return q===0 || q===1 ? 0 : -q*log2(q)-(1-q)*log2(1-q);
}

const origin = [0,0,0];
function globe(ctx,w,h,cam,point,vertical) {
  // The bounding height of a sphere is independent of pitch.
  const z = cos(cam.pitch)/(1+sin(cam.pitch));
  const scene = new Scene(ctx,w,h,cam,{box:[1,1,z],round:true,pad:h<300?29:34});
  const meridian = t => [sin(t),0,cos(t)];
  const equator = t => polar(1,t,0);
  scene.mesh((u,v)=>polar(sin(v*Math.PI),u*tau,cos(v*Math.PI)),40,20,ice,.27,.24);
  scene.flush();
  scene.curve(u=>(vertical?equator:meridian)(u*tau),fade(ice,.55),1.2);
  const dial = vertical ? u=>meridian(u*Math.PI) : u=>equator(u*tau);
  scene.highlight(sample(128,dial),mint,1.8);
  const axis = vertical ? n=>[0,0,n] : n=>[n,0,0];
  const value = vertical ? point[2] : point[0];
  scene.line([axis(-1),axis(1)],fade(gold,.68),1.3);
  scene.highlight([origin,axis(value)],gold,2);
  scene.line([point,axis(value)],white,1.3,[3,4]);
  scene.highlight([origin,point],mint,2.3);
  scene.point(origin,white,3);
  scene.point(axis(value),gold,4.5);
  scene.point(point,mint,6);
  const labels = vertical ? ['V','H'] : ['−','+'];
  for(const sign of [-1,1]) {
    const p = axis(sign);
    const [x,y] = scene.at(p);
    const dx = Math.abs(x-w/2)>12 ? 35*Math.sign(x-w/2) : 0;
    const dy = Math.sign(y-h/2)*(vertical ? 15+scene.scale*(1-cos(cam.pitch)) : 16);
    scene.label(p,labels[(sign+1)/2]+'  '+percent((1+sign*value)/2),gold,dx,dy);
  }
}

function records(ctx,w,h,cam,degrees) {
  const scene = new Scene(ctx,w,h,cam,{box:[1,1,.59],pad:22});
  const grid = diagonalPairs(degrees).map((p,i)=>({
    x:i<2?-.5:.5, y:i%2?.5:-.5, p, label:['++','+−','−+','−−'][i],
    color:i===0||i===3?mint:gold
  }));
  const floor = -.57;
  scene.mesh((u,v)=>[2*u-1,2*v-1,floor],8,8,ice,.21,.28);
  scene.flush();
  // Each column's probability scale is linear. The dotted reference ring
  // is fixed at 1/4, the probability the classical lottery assigns to each record.
  grid.sort((a,b)=>scene.at([a.x,a.y,0])[2]-scene.at([b.x,b.y,0])[2]);
  for(const {x,y,p,color} of grid) {
    const ring = (q,r=.31) => a=>[x+r*cos(a*tau),y+r*sin(a*tau),floor+2.28*q];
    const top = [x,y,floor+2.28*p];
    if (p>0) {
      scene.mesh((u,v)=>ring(v*p)(u),24,8,color,.48,.15);
      scene.mesh((u,v)=>ring(p,.31*v)(u),24,4,color,.48,.16);
      scene.flush();
    }
    scene.curve(ring(0),fade(color,.57),1.2);
    scene.curve(ring(.25),fade(white,.86),1.3,64,[3,4]);
    scene.highlight(sample(64,ring(p)),color,1.9);
    scene.point(top,color,3.5);
  }
  // Label after all columns, so a near face never obscures another label.
  for(const {x,y,p,label} of grid) {
    const top = [x,y,floor+2.28*p];
    const [u,v] = scene.at([x,y,0]);
    const side = Math.abs(u-w/2) > scene.scale*.45;
    const dx = side ? Math.sign(u-w/2)*(.29*scene.scale+32) : 0;
    const back = v<h/2;
    const limit = scene.at([x,y,back?-floor:floor])[1];
    const dy = side ? -12 : limit-scene.at(top)[1]+(back?-21:21);
    scene.label(top,label+'  '+percent(p),white,dx,dy);
  }
}

function canopy(ctx,w,h,cam,tick) {
  const scene = new Scene(ctx,w,h,cam,{box:[1,1,.62],round:true,pad:26});
  // Horizontal coordinates are z, x of a single qubit with y=0.
  // The local state of A stays on x=0 as we change the pair weights.
  const height = r => 1.22*(entropy((1+r)/2)-.5);
  const base = -.61, q = tick/100, z = 1-2*q;
  scene.mesh((u,r)=>polar(r,u*tau,height(r)),48,20,
    (u,r)=>r>.82?ice:mint,.36,.29);
  scene.flush();
  scene.curve(u=>polar(1,u*tau,base),ice,1.5);
  scene.line([[-1,0,base],[1,0,base]],ice,1.25);
  scene.line([[0,-1,base],[0,1,base]],fade(ice,.64),1,[3,4]);
  scene.highlight(sample(160,u=>[2*u-1,0,height(Math.abs(2*u-1))]),gold,2.3);
  const foot = [z,0,base], top = [z,0,height(Math.abs(z))];
  scene.line([foot,top],white,1.5,[4,3]);
  scene.point(foot,white,3);
  scene.point(top,gold,6);
  scene.label(top,'A  '+number(entropy(q),3)+(q===.5?' bit':' bits'),gold,0,-20);
  scene.label([-1,0,base],'V',ice,0,16);
  scene.label([1,0,base],'H',ice,0,16);
}

const phaseControl = {label:'Relative phase φ',min:0,max:360,step:5,initial:60,format:x=>x+'°'};
export default {
  id:'quantum',
  title:'One click, two records',
  teaser:'How can two random records agree on every trial?',
  sources:[
    ['James et al. (2001) · On the Measurement of Qubits, §II','https://arxiv.org/pdf/quant-ph/0103121#page=3'],
    ['Kwiat et al. (1999) · Ultra-bright source of polarization-entangled photons, Fig. 2','https://arxiv.org/pdf/quant-ph/9810003#page=2'],
    ['Bennett et al. (1996) · Concentrating Partial Entanglement by Local Operations, Eqs. 3–4','https://arxiv.org/pdf/quant-ph/9511030#page=4']
  ],
  lab:['Compare a Bell pair with a coin','guided.html#bell/1'],
  film:[1,9],
  pages:[
    {
      title:'What sets the odds of a click?',
      text:`<p>A photon, one packet of light, meets a splitter that sorts light by its <strong>polarization</strong>. One detector clicks for horizontal (H), the other for vertical (V). Each click gives you one binary digit.</p>
        <p>The polarization is a <strong>qubit</strong>, a quantum system with two basic alternatives. Each has an amplitude, an arrow with length and direction. The Born rule says to square its length to get a probability. Set the length <i>b</i> for V to 0.6. Would you bet on V?</p>`,
      equation:'<i>P</i>(V) = <i>b</i><sup>2</sup>',
      proof:`<p>Send identically prepared photons one at a time into ideal detectors. Exactly one clicks. Write the state as <i>a</i>|H⟩ + <i>b</i>|V⟩. The brackets name a state. Here both arrows point the same way so we can use ordinary positive numbers or zero.</p>
        <p>The probabilities must add to one. Thus <i>a</i>² + <i>b</i>² = 1. For <i>b</i> = 0.6, V gets 0.36 and H gets 0.64, so <i>a</i> = √0.64 = 0.8. The Born rule is a physical postulate. Normalization alone cannot tell us to square the lengths.</p>
        <p>The <strong>Bloch sphere</strong> is a map of possible preparations. Its height <i>z</i> records the difference <i>P</i>(H) − <i>P</i>(V). At 0.6 that is 0.28. To go back from height to probability, split the total of 1 with that difference. Then <i>P</i>(V) = (1 − <i>z</i>)/2.</p>`,
      status:'Exact · ideal photon',
      legend:'The bright dot marks the qubit on a state map. Its dashed projection onto the H–V axis gives the probability difference.',
      control:{label:'Vertical amplitude b',min:0,max:100,step:1,initial:60,format:x=>(x/100).toFixed(2)},
      readout:x=>`V gets ${number(x/100)}² = ${percent((x/100)**2)}. That leaves ${percent(1-(x/100)**2)} for H.`,
      draw:(c,w,h,cam,x)=>globe(c,w,h,cam,polarization((x/100)**2,0),true),
      quiz:{
        ask:'The V amplitude doubles from 0.2 to 0.4. By what factor does its probability grow?',
        options:['Two','Four','Eight'], correct:1,
        why:['The arrow doubles in length. Squaring doubles both factors in the product.','The probability rises from 0.04 to 0.16. Each factor doubled.','The rule multiplies two copies of the amplitude. A factor of eight would take three.']
      }
    },
    {
      title:'What can a fair split hide?',
      text:`<p>Prepare equal H and V amplitudes in length. Turn the V arrow through an angle <i>φ</i> (phi) relative to H. This <strong>relative phase</strong> leaves both click rates at 50%.</p>
        <p>Now turn the splitter itself by 45° to ask about two diagonal polarizations, + and −. Both arrows can lead to the same + click. Add their contributions before squaring. At 0° phase they reinforce. At 180° they cancel. This is <strong>interference</strong>.</p>`,
      equation:'<i>P</i>(+) = (1 + cos <i>φ</i>)/2',
      proof:`<p>Equal lengths mean each is 1/√2. Write the rotated unit arrow as <i>u</i>, with sideways and upward components cos <i>φ</i> and sin <i>φ</i>. For now the H arrow points directly right.</p>
        <p>The + state is (|H⟩ + |V⟩)/√2. The − state uses a minus between the terms. At the + port the overlap with each original direction is 1/√2. Multiply that by each starting amplitude. The two contributions are 1/2 and <i>u</i>/2.</p>
        <p>Their sum has squared length ((1 + cos <i>φ</i>)² + sin² <i>φ</i>)/4. Since cos² <i>φ</i> + sin² <i>φ</i> = 1 on a unit circle, this reduces to (1 + cos <i>φ</i>)/2. At 60° the cosine is ½, giving ¾.</p>
        <p>The sphere’s + axis records <i>P</i>(+) − <i>P</i>(−). All these points lie at height zero because the original H and V probabilities still agree. Use fresh photons to compare settings.</p>`,
      status:'Exact · photon interference',
      legend:'On the same sphere the state travels along the equator. Project it onto the + axis to read the diagonal imbalance.',
      control:{...phaseControl},
      readout:x=>`At ${x}° the + port gets ${percent((1+cos(angle(x)))/2)}. The original H port would still get 50%.`,
      draw:(c,w,h,cam,x)=>globe(c,w,h,cam,polarization(.5,x),false),
      quiz:{
        ask:'At phase 0°, turn both amplitude arrows together by 180°. What happens to the + probability?',
        options:['It stays at 100%','It falls to 50%','It falls to zero'], correct:0,
        why:['The sum reverses direction but keeps its length. Only the relative angle matters here.','The two arrows still line up. A fair split needs a quarter turn between them.','Cancellation would require turning just one arrow through 180°.']
      }
    },
    {
      title:'Where did the phase go?',
      text:`<p>Give one photon to Alice (A) and one to Bob (B). The source now adds two equal-length arrows for the <em>pair</em>, one for HH and one for VV. In H/V their results always agree. A coin choosing HH or VV could fake that.</p>
        <p>Turn both splitters to the diagonals. Change the phase between the pair’s arrows. Count how often the signs match, then cover Bob’s record. Can Alice spot the change?</p>`,
      equation:'<i>P</i>(match) = (1 + cos <i>φ</i>)/2',
      proof:`<p>Use the rotated unit arrow <i>u</i> from the single photon. Our joint state is (|HH⟩ + <i>u</i>|VV⟩)/√2. It is <strong>entangled</strong>. Separate pure states giving fair H/V probabilities would sometimes give HV or VH. This pure pair never does.</p>
        <p>For ++, the HH contribution is 1/(2√2), from three factors of 1/√2, one for the source and one per splitter. VV contributes <i>u</i>/(2√2). The squared length of their sum gives (1 + cos <i>φ</i>)/4. For −−, the V overlaps both change sign, so their product stays positive.</p>
        <p>For +− or −+, only one sign flips. Each has probability (1 − cos <i>φ</i>)/4. Add ++ and +− to get Alice’s chance of +. The two cosine terms disappear, leaving ½.</p>
        <p>A fair lottery between HH and VV would give four equal diagonal probabilities. Comparing the two splitter settings can distinguish these specific sources at phase zero. A Bell inequality test would require further settings.</p>`,
      status:'Exact · ideal entangled pair',
      legend:'Height gives the chance of each diagonal record, Alice first. Matching columns glow mint. Each dotted ring marks the classical lottery’s 25%.',
      camera:{yaw:-.73,pitch:.75},
      control:{...phaseControl,label:'Pair phase φ',initial:0},
      readout:x=>{
        const [same,different] = diagonalPairs(x);
        return `++ and −− each get ${percent(same)}, +− and −+ each get ${percent(different)}. The match rate is ${percent(2*same)} while Alice sees + half the time.`;
      },
      draw:records,
      quiz:{
        ask:'A source produces four equally likely diagonal records. Could it still be entangled?',
        options:['No, that proves a lottery','Only if Alice favors +','Yes, try phase 90°'],correct:2,
        why:['At 90° the pair gives four equal probabilities too. One setting leaves both possibilities open.','Alice always sees a fair split here, whatever the phase.','At 90° the cosine vanishes. The joint state stays entangled even though this setting hides the correlation.']
      }
    },
    {
      title:'Can the part be less certain?',
      lab:['Erase a share in the quantum code', 'labs/?lab=code'],
      text:`<p>Keep the pair in one definite quantum state, called a <strong>pure state</strong>. Set the phase to zero and vary the chance <i>q</i> of VV. Between the endpoints Alice alone sees a mixture of H and V. At equal weights she gets fair odds in <em>every</em> polarization test.</p>
        <p>Her state’s entropy <i>S</i><sub>A</sub> measures this mixing in bits. For a pure pair it also measures their entanglement. Comparing records takes a signal. Next we’ll ask how far light can carry one.</p>`,
      equation:'<i>S</i><sub>A</sub> = −∑<sub>i</sub> <i>p</i><sub>i</sub> log<sub>2</sub> <i>p</i><sub>i</sub>',
      proof:`<p>The state is √(1 − <i>q</i>) |HH⟩ + √<i>q</i> |VV⟩. If Alice ignores Bob, the H and V alternatives carry distinct labels on his side. A state matrix lists the weights on the diagonal and interference terms off the diagonal.</p>
        <p>For Alice’s matrix, keep entries with matching Bob labels on the row and column, then sum over his labels. This <strong>partial trace</strong> removes the interference between HH and VV because Bob’s H and V are orthogonal. Alice’s matrix has diagonal entries 1 − <i>q</i> and <i>q</i>, with zeros elsewhere. These are already the independent weights <i>p</i><sub>i</sub> (eigenvalues). For <strong>von Neumann entropy</strong>, average the surprise −log<sub>2</sub> <i>p</i><sub>i</sub> over these weights. Skip zeros by continuity.</p>
        <p>At <i>q</i> = ½ each weight contributes ½ × 1 bit. The joint state has a single nonzero weight, 1, so its entropy is zero. A classical lottery can give Alice exactly the same mixture. Knowing the pair is pure is crucial for interpreting her entropy as entanglement.</p>
        <p>The plot lays a slice of the Bloch ball flat. Its floor axes are the H/V and +/− imbalances, with circular polarization imbalance set to zero. A point at distance <i>r</i> from the center has weights (1 ± <i>r</i>)/2 in its own aligned basis. The dome plots their entropy. Alice follows the H/V diameter, with imbalance 1 − 2<i>q</i>.</p>`,
      status:'Exact · pure pair',
      legend:'Height is entropy above a slice of the qubit state map. Alice follows the gold curve from one pure endpoint through the mixed center.',
      control:{label:'Chance of VV',min:0,max:100,step:1,initial:50,format:x=>x+'%'},
      readout:x=>`Alice’s weights are ${100-x}% and ${x}%. Her entropy is ${number(entropy(x/100),3)} ${x===50?'bit':'bits'} and the pair’s entropy is zero.`,
      draw:canopy,
      quiz:{
        ask:'A single photon prepared in H gives a fair split at the diagonal ports. What is its state entropy?',
        options:['One bit','Zero bits'],correct:1,
        why:['One bit describes this measurement’s random outcome. The H preparation itself is pure.','The pure H state has one weight equal to 1. A particular measurement can still have uncertain outcomes.']
      }
    }
  ]
};
