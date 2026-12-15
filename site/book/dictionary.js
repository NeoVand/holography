import {Scene, sample, polar, tau, mint, gold, ice, white, fade} from '../space.js';

// All separations and depths are ratios to a reference length. The two
// quantizations have independent normalizations, fixed here by C(1) = 16.
export const correlation = (r, delta) => 16 * r ** (-2 * delta);
export const inferDimension = (first, second, factor = 2) =>
  Math.log2(first / second) / (2 * Math.log2(factor));
export const massSquared = delta => delta * (delta - 3);
export const radialProfile = (depth, delta) => depth ** delta;

const number = v => String(+v.toFixed(4)).replace('-', '−');
const approx = v => (v === +v.toFixed(4) ? '= ' : '≈ ') + number(v);
const separation = {label:'Separation r', min:1, max:4, step:.25, initial:2, format:r=>r+'×'};
const meridian = -.46;

// A radial graph on a two-dimensional spatial slice of the boundary.
// A hole keeps coincident points out of the graph. The centre of the
// coordinate plane marks the first operator, not a value of C(0).
function graph(ctx,w,h,cam,r,split) {
  const s = new Scene(ctx,w,h,cam,{box:[1,1,.58],round:true,pad:25});
  const base = -.53;
  const at = (d,a,delta) => polar(d/4,a,base+1.06*correlation(d,delta)/16);
  const origin = [0,0,base];
  for(let k=0;k<24;k++) {
    s.line([origin,polar(1,k*tau/24,base)],fade(ice,.17),.75);
  }
  for(let k=1;k<=4;k++) {
    s.curve(u=>polar(k/4,u*tau,base),fade(ice,.31),.8);
  }
  const tracks = split ? [[1,mint,meridian+Math.PI],[2,gold,meridian]] : [[1,mint,meridian]];
  const arc = split ? Math.PI : tau;
  for(const [delta,color,a] of tracks) {
    // Denser sampling near r = 1 where both correlation functions fall fastest.
    s.mesh((u,v)=>at(4**v,a+arc*(u-.5),delta),split?24:48,24,color,.28,.22);
  }
  s.flush();
  for(const [delta,color,a] of tracks) {
    const ring = d => sample(92,u=>at(d,a+arc*(u-.5),delta));
    s.line(ring(1),fade(color,.85),1.5);
    if(split) {
      for(const side of [-1,1]) s.line(sample(70,v=>at(4**v,a+side*arc/2,delta)),color,1.1);
    }
    s.highlight(ring(r),color,1.6);
    const tip = at(r,a,delta), foot = polar(r/4,a,base);
    s.line([origin,foot],white,1.6);
    s.line([foot,tip],color,1.8,[3,3]);
    s.point(foot,white,3);
    s.point(tip,color,4);
    if(split) s.label(tip,'Δ = '+delta,color,delta===1?-23:23,-20);
    else s.label(tip,'C '+approx(correlation(r,delta)),color,12,-22);
  }
  s.point(origin,white,3.7);
  if(!split) {
    s.label(origin,'A',white,-12,18);
    s.label(polar(r/4,meridian,base),'B',white,10,17);
  }
}

// A family of straight lines on logarithmic axes. Each lane represents a
// different possible exponent. No lane represents distance into the bulk.
function slopes(ctx,w,h,cam,halvings) {
  const s = new Scene(ctx,w,h,cam,{box:[1,.8,.6],pad:29});
  const at = (n,k) => [n-1,(k-4)*.4,.6+.1*Math.log2(correlation(2**n,k/2)/16)];
  s.mesh((u,v)=>at(2*u,2+4*v),32,16,ice,.23,.17);
  s.flush();
  for(const n of [0,1,2]) s.line([at(n,2),at(n,6)],fade(ice,.62),1,[3,3]);
  for(let k=2;k<=6;k++) {
    if(k!==halvings) s.line([at(0,k),at(2,k)],fade(ice,.7),1.3);
  }
  const a=at(0,halvings), b=at(1,halvings), c=at(2,halvings);
  const elbow = [b[0],b[1],a[2]];
  s.line([a,elbow,b],gold,1.4,[3,3]);
  for(let i=1;i<halvings;i++) {
    s.point([b[0],b[1],.6-.1*i],gold,2);
  }
  s.highlight([a,b,c],mint,2.5);
  for(const p of [a,b,c]) s.point(p,mint,4);
  s.label(a,'r = 1',white,-12,-19);
  s.label(b,'r = 2',white,-5,22);
  s.label(c,'r = 4',white,6,19);
  s.label(elbow,halvings+' halvings',gold,16,-13);
}

// Uniform, source-free radial power law shown over one transverse direction.
// The represented patch ends at the normalization depth, without specifying
// a regular solution in the interior of the entire Poincaré patch.
function profile(ctx,w,h,cam,delta) {
  const s = new Scene(ctx,w,h,cam,{box:[1,.72,.67],pad:26});
  const floor = -.61;
  const at = (u,v) => [2*u-1,1.44*v-.72,floor+1.22*radialProfile(u,delta)];
  s.mesh((u,v)=>[2*u-1,1.44*v-.72,floor],16,9,ice,.05,.13);
  s.mesh(at,34,14,mint,.37,.26);
  s.flush();
  s.line([at(0,0),at(0,1)],white,1.6);
  s.line([at(1,0),at(1,1)],mint,1.6);
  s.highlight(sample(90,u=>at(u,0)),mint,2);
  const tip = at(.5,0), foot = [0,-.72,floor];
  s.highlight([tip,at(.5,1)],gold,1.6);
  s.line([foot,tip],gold,1.6,[2,2]);
  s.point(tip,gold,4);
  s.label(at(0,.5),'Boundary',ice,0,-20);
  s.label(at(1,1),'φ = 1',mint,-8,-18);
  s.label(foot,'φ '+approx(radialProfile(.5,delta)),gold,6,22);
}

export default {
  id:'dictionary',
  title:'Reading mass at the edge',
  teaser:'What can two boundary readings tell us about a field inside?',
  film:[2,6],
  lab:['Try other masses','practice.html?mu=-2#dimensions'],
  sources:[
    ['J. Maldacena, The Large N Limit of Superconformal Field Theories and Supergravity (1997)','https://arxiv.org/abs/hep-th/9711200'],
    ['E. Witten, Anti de Sitter Space and Holography (1998), §2.5, Eqs. 2.37 and 2.42–43','https://arxiv.org/pdf/hep-th/9802150#page=21'],
    ['I. R. Klebanov and E. Witten, AdS/CFT Correspondence and Symmetry Breaking (1999), §2.1, Eqs. 2.3–6','https://arxiv.org/pdf/hep-th/9905104#page=5']
  ],
  pages:[
    {
      title:'What survives a change of scale?',
      text:`<p>The <strong>AdS/CFT conjecture</strong> proposes that gravity in certain spacetimes and a quantum field theory on the boundary describe the same physics. Could two detectors on the boundary tell us the mass of a field inside?</p>
        <p>Keep detector A still and slide B away. Each sees random fluctuations. Multiply their simultaneous readings, then average over many repetitions. The result, <i>C</i>, tells us how strongly the readings vary together.</p>
        <p>Switch from AdS₃ to AdS₄, adding one spatial direction. In a region called the Poincaré patch we can use a flat boundary with two directions in space and one in time. Let <i>r</i> be the distance between the detectors on that boundary in units of their initial separation.</p>`,
      equation:'<i>C</i>(<i>r</i>) = 16 / <i>r</i><sup>2</sup>',
      proof:`<p>Call the starting separation one unit. Then <i>r</i> is the separation divided by that starting distance. Choose the scale of the readings so that <i>C</i>(1) = 16.</p>
        <p>We model an ideal measurement in the vacuum, the lowest energy state of a conformal field theory (CFT). Both detectors sample the same local quantity <i>O</i> with mean zero. The brackets in <i>C</i> = ⟨<i>O</i>(A)<i>O</i>(B)⟩ mean a quantum average. This is a two-point function. At distinct points we can use the ideal field theory prediction. Real detectors would average over a small region.</p>
        <p>For the particular quantity chosen here, doubling all separations contributes one factor of ½ per reading. A product gets both factors. That takes 16 to 4, then 4 to 1. Here the square comes from the scaling of two readings. In Chapter 1 it came from spreading a fixed flux over a sphere.</p>`,
      status:'Exact · vacuum CFT example',
      legend:'A and B sit in the boundary plane. Height gives correlation. The ring joins equally distant positions of B. Only separations from 1 to 4 are plotted.',
      control:separation,
      readout:r=>'At '+r+'× the starting distance, C '+approx(correlation(r,1))+'. Every doubling leaves a quarter.',
      draw:(ctx,w,h,cam,r)=>graph(ctx,w,h,cam,r,false),
      quiz:{
        ask:'If C = 12 at a new reference distance, what do you expect at triple that distance under the same rule?',
        options:['4','4/3','12'],
        correct:1,
        why:['Dividing by 3 accounts for only one of the two readings.','Each reading contributes a factor of ⅓, so the product averages to 12 ÷ 9.','The reference value stays 12 only at the original separation.']
      }
    },
    {
      title:'How do you weigh a correlation?',
      text:`<p>Try a different pair of identical detectors. Suppose their average product falls from 16 to 1 in just <em>one</em> doubling. Count halvings. From 16 to 8, then 4, then 2, then 1 takes four. The two copies contribute equally, so each accounts for two halvings.</p>
        <p>That count per quantity is its <strong>scaling dimension</strong>, Δ (delta). It can even be fractional. Try changing the total count and watch the slope of the bright line.</p>`,
      equation:'2Δ = log<sub>2</sub> [<i>C</i>(1) / <i>C</i>(2)]',
      proof:`<p>Choose a <em>scalar primary</em>, a local quantity with no preferred direction and a definite rule under changes of scale. Under a magnification by a factor <i>b</i>, each copy contributes a factor <i>b</i><sup>−Δ</sup>. The vacuum on flat space respects that scaling symmetry.</p>
        <p>The product therefore obeys <i>C</i>(<i>br</i>) = <i>b</i><sup>−2Δ</sup> <i>C</i>(<i>r</i>). Setting the initial separation to 1 gives <i>C</i>(<i>r</i>) = <i>C</i>(1) / <i>r</i><sup>2Δ</sup>.</p>
        <p>Divide the starting value by the value at 2. The result is 2<sup>2Δ</sup>. A base-two logarithm asks what power of 2 produced it. For a ratio of 8 we get 2Δ = 3, so Δ = 1.5. A rescaling of both detectors cancels in the ratio. Two readings suffice <em>if</em> the power law holds. More readings can test that assumption.</p>`,
      status:'Exact · scaling symmetry',
      legend:'Each line shows a different Δ. The three dots mark successive doublings of separation. Gold ticks divide the first drop into halvings.',
      control:{label:'Halvings per doubling',min:2,max:6,step:1,initial:4,format:k=>String(k)},
      camera:{yaw:-.49,pitch:.51},
      readout:k=>{
        const value=16/2**k;
        return 'From 16 to '+value+' gives Δ = '+inferDimension(16,value)+'. Double the separation once more and the average falls to '+value/2**k+'.';
      },
      draw:slopes,
      quiz:{
        ask:'A different team finds C(3) = 32 and C(6) = 4. Which Δ fits?',
        options:['3','2','1.5'],
        correct:2,
        why:['Three halvings describe the product. Divide between the two copies.','Two halvings per copy would take 32 to 2.','The separation doubles, the ratio is 8 and log₂ 8 = 3. Each copy contributes half of 3.']
      }
    },
    {
      title:'Where does a mass enter?',
      lab:['Reconstruct a bulk wave', 'labs/?lab=reconstruction'],
      text:`<p>Now look inward. A <strong>scalar field</strong> assigns a number, φ (phi), to each event. Near the boundary its shape depends on the mass parameter <i>m</i>². The AdS/CFT dictionary pairs this field with a boundary quantity.</p>
        <p>The same Δ measured with two detectors also gives the power of depth in a solution of the field equation. Move Δ. Watch the sheet bend and read off the mass parameter in units set by the AdS curvature radius <i>L</i>.</p>`,
      equation:'<i>m</i>²<i>L</i>² = Δ(Δ − 3)',
      proof:`<p>Depth <i>z</i> increases inward from the boundary at <i>z</i> = 0. Lengths on each constant-depth plane are stretched by <i>L</i>/<i>z</i>. We use units where the speed of light and the reduced Planck constant equal 1. Then <i>m</i>² has units of inverse length squared.</p>
        <p>Start with a free scalar on fixed AdS₄. Take a profile uniform in the boundary directions and constant in time. A prime measures slope with depth and two primes measure the change of slope.</p>
        <p>Here is how geometry enters the wave equation. Write <i>s</i> = <i>L</i>/<i>z</i>. A unit of coordinate depth spans proper length <i>s</i>, so the physical slope is φ′/<i>s</i>. A unit cell across the three remaining spacetime directions has measure <i>s</i>³. Their product, <i>s</i>²φ′, is the scalar flux through this cell.</p>
        <p>The free field equation sets the change of flux per unit spacetime volume equal to <i>m</i>²φ. Hence (<i>s</i>²φ′)′ / <i>s</i>⁴ = <i>m</i>²φ. Use (<i>s</i>²)′ = −2<i>s</i>²/<i>z</i> and multiply by <i>L</i>² to obtain <i>z</i>²φ″ − 2<i>z</i>φ′ = <i>m</i>²<i>L</i>²φ.</p>
        <p>Try φ = (<i>z</i>/<i>z</i><sub>0</sub>)<sup><i>p</i></sup>, with value 1 at a reference depth <i>z</i><sub>0</sub>. The power rule gives <i>z</i>φ′ = <i>p</i>φ and <i>z</i>²φ″ = <i>p</i>(<i>p</i> − 1)φ. Divide by φ for positive depth. The left side becomes <i>p</i>(<i>p</i> − 1) − 2<i>p</i> = <i>p</i>(<i>p</i> − 3).</p>
        <p>Why identify <i>p</i> with Δ? Scaling all boundary distances and the depth together leaves the AdS geometry unchanged. When the external source is off, the coefficient of the allowed depth power must therefore scale with the opposite power to keep φ unchanged. The dictionary identifies that coefficient, up to normalization, with the boundary expectation value. Its scaling dimension is <i>p</i>.</p>
        <p>The sheet displays a local solution. A physical state also needs suitable behavior far inside. We have assumed a gravity dual with a free scalar description. A measured power law alone cannot establish that duality.</p>`,
      status:'Free scalar · fixed AdS₄',
      legend:'The sheet runs from the boundary to a reference depth. Height gives φ. Width spans one boundary direction. The gold line marks half depth.',
      control:{label:'Scaling dimension Δ',min:2,max:4,step:.25,initial:2,format:number},
      camera:{yaw:-.32,pitch:.41},
      readout:d=>'Δ = '+d+' gives m²L² = '+number(massSquared(d))+'. At half depth, φ '+approx(radialProfile(.5,d))+'.',
      draw:profile,
      quiz:{
        ask:'For a field with m² = 0, which displayed dimension fits?',
        options:['3','2','4'],
        correct:0,
        why:['At Δ = 3 the second factor vanishes. The other algebraic root, 0, falls outside this slider.','The product 2 × (2 − 3) gives −2.','The product 4 × (4 − 3) gives 4.']
      }
    },
    {
      title:'Can one mass give two answers?',
      text:`<p>Keep <i>m</i>²<i>L</i>² fixed at −2. Both Δ = 1 and Δ = 2 solve the equation. Here both are physically possible. The rule we impose on the field at the edge, its <strong>boundary condition</strong>, determines which theory we get.</p>
        <p>Set both correlations to 16 at the starting separation. Pull the detectors apart. Can you tell which theory you have? Next we return to AdS₃ and ask what an entire interval on the boundary can reveal.</p>`,
      equation:'(Δ − 1)(Δ − 2) = 0',
      proof:`<p>Move −2 to the left of Δ² − 3Δ = −2. The resulting quadratic factors because 1 + 2 = 3 and 1 × 2 = 2. The two powers give different ways a free field can approach zero near the boundary.</p>
        <p>In units of the reference depth, write the two contributions as <i>a</i><i>z</i> + <i>b</i><i>z</i>². In the standard theory, turning off the source sets <i>a</i> = 0 and leaves the faster power Δ = 2. In the alternate theory it sets <i>b</i> = 0 and leaves Δ = 1. Each choice gives a separate prediction for the vacuum correlation.</p>
        <p>A negative mass parameter <i>m</i>² can be stable in AdS. Completing the square gives (Δ − 3/2)² = 9/4 + <i>m</i>²<i>L</i>². Real roots require <i>m</i>²<i>L</i>² ≥ −9/4, the Breitenlohner–Freedman stability bound for this free scalar. The two usual quantizations are available in the open window −9/4 &lt; <i>m</i>²<i>L</i>² &lt; −5/4. Checking that both modes are admissible takes additional boundary analysis, given in the Klebanov–Witten paper.</p>`,
      status:'Two quantizations · AdS₄',
      legend:'Each half of the graph shows a separate theory. Height gives correlation at the same separation. The mint arc follows Δ = 1 and gold follows Δ = 2.',
      control:{...separation},
      readout:r=>r===1?'Both read 16 by choice of units. Increase the distance to distinguish them.':
        'For Δ = 1, C '+approx(correlation(r,1))+'. For Δ = 2, C '+approx(correlation(r,2))+'. The first is '+r*r+' times the second.',
      draw:(ctx,w,h,cam,r)=>graph(ctx,w,h,cam,r,true),
      quiz:{
        ask:'Double the separation. A correlation of 80 drops to 5. Which boundary condition fits?',
        options:['Alternate, Δ = 1','Standard, Δ = 2','Both'],
        correct:1,
        why:['This choice would leave a quarter of 80, or 20.','The factor 80 ÷ 5 = 16 gives four halvings. Each copy contributes two.','Both share the mass parameter. The ratio between readings distinguishes their exponents.']
      }
    }
  ]
};
