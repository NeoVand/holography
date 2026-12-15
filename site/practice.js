// The online edition supplies the same state as the original worked exercise.
// Independent axes are normalized for display. A stack of solutions uses its
// second axis for a parameter, never for an invented dimension of spacetime.
import {Scene,viewport,sample,polar,tau,mint,gold,lilac,white,ice,fade} from './space.js';
import {pageScene} from './labs/information.js';

const {cos,sin,exp,sqrt,PI,log2,log10}=Math;
const radians=x=>x*PI/180;
const range=([lo,hi],u)=>lo+(hi-lo)*u;
const t=([lo,hi],x)=>(x-lo)/(hi-lo);
const fmt=x=>Math.abs(x)<1e-12?'0':Math.abs(x)<.0001?x.toExponential(2):Number(x.toFixed(4)).toString();

// Every 3D view states what its third axis means. This prevents a parameter
// sweep, state space or embedding diagram from being mistaken for physical
// space. The equation and primary source remain in the lesson below it.
export const viewFacts=Object.freeze({
  powers:{kind:'Parameter family',axes:['log₂ distance','exponent p','log₂ signal'],
    claim:'Exact graph of y = r⁻ᵖ for the displayed values.',
    display:'The rows compare different exponents. Their spacing is a reading aid, not another spatial direction.'},
  tangent:{kind:'Parameter family',axes:['step h','expansion point a','(a + h)³'],
    claim:'The surface is exact. The gold curve is the selected first- or second-order Taylor approximation at a = 1.',
    display:'The a direction compares nearby expansion problems; it is not time or space.'},
  phase:{kind:'Complex-number diagram',axes:['real part','imaginary part','phase θ'],
    claim:'The radius and phase obey z = r(cos θ + i sin θ) exactly.',
    display:'The vertical phase stack unwraps repeated complex planes. It is a diagram, not physical space.'},
  modes:{kind:'Spacetime graph',axes:['position x/L','time t/T₁','displacement u'],
    claim:'Exact standing-wave solution for the ideal fixed-end string shown in the equation.',
    display:'Height is the scalar displacement. The surface covers one fundamental period.'},
  action:{kind:'Path family',axes:['path parameter t','deformation a','position x(t)'],
    claim:'Every row exactly evaluates the displayed one-parameter family of paths.',
    display:'The a direction labels trial paths. It is not a second time or spatial coordinate.'},
  thermal:{kind:'Parameter family',axes:['temperature ratio θ','degeneracy g','excited-state probability'],
    claim:'Exact canonical probability for the finite two-level counting model in the lesson.',
    display:'Only integer g rows represent the stated number of excited states. Lines between samples guide the eye.'},
  interference:{kind:'Quantum state space',axes:['Bloch X','Bloch Y','Bloch Z'],
    claim:'Exact Bloch-sphere representation of the displayed pure qubit.',
    display:'The sphere is state space, not ordinary space. The X projection fixes the + measurement probability.'},
  trace:{kind:'Quantum state space',axes:['coherence X','coherence Y','population Z'],
    claim:'Exact two-dimensional representation of the |00⟩, |11⟩ subspace and the reduced state of A.',
    display:'The sphere organizes density matrices. Tracing out B removes the transverse coherence seen by A.'},
  cones:{kind:'Spacetime diagram',axes:['position x','position y','time ct'],
    claim:'Exact null cone of flat 2+1-dimensional Minkowski spacetime.',
    display:'The original event remains at y = 0. Rotation supplies a second spatial direction so the cone can be inspected.'},
  gravity:{kind:'Physical spatial embedding',axes:['x/rₛ','y/rₛ','embedding height Z/rₛ'],
    claim:'Isometric embedding of the equatorial, constant-Schwarzschild-time spatial slice outside the horizon.',
    display:'Z reproduces intrinsic spatial distances. It is not gravitational potential, and redshift comes from the time metric.'},
  quanta:{kind:'Discrete spectrum',axes:['occupation q','mode number n','energy E/ℏω₁'],
    claim:'Exact oscillator energies E = (q + ½)ℏωₙ for the displayed ideal modes.',
    display:'Only the dots are allowed states. Connecting lines are visual guides and do not make q or n continuous.'},
  gaussian:{kind:'Probability family',axes:['value x','source J','probability density'],
    claim:'Exact normalized Gaussian for the displayed quadratic integral at fixed stiffness a.',
    display:'The J direction compares probability distributions. It is not a physical spatial direction.'},
  gauge:{kind:'Phase-transport diagram',axes:['real phase component','imaginary phase component','link order'],
    claim:'The spokes exactly show accumulated U(1) phase at the four lattice sites.',
    display:'Height orders discrete links. Dashed helices only guide the eye between sites; the loop is not a spacetime path.'},
  scale:{kind:'Leading parameter flow',axes:['log₁₀ scale b','dimension Δ','log₁₀ coupling ĝ'],
    claim:'Evaluation of the displayed linearized scaling law ĝ(b) ≈ 0.01 b⁴⁻Δ.',
    display:'This is a leading approximation near weak coupling. Growth to order one leaves that controlled regime.'},
  geometry:{kind:'Hyperbolic geometry family',axes:['boundary position x','AdS depth z','interval width ℓ'],
    claim:'Exact semicircular geodesics of the Poincaré half-plane, sampled for display.',
    display:'The ℓ direction stacks separate boundary intervals. Proper length uses the AdS metric, not Euclidean screen length.'},
  couplings:{kind:'Dictionary parameter family',axes:['log₁₀ λ','log₁₀ N','log₁₀ gₛ'],
    claim:'Direct evaluation of α′/L² = 1/√λ and gₛ = λ/(4πN) in the stated convention.',
    display:'The surface maps parameter space. Classical gravity requires both displayed corrections to be small.'},
  dimensions:{kind:'Solution space',axes:['mass m²L²','Im Δ','Re Δ'],
    claim:'Exact roots of Δ(Δ − 3) = m²L² for a free scalar in AdS₄.',
    display:'Below the stability bound the roots are complex. The plot shows algebraic branches, not a particle trajectory.'},
  waves:{kind:'Bulk field profile',axes:['boundary position x','AdS depth z','field ratio φ/z'],
    claim:'Exact evaluation of the two-mode teaching profile written in the lesson.',
    display:'This is a fixed-background scalar profile. It omits interactions and gravitational backreaction.'},
  intervals:{kind:'RT candidate family',axes:['boundary position','AdS depth','gap ratio u'],
    claim:'Leading classical RT comparison for two equal intervals in vacuum AdS₃.',
    display:'The u direction stacks separate boundary problems. Solid curves win; dashed curves are the competing saddle.'},
  page:{kind:'Exact discrete average',axes:['collected qubits k','total qubits N','mean entropy in bits'],
    claim:'Page’s exact finite-dimensional Haar average at every plotted integer point.',
    display:'Only dots are evaluated Hilbert-space dimensions. Lines guide the eye and do not define fractional qubits.'}
});

const compact=x=>Object.is(x,-0)?'0':Number(Number(x).toPrecision(12)).toString();

// Shared exercise links are data, not executable state. Accept only controls
// declared by the current exercise, clamp them to the published range, and
// snap them to the published step before the original lab sees them.
export function readPracticeShare(params,controls){
  const values={};
  for(const [id,,min,max,step] of controls){
    const raw=params.get(id),number=Number(raw);
    if(raw===null||raw.trim()===''||!Number.isFinite(number))continue;
    const clipped=Math.max(min,Math.min(max,number));
    const snapped=step>0?min+Math.round((clipped-min)/step)*step:clipped;
    values[id]=+Math.max(min,Math.min(max,snapped)).toFixed(12);
  }
  const camera={};
  // Absent or blank values should preserve the exercise's chosen camera.
  // Number(null) would flatten the view even on the first visit.
  const yaw=Number(params.get('yaw')?.trim()||NaN),pitch=Number(params.get('pitch')?.trim()||NaN);
  if(Number.isFinite(yaw))camera.yaw=((yaw%tau)+tau)%tau;
  if(Number.isFinite(pitch))camera.pitch=Math.max(.055,Math.min(1.53,pitch));
  return {values,camera,active:params.get('view')!=='diagram'};
}

export function practiceShareURL(base,id,controls,values,cam,active=true){
  const url=new URL(base);
  url.search='';url.hash='';
  for(const [key] of controls){
    const value=Number(values[key]);
    if(Number.isFinite(value))url.searchParams.set(key,compact(value));
  }
  url.searchParams.set('yaw',compact(cam.yaw));
  url.searchParams.set('pitch',compact(cam.pitch));
  if(!active)url.searchParams.set('view','diagram');
  url.hash=id;
  return url.href;
}

export function bloch(p,phi){
  const r=2*sqrt(p*(1-p));
  return polar(r,radians(phi),2*p-1);
}
export function embedding(r,angle){
  // Equatorial, constant Schwarzschild t. In units of r_s, 1+(dZ/dr)^2 = r/(r-1).
  return polar(r,angle,2*sqrt(r-1));
}
export function dimensionRoots(mu){
  const q=mu+2.25;
  return [-1,1].map(sign=>[1.5+sign*sqrt(Math.max(0,q)),sign*sqrt(Math.max(0,-q))]);
}
export function transportAngles(flux,choice){
  return [0,flux-choice,flux-choice,flux-choice,flux];
}

// Plot a graph over two variables. Integer-valued inputs get separate rows
// or points. In particular the number of species is never interpolated.
function graph(s,{x,y,z,at,f,axes,label,rows=false,dots=false,n=44,m=22,extra}){
  const pos=(a,b,h=f(a,b))=>[2*t(x,a)-1,1.48*t(y,b)-.74,1.28*t(z,h)-.64];
  const [a,b]=at;
  const strip=(v,g=f)=>sample(n,u=>pos(range(x,u),v,g(range(x,u),v)));
  const corners=[[x[0],y[0]],[x[1],y[0]],[x[0],y[1]]].map(([i,j])=>pos(i,j,z[0]));
  const high=pos(x[0],y[0],z[1]);
  for(const p of [...corners.slice(1),high])s.line([corners[0],p],'#9cbfe675',1);
  if(rows){
    for(let j=y[0];j<=y[1];j++){
      const path=strip(j);
      s.line(path,fade(ice,.42),1.2);
      if(dots)for(const p of path)s.point(p,ice,2.6);
    }
  }else{
    s.mesh((u,v)=>pos(range(x,u),range(y,v)),n,m,(u,v)=>{
      const k=t(z,f(range(x,u),range(y,v)));
      return ['#6b80c0','#669ada','#5ac3d8','#65dbc9','#99efd3'][Math.max(0,Math.min(4,Math.floor(5*k)))];
    },.57,.35);
    s.flush();
  }
  const p=pos(a,b);
  if(extra){
    s.line(strip(b,extra),gold,2,[5,4]);
    s.line([p,pos(a,b,extra(a,b))],gold,2);
    s.point(pos(a,b,extra(a,b)),gold);
  }
  s.highlight(strip(b),mint,2.4);
  if(dots)for(const q of strip(b))s.point(q,mint,3.5);
  s.line([pos(a,b,z[0]),p],white,1.3,[3,3]);
  s.point(p,white,5);
  s.label(p,fmt(f(a,b)),white,0,-18);
  s.label(corners[1],axes[0]+' = '+(x[1]===PI?'π':x[1]),ice,0,16);
  s.label(corners[2],axes[1]+' = '+y[1],ice,0,16);
  s.label(high,axes[2]+' = '+z[1],ice);
  return label+' Mint follows '+axes[1]+' = '+fmt(b)+'. The white point gives '+axes[2]+'.';
}

function sphere(s,{mix,phi},trace){
  const tip=bloch(mix,phi),local=[0,0,tip[2]];
  s.mesh((u,v)=>polar(sin(v*PI),u*tau,cos(v*PI)),38,18,ice,.17,.29);
  s.flush();
  for(let i=0;i<3;i++){
    const axis=[0,0,0];axis[i]=1;
    s.line([axis.map(x=>-x),axis],'#bad9ff94',1.2);
    s.label(axis,['X','Y','Z'][i],ice);
  }
  s.curve(u=>polar(Math.hypot(...tip.slice(0,2)),u*tau,tip[2]),lilac,1.7);
  s.highlight([[0,0,0],tip]);s.point(tip,mint,5);
  const projection=trace?local:[tip[0],0,0];
  s.line([tip,projection],gold,1.7,[4,4]);
  s.point(projection,gold,4);
  s.label(projection,trace?'Z = '+fmt(local[2]):'X = '+fmt(tip[0]),gold,0,20);
  return trace?'Mint describes the joint state in the 00, 11 subspace. Gold is A alone. Tracing out B leaves only Z = 2p − 1. Change the phase and watch which point moves.':
    'The mint Bloch vector represents the qubit. Its gold shadow on X sets P(+) = (1 + X)/2. Turn the phase through 180° to reverse that projection.';
}

function phases(s,v,loop){
  const angles=loop?transportAngles(v.flux,v.choice):null;
  const radius=loop?.67:v.radius/1.5;
  const p=(u,a)=>polar(radius,radians(a),1.8*u-.9);
  const levels=loop?4:6;
  for(let i=0;i<=levels;i++){
    s.curve(u=>p(i/levels,360*u),fade(ice,.39),1);
    s.line([[0,0,p(i/levels,0)[2]],p(i/levels,0)],fade(ice,.39));
  }
  s.line([[0,0,-.9],[0,0,.9]],ice,1,[2,4]);
  if(loop){
    angles.forEach((a,i)=>{
      const q=p(i/4,a);
      const color=i===4?gold:mint;
      if(i)s.curve(u=>p((i-1+u)/4,range([angles[i-1],a],u)),fade(color,.74),1.6,64,[3,3]);
      s.highlight([[0,0,q[2]],q],color,2);s.point(q,color);
      s.label(q,'ABCDA'[i]+'  '+a+'°',color,0,i===0?18:-16);
    });
    return 'Read upward from A. Each spoke shows the accumulated phase after a link. Dashes guide the eye between discrete sites. Changing χ moves the middle spokes but leaves the return angle fixed.';
  }
  const q=p(v.theta/360,v.theta);
  s.curve(u=>p(u,360*u),fade(lilac,.62),2);
  s.highlight(sample(96,u=>p(u*v.theta/360,u*v.theta)));
  s.highlight([[0,0,q[2]],q],gold,2);s.point(q,gold);
  s.line([q,[q[0],q[1],-.9]],white,1,[4,4]);
  s.label(q,v.theta+'°',gold);s.label(p(0,0),'Re',ice,0,16);s.label(p(0,90),'Im',ice);
  return 'Stack the complex planes by angle from 0° to 360°. The gold radius is r. Project down to the first plane and the helix closes into a circle.';
}

function cones(s,v){
  const ring=(a,h)=>polar(Math.abs(h),a,h);
  for(const direction of [-1,1]){
    s.mesh((u,r)=>ring(u*tau,direction*r),44,11,direction>0?mint:lilac,.39,.24);
    s.curve(u=>ring(u*tau,direction),direction>0?mint:lilac,1.5);
  }
  s.flush();
  const z=v.time/4,q=[v.place/4,0,z];
  s.line([[0,0,-1],[0,0,1]],ice,1.2,[4,3]);
  s.line([[-1,0,0],[1,0,0]],ice);
  s.highlight(sample(96,u=>ring(u*tau,z)),gold,1.8);
  s.line([[0,0,z],q],gold,1.5,[3,3]);s.highlight([[0,0,0],q],white);
  s.point([0,0,0],mint);s.point(q,white);
  s.label([0,0,1],'ct',ice);s.label([1,0,0],'x',ice);s.label(q,'Event',white,0,17);
  return 'Time runs up. Rotating the light rays about the time axis adds a second spatial coordinate y. The event stays at y = 0. The gold circle has radius c|t|.';
}

function gravity(s,{rad,elapsed}){
  const at=(r,a)=>{
    const [x,y,z]=embedding(r,a);
    return [x/8,y/8,(z-sqrt(7))/8];
  };
  s.mesh((u,v)=>at(1+7*v*v,u*tau),68,24,(u,v)=>v<.28?lilac:ice,.45,.34);
  s.flush();
  s.curve(u=>at(1,u*tau),gold,2.6);
  s.highlight(sample(144,u=>at(rad,u*tau)));
  const q=at(rad,-PI/4);
  s.point(q,white,4);
  s.label(q,fmt(elapsed*sqrt(1-1/rad))+' s',white,42,27);
  s.label(at(1,PI/2),'rₛ',gold,-34,-10);s.label(at(8,PI/2),'8 rₛ',ice);
  return 'One Schwarzschild equatorial space slice. In units of rₛ, height Z = 2√(r − 1) reproduces radial distances. Gold marks the horizon limit. The mint ring’s clock rate comes separately from the time component of the metric.';
}

function roots(s,mu){
  const p=(m,k)=>{
    const [re,im]=dimensionRoots(m)[k];
    return [(m-.5)/3.5,im*.83,(re-1.5)/3];
  };
  const o=p(-2.25,0);
  s.line([[-1,0,0],[1,0,0]],ice);
  s.line([[o[0],-.78,0],[o[0],.78,0]],ice);s.line([[o[0],0,-.86],[o[0],0,.86]],ice);
  for(const k of [0,1]){
    const color=k?mint:lilac;
    s.highlight(sample(112,u=>p(6.25*u*u-2.25,k)),color);
    s.highlight(sample(64,u=>p(-.75*u*u-2.25,k)),gold);
    const q=p(mu,k);
    s.point(q,white);
    if(k||mu!==-2.25)s.label(q,k?'Δ₊':'Δ₋',white,0,k?-16:16);
  }
  s.label(o,'−9/4',gold,0,20);
  s.label([1,0,0],'m²L²',ice);s.label([o[0],.78,0],'Im Δ',ice);s.label([o[0],0,.86],'Re Δ',ice);
  return 'The two roots meet at the stability bound. Below it they leave the real plane as complex conjugates in gold. Above it the allowed boundary conditions still matter.';
}

function arcs(s,v,intervals){
  const scale=intervals?1.6:5;
  const at=(r,d,a,h)=>[(d-r*cos(PI*a))/scale,h,.5-r*sin(PI*a)/scale];
  const gap=v.gap===.414?Math.SQRT2-1:v.gap;
  const row=u=>intervals?(.05+1.15*u):1+4*u;
  const height=u=>1.3*u-.65;
  const shapes=r=>intervals?[[.5,-(1+r)/2],[.5,(1+r)/2],[1+r/2,0],[r/2,0]]:[[r,0]];
  const win=(i,r)=>!intervals||r===Math.SQRT2-1||(i>=2)===(r<Math.SQRT2-1);
  for(let j=0;j<=18;j++){
    const r=row(j/18);
    shapes(r).forEach(([a,d],i)=>{
      if(win(i,r))s.curve(u=>at(a,d,u,height(j/18)),fade(i<2?ice:lilac,.47),1.1);
    });
  }
  const r=intervals?gap:v.ell/2,y=height(intervals?(gap-.05)/1.15:(r-1)/4);
  shapes(r).forEach(([a,d],i)=>{
    const cut=intervals?0:Math.asin(v.eps/a)/PI;
    const curve=u=>at(a,d,u,y);
    if(!intervals){
      s.curve(curve,fade(white,.6),1,96,[3,4]);
      const ends=[curve(cut),curve(1-cut)];
      s.line(ends,gold,1.5,[4,3]);s.label(ends[0],'ε',gold);
    }
    if(win(i,r))s.highlight(sample(134,u=>curve(cut+u*(1-2*cut))),i<2?mint:lilac);
    else s.curve(curve,fade(white,.76),1.4,96,[3,4]);
    if(i<2)s.line([curve(0),curve(1)],white,2);
  });
  s.label([0,.65,.5],intervals?'u = 1.2':'ℓ = 10',ice);
  s.label([0,-.65,.5],intervals?'u = 0.05':'ℓ = 2',ice);
  return intervals?'Stack equal-interval experiments by gap ratio u. Solid mint arcs split the regions, violet arcs join them. Dashes mark the losing candidate in your row. Both win at the switch.':
    'Stack semicircles by interval width ℓ. Each row has its own boundary. The gold cutoff removes the two short ends. Measure the mint segment using the AdS metric.';
}

export function practiceScene(c,w,h,cam,id,v){
  const scene=(box,round=false)=>new Scene(c,w,h,cam,{box,round,pad:w<350?21:30});
  const plot=options=>graph(scene([1,.74,.64]),options);
  switch(id){
    case 'powers':return plot({x:[0,3],y:[1,4],z:[-12,0],rows:true,at:[log2(v.dist),v.power],
      f:(x,p)=>-p*x,axes:['log₂ r','p','log₂ y'],
      label:'Each line is one exponent. Doubling r drops the log signal by p.'});
    case 'tangent':return plot({x:[-.75,.75],y:[.75,1.25],z:[-1.5,8],at:[v.shift,1],
      f:(h,a)=>(a+h)**3,extra:(h,a)=>a**3+3*a*a*h+(v.order===2?3*a*h*h:0),
      axes:['h','a','y'],label:'Rows vary the expansion point a in (a + h)³. Compare the exact curve with the gold Taylor prediction at a = 1.'});
    case 'phase':return phases(scene([1,1,.9],true),v,false);
    case 'modes':return plot({x:[0,1],y:[0,1],z:[-1,1],at:[.5/v.nmode,v.clock],n:54,m:48,
      f:(x,y)=>sin(PI*v.nmode*x)*cos(tau*v.nmode*y),axes:['x/L','t/T₁','u'],
      label:'A full period of the fundamental stacks up behind the string. The dot tracks the first lobe. Nodes stay at zero through every frame.'});
    case 'action':return plot({x:[0,1],y:[-2.4,2.4],z:[-.25,1.25],at:[.5,v.bend],
      f:(x,a)=>x+a*x*(1-x),extra:x=>x,axes:['t','a','x'],
      label:'Every row connects the same endpoints. Gold repeats the stationary path for comparison. The dot marks the midpoint.'});
    case 'thermal':return plot({x:[.1,4],y:[1,8],z:[0,1],rows:true,at:[v.heat,v.copies],
      f:(x,g)=>1-1/(1+g*exp(-1/x)),axes:['θ','g','P'],
      label:'Each row counts a different number of excited states. More ways to be excited raise the probability at fixed temperature.'});
    case 'interference':case 'trace':return sphere(scene([1,1,1],true),v,id==='trace');
    case 'cones':return cones(scene([1,1,1],true),v);
    case 'gravity':return gravity(scene([1,1,.34],true),v);
    case 'quanta':return plot({x:[0,6],y:[1,5],z:[0,32.5],n:6,rows:true,dots:true,at:[v.occupation,v.mode],
      f:(q,n)=>(q+.5)*n,axes:['q','n','E / ℏω₁'],
      label:'Each dot is one allowed energy in units of ℏω₁. Lines guide the eye. A higher mode has a steeper energy ladder.'});
    case 'gaussian':return plot({x:[-5,5],y:[-2,2],z:[0,.8],n:74,at:[v.sourceJ/v.stiff,v.sourceJ],
      f:(x,j)=>sqrt(v.stiff/tau)*exp(-v.stiff*(x-j/v.stiff)**2/2),axes:['x','J','Density'],
      label:'Each row is normalized. The peak moves to x = J/a. Its width depends only on stiffness a.'});
    case 'gauge':return phases(scene([.7,.7,.9],true),v,true);
    case 'scale':return plot({x:[0,3],y:[3,5],z:[-5,1],at:[v.decades,v.dimension],
      f:(x,d)=>-2+(4-d)*x,axes:['log₁₀ b','Δ','log₁₀ ĝ'],
      label:'The linearized flow twists around the flat row at Δ = 4. Growth to order one takes the approximation outside its reliable range.'});
    case 'geometry':case 'intervals':return arcs(scene([1,.65,.5]),v,id==='intervals');
    case 'couplings':return plot({x:[-2,6],y:[1,8],z:[-12,4],rows:true,at:[v.p,v.rank],
      f:(p,r)=>p-r-log10(4*PI),extra:p=>-p/2,axes:['log λ','log N','log gₛ'],
      label:'Base-ten logs. Each row increases N tenfold. Gold shows log(α′/L²), independent of N. Look for both values below −1.'});
    case 'dimensions':return roots(scene([1,.8,.9]),v.mu);
    case 'waves':return plot({x:[-PI,PI],y:[0,2],z:[-1.5,1.5],n:100,m:21,at:[0,v.z],
      f:(x,z)=>exp(-z)*cos(x)+.5*exp(-v.n*z)*cos(v.n*x),axes:['x','z','φ/z'],
      label:'Follow the ripples inward from z = 0. The short wave fades first. At the boundary the graph uses the limiting ratio.'});
    case 'page':return pageScene(c,w,h,cam,v.q,v.k,false,18);
    default:throw new RangeError('Unknown exercise '+id);
  }
}

// The staged page adds this module to the immutable lab. Observe the original
// redraw so sliders, presets, animation, navigation and resets share one state.
if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id);
  let slug=current().id;
  const pose=id=>({
    powers:[-.64,.68],couplings:[.62,.85],thermal:[-.42,.51],action:[-.57,.62],
    modes:[.41,.64],geometry:[-.38,.67],intervals:[-.36,.64],gravity:[-.25,.42],
    interference:[-.51,.36],trace:[-.51,.36],waves:[.48,.64],dimensions:[-.62,.48]
  })[id]||[.32,.49];
  const initial={yaw:0,pitch:0};
  function orient(){
    [initial.yaw,initial.pitch]=pose(slug);
  }
  orient();
  const shared=readPracticeShare(new URLSearchParams(location.search),current().controls);
  Object.assign(state[index],shared.values);
  Object.assign(initial,shared.camera);
  if(Object.keys(shared.values).length)update();
  const view=viewport(get('plot'),{
    hide:['legend','caption','mobile-caption'].map(get),
    initial,
    active:shared.active,
    onchange:()=>update(),
    draw(c,w,h,cam){
      const id=current().id;
      const hint=practiceScene(c,w,h,cam,id,state[index]);
      return 'Drag to rotate. '+hint.replace(/^Drag to turn. /,'');
    }
  });
  const share=document.createElement('button');
  share.type='button';share.className='space-share';share.textContent='Copy setup';
  share.setAttribute('aria-label','Copy this exact exercise setup');
  view.bar.append(share);
  let copiedTimer=0;
  share.addEventListener('click',async()=>{
    const url=practiceShareURL(location.href,slug,current().controls,state[index],view.cam,view.active);
    try{
      await navigator.clipboard.writeText(url);
      share.textContent='Copied';
      clearTimeout(copiedTimer);
      copiedTimer=setTimeout(()=>share.textContent='Copy setup',1600);
    }catch{
      window.prompt('Copy this exercise link',url);
    }
  });
  const derivation=document.createElement('details');
  derivation.className='space-proof';
  derivation.innerHTML=`<summary>Why this shape?</summary>
    <p>Measure lengths in Schwarzschild radii. At fixed time on the equator, a radial step dr has squared length r dr²/(r − 1). On an ordinary surface of revolution the same step has squared length dr² + dZ².</p>
    <p>Matching them gives (dZ/dr)² = 1/(r − 1). Integrate outward from r = 1 to get Flamm’s paraboloid, Z = 2√(r − 1). The angular length r dφ already agrees. The plotted surface stops at r = 8.</p>
    <p>Turning the surface upside down would preserve every distance. The redshift comes from a different part of the metric, gₜₜ. See <a href="https://relativite.obspm.fr/blackholes/bholes.pdf#page=315">Gourgoulhon, figure 9.14</a>.</p>`;
  get('explain').after(derivation);
  derivation.hidden=slug!=='gravity';
  const guide=document.createElement('details');
  guide.className='space-guide';
  const summary=document.createElement('summary');
  const kind=document.createElement('span');
  const summaryText=document.createElement('strong');
  kind.className='space-kind';summaryText.textContent='What this 3D means';
  summary.append(kind,summaryText);
  const facts=document.createElement('dl');
  const fields=['Axes','Calculated here','Display convention'];
  const values=fields.map(label=>{
    const row=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');
    term.textContent=label;row.append(term,value);facts.append(row);return value;
  });
  guide.append(summary,facts);
  view.note.after(guide);
  function explainView(){
    const fact=viewFacts[slug];
    kind.textContent=fact.kind;
    values[0].textContent=fact.axes.join(' · ');
    values[1].textContent=fact.claim;
    values[2].textContent=fact.display;
  }
  // The offline page supplies the relevant chapter or chapter range.
  // Start at the first chapter for a range, keeping its full label visible.
  const chapter=get('chapter'),film=document.createElement('a');
  film.id='exercise-film';
  function linkFilm(){
    const part=index<splitAt?1:2;
    const start=parseInt(chapters[index],10);
    film.href='watch.html?part='+part+'&chapter='+start+'&guided=1';
    film.textContent=chapter.textContent+' ↗';
    film.setAttribute('aria-label','Study '+chapter.textContent+' in steps, starting at chapter '+start);
    chapter.replaceChildren(film);
  }
  explainView();
  linkFilm();
  new MutationObserver(()=>{
    if(!film.isConnected)linkFilm();
    if(slug!==current().id){
      if(location.search)history.replaceState(null,'',location.pathname+location.hash);
      slug=current().id;orient();Object.assign(view.cam,initial);derivation.hidden=slug!=='gravity';explainView();
    }
    view.invalidate();
  }).observe(get('plot'),{childList:true});
}
