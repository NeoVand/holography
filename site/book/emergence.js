import {Scene, sample, polar, mint, gold, ice, lilac, white, fade, tau} from '../space.js';
import {intervals} from '../labs/entanglement.js';

const {PI, cos, sin, tanh, cosh, sinh, asinh, sqrt, log} = Math;
const rad = PI / 180;

// Six independent Bell pairs, each joining opposite sites of a 12-site ring.
export function pairCuts(kept) {
  if (!Number.isInteger(kept) || kept < 0 || kept > 12) throw new RangeError('Keep 0 to 12 sites');
  return Array.from({length:6}, (_,i) => (i < kept) !== (i+6 < kept));
}

// Difference from a 60° reference arc, divided by c. Both entropies
// have the same endpoint term. The unit circle's 60° chord has length 1.
export function excess(angle) {
  if (!(angle > 0 && angle < 360)) throw new RangeError('Use a proper interval');
  return log(2 * sin(rad*angle/2)) / 3;
}

// Geodesic distance in units of L at equal radial coordinates rho.
export function distance(angle, rho) {
  return 2 * asinh(sinh(rho) * sin(rad*angle/2));
}

// Lower unit hemisphere shifted up by 1/2 for display. A vertical plane
// through the endpoint chord cuts out the geodesic. Allow rho=Infinity
// for ideal endpoints. t is a plotting coordinate, not proper distance.
export function onCurve(midpoint, span, rho, t) {
  const r = tanh(rho), u = r*cos(rad*span/2), v = r*sin(rad*span/2);
  const a = Math.atan2(v,1/cosh(rho)), b = (2*t-1)*a;
  const radius = Math.hypot(v,1/cosh(rho)), y = radius*sin(b);
  return [u*cos(midpoint)-y*sin(midpoint), u*sin(midpoint)+y*cos(midpoint), .5-radius*cos(b)];
}

export function pairing(gap) {
  return intervals([180-gap, gap, 180-gap, 90]);
}

const ring = (z,r=1) => t=>polar(r,t*tau,z);
const arc = (z,start,sweep) => sample(96,t=>polar(1,start+sweep*t,z));
const labels = n=>n+'°';
const fixed = x=>(Math.abs(x)<.0005 ? 0 : x).toFixed(3).replace('-','−');

function pairedRing(ctx,w,h,cam,n) {
  const s = new Scene(ctx,w,h,cam,{round:true,box:[1,1,.57]});
  const z = -.45, a = -PI/2, step = tau/12;
  const angle = i=>a+(i+.5)*step;
  const split = pairCuts(n);
  s.mesh((u,v)=>polar(.91+.09*v,tau*u,z),72,2,ice,.19,.2);
  s.flush();
  s.curve(ring(z),fade(ice,.56),1.4);
  if (n) s.highlight(arc(z,a,n*step),mint,4);
  split.forEach((cut,i)=>{
    const path = sample(80,t=>polar(cos(PI*t),angle(i),z+(.32+.13*i)*sin(PI*t)));
    if (cut) s.highlight(path,gold,2);
    else s.line(path,fade(ice,.58),1.25,[4,4]);
  });
  for(let i=0;i<12;i++)s.point(polar(1,angle(i),z),i<n?mint:ice,w<380?4:5);
  if(n) s.label(polar(1,a+n*step/2,z), 'kept', mint,0,19);
  if(n<12) s.label(polar(1,a+PI+n*step/2,z), 'hidden', ice,0,-18);
}

function chord(ctx,w,h,cam,theta) {
  const s = new Scene(ctx,w,h,cam,{round:true,box:[1,1,.39]});
  const half=theta*rad/2;
  // Place two measurements on a common cylinder. Height just separates them.
  s.mesh((u,v)=>polar(1,tau*u,.35-.7*v),56,7,ice,.12,.14);
  s.flush();
  for (const [z,b,color,name] of [[-.35,PI/6,ice,'60° reference'],[.35,half,mint,'A']]) {
    const edge=arc(z,-PI/2-b,2*b), p=edge[0],q=edge.at(-1);
    s.curve(ring(z),fade(ice,.6),1.2);
    s.line([[0,0,z],p,q,[0,0,z]],fade(color,.55),1,[3,4],fade(color,.07));
    s.highlight(edge,color,3);
    s.highlight([p,q],gold,2.4);
    s.point(p,white);s.point(q,white);
    s.label([0,-1,z],name,color,0,18);
  }
  s.label([0,-cos(half),.35], 'chord '+fixed(2*sin(half)), gold,0,-20);
}

function surface(ctx,w,h,cam) {
  const s = new Scene(ctx,w,h,cam,{round:true,box:[1,1,.5]});
  s.mesh((u,v)=>polar(sin(v*PI/2),tau*u,.5-cos(v*PI/2)),56,14,ice,.13,.17);
  return s;
}

function ruler(ctx,w,h,cam,rho) {
  const s = surface(ctx,w,h,cam);
  s.flush();
  s.curve(ring(.5),fade(ice,.55),1.5);
  s.curve(ring(.5-1/cosh(rho),tanh(rho)),white,1.4,128,[4,4]);
  for (const [angle,color] of [[180,mint],[60,gold]]) {
    const path = sample(100,t=>onCurve(PI/2,angle,rho,t));
    s.highlight(path,color);
    s.point(path[0],color);s.point(path.at(-1),color);
    s.label(path[50],angle+'°',color,0,angle===180?17:-17);
  }
}

function twoArcs(ctx,w,h,cam,gap) {
  const s=surface(ctx,w,h,cam), {phase,spans:[width]}=pairing(gap);
  const a=width*rad/2;
  // At a tie the region has no unique topology, so draw both candidate
  // boundaries with equal weight and withhold the region shading.
  if(phase==='joined'){
    s.mesh((u,v)=>{
      const lat=(2*v-1)*a;
      return [cos(lat)*cos(PI*u),sin(lat),.5-cos(lat)*sin(PI*u)];
    },40,20,mint,.4,.12);
  }else if(phase==='split'){
    for(const side of [-1,1])s.mesh((u,v)=>[
      side*cos(a*v),sin(a*v)*cos(PI*u),.5-sin(a*v)*sin(PI*u)
    ],24,12,mint,.47,.15);
  }
  s.flush();
  s.curve(ring(.5),fade(ice,.6),1.4);
  const paths=[
    ['split',0,width],['split',PI,width],['joined',PI/2,gap],['joined',-PI/2,gap]
  ];
  for(const winners of [false,true])for(const [type,mid,angle] of paths){
    if ((phase===type||phase==='tie')!==winners)continue;
    const path=sample(96,t=>onCurve(mid,angle,Infinity,t));
    if(winners)s.highlight(path,mint,2.4);
    else s.line(path,fade(lilac,.86),1.6,[5,4]);
  }
  for(const [mid,name] of [[0,'B'],[PI,'A']]){
    const edge=arc(.5,mid-a,2*a);
    s.highlight(edge,gold,3.5);
    s.point(edge[0],white);s.point(edge.at(-1),white);
    s.label(polar(1,mid,.5),name,gold,mid? -15:15,0);
  }
}

export default {
  id:'emergence',
  title:'The shape of entanglement',
  teaser:'When can two separate arcs share a connected patch of space?',
  sources:[
    ['Calabrese & Cardy (2004), Entanglement Entropy and Quantum Field Theory, Eq. 19','https://arxiv.org/pdf/hep-th/0405152#page=10'],
    ['Ryu & Takayanagi (2006), Holographic Derivation of Entanglement Entropy from AdS/CFT, Eqs. 2.1–2.5','https://arxiv.org/pdf/hep-th/0603001#page=2'],
    ['Headrick (2010), Entanglement Rényi entropies in holographic theories, §4.2, Eqs. 4.15–4.16','https://arxiv.org/pdf/1006.0047#page=18']
  ],
  lab:['Move the four endpoints','labs/?lab=entanglement'],
  film:[2,11],
  pages:[
    {
      title:'Why can more qubits mean less uncertainty?',
      text:`<p>Seat twelve friends around a table. Give each a qubit. Each pair of opposite friends shares a Bell pair, a pure state in which either qubit alone looks completely random.</p>
        <p>Keep a run of neighboring qubits called <i>A</i>. Hide the rest. Count the <i>k</i> pairs split between the two groups. Each contributes one bit (ln 2 nats) to the <strong>entanglement entropy</strong> of <i>A</i>. What happens when you keep the seventh qubit?</p>`,
      equation:'<i>S</i>(<i>A</i>) = <i>k</i> ln 2',
      proof:`<p>The six pairs are independent. For each split pair the qubit you keep is equally likely to be in either of two orthogonal states. Each whole pair you keep occupies a single known joint state. Even though measuring both qubits can give random outcomes, that pure state contributes zero entropy.</p>
        <p>With <i>k</i> split pairs, your reduced state is an equal mixture of 2<sup><i>k</i></sup> orthogonal states. Its entropy in bits is log<sub>2</sub>(2<sup><i>k</i></sup>) = <i>k</i>. A natural logarithm (ln) measures entropy in <em>nats</em>, so the same answer is <i>k</i> ln 2 nats.</p>
        <p>Keeping six gives six halves. Keeping seven reunites one pair and leaves five halves. Either side of the cut counts the same split pairs. That equality of entropies holds for any pure state shared between two systems.</p>`,
      status:'Exact · Bell pair toy model',
      legend:'Mint dots are kept. Each solid arch joins a split pair. Arch height separates the links visually.',
      control:{label:'Qubits kept',min:0,max:12,step:1,initial:5,format:n=>n+' of 12'},
      readout:n=>{
        const k=pairCuts(n).filter(Boolean).length;
        return k===1?'One pair is split. The kept group has 1 bit of entropy.':
          k===0?'No pairs are split. The kept group has zero entropy.':
          k+' pairs are split. The kept group has '+k+' bits of entropy.';
      },
      camera:{yaw:-.65,pitch:.42},
      draw:pairedRing,
      quiz:{
        ask:'Keep four qubits arranged as two whole pairs. How many bits of entanglement entropy does this group have?',
        options:['Four','Two','Zero'],correct:2,
        why:['That would require four partners outside your group.','Count split pairs. Both partners of each pair are inside.','Both joint states are pure. Nothing in your group is entangled with the hidden qubits.']
      }
    },
    {
      title:'What does a field count?',
      text:`<p>Replace the friends with a quantum field on a circle. Use the vacuum of a conformal field theory with one space dimension and one time dimension. The whole state is still pure.</p>
        <p>Stretch an arc <i>A</i> from 60° to 180°, then to 300°. Its <strong>chord</strong> is the straight line joining its ends. Call its length relative to the starting chord <i>d</i>. The entropy change Δ<i>S</i> follows a logarithm, scaled by a number <i>c</i> called the central charge.</p>`,
      equation:'Δ<i>S</i> / <i>c</i> = ⅓ ln <i>d</i>',
      proof:`<p>On a unit circle an arc of angle θ has chord length 2 sin(θ/2). For angles below 180°, a perpendicular from the center bisects the chord. Each half is opposite θ/2 in a right triangle with hypotenuse one. At 180° the chord is a diameter. For larger angles use the shorter arc. Its half-angle has the same sine.</p>
        <p>The ground-state result for one interval is <i>S</i>(θ) = (<i>c</i>/3) ln[2<i>R</i> sin(θ/2)/ε] + <i>K</i> in the short-distance limit. <i>R</i> is the circle radius. The cutoff ε sets the smallest distance we resolve. <i>K</i> depends on how we impose it. The central charge sets the scale of energy density correlations in this theory.</p>
        <p>Subtract <i>S</i>(60°) at the same resolution. The common terms disappear. The chord ratio <i>d</i> is 2 sin(θ/2) because the reference chord has length <i>R</i>. Doubling the chord adds (<i>c</i>/3) ln 2 nats. Swapping the kept and hidden arcs leaves both endpoints fixed.</p>`,
      status:'Exact · vacuum CFT difference',
      legend:'Two copies of the same boundary ring. The upper arc varies. The lower arc stays at 60°. Straight gold lines mark the chords.',
      control:{label:'Arc angle',min:30,max:330,step:5,initial:180,format:labels},
      readout:x=>'The chord is '+fixed(2*sin(rad*x/2))+' times the reference length. Relative to 60°, ΔS/c = '+fixed(excess(x))+' nats.',
      camera:{yaw:.23,pitch:.64},
      draw:chord,
      quiz:{
        ask:'If the reference arc is changed to 120°, which other arc gives the same entropy?',
        options:['180°','240°','300°'],correct:1,
        why:['The half circle has the longest chord.','Together 120° and 240° make a full turn. They share a chord.','The 300° arc shares a chord with 60°.']
      }
    },
    {
      title:'Can a ruler recover that logarithm?',
      text:`<p>Give the circle a gravitational dual. Return to three-dimensional anti-de Sitter spacetime and freeze time. Inside the circle, a shortest path is called a <strong>geodesic</strong>.</p>
        <p>The Ryu–Takayanagi (RT) rule divides its length <i>D</i> by four times Newton’s constant <i>G</i> to get entropy. The boundary lies infinitely far away along this surface, so stop both curves on a dashed ring. Slide that ring outward. Each length grows. Their difference reveals the answer for 180° versus 60°.</p>`,
      equation:'<i>S</i><sub>RT</sub> = <i>D</i> / (4<i>G</i>)',
      proof:`<p>Assume a static classical Einstein gravity dual with curvature radius <i>L</i> and Newton constant <i>G</i> in three spacetime dimensions. Use units with Planck’s reduced constant and light speed set to one. At leading order the central charge satisfies <i>c</i> = 3<i>L</i>/(2<i>G</i>). Hence <i>S</i><sub>RT</sub>/<i>c</i> = <i>D</i>/(6<i>L</i>).</p>
        <p>The radius μ (mu) measures proper radial distance from the center in units of <i>L</i>. From Chapter 3, μ = ln[(1 + sin ρ)/cos ρ]. As the angle ρ approaches π/2, μ grows without limit. The exact hyperbolic distance between points at that radius obeys sinh(<i>D</i>/2<i>L</i>) = sinh(μ) sin(θ/2). Here sinh(<i>x</i>) = (e<sup><i>x</i></sup> − e<sup>−<i>x</i></sup>)/2. For 180° the path runs through the center and <i>D</i> = 2μ<i>L</i>.</p>
        <p>At large μ the growing exponential dominates on both sides. Taking logs gives <i>D</i>/(2<i>L</i>) ≈ μ + ln sin(θ/2). Subtract the 60° result from the 180° result. The μ terms cancel. Dividing the difference in lengths by 6<i>L</i> leaves (ln 2)/3 ≈ 0.231, just as on the boundary.</p>`,
      status:'Classical geometry · leading RT',
      legend:'The bowl is a map of one spatial slice. Equal lengths on screen represent greater distances near the rim. The dashed cutoff sets the endpoints for both curves.',
      control:{label:'Cutoff radius μ',min:1,max:5,step:.1,initial:1.5,format:x=>x.toFixed(1)},
      readout:x=>{
        const a=distance(180,x),b=distance(60,x);
        return 'In curvature radii the lengths are '+fixed(a)+' and '+fixed(b)+'. Their difference divided by six gives '+fixed((a-b)/6)+' nats per c. The limit is 0.231.';
      },
      camera:{yaw:.37,pitch:.83},
      draw:ruler,
      quiz:{
        ask:'Suppose you stop the 180° curve farther out but leave the 60° curve alone. What happens to the subtraction?',
        options:['It picks up extra length','It stays universal'],correct:0,
        why:['Each end of the diameter gains length. Use one common cutoff to cancel those contributions.','The cancellation needs matching radial terms. Only one changed here.']
      }
    },
    {
      title:'When do two regions share an interior?',
      text:`<p>Keep two equal arcs <i>A</i> and <i>B</i> with equal gaps between them. Four ends allow two competing cuts. Trace a curve across each arc, or across each gap. The shorter total wins. Widen the gaps through 90°.</p>
        <p><strong>Mutual information</strong> <i>I</i> measures total correlations. Add the two separate entropies, then subtract the entropy of the pair. A connected interior gives a positive answer here. Next, ask what the entropy of radiation can tell us about a black hole.</p>`,
      equation:'<i>I</i> = <i>S</i><sub>A</sub> + <i>S</i><sub>B</sub> − <i>S</i><sub>AB</sub>',
      proof:`<p>Each gap has angle <i>g</i>. Each kept arc spans 180° − <i>g</i>. A cut and the kept arcs together must enclose a bulk region. The two noncrossing pairings bound either two caps or a single joined strip. A crossing can be shortened by cutting and rejoining the paths.</p>
        <p>Let <i>U</i> be the entropy of one kept arc and <i>V</i> that of one gap. The leading gravity rule gives <i>S</i><sub>AB</sub> = min(2<i>U</i>, 2<i>V</i>). So <i>I</i> = max(0, 2<i>U</i> − 2<i>V</i>). All four endpoints appear once in each candidate. The cutoff cancels.</p>
        <p>At a 60° gap, each kept arc spans 120°. Its chord is √3 times the gap chord. Thus <i>I</i>/<i>c</i> = (2/3) ln √3 = (ln 3)/3. At 90° the totals tie. Beyond that, the term proportional to <i>c</i> vanishes. Smaller quantum correlations can remain, and near the tie they can matter for the choice of region.</p>`,
      status:'Leading large-c prediction',
      legend:'Gold arcs are kept. Solid cuts minimize length. Dashed cuts cost more. Shading marks the selected region. Both minima appear at a tie.',
      control:{label:'Each gap',min:45,max:135,step:1,initial:60,format:labels},
      readout:g=>{
        const {phase,info}=pairing(g);
        if(phase==='tie')return 'Both pairings have equal length. Leading I/c = 0, with no unique region selected.';
        if(phase==='split')return 'Each arc spans '+(180-g)+'°. Two caps win and I/c vanishes at leading order.';
        return 'Each arc spans '+(180-g)+'°. One strip joins the arcs and leading I/c = '+fixed(info)+' nats.';
      },
      camera:{yaw:.19,pitch:1.45},
      draw:twoArcs,
      quiz:{
        ask:'A more precise calculation finds a small correlation when the two caps win. Does it contradict this model?',
        options:['Yes, the caps forbid it','No, smaller terms can survive'],correct:1,
        why:['Disconnected caps tell us about the leading contribution only.','The classical length comparison drops terms that can stay finite as c grows.']
      }
    }
  ]
};
