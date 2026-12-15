import {Scene,polar,sample} from "../space.js";
export const title = "The birth of a black hole";
export const question = "Can a flash of light get trapped before the falling shell reaches it?";
export const scope = "Exact AdS₃ null-shell collapse to a nonrotating BTZ black hole";
export const status = {
  tag: "Exact classical solution",
  title: "Exact inside the stated shell model",
  result: "The shell spacetime, radial light rays, event horizon, apparent horizon and critical emission time follow from closed formulas.",
  method: "Join global AdS₃ to a nonrotating BTZ exterior across an infinitesimally thin circular null shell, then integrate radial null rays.",
  assumptions: "Classical 2+1-dimensional gravity, exact circular symmetry, zero rotation, positive final mass and a test flash with negligible backreaction.",
  limits: "Evaporation, finite shell thickness, nonsymmetric disturbances and quantum corrections are omitted. A laboratory realization in a holographic CFT is a separate question.",
  source: "https://doi.org/10.1007/JHEP03(2014)097",
  sourceLabel: "Hubeny and Maxfield (2014)"
};
export const checkpoint = {
  prompt: "Can a flash emitted before the shell reaches the final horizon radius still fail to escape?",
  options: ["No—the shell has not arrived yet.", "Yes—the event horizon depends on the entire future geometry.", "Only if the flash itself has mass."],
  answer: 1,
  explanation: "In this global collapse solution, rays emitted after the critical time meet the later shell and are trapped. The event horizon therefore extends into the pre-shell AdS region; the apparent horizon is a different, locally defined surface."
};

const edge = Math.PI / 2;
const tau = 2 * Math.PI;
const separation = Math.PI / 6;

const initial = { mass: 1, emit: -separation, clock: .37, view: "cylinder" };
const clamp = (x,a,b) => Math.max(a, Math.min(b,x));

// Dimensionless R = r₊/L, ρ = atan(r/L), t = v/L + π/2 - ρ.
// All model functions use L = c = 1. The chosen emission times meet the
// shell at a finite positive radius. A missing circle is represented by null.
export function solve(mass, emit) {
  if (!(Number.isFinite(mass) && mass > 0 && Number.isFinite(emit) && Math.abs(emit) < edge))
    throw new RangeError("Choose positive mass and emission strictly between −π/2 and π/2.");
  const R = Math.sqrt(mass), rho = Math.atan(R);
  const birth = edge - 2 * rho;
  const joint = edge - rho;
  // Snap only floating-point equality at the separatrix. Critical presets
  // use the exact unrounded launch time, even through a URL round trip.
  const critical = Math.abs(emit - birth) < 2e-14;
  if (critical) emit = birth;
  const cross = (edge - emit) / 2;
  const radius = critical ? R : Math.tan(cross);
  const q = (radius - R) / (radius + R);
  const hit = edge - cross;
  const outcome = critical ? "critical" : q > 0 ? "escape" : "capture";
  const vEnd = critical ? Infinity : -Math.log(Math.abs(q)) / R;
  const end = vEnd + (q < 0 ? edge : 0);
  return {floor:Math.min(-.4,emit-.3,birth-.3),mass, R, rho, birth, joint, emit, hit, cross, radius, q, vEnd, end, outcome};
}

export const shell = t => t >= 0 && t <= edge ? edge - t : null;
export const event = (m,t) => t < m.birth ? null : Math.min(t - m.birth,m.rho);
export const apparent = (m,t) => t < m.joint ? null : m.rho;

// In BTZ, q = (r-R)/(r+R) obeys dq/dv = R q. Evaluate in compact
// coordinates, including both endpoints, without dividing by zero.
export function btz(m,v) {
  if (!(v >= 0 && v <= m.vEnd && Number.isFinite(v))) return null;
  if (m.q === 0) return m.rho;
  if (v === m.vEnd) return m.q > 0 ? edge : 0;
  const z = m.q * Math.exp(m.R * v);
  return Math.atan2(m.R * (1 + z), 1 - z);
}

export function pulse(m,t) {
  if (t < m.emit || t > m.end) return null;
  if (t <= m.hit) return t - m.emit;
  if (m.q === 0) return m.rho;
  if (t === m.end) return btz(m,m.vEnd);
  // t(v) increases strictly along either outgoing branch. Bisect in v
  // to display all the circles on one common spacelike time slice.
  let lo = 0, hi = Math.min(t,m.vEnd);
  for (let i = 0; i < 48; i++) {
    const v = (lo + hi) / 2;
    if (v + edge - btz(m,v) < t) lo = v;
    else hi = v;
  }
  return btz(m,(lo + hi) / 2);
}

const teal = "#79edd5", amber = "#ffbf84", violet = "#ac9aff";
const white = "#f3f5f8", gray = "#a7bacb";
const fmt = (v,places=3) => Number(v.toFixed(places)).toFixed(places).replace("-", "−");
const alpha = (h,a) => h + Math.round(clamp(a,0,1)*255).toString(16).padStart(2,"0");

function stroke(c, points, color, width=1, dash=[]) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
}
function trace(c,points,color,width=2) {
  stroke(c,points,alpha(color,.055),width+10);
  stroke(c,points,alpha(color,.12),width+4);
  stroke(c,points,color,width);
}
function label(c,x,y,s,color=gray,size=12,align="left",family="Inter") {
  c.font = size+"px "+family+", sans-serif";
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(s,x,y);
}
function ring(c,x,y,r,color,width=1,q=1,fill=null,dash=[]) {
  c.beginPath();
  c.ellipse(x,y,Math.max(0,r),Math.max(0,q*r),0,0,tau);
  if (fill) { c.fillStyle = fill; c.fill(); }
  c.lineWidth = width;
  c.strokeStyle = color;
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
}
function halo(c,x,y,r,color,strength=.4) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,alpha(color,strength));
  g.addColorStop(.5,alpha(color,strength*.22));
  g.addColorStop(1,alpha(color,0));
  c.fillStyle=g;
  c.fillRect(x-r,y-r,2*r,2*r);
}
function bead(c,x,y,color,r=3) {
  halo(c,x,y,6*r,color,.75);
  ring(c,x,y,r,color,1.4,1,white);
}
function liveRing(c,cx,cy,r,q,color,width=2) {
  if (r < 2) { bead(c,cx,cy,color); return; }
  ring(c,cx,cy,r,alpha(color,.04),14,q);
  ring(c,cx,cy,r,alpha(color,.12),7,q);
  ring(c,cx,cy,r,color,width,q);
}
function legend(c,w,h) {
  const entries = [["Light pulse",teal],["Shell",amber],["Event horizon",violet],["Apparent horizon",white]];
  const narrow = w < 520;
  const size = w < 330 ? 11 : w < 600 ? 12 : 13;
  c.font = size+"px Inter, sans-serif";
  const len = s => c.measureText(s).width+29;
  const gap = Math.min(30,Math.max(10,(w-28-entries.reduce((n,[s])=>n+len(s),0))/3));
  const rowWidth = entries.reduce((n,[s])=>n+len(s),0)+3*gap;
  let x = (w-rowWidth)/2;
  entries.forEach(([s,color],i)=>{
    const y = h-19-(narrow && i<2 ? 23 : 0);
    if (narrow) x = i%2 ? w*.49 : Math.max(8,w*.49-139);
    if (i===3) stroke(c,[[x,y],[x+19,y]],violet,4);
    stroke(c,[[x,y],[x+19,y]],color,i===3?1.6:2.5,i===3?[3,4]:[]);
    label(c,x+26,y,s,white,size);
    x += len(s)+gap;
  });
}

// Spatial map of a single time slice. Grid circles are equally spaced
// in ρ. No glow or decorative thickness encodes a material shell width.
function slice(c,m,t,box) {
  const {x,y,w,h} = box;
  const cx=x+w/2, cy=y+h/2, R=Math.min(w*.43,h*.43);
  const at = (u,a) => [cx+u*Math.cos(a),cy+u*Math.sin(a)];
  const scale=R/edge;
  const eh=event(m,t), ah=apparent(m,t), sh=shell(t), ray=pulse(m,t);
  halo(c,cx,cy,1.38*R,teal,.11);
  const wash=c.createRadialGradient(cx,cy,0,cx,cy,R);
  wash.addColorStop(0,"#071321");
  wash.addColorStop(.77,"#0a2333");
  wash.addColorStop(1,"#0f3542");
  ring(c,cx,cy,R,"#7896a9",1.3,1,wash);
  for(let i=0;i<36;i++) {
    const a=tau*i/36;
    stroke(c,[at(R*.11,a),at(R,a)],i%3 ? "#a6d9ed1b" : "#a6d9ed35",.8);
  }
  for(let i=1;i<9;i++) ring(c,cx,cy,R*i/9,"#a6d9ed28",.8);
  for(let i=0;i<96;i++) {
    const a=tau*i/96;
    stroke(c,[at(R+2,a),at(R+(i%8 ? 5:9),a)],i%8 ? "#829db862" : "#abc9e3bc",1);
  }
  if(eh!==null) {
    const rad=eh*scale;
    ring(c,cx,cy,rad,"#8f7bef",1,1,"#251c50ad");
    halo(c,cx,cy,Math.max(1,rad),"#07061a",.88);
    liveRing(c,cx,cy,rad,1,violet,3.2);
  }
  if(sh!==null) {
    const rad=sh*scale;
    liveRing(c,cx,cy,rad,1,amber,2.5);
    for(let i=0;i<48;i++) {
      const a=tau*i/48;
      const [px,py]=at(rad,a);
      if(rad>15) ring(c,px,py,1.1,"#ffdfb7",.7,1,"#fff4d0");
      if(i%6===0 && rad>25 && rad<R-17) {
        const wing=4/(rad+14);
        stroke(c,[at(rad+14,a-wing),at(rad+9,a),at(rad+14,a+wing)],amber,1.3);
      }
    }
  }
  if(ah!==null) ring(c,cx,cy,ah*scale,white,1.65,1,null,[3,5]);
  if(ray!==null) {
    liveRing(c,cx,cy,ray*scale,1,teal,m.q===0?1.15:2.1);
    const r=ray*scale;
    // One fixed angular direction picks the generator plotted at right.
    stroke(c,[[cx,cy],[cx+r,cy]],"#79edd557",1,[2,4]);
    bead(c,cx+r,cy,teal,3.4);
  }
  if(t<edge) ring(c,cx,cy,1.7,"#e7efff",.9,1,white);
  else {
    stroke(c,[[cx-4,cy-4],[cx+4,cy+4]],gray,1.6);
    stroke(c,[[cx+4,cy-4],[cx-4,cy+4]],gray,1.6);
  }
}

// Cylindrical coordinate chart (ρ cos φ, ρ sin φ, t). Fit t separately
// so a near-critical flash can stay in view for arbitrarily long delays.
export function collapseScene(c,w,h,cam,m,t,top,preview=false) {
  const y=preview?0:30,H=preview?h:h-(w<520?119:99);
  const split=w>=635&&!preview?Math.round(.57*w):w;
  const s=new Scene(c,split,H,cam,{y,round:true,box:[1,1,1.04],pad:preview?9:18});
  const z=u=>2.08*(u-m.floor)/(top-m.floor)-1.04;
  const p=(r,u,a=0)=>polar(r/edge,a,z(u));
  const circle=(r,u)=>sample(128,v=>p(r,u,v*tau));
  const tube=(at,lo,hi,color,alpha,n)=>s.mesh((u,v)=>{
    const time=v===1?hi:lo+(hi-lo)*v;
    return p(at(time),time,tau*u);
  },48,n,color,alpha,.23);
  // No reflection across r=0. The shell ends there and the future axis
  // is a singular boundary of BTZ, never a continuation of the flash.
  tube(shell,0,edge,amber,.30,10);
  tube(u=>event(m,u),m.birth,m.joint,violet,.42,7);
  tube(()=>m.rho,m.joint,top,violet,.42,10);
  s.flush();
  for(let j=0;j<24;j++){
    const a=tau*j/24;
    s.line([p(edge,m.floor,a),p(edge,top,a)],j%6?'#8fb9d523':'#90bada5a',.8);
  }
  for(let k=0;k<=10;k++)
    s.line(circle(edge,m.floor+(top-m.floor)*k/10),k%10?'#82a7cc25':'#aecde88c',1);
  s.line([p(0,m.floor),p(0,edge)],'#9db9ce99',1,[2,5]);
  s.line([p(0,edge),p(0,top)],'#ffc4aeb5',1.8,[3,4]);
  s.line(circle(edge,0),alpha(amber,.78),1.6);
  s.highlight(circle(m.rho,m.joint),violet,2);
  s.line(circle(m.rho,m.joint),white,1.3,[3,6]);
  const ray=trajectory(m,top).map(([r,u])=>p(r,u));
  s.line(ray,alpha(teal,.8),1.8);
  s.point(p(m.cross,m.hit),teal,3.4);
  s.point(p(0,m.birth),violet,3.7);
  s.line(circle(edge,t),'#c4e4ffad',1.4,[],'#5281a32b');
  const eh=event(m,t),sh=shell(t),light=pulse(m,t);
  if(eh!==null)s.highlight(circle(eh,t),violet,3.8);
  if(sh!==null)s.highlight(circle(sh,t),amber,2.5);
  if(light!==null){
    s.highlight(circle(light,t),teal,1.7);
    s.point(p(light,t),teal,4.2);
  }
  if(apparent(m,t)!==null)s.line(circle(m.rho,t),white,1.5,[3,5]);
  if(preview)return;
  label(c,10,17,'Time ↑',white,15,'left','Lora');
  if(split<w){
    label(c,split+10,17,'Same instant',white,15,'left','Lora');
    slice(c,m,t,{x:split,y,w:w-split,h:H});
  }
  label(c,w-10,17,'t = '+fmt(t,2),teal,13,'right','Mono');
  s.label(p(0,m.birth),'Horizon begins',violet,-s.scale-50,38);
  s.label(p(m.cross,m.hit),'Flash meets shell',teal,s.scale+32,-47);
  if(w>455)s.label(p(0,top),'r = 0 singularity',amber,-s.scale-41,-8);
  label(c,w/2,y+H+11,stage(m,t),white,12.5,'center');
  legend(c,w,h);
  return 'Drag to rotate. Height is time. Radius is ρ = arctan(r/L). '+
    (split<w?'The disk at right shows the bright rings at that instant. ':'The bright rings share one instant. ')+
    'The apparent horizon starts where the gold shell meets the violet event horizon.';
}

function trajectory(m,top) {
  const path = [[0,m.emit],[m.cross,m.hit]];
  if(m.q===0) return path.concat([[m.rho,top]]);
  const vMax=Math.min(top,m.vEnd);
  for(let i=1;i<=96;i++) {
    const v=i===96?vMax:vMax*i/96;
    const rho=btz(m,v);
    path.push([rho,v+edge-rho]);
  }
  return path;
}

function graph(c,m,t,box,top) {
  const {x,y,w,h}=box;
  const left=x+34, right=x+w-19, bottom=y+h-8, ceiling=y+5;
  const X=rho=>left+(right-left)*rho/edge;
  const Y=u=>bottom-(bottom-ceiling)*(u-m.floor)/(top-m.floor);
  const step=top>12?5:top>6?2:1;
  const convert=([rho,u])=>[X(rho),Y(u)];
  // Every ghost line is a neighboring outgoing null ray with the same shell.
  c.save();
  c.beginPath();
  c.rect(left,ceiling,right-left,bottom-ceiling);
  c.clip();
  const shade=c.createLinearGradient(0,ceiling,0,Y(m.birth));
  shade.addColorStop(0,"#9586ff24");
  shade.addColorStop(1,"#9987ff3f");
  c.beginPath();
  c.moveTo(left,Y(m.birth));
  c.lineTo(X(m.rho),Y(m.joint));
  c.lineTo(X(m.rho),ceiling);
  c.lineTo(left,ceiling);
  c.fillStyle=shade;
  c.fill();
  for(let k=1;k<8;k++){
    const x=X(edge*k/8);
    stroke(c,[[x,ceiling],[x,bottom]],"#a7bacb1a");
  }
  for(let n=-7;n<=7;n++){
    const path=trajectory(solve(m.mass,n*.2),top);
    stroke(c,path.map(convert),"#8beedf38",1.05);
  }
  c.restore();
  for(let k=Math.ceil(m.floor/step);k*step<=top;k++){
    const lineY=Y(k*step);
    stroke(c,[[left,lineY],[right,lineY]],"#a7bacb33",.8);
    label(c,left-10,lineY,String(k*step).replace("-","−"),gray,11.5,"right","Mono");
  }
  stroke(c,[[right,ceiling],[right,bottom]],"#bad9ecad",1.5);
  stroke(c,[[left,Y(edge)],[left,bottom]],"#bad9ecad",1.5);
  // The jagged segment marks the BTZ causal singularity at r=0.
  const teeth=Math.max(1,Math.round((Y(edge)-ceiling)/6));
  const spikes=[];
  for(let i=0;i<=2*teeth;i++) spikes.push([left+(i%2?-2:2),ceiling+(Y(edge)-ceiling)*i/(2*teeth)]);
  stroke(c,spikes,gray,1.4);
  const traceH=[[left,Y(m.birth)],[X(m.rho),Y(m.joint)],[X(m.rho),ceiling]];
  trace(c,traceH,violet,4.3);
  stroke(c,[traceH[1],traceH[2]],white,1.8,[3,5]);
  trace(c,[[right,Y(0)],[left,Y(edge)]],amber,2.2);
  const path=trajectory(m,top).map(convert);
  if(m.q===0) {
    // The light ray is the event horizon. Alternate the two colors.
    stroke(c,path,teal,1.9,[4,4]);
  } else trace(c,path,teal,2.25);
  ring(c,left,Y(m.emit),4,teal,1.7,1,"#061524");
  ring(c,X(m.cross),Y(m.hit),4.3,teal,1.8,1,"#061524");
  if(m.end<Infinity) ring(c,m.q>0?right:left,Y(m.end),4,teal,1.7,1,"#061524");
  const beam=c.createLinearGradient(0,Y(t)-17,0,Y(t));
  beam.addColorStop(0,"#dbeeff00");
  beam.addColorStop(1,"#dbeeff12");
  c.fillStyle=beam;
  c.fillRect(left,Math.max(ceiling,Y(t)-17),right-left,Math.min(Y(t)-ceiling,17));
  stroke(c,[[left-2,Y(t)],[right+5,Y(t)]],"#e3f1ffc5",1.1,[4,4]);
  for(const [a,color] of [[event(m,t),violet],[shell(t),amber],[pulse(m,t),teal]]) {
    if(a!==null) bead(c,X(a),Y(t),color,color===teal?4.2:3.1);
  }
  label(c,left-6,y+h+11,"Center",gray,12);
  label(c,right+5,y+h+11,"Boundary",gray,12,"right");
  if(w>=365) label(c,(left+right)/2,y+h+11,"ρ = arctan r",gray,12,"center","Mono");
  return {left,right,ceiling,bottom};
}

const views=["rings","cylinder","paths"];
const safeNumber=(p,k,min,max,fallback)=>{
  const s=p.get(k);
  return s && s.trim() && Number.isFinite(Number(s)) ? clamp(Number(s),min,max) : fallback;
};
function stage(m,t) {
  if(t < m.emit) return t < m.birth ? "Before emission" : "The horizon is growing";
  if(m.q===0 && t<m.hit) return "Light traces the horizon";
  if(t < m.hit) return t > m.birth && m.q < 0 ? "Inside the growing horizon" : "Light moves outward";
  if(m.q===0) return "Light stays on the horizon";
  if(t>=m.end) return m.q>0 ? "Light reached the boundary" : "Light hit the singularity";
  return m.q>0 ? "Outside the horizon" : "Light turns inward";
}

export default function mount({canvas,controls,readout,params,update,invalidate}) {
  let m=solve(Math.round(100*safeNumber(params,"mass",.25,4,initial.mass))/100,
              safeNumber(params,"emit",-1.5,1.5,initial.emit));
  let view=views.includes(params.get("view")) ? params.get("view") : initial.view;
  const maxTime=()=>Math.max(2.15,Number.isFinite(m.end)?m.end+.32:0);
  let top=maxTime();
  const fraction=x=>x-Math.floor(x);
  // Leave a short hold at the endpoint so a scrub all the way to the
  // right can settle on the final slice without looping back to the start.
  const active=.97;
  let offset=safeNumber(params,"phase",0,1,active*(initial.clock-m.floor)/(top-m.floor));
  let elapsed=0, now=m.floor+Math.min(1,offset/active)*(top-m.floor), held=false, plot=null;
  const duration=13;
  function seek(t) {
    now=clamp(t,m.floor,top);
    offset=fraction(active*(now-m.floor)/(top-m.floor)-elapsed/duration);
  }
  readout.setAttribute("aria-live","polite");
  controls.innerHTML=`
    <label for="mass">Final mass μ <output id="mass-val" for="mass"></output></label>
    <input type="range" id="mass" min="0.25" max="4" step="0.01">
    <label for="emit">Emission time tₑ <output id="emit-val" for="emit"></output></label>
    <input type="range" id="emit" min="-1.5" max="1.5" step="any">
    <div class="choices" role="group" aria-label="Choose a light pulse">
      <button type="button" data-d="-1">Early</button>
      <button type="button" data-d="0">Critical</button>
      <button type="button" data-d="1">Late</button>
    </div>
    <label for="instant">Slice time t <output id="instant-val" for="instant" aria-live="off"></output></label>
    <input type="range" id="instant" min="-1.65" step="any">
    <div class="choices" role="group" aria-label="View">
      <button type="button" data-view="rings">Rings</button>
      <button type="button" data-view="cylinder">3D</button>
      <button type="button" data-view="paths">Paths</button>
    </div>
    <p class="hint" id="horizon-dates"></p>
    <p class="hint">Pause to scrub time. Try Critical, then increase the mass without changing the flash.</p>
  `;
  const get=id=>controls.querySelector("#"+id);
  const mass=get("mass"), emit=get("emit"), clock=get("instant"), output=get("instant-val");
  const choices=controls.querySelectorAll("[data-d]"), switches=controls.querySelectorAll("[data-view]");
  function save() {
    update({mass:m.mass, emit:m.emit, view, phase:offset});
  }
  function refresh() {
    mass.value=m.mass; emit.value=m.emit; clock.min=m.floor; clock.max=top; clock.value=now;
    get("mass-val").value=fmt(m.mass,2);
    get("emit-val").value=fmt(m.emit);
    for(const b of choices) b.setAttribute("aria-pressed",String(Math.abs(m.emit-(m.birth+Number(b.dataset.d)*separation))<2e-14));
    for(const b of switches) b.setAttribute("aria-pressed",String(b.dataset.view===view));
    const status=m.q===0 ? "Light rides the horizon" : m.q>0 ? "Light escapes" : "Light is captured";
    const end=m.q===0 ? "The ray stays at the final horizon radius." :
      (m.q>0?"Boundary arrival":"Singularity reached")+" at t = "+fmt(m.end)+".";
    const cmp=m.q===0?"=":m.q>0?"&gt;":"&lt;";
    const near=m.q!==0 && fmt(m.radius)===fmt(m.R);
    readout.innerHTML='<p><strong>'+status+'</strong></p><p>'+end+'</p><p>'+
      (near?'At the shell, r − r₊ = '+(m.radius-m.R).toExponential(3):
        'At the shell, r = '+fmt(m.radius)+' '+cmp+' r₊ = '+fmt(m.R))+'</p>';
    get("horizon-dates").innerHTML="Event horizon from t = "+fmt(m.birth)+
      "<br>Apparent horizon from t = "+fmt(m.joint);
    canvas.setAttribute("aria-label","Radial collapse. "+status+". "+end+
      " Event horizon begins at "+fmt(m.birth)+", apparent horizon at "+fmt(m.joint)+". Use the time slider to inspect a slice.");
  }
  function select(mass,emission,follow=false) {
    m=solve(mass,emission); top=maxTime();
    seek(follow ? m.hit-.19 : now);
    refresh(); save();
  }
  mass.oninput=()=>select(mass.valueAsNumber,m.emit);
  emit.oninput=()=>select(m.mass,emit.valueAsNumber);
  for(const b of choices) b.onclick=()=>select(m.mass,m.birth+Number(b.dataset.d)*separation,true);
  for(const b of switches) b.onclick=()=>{view=b.dataset.view;refresh();save()};
  clock.oninput=()=>{seek(clock.valueAsNumber);save()};
  clock.onpointerdown=()=>{held=true};
  function release() {
    if(held) {held=false;seek(now);save()}
  }
  clock.onchange=release;
  clock.onpointerup=clock.onpointercancel=clock.onlostpointercapture=clock.onblur=release;
  function pick(e,begin) {
    if(!plot) return;
    const b=canvas.getBoundingClientRect();
    const x=e.clientX-b.left,y=e.clientY-b.top;
    if(begin) {
      if(x<plot.left-6 || x>plot.right+6 || y<plot.ceiling-5 || y>plot.bottom+5) return;
      canvas.setPointerCapture(e.pointerId); held=true;
    }
    if(held) {
      seek(m.floor+(top-m.floor)*(plot.bottom-y)/(plot.bottom-plot.ceiling));
      save();
    }
  }
  canvas.onpointerdown=e=>pick(e,true);
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pick(e,false)};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
  refresh();
  return {
    reset(){
      m=solve(initial.mass,initial.emit);top=maxTime();
      view=initial.view;held=false;elapsed=0;seek(initial.clock);refresh();save();
    },
    get spatial(){return view==="cylinder"},
    draw(c,w,h,time,cam) {
      elapsed=time;
      if(!held) now=m.floor+(top-m.floor)*Math.min(1,fraction(offset+time/duration)/active);
      clock.value=now;
      clock.style.setProperty("--fill",100*(now-m.floor)/(top-m.floor)+"%");
      output.value=fmt(now,2);
      if(cam){plot=null;return collapseScene(c,w,h,cam,m,now,top)}
      const paired=w>=565 && view!=="paths";
      const paths=paired || view==="paths";
      const split=paired?Math.round(w*.50):w;
      const body={x:0,y:36,w:split,h:h-(w<520?126:105)};
      c.lineCap="round";
      c.lineJoin="round";
      const header=view==="paths"?"Light paths ↑":"Spatial slice";
      label(c,12,17,header,white,w<370?14:16,"left","Lora");
      label(c,split-12,17,"t = "+fmt(now,2),teal,13,"right","Mono");
      if(view!=="paths") {
        slice(c,m,now,body);
        label(c,split/2,body.y+body.h+11,stage(m,now),white,12.5,"center");
      }
      plot=null;
      if(paths) {
        const right=paired?{...body,x:split+12,w:w-split-12}:body;
        if(paired) {
          label(c,right.x+8,17,"Light paths",white,16,"left","Lora");
          label(c,w-18,17,"time ↑",gray,12.5,"right","Mono");
        }
        plot=graph(c,m,now,right,top);
      }
      legend(c,w,h);
    }
  };
}

export const lesson = `<h2>Can a lamp outrun a falling shell?</h2>
<p>Imagine a lamp at the center of a circular universe. A ring of matter rushes inward from its outer edge at the speed of light. The lamp flashes in every direction. Outside observers wait for a signal. How late can the lamp flash and still be seen?</p>
<p>The surprise is that the light can be moving outward through empty space and already have lost its chance. Follow one ray <strong>backward</strong> to find the exact cutoff. Every earlier flash gets through. The flash right at the cutoff stays on the horizon.</p>
<ol>
<li>Reset the experiment. In <strong>Rings</strong>, the gold circle is a thin shell of freely falling radiation. The green circle is a test flash whose energy is too small to change the geometry. The outside rim represents the distant boundary.</li>
<li>Choose <strong>Paths</strong>. Read upward for later times and rightward for larger radii. Open circles mark emission, the crossing of the shell and the endpoint if there is one. The region shaded violet lies inside the event horizon. Faint lines show other possible flashes. Pause and move the time slider to see one instant, marked by a horizontal line.</li>
<li>Compare <strong>Early</strong>, <strong>Critical</strong> and <strong>Late</strong>. Each sets an emission time for the current mass. The mass slider then leaves that emission time fixed. Choose <strong>3D</strong> to stack the circular slices in time. The replay starts a fresh copy of the same collapse each time.</li>
</ol>
<details><summary>Predict what happens to a critical flash if you add more mass</summary>
<p>The matter meets the flash at the same radius as before. Increasing the mass increases the radius of the final black hole. The meeting point now lies inside its horizon. Reduce the mass below its original value and the signal escapes. The lamp and the local geometry at emission were identical in all three experiments.</p></details>

<h2>Two ways to locate a horizon</h2>
<p>An <strong>event horizon</strong> separates events that can send signals to the distant boundary from events that cannot. The fastest route toward the edge follows an outward radial light ray. Any angular motion uses up some of the available speed. If even the radial ray fails, every future signal from that point fails. The violet curve traces the limiting ray, right on the dividing line.</p>
<p>There is also a test you can perform on a circle at one instant. Send light outward from the whole circle and ask whether its circumference initially increases. On a <strong>trapped circle</strong> both the outgoing and ingoing light fronts shrink. The outermost circle where outgoing light has zero initial expansion defines the <strong>apparent horizon</strong> on our slices. Its white dashes start where the shell meets the violet line. From then on the two horizons coincide.</p>
<p>The distinction resembles trying to catch the last train. You can check whether you are making progress toward the station right now. Whether you can catch the train also depends on its departure time. Here the crucial future event is the collision of your light with the falling shell.</p>

<h3>The geometry on each side</h3>
<p>The model has two space dimensions and one time dimension. Anti-de Sitter space, or AdS, has a negative cosmological constant. Call its curvature length <em>L</em>. We measure lengths in units of <em>L</em> and times in units of the light travel time across <em>L</em>. Set the light speed and <em>L</em> to one.</p>
<p>Let <em>r</em> be the radius inferred by dividing a circle’s circumference by 2π, and φ the angle around it. The <strong>advanced time</strong> <em>v</em> labels inward light rays by the time they leave the boundary. The shell is the whole surface <em>v</em> = 0. The metric gives the squared spacetime interval between neighboring events.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>d</mi><msup><mi>s</mi><mn>2</mn></msup><mo>=</mo><mi>−</mi><mi>f</mi><mspace width="0.167em"></mspace><mi>d</mi><msup><mi>v</mi><mn>2</mn></msup><mo>+</mo><mn>2</mn><mspace width="0.167em"></mspace><mi>d</mi><mi>v</mi><mspace width="0.167em"></mspace><mi>d</mi><mi>r</mi><mo>+</mo><msup><mi>r</mi><mn>2</mn></msup><mspace width="0.167em"></mspace><mi>d</mi><msup><mi>ϕ</mi><mn>2</mn></msup></mrow></math>
<p>The single function <em>f</em> changes when the shell goes by. Initially we have empty global AdS. Afterward we have the nonrotating black hole discovered by Bañados, Teitelboim and Zanelli, abbreviated <strong>BTZ</strong>.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>f</mi><mo>=</mo><mrow><mo stretchy="true" form="prefix">{</mo><mtable><mtr><mtd columnalign="left" style="text-align: left"><mn>1</mn><mo>+</mo><msup><mi>r</mi><mn>2</mn></msup></mtd><mtd columnalign="left" style="text-align: left"><mi>v</mi><mo>&lt;</mo><mn>0</mn></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><msup><mi>r</mi><mn>2</mn></msup><mo>−</mo><mi>μ</mi></mtd><mtd columnalign="left" style="text-align: left"><mi>v</mi><mo>&gt;</mo><mn>0</mn></mtd></mtr></mtable></mrow></mrow></math>
<p>In the usual BTZ convention μ = 8<em>G</em>₃<em>M</em>, where <em>G</em>₃ is Newton’s constant in this spacetime and <em>M</em> is the final mass. Empty global AdS has mass parameter −1. The shell therefore adds 1 + μ in these units. This step in mass describes an infinitesimally thin shell of radiation, called <strong>null dust</strong>. The sliders cover positive final mass and zero rotation.</p>

<h3>Why does light reverse direction?</h3>
<p>For radial light, the angle stays fixed and the interval vanishes. Factoring the first two terms of the metric gives two branches.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>d</mi><mi>v</mi><mo>=</mo><mn>0</mn><mspace width="1.0em"></mspace><mtext mathvariant="normal">or</mtext><mspace width="1.0em"></mspace><mfrac><mrow><mi>d</mi><mi>r</mi></mrow><mrow><mi>d</mi><mi>v</mi></mrow></mfrac><mo>=</mo><mfrac><mi>f</mi><mn>2</mn></mfrac></mrow></math>
<p>The first branch is the infalling one. The second is the outgoing one. The word “outgoing” labels the branch even where its radius decreases. An outward front of circumference <em>C</em> = 2π<em>r</em> has fractional expansion</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mfrac><mn>1</mn><mi>C</mi></mfrac><mfrac><mrow><mi>d</mi><mi>C</mi></mrow><mrow><mi>d</mi><mi>v</mi></mrow></mfrac><mo>=</mo><mfrac><mi>f</mi><mrow><mn>2</mn><mi>r</mi></mrow></mfrac><mi>.</mi></mrow></math>
<p>Before the shell this is positive at every positive radius. Afterward it vanishes at the horizon radius and becomes negative inside. The ingoing branch always shrinks toward the center.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>r</mi><mo>+</mo></msub><mo>=</mo><msqrt><mi>μ</mi></msqrt></mrow></math>
<p>For example, doubling the horizon radius requires four times the final mass. A ray meeting the shell outside this radius keeps expanding. One meeting it inside turns inward. The special ray meeting it exactly there stays at that radius forever.</p>

<h2>Find the critical emission time</h2>
<p>An infinite range of radii must fit on a finite screen. We use a compact radius ρ, pronounced rho, and a time <em>t</em> that agrees with <em>v</em> at the boundary.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>ρ</mi><mo>=</mo><mo>arctan</mo><mi>r</mi><mo>,</mo><mspace width="2.0em"></mspace><mi>t</mi><mo>=</mo><mi>v</mi><mo>+</mo><mfrac><mi>π</mi><mn>2</mn></mfrac><mo>−</mo><mi>ρ</mi></mrow></math>
<p>At the center ρ = 0. At the boundary ρ approaches π/2. Equal screen distances represent equal changes in ρ, so you can read off positions, though a ruler on the screen would give distorted physical distances. The height and width of the time plot have independent scales.</p>
<details><summary>Why use two clocks?</summary>
<p>The coordinate <em>v</em> stays constant along an entire incoming light ray. A picture at one <em>v</em> would show that whole ray at once. We want a snapshot across space instead. At fixed <em>t</em>, a radial step has <em>dv</em> = <em>dr</em> / (1 + <em>r</em>²). Substitution into the metric gives</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>d</mi><msup><mi>s</mi><mn>2</mn></msup><mo>=</mo><mfrac><mrow><mn>2</mn><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>+</mo><msup><mi>r</mi><mn>2</mn></msup><mo stretchy="true" form="postfix">)</mo></mrow><mo>−</mo><mi>f</mi></mrow><msup><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>+</mo><msup><mi>r</mi><mn>2</mn></msup><mo stretchy="true" form="postfix">)</mo></mrow><mn>2</mn></msup></mfrac><mspace width="0.167em"></mspace><mi>d</mi><msup><mi>r</mi><mn>2</mn></msup><mi>.</mi></mrow></math>
<p>On either side of the shell, <em>f</em> is at most 1 + <em>r</em>². The coefficient is positive even inside the black hole. The angular term is also positive away from the axis, so each regular snapshot is spacelike. That means neighboring points on it are separated in space. This coordinate choice lets a slice extend through the horizon.</p></details>
<p>The shell follows ρ = π/2 − <em>t</em>. Before the shell, use the outgoing equation to calculate the change in ρ.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mfrac><mrow><mi>d</mi><mi>ρ</mi></mrow><mrow><mi>d</mi><mi>v</mi></mrow></mfrac><mo>=</mo><mfrac><mn>1</mn><mrow><mn>1</mn><mo>+</mo><msup><mi>r</mi><mn>2</mn></msup></mrow></mfrac><mfrac><mrow><mi>d</mi><mi>r</mi></mrow><mrow><mi>d</mi><mi>v</mi></mrow></mfrac><mo>=</mo><mfrac><mn>1</mn><mn>2</mn></mfrac></mrow></math>
<p>Then <em>dt</em>/<em>dv</em> = 1/2 as well. An outward flash launched from the center at time <em>t</em>ₑ has ρ = <em>t</em> − <em>t</em>ₑ. Equating these two straight lines gives the compact radius where the flash meets the shell.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>ρ</mi><mo>×</mo></msub><mo>=</mo><mfrac><mrow><mi>π</mi><mi>/</mi><mn>2</mn><mo>−</mo><msub><mi>t</mi><mi>e</mi></msub></mrow><mn>2</mn></mfrac><mo>,</mo><mspace width="2.0em"></mspace><msub><mi>r</mi><mo>×</mo></msub><mo>=</mo><mo>tan</mo><msub><mi>ρ</mi><mo>×</mo></msub></mrow></math>
<p>Now work backward from the final stationary horizon. Its compact radius is ρ₊ = arctan <em>r</em>₊. Substitute ρ₊ for the crossing radius. The limiting flash leaves the center at <em>t</em><sub>H</sub>, the birth of the event horizon. The shell reaches the final horizon radius at <em>t</em><sub>A</sub>, the first appearance of the marginal circle in the thin-shell limit.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>t</mi><mi>H</mi></msub><mo>=</mo><mfrac><mi>π</mi><mn>2</mn></mfrac><mo>−</mo><mn>2</mn><msub><mi>ρ</mi><mo>+</mo></msub></mrow></math>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>t</mi><mi>A</mi></msub><mo>=</mo><mfrac><mi>π</mi><mn>2</mn></mfrac><mo>−</mo><msub><mi>ρ</mi><mo>+</mo></msub></mrow></math>
<p>For μ = 1 these times are 0 and π/4. The shell still needs until π/2 to reach the center. At <em>t</em> = 0.4 the event horizon is already a circle of compact radius 0.4. All outgoing light in the empty region is still expanding there.</p>
<details><summary>Can the event horizon begin before the shell even leaves the boundary?</summary>
<p>Choose μ = 4. Then <em>r</em>₊ = 2 and <em>t</em><sub>H</sub> ≈ −0.644. The boundary launch is at zero. This ordering refers to our time slices. The invariant statement is that part of the event horizon lies in the pure AdS region. Someone at the lamp cannot detect this horizon by a local curvature measurement or receive advance warning. The escape test depends on the whole future of the spacetime.</p></details>

<h2>Check the arrival time yourself</h2>
<p>After the crossing, write <em>R</em> = <em>r</em>₊. A useful change of variable turns the nonlinear ray equation into an exponential.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>q</mi><mo>=</mo><mfrac><mrow><mi>r</mi><mo>−</mo><mi>R</mi></mrow><mrow><mi>r</mi><mo>+</mo><mi>R</mi></mrow></mfrac></mrow></math>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mfrac><mrow><mi>d</mi><mi>q</mi></mrow><mrow><mi>d</mi><mi>v</mi></mrow></mfrac><mo>=</mo><mfrac><mrow><mn>2</mn><mi>R</mi></mrow><msup><mrow><mo stretchy="true" form="prefix">(</mo><mi>r</mi><mo>+</mo><mi>R</mi><mo stretchy="true" form="postfix">)</mo></mrow><mn>2</mn></msup></mfrac><mfrac><mrow><msup><mi>r</mi><mn>2</mn></msup><mo>−</mo><msup><mi>R</mi><mn>2</mn></msup></mrow><mn>2</mn></mfrac><mo>=</mo><mi>R</mi><mi>q</mi></mrow></math>
<p>Let <em>q</em><sub>×</sub> be the value at the shell. Since the shell has <em>v</em> = 0, the solution is <em>q</em>(<em>v</em>) = <em>q</em><sub>×</sub> exp(<em>Rv</em>). The boundary corresponds to <em>q</em> = 1 and the black hole’s singular endpoint to <em>q</em> = −1. For a noncritical ray, either endpoint is reached at</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>v</mi><mrow><mi mathvariant="normal">e</mi><mi mathvariant="normal">n</mi><mi mathvariant="normal">d</mi></mrow></msub><mo>=</mo><mi>−</mi><mfrac><mrow><mo>ln</mo><mrow><mo stretchy="true" form="prefix">|</mo><msub><mi>q</mi><mo>×</mo></msub><mo stretchy="true" form="postfix">|</mo></mrow></mrow><mi>R</mi></mfrac><mi>.</mi></mrow></math>
<p>For an escaping ray the displayed arrival time equals this value. For a captured ray add π/2 because its endpoint has ρ = 0. Exactly at criticality <em>q</em> remains zero. This explains the long delay as you tune the emission time closer to critical. The time axis grows to keep the endpoint in view.</p>
<h3>A pair of worked flashes</h3>
<p>Set μ = 1. The <strong>Early</strong> button launches π/6 before the critical flash. The crossing has ρ = π/3 and <em>r</em> = √3. Thus <em>q</em><sub>×</sub> = 2 − √3 and the boundary sees the pulse at ln(2 + √3) ≈ 1.317.</p>
<p>The <strong>Late</strong> button launches π/6 after the critical flash. The crossing has ρ = π/6 and <em>r</em> = 1/√3. The sign of <em>q</em><sub>×</sub> flips. The endpoint now lies at the singularity at <em>t</em> ≈ 1.317 + 1.571 = 2.888. In the static BTZ region the jagged line marks a causal singularity of the spacetime identification. The local curvature away from the shell stays that of AdS.</p>

<h2>What the boundary learns</h2>
<p>In holography this idealized energy injection models a rapid, spatially uniform disturbance of a quantum system on a circle. A boundary detector can register the arrival of an escaping signal. Locating the event horizon requires an assumption about the whole future, here that the exterior remains the same stationary black hole indefinitely. Even a boundary probe that reaches inside a growing horizon, such as a geometric surface used to calculate entanglement, gives no way to send a light signal out from behind it.</p>
<p>The solution is classical, circularly symmetric and fixed once the shell is specified. We stop the flash at first arrival, neglect its own gravity and leave out evaporation. The shell is a continuous distribution of radiation. Two colliding point particles form a separate gravitational system. They too can produce a BTZ black hole at sufficient energy, as <a href="https://doi.org/10.1088/0264-9381/16/3/032">Matschull showed in 1999</a>.</p>
<h3>Primary sources</h3>
<p>Start with <a href="https://doi.org/10.1103/PhysRevLett.69.1849">Bañados, Teitelboim and Zanelli (1992)</a> for the black hole and <a href="https://doi.org/10.1103/PhysRevD.48.1506">Bañados and colleagues (1993)</a> for its global geometry. <a href="https://doi.org/10.1103/PhysRevD.52.6860">Husain (1995)</a> treats circular null-fluid collapse and apparent horizons. Section 2 and Appendix A of <a href="https://doi.org/10.1007/JHEP03(2014)097">Hubeny and Maxfield (2014)</a> develop the spacetime coordinates, collapsing-shell model and holographic probes used here.</p>`;

