import {Scene,sample,lilac} from "../space.js";
// Classical Ryu–Takayanagi entropy for two intervals in the vacuum on a circle.
export const title = "The entanglement wedge";
export const question = "When do two separate arcs of a circle share one connected region of space?";
export const scope = "Vacuum on a circle · static AdS₃ · leading large-c entropy";
export const status = {
  tag: "Leading large-c result",
  title: "Analytic geometry, semiclassical entropy",
  result: "The competing geodesic lengths and their connected–disconnected switch are analytic in a fixed slice of pure AdS₃. Entropy uses the leading Ryu–Takayanagi term.",
  method: "Compare the two allowed pairings of boundary-anchored geodesics and keep the smaller total length.",
  assumptions: "A static vacuum CFT on a circle with a classical AdS₃ dual, distinct endpoints and large central charge. The shared cutoff cancels from the comparison.",
  limits: "Bulk quantum entropy, 1/c corrections, time dependence and excited states are excluded. The switch shown here is a result for this state and region geometry.",
  source: "https://doi.org/10.1103/PhysRevLett.96.181602",
  sourceLabel: "Ryu and Takayanagi (2006)"
};
export const checkpoint = {
  prompt: "At an exact tie between the connected and disconnected RT pairings, which one does the leading calculation select?",
  options: ["The connected pairing, uniquely.", "The disconnected pairing, uniquely.", "Neither uniquely—the leading saddles are degenerate."],
  answer: 2,
  explanation: "Equal regulated lengths give equal leading large-c entropies. Bulk entropy and other subleading corrections can lift the tie; the leading plot alone cannot, and it does not imply that all order-one correlations vanish."
};

const {PI, sin, cos, atan2, hypot, sqrt, abs, min, max} = Math;
const deg = PI / 180, tau = 2 * PI, floorArc = 18;
const mint = "#79edd5", gold = "#ffbf84", violet = "#ac9aff";
const white = "#f3f5f8", soft = "#a7bacb", navy = "#071019";
const presets = {
  split: [60, 120, 60],
  tie: [90, 90, 90],
  unequal: [60, 60, 120],
  joined: [120, 60, 120]
};
const initial = [102, 52, 116, 270];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const wrap = x => ((x % 360) + 360) % 360;
const chord = x => sin(x * deg / 2);
const names = ["a", "gap", "b", "angle"];

// a, gap, b and the remaining gap are consecutive clockwise angles in degrees.
// angle is the bisector of the first gap. Each handle has a half-degree origin
// at most. Use an integer grid for lengths so that exact ties are reproducible.
export function parseIntervals(params) {
  let left = 360;
  return names.map((key, i) => {
    const raw = params.get(key);
    const n = raw?.trim() && Number.isFinite(Number(raw)) ? Number(raw) : initial[i];
    if (i === 3) return wrap(Math.round(wrap(n) * 2) / 2);
    const span = clamp(Math.round(n), floorArc, left - (3 - i) * floorArc);
    left -= span;
    return span;
  });
}
export function intervals([a, g, b, angle = 270]) {
  const h = 360 - a - g - b;
  if (![a,g,b,h].every(x => Number.isFinite(x) && x > 0) || !Number.isFinite(angle)) {
    throw new RangeError("The intervals and both gaps must have positive sizes.");
  }
  // Ptolemy's identity turns the diagonal product into p + q.
  const p = chord(a) * chord(b), q = chord(g) * chord(h);
  const diff = Math.log(p / q) / 3;
  const tie = abs(diff) < 2e-14;
  const delta = tie ? 0 : diff;
  const start = angle - g / 2 - a;
  return {
    spans: [a, g, b, h],
    ends: [start, start+a, start+a+g, start+a+g+b],
    p, q,
    x: tie ? 0.5 : p / (p + q),
    delta, info: max(0, delta), phase: tie ? "tie" : delta > 0 ? "joined" : "split"
  };
}
export function dragEndpoint(values, i, angle) {
  const {ends, spans} = intervals(values);
  const prev = (i + 3) % 4;
  const motion = wrap(angle - ends[i] + 180) - 180;
  const d = clamp(Math.round(motion), floorArc - spans[prev], spans[i] - floorArc);
  spans[prev] += d;
  spans[i] -= d;
  return [...spans.slice(0, 3), wrap(values[3] + (i === 1 || i === 2 ? d / 2 : 0))];
}

// An ideal geodesic is a circle normal to the rim (or a diameter). The
// signed sweep is span - pi, including major boundary intervals.
export function geodesic(start, span) {
  const a = start * deg, h = span * deg / 2, m = a + h;
  const p = [cos(a), sin(a)], q = [cos(a + 2*h), sin(a + 2*h)];
  const sweep = 2*h - PI;
  if (abs(sweep) < 1e-9) return {p, q, point: t => [p[0]*(1-2*t), p[1]*(1-2*t)],
    trace(path, X, Y, R) { path.lineTo(X+R*q[0], Y+R*q[1]); }};
  const cx = cos(m) / cos(h), cy = sin(m) / cos(h);
  const radius = abs(Math.tan(h)), t0 = atan2(p[1]-cy, p[0]-cx);
  return {p, q, cx, cy, radius,
    point(t) { return [cx + radius*cos(t0+t*sweep), cy + radius*sin(t0+t*sweep)]; },
    trace(path, X, Y, R) { path.arc(X+cx*R, Y+cy*R, radius*R, t0, t0+sweep, sweep < 0); }
  };
}

// Regular {7,3} reference tiles. Reflect a central heptagon in its sides
// using inversion in circles orthogonal to the unit circle.
let tileCache;
function referenceMesh() {
  if (tileCache) return tileCache;
  const n = 7, ch = 1 / (Math.tan(PI/n) * Math.tan(PI/3));
  const r = sqrt((ch - 1) / (ch + 1));
  const seed = Array.from({length:n}, (_,i) => [r*sin(tau*i/n), -r*cos(tau*i/n)]);
  const queue = [[[0,0], seed]], seen = new Set(["0/0"]), path = new Path2D();
  const norm = ([x,y]) => x*x+y*y;
  for (let k = 0; k < queue.length; k++) {
    const [center, poly] = queue[k];
    for (let i=0; i<n; i++) {
      const a = poly[i], b = poly[(i+1)%n];
      const d = 2 * (a[0]*b[1] - b[0]*a[1]);
      // A radial edge lies on a diameter. Its adjacent center has the same
      // radius and is also reached through that tile's other neighbors.
      if (abs(d) < 1e-10) {
        path.moveTo(...a); path.lineTo(...b); continue;
      }
      const x = ((1+norm(a))*b[1] - (1+norm(b))*a[1]) / d;
      const y = ((1+norm(b))*a[0] - (1+norm(a))*b[0]) / d;
      const r2 = x*x+y*y-1;
      if (r2 <= 0) continue;
      const reflect = ([u,v]) => {
        const t = r2 / ((u-x)**2 + (v-y)**2);
        return [x + t*(u-x), y + t*(v-y)];
      };
      const c = reflect(center), key = Math.round(c[0]*1e6)+"/"+Math.round(c[1]*1e6);
      if (!seen.has(key) && norm(c) < 0.958) {
        seen.add(key);
        queue.push([c, poly.map(reflect)]);
      }
      if (norm(c) < norm(center) - 1e-9) continue;
      const p = atan2(a[1]-y,a[0]-x), q = atan2(b[1]-y,b[0]-x);
      path.moveTo(...a);
      path.arc(x,y,sqrt(r2),p,q,sin(q-p) < 0);
    }
  }
  return tileCache = path;
}

function dot(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x,y,r,0,tau);
  ctx.fillStyle=color; ctx.fill();
}
function line(ctx, x,y,a,b, color, width=1) {
  ctx.strokeStyle=color; ctx.lineWidth=width;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(a,b); ctx.stroke();
}
function label(ctx, text, x,y, color, size=12, align="center", family="Inter", weight=400) {
  ctx.fillStyle=color;
  ctx.font=weight+" "+size+'px "'+family+'", '+(family==="Mono"?"monospace":"sans-serif");
  ctx.textAlign=align; ctx.textBaseline="middle";
  ctx.fillText(text,x,y);
}

function layout(w,h) {
  const wide = w >= 565;
  const stacked = !wide && h >= 510;
  const dw = wide ? Math.min(w-208, Math.round(0.64*w), h-10) : w;
  const dh = stacked ? h-146 : h;
  const top = wide || stacked ? 0 : 24;
  const R = min(dw/2-34, (dh-top)/2-45);
  const X = dw/2, Y = (dh-26+top)/2;
  const chart = wide ? [dw+14,h/2-min(159,h*.35),w-dw-38,min(318,h*.7),false]
    : stacked ? [max(14,w*.11),dh+7,w-2*max(14,w*.11),122,true] : null;
  return {X, Y, R, dw, dh, chart};
}

function legend(ctx, width, y, tie) {
  const items = tie ? ["Minima","Shared","Optional"] : ["Minimum","Alternate","Wedge"];
  const size = width<330 ? 10.4 : width<410 ? 11.4 : 12;
  const key = width<330 ? 14 : 19;
  const gap = width < 350 ? 11 : 19;
  ctx.save();
  ctx.font = size+'px "Inter", sans-serif';
  const spans = items.map(t => ctx.measureText(t).width+key+6);
  let x = (width-spans.reduce((a,b)=>a+b)-2*gap)/2;
  items.forEach((text,i)=>{
    if (i<2 && !(i===1 && tie)) {
      ctx.setLineDash(i===1?[4,3]:[]);
      line(ctx,x,y,x+key,y,i===0?mint:gold,2);
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = i===2 && tie ? "#665399" : "#236660";
      ctx.fillRect(x,y-4,key,8);
      if (tie && i===2) {
        for(let k=0;k<key-4;k+=4) line(ctx,x+k,y+4,x+k+4,y-4,violet);
      }
    }
    label(ctx,text,x+key+6,y,soft,size,"left");
    x+=spans[i]+gap;
  });
  ctx.restore();
}

function drawDisk(ctx, pos, model, paths, mesh, time, hover) {
  const {X,Y,R,dw,dh}=pos, {ends,spans,phase}=model;
  const tie = phase==="tie";
  const screen = a => [X+R*cos(a*deg), Y+R*sin(a*deg)];
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const outer=R+min(31,R*.26);
  const fog = ctx.createRadialGradient(X,Y,0,X,Y,outer);
  fog.addColorStop(0,"#10283e"); fog.addColorStop(.72,"#102338");
  fog.addColorStop(R/outer,"#123045"); fog.addColorStop(1,"#16495d00");
  dot(ctx,X,Y,outer,fog);
  dot(ctx,X,Y,R,"#0d1e31");
  ctx.save();
  ctx.translate(X,Y); ctx.scale(R,R);
  ctx.beginPath(); ctx.arc(0,0,.987,0,tau); ctx.clip();
  ctx.strokeStyle="#6c97b665"; ctx.lineWidth=.72/R;
  ctx.stroke(mesh);
  ctx.restore();
  // A cap follows the geodesic out, then the rim back. The connected
  // domain is the complement in the disk of the two gap caps.
  const fill = ctx.createLinearGradient(X-R,Y-.2*R,X+R,Y+.2*R);
  fill.addColorStop(0,"#34bda877"); fill.addColorStop(.5,"#30b9ab3b");
  fill.addColorStop(1,"#3ccfb574");
  ctx.fillStyle=fill;
  ctx.fill(phase==="joined"?paths.joined:paths.split,"evenodd");
  if (tie) {
    ctx.save();
    ctx.clip(paths.bridge,"evenodd");
    ctx.fillStyle="#a891f730"; ctx.fillRect(X-R,Y-R,2*R,2*R);
    ctx.strokeStyle="#baadff79"; ctx.lineWidth=1;
    ctx.beginPath();
    for(let s=-R; s<=3*R; s+=9) {
      ctx.moveTo(X+s,Y-R); ctx.lineTo(X+s-2*R,Y+R);
    }
    ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle="#64849c"; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.arc(X,Y,R,0,tau); ctx.stroke();
  // Dotted path for the competitor, solid for every true minimum.
  for (const chosen of [false,true]) {
    paths.curves.forEach(({geo,path},i)=>{
      if ((tie || (i%2===1)===(phase==="joined")) !== chosen) return;
      ctx.save();
      if (chosen) {
        ctx.strokeStyle="#72ffe231"; ctx.lineWidth=7; ctx.stroke(path);
        ctx.strokeStyle=mint; ctx.lineWidth=2.35; ctx.stroke(path);
        // A moving glint traces a static geodesic. It has no time interpretation.
        const u=(time*.135+(i<2?.08:.58))%1;
        const t=i<2 ? u : 1-u;
        const [dx,dy]=geo.point(t),x=X+R*dx,y=Y+R*dy;
        const halo=ctx.createRadialGradient(x,y,0,x,y,14);
        halo.addColorStop(0,"#e1fffaca"); halo.addColorStop(1,"#7afee400");
        dot(ctx,x,y,14,halo); dot(ctx,x,y,2.5,"#f1fffe");
      } else {
        ctx.strokeStyle=gold; ctx.lineWidth=1.85; ctx.setLineDash([5,5]); ctx.stroke(path);
      }
      ctx.restore();
    });
  }
  for(let i=0;i<4;i++) {
    const begin=ends[i]*deg, end=(ends[i]+spans[i])*deg, mid=(begin+end)/2;
    if(i%2===0) {
      ctx.save();
      ctx.beginPath(); ctx.arc(X,Y,R,begin,end);
      ctx.lineWidth=11; ctx.strokeStyle="#74e8d032"; ctx.stroke();
      ctx.lineWidth=5.2; ctx.strokeStyle=mint; ctx.stroke();
      ctx.restore();
    }
    const tag=["A","g","B","h"][i];
    const offset = i%2===0?21:19;
    label(ctx,tag,X+(R+offset)*cos(mid),Y+(R+offset)*sin(mid),
      i%2===0?mint:soft,i%2===0?20:15,"center","Lora");
  }
  ends.forEach((a,i)=>{
    const [x,y]=screen(a), rr=R<120?9.6:10.8;
    if(hover===i) dot(ctx,x,y,rr+6,"#d2fff944");
    dot(ctx,x,y,rr+1.8,navy); dot(ctx,x,y,rr,hover===i?mint:white);
    label(ctx,String(i+1),x,y+.45,navy,rr+1,"center","Inter",700);
  });
  legend(ctx,dw,dh-12,tie);
  if (!pos.chart) label(ctx,"x = "+model.x.toFixed(3)+"   ·   I/c = "+model.info.toFixed(4),X,12,mint,12,"center","Mono");
  ctx.restore();
}

function drawChart(ctx, area, m) {
  const [x,y,w,h,short]=area;
  const top=y+(short?10:58), bottom=y+h-(short?27:64);
  const left=x+30, right=x+w-6, mid=(left+right)/2;
  const fx=t=>left+t*(right-left), fy=v=>bottom-v*(bottom-top)/1.30;
  ctx.save(); ctx.lineCap="round"; ctx.lineJoin="round";
  if (!short) {
    label(ctx,"Mutual information",x,y+7,white,w>231?18:16,"left","Lora");
    label(ctx,"I / c  "+m.info.toFixed(4),x,y+34,mint,14,"left","Mono");
  }
  for(const z of [0,.6,1.2]) {
    label(ctx,z.toString(),left-8,fy(z),soft,10.5,"right","Mono");
    line(ctx,left,fy(z),right,fy(z),z?"#45607c6b":"#7794a9",1);
  }
  const curve = new Path2D();
  curve.moveTo(left,bottom); curve.lineTo(mid,bottom);
  for (let i=1;i<=136;i++) {
    const t=i/136*1.30;
    curve.lineTo(fx(1/(1+Math.exp(-3*t))),fy(t));
  }
  const fill = ctx.createLinearGradient(0,top,0,bottom);
  fill.addColorStop(0,"#67fedd5c");fill.addColorStop(1,"#67fedd09");
  const band=new Path2D(curve);
  band.lineTo(fx(1/(1+Math.exp(-3*1.3))),bottom); band.closePath();
  ctx.fillStyle=fill;ctx.fill(band);
  ctx.strokeStyle=mint;ctx.lineWidth=2.4;ctx.stroke(curve);
  ctx.setLineDash([3,4]);line(ctx,mid,top,mid,bottom,violet,1.2);ctx.setLineDash([]);
  const X=fx(m.x), Y=fy(m.info);
  if (m.info>0) line(ctx,X,Y,X,bottom,"#ecf6f790",1);
  dot(ctx,X,Y,8,"#79edd547");dot(ctx,X,Y,5,navy);dot(ctx,X,Y,3.6,white);
  for(const [v,t] of [[0,"0"],[.5,"½"],[1,"1"]]) {
    label(ctx,t,fx(v),bottom+15,v===.5?violet:soft,v===.5?15:11,"center","Mono");
  }
  label(ctx,(short?"I / c":"switch"),short?left+4:mid-8,top+7,short?mint:violet,11,short?"left":"right");
  if (short) {
    label(ctx,"x",right+9,bottom+15,soft,12,"left","Lora");
  } else {
    label(ctx,"Cross ratio   x = "+m.x.toFixed(3),mid,bottom+43,soft,12.5);
  }
  ctx.restore();
}

function makePaths({ends,spans}, {X,Y,R}) {
  const split=new Path2D(), joined=new Path2D();
  joined.arc(X,Y,R,0,tau); joined.closePath();
  const curves=ends.map((a,i)=>{
    const geo=geodesic(a,spans[i]),path=new Path2D();
    path.moveTo(X+R*geo.p[0],Y+R*geo.p[1]); geo.trace(path,X,Y,R);
    const cap=new Path2D(path);
    cap.arc(X,Y,R,(a+spans[i])*deg,a*deg,true);cap.closePath();
    (i%2===0?split:joined).addPath(cap);
    return {geo,path};
  });
  const bridge=new Path2D(joined);bridge.addPath(split);
  return {split,joined,bridge,curves};
}

// Inverse stereographic projection to the lower hemisphere. Orthogonal
// circles in the disk become vertical plane sections of the sphere.
export function lift([x,y]){
  const d=1+x*x+y*y;
  return [2*x/d,2*y/d,1-2/d];
}
export function wedgeScene(c,w,h,cam,m,preview=false){
  const s=new Scene(c,w,h,cam,{round:true,box:[1,1,.5],pad:preview?10:32});
  const point=([x,y,z])=>[x,-y,z+.5];
  const rim=a=>point([cos(a*deg),sin(a*deg),0]);
  const selected=i=>m.phase==='tie'||(m.phase==='joined')===!!(i%2);
  const globe=(u,v)=>[sin(v*PI/2)*cos(u*tau),sin(v*PI/2)*sin(u*tau),-cos(v*PI/2)];
  // A cap is the half-plane n·(X,Y) ≥ cos(span/2), also for major arcs.
  const caps=m.spans.map((span,i)=>{
    const a=(m.ends[i]+span/2)*deg;
    return ([x,y])=>x*cos(a)+y*sin(a)>=cos(span*deg/2);
  });
  s.mesh((u,v)=>point(globe(u,v)),64,25,(u,v)=>{
    const p=globe(u,v);
    if(caps[0](p)||caps[2](p))return '#42ceba';
    if(!caps[1](p)&&!caps[3](p)&&m.phase!=='split')return m.phase==='tie'?lilac:'#42ceba';
    return '#4571ad';
  },.49,.29);
  s.flush();
  for(const i of [0,1,2,3]){
    const a=m.ends[i],span=m.spans[i],arc=geodesic(a,span);
    const path=sample(128,u=>point(lift(arc.point(u))));
    if(selected(i))s.highlight(path,i%2?lilac:mint,2.7);
    else s.line(path,'#d9e5ff99',1.35,[4,5]);
    const interval=sample(96,u=>rim(a+span*u));
    if(i%2)s.line(interval,'#a5c4e97f',1.5);
    else s.highlight(interval,mint,4);
  }
  m.ends.forEach((a,i)=>{
    const p=rim(a);
    s.point(p,white);
    if(!preview)s.label(p,String(i+1),white,0,s.at(p)[1]>s.at([0,0,.5])[1]?18:-17);
  });
  return 'The third axis is an embedding coordinate—not an extra physical direction. Drag to rotate the conformal hemisphere. Mint rim arcs are A and B. Solid curves minimize the total length'+
    (m.phase==='tie'?' in both pairings. Violet shading marks the disputed region.':'. Dashed curves lose.')+
    ' Use the hyperbolic metric for lengths.';
}

export function entanglementClaim(phase) {
  if (!['split','tie','joined'].includes(phase)) throw new RangeError('Expected split, tie or joined');
  if (phase === 'tie') return {
    tag: 'Degenerate leading saddles', tone: 'caution',
    text: 'The two RT pairings have equal regulated length. The leading calculation does not select a unique wedge; subleading terms can lift the tie.'
  };
  return {
    tag: 'Leading semiclassical saddle', tone: 'semiclassical',
    text: `The ${phase === 'joined' ? 'connected' : 'disconnected'} RT pairing has the smaller regulated length. Bulk entropy and 1/c corrections are omitted.`
  };
}

// A single, testable record feeds the live arithmetic. The shared endpoint
// cutoff has already cancelled in delta, so no arbitrary regulator is needed
// to decide which pairing wins.
export function entanglementWorkings(values) {
  const model=intervals(values);
  const [a,g,b,h]=model.spans;
  return {a,g,b,h,p:model.p,q:model.q,x:model.x,delta:model.delta,
    info:model.info,phase:model.phase};
}

function workingsHTML(work) {
  const f=x=>x.toFixed(6), d=x=>(x>0?'+':'')+f(x);
  const winner=work.phase==='tie'?'equal leading saddles':work.phase==='joined'?'joined pairing':'split pairing';
  return `<p class="workScope"><strong>Leading RT comparison.</strong> All four endpoint divergences cancel before this subtraction. Angles are measured around the boundary circle.</p>
    <div class="workValues">
      <div><span>Selected arcs</span><code>a = ${work.a}°, b = ${work.b}°</code></div>
      <div><span>Complementary gaps</span><code>g = ${work.g}°, h = ${work.h}°</code></div>
      <div><span>Opposite-side products</span><code>P = sin(a/2) sin(b/2) = ${f(work.p)}<br>Q = sin(g/2) sin(h/2) = ${f(work.q)}</code></div>
    </div>
    <div class="workFormula"><code>x = P/(P + Q) = ${f(work.x)}</code></div>
    <p class="workResult"><code>[S<sub>split</sub> − S<sub>joined</sub>]/c = ln(P/Q)/3 = ${d(work.delta)}</code></p>
    <p class="workResult"><code>I<sub>RT</sub>/c = max(0, Δ/c) = ${f(work.info)} nats</code><br><strong>${winner}</strong></p>
    <p class="workCaveat">This is the leading large-c contribution. A displayed zero does not exclude order-one bulk correlations.</p>`;
}

export default function mount({canvas, controls, readout, params, update, invalidate, claim}) {
  let values = parseIntervals(params), model = intervals(values);
  let paths, pos, size = "", hover = -1, drag = null, focus = -1;
  const mesh = referenceMesh();
  const get = id => controls.querySelector("#ent-"+id);
  readout.innerHTML = '<p><strong></strong></p><p id="ent-result"></p>'+
    '<div style="display:flex;gap:24px;margin-top:14px;flex-wrap:wrap">'+
    '<div><div class="caption">I / <span style="text-transform:none">c</span> · nats</div><div class="metric"></div></div>'+
    '<div><div class="caption">Cross ratio <span style="text-transform:none">x</span></div><div class="metric" style="color:#f3f5f8"></div></div></div>';
  const status=readout.querySelector("strong"), result=readout.querySelector("#ent-result");
  const numbers=readout.querySelectorAll(".metric");
  status.setAttribute("aria-live","polite");
  controls.innerHTML = '<div class="choices wedge-examples" role="group" aria-label="Example configurations">'+
    '<button id="ent-split">Split</button><button id="ent-joined">Joined</button>'+
    '<button id="ent-tie">At the switch</button><button id="ent-unequal">Unequal gaps · tie</button></div>'+
    [["a","Interval A"],["b","Interval B"],["gap","Gap g between 2 and 3"]].map(([id,label])=>
      '<label for="ent-'+id+'">'+label+'<output id="ent-'+id+'-out" for="ent-'+id+'"></output></label>'+
      '<input type="range" min="'+floorArc+'" id="ent-'+id+'" step="1">').join("")+
    '<p class="hint" id="ent-note"></p>'+
    '<p class="hint">In Disk, drag a numbered dot, or focus the disk and press 1–4, then an arrow key.</p>'+
    '<details class="calculation" data-workings><summary><span>Show the arithmetic</span><span data-work-kind>Leading RT</span></summary>'+
    '<div class="workBody" data-work-body></div></details>';
  const workBody=controls.querySelector('[data-work-body]');
  for (const [key,config] of Object.entries(presets)) {
    get(key).onclick=()=>set([...config,270]);
  }
  for (const [i,key] of names.slice(0,3).entries()) {
    const el=get(key);
    el.addEventListener("input",()=>{
      const next=values.slice();
      next[i]=Number(el.value);
      set(next);
    });
  }
  function set(next,commit=true) {
    values=next; model=intervals(next); paths=null;
    const {phase,info,x,delta,spans}=model;
    claim(entanglementClaim(phase));
    const phrase = {tie:"Two equal minima",split:"Two separate wedges",joined:"One connected wedge"}[phase];
    if (status.textContent!==phrase) status.textContent=phrase;
    result.textContent=phase==="tie" ? "Only the joined wedge includes the stripes." :
      (phase==="joined"?"1–4 and 2–3":"1–2 and 3–4")+" win by "+format(abs(delta))+" × c nats of entropy.";
    numbers[0].textContent=format(info); numbers[1].textContent=x.toFixed(4);
    for (const [i,key] of names.slice(0,3).entries()) {
      const el=get(key), upper=values[i]+spans[3]-floorArc;
      el.disabled=upper===floorArc; el.max=String(max(upper,floorArc+1));
      el.value=String(values[i]);
      el.setAttribute("aria-valuetext",values[i]+" degrees");
      get(key+"-out").value=values[i]+"°";
    }
    for(const [key, config] of Object.entries(presets)){
      get(key).setAttribute("aria-pressed",String(config.every((v,i)=>v===values[i])));
    }
    const [a,g,b,h]=spans;
    get("note").textContent=(a===g && b===h && g!==h)
      ? 'A matches gap g ('+g+'°) and B matches gap h ('+h+'°). Both cuts use the same two chord lengths. Change A by 1° to break the tie.'
      : 'The remaining gap h is '+h+'°. The switch occurs at x = ½.';
    workBody.innerHTML=workingsHTML(entanglementWorkings(values));
    canvas.setAttribute("aria-label",phrase+". "+result.textContent+" Mutual information divided by c is "+
      format(info)+" nats. Cross ratio "+x.toFixed(4)+". Select endpoint 1 to 4 and move with arrow keys.");
    if (commit) update(Object.fromEntries(names.map((k,i)=>[k,values[i]])));
  }
  function format(v) {
    return v===0 ? "0" : v<0.001 ? v.toPrecision(3) : v.toFixed(4);
  }
  function pointer(event) {
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left-pos.X, y=event.clientY-rect.top-pos.Y;
    const angle=atan2(y,x)/deg;
    let near=-1, dist=23;
    model.ends.forEach((a,i)=>{
      const d=hypot(x-pos.R*cos(a*deg),y-pos.R*sin(a*deg));
      if (d<dist) {dist=d;near=i;}
    });
    return {angle, near, radius:hypot(x,y)};
  }
  function begin(p,id) {
    if (drag || p.near<0) return false;
    hover=p.near; focus=-1;
    drag={id,index:p.near,offset:model.ends[p.near]-p.angle};
    canvas.style.cursor="grabbing"; invalidate(); return true;
  }
  function move(p) {
    if (p.radius<pos.R*.25) return;
    const next=dragEndpoint(values,drag.index,p.angle+drag.offset);
    if (next.some((v,i)=>v!==values[i])) set(next);
  }
  function release() {
    hover=-1; drag=null;
    canvas.style.cursor="default"; invalidate();
  }
  canvas.addEventListener("pointerdown",e=>{
    if (!pos || e.pointerType==="touch" || e.button!==0) return;
    if (begin(pointer(e),e.pointerId)) {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener("pointermove",e=>{
    if (!pos || e.pointerType==="touch") return;
    const p=pointer(e);
    if (drag) {
      if (drag.id===e.pointerId) move(p);
    } else if (hover!==p.near) {
      hover=p.near; canvas.style.cursor=hover<0?"default":"grab"; invalidate();
    }
  });
  for (const kind of ["pointerup","pointercancel","lostpointercapture"]) {
    canvas.addEventListener(kind,e=>{if (drag?.id===e.pointerId) release();});
  }
  canvas.addEventListener("pointerleave",()=>{if(!drag) release();});
  // Keep touch scrolling over the interior. Reserve only the four handles.
  canvas.addEventListener("touchstart",e=>{
    if(pos && e.touches.length===1 && begin(pointer(e.touches[0]),"touch")) e.preventDefault();
  },{passive:false});
  canvas.addEventListener("touchmove",e=>{
    if (drag?.id==="touch" && e.touches.length===1) { e.preventDefault(); move(pointer(e.touches[0])); }
  },{passive:false});
  for (const kind of ["touchend","touchcancel"]) {
    canvas.addEventListener(kind,()=>{if (drag?.id==="touch") release();});
  }
  canvas.addEventListener("focus",()=>{ focus=0; invalidate(); });
  canvas.addEventListener("blur",()=>{ focus=-1; invalidate(); });
  canvas.addEventListener("keydown",e=>{
    if (/^[1-4]$/.test(e.key)) {focus=Number(e.key)-1;invalidate();return;}
    if (!["ArrowRight","ArrowLeft","ArrowUp","ArrowDown"].includes(e.key)) return;
    e.preventDefault(); if (focus<0) focus=0;
    const dir=e.key==="ArrowRight"||e.key==="ArrowUp"?1:-1;
    set(dragEndpoint(values,focus,model.ends[focus]+dir*(e.shiftKey?10:1)));
  });
  set(values,false);
  return {
    draw(ctx,w,h,time,cam) {
      if(cam)return wedgeScene(ctx,w,h,cam,model);

      if (size!==w+"/"+h) {
        size=w+"/"+h; pos=layout(w,h); paths=null;
      }
      if (!paths) paths=makePaths(model,pos);
      drawDisk(ctx,pos,model,paths,mesh,time,hover<0?focus:hover);
      if(pos.chart) drawChart(ctx,pos.chart,model);
    },
    restore(settings) { release(); focus=-1; set(parseIntervals(settings)); },
    reset() { release(); focus=-1; set(initial.slice()); }
  };
}


export const lesson = `
<details><summary>How does the 3D view relate to the disk?</summary>
<p>Write r² = x² + y² for a point on the unit disk. Map it to (2x, 2y, r² − 1)/(1 + r²). The center lands at the south pole, and every point on the rim stays fixed. This angle-preserving projection turns the geodesics into vertical plane sections. The third coordinate describes the drawing of one spatial slice. Hyperbolic lengths still diverge at the rim. The mesh samples the wedge shading while the lines trace the analytic curves.</p></details>
<h2>Two arcs, one shared interior</h2>
<p>Choose <strong>At the switch</strong>. The four dots are a quarter turn apart. Increase interval A from 90° to 91°. The two arcs still have a generous gap on each side, yet the shaded regions join. The extra degree changes which pair of curves is shortest.</p>
<p>The rim represents a quantum system with one spatial dimension, folded into a circle. The disk shows a single instant in its gravitational description, three-dimensional anti-de Sitter space. A and B are the parts of the rim we can observe. The remaining arcs are the gaps g and h. The experiment keeps all four arcs at least 18° wide so their endpoints stay distinct.</p>
<p>Each heptagon in the grid has the same intrinsic area. They look smaller near the edge because a Poincaré disk compresses infinite distance into a finite picture. The glints trace the winning curves as a visual guide. The geometry itself is static.</p>

<h3>What is being minimized?</h3>
<p>Suppose the entire circle is in its vacuum, a pure quantum state. An observer restricted to A has a density matrix ρ<sub>A</sub>, obtained by tracing over everything outside A. If its eigenvalues are probabilities <em>p</em><sub>i</sub>, the entropy of that observer’s state is</p>
<math display="block" aria-label="S of A equals minus the sum over i of p i times the natural logarithm of p i"><mi>S</mi><mo>(</mo><mi>A</mi><mo>)</mo><mo>=</mo><mo>−</mo><munder><mo>∑</mo><mi>i</mi></munder><msub><mi>p</mi><mi>i</mi></msub><mi>ln</mi><msub><mi>p</mi><mi>i</mi></msub><mo>.</mo></math>
<p>Natural logarithms measure entropy in <em>nats</em>. Two equally likely outcomes contribute a total of ln 2 nats, or one bit. Here the entropy measures how strongly A is entangled with its complement.</p>
<p>For a static gravitational dual described by classical Einstein gravity, <a href="https://doi.org/10.1103/PhysRevLett.96.181602">Ryu and Takayanagi</a> proposed a way to read off the leading entropy. Seek a surface anchored on the endpoints of the observed region. The surface and that region must together bound a piece of the spatial slice, a requirement called <em>homology</em>. Choose the least area among the allowed surfaces. In this disk, area means total curve length.</p>
<math display="block" aria-label="The leading entropy is the minimum length divided by four G three"><msub><mi>S</mi><mtext>RT</mtext></msub><mo>=</mo><mfrac><msub><mi>ℓ</mi><mtext>min</mtext></msub><mrow><mn>4</mn><msub><mi>G</mi><mn>3</mn></msub></mrow></mfrac><mo>.</mo></math>
<p>Here G<sub>3</sub> is the three-dimensional Newton constant. We set the speed of light, Planck’s reduced constant and Boltzmann’s constant to one. The winning curves and A ∪ B enclose the teal region. It is a spatial cut through the <a href="https://doi.org/10.1007/JHEP12(2014)162">entanglement wedge</a>. The full wedge includes the spacetime points whose physics is determined by data on that cut.</p>

<h3>Measuring a curve that runs to infinity</h3>
<p>A geodesic is a locally shortest path. On this disk the geodesics reaching the rim are circle arcs that meet it at right angles, with diameters as a limiting case. At fractional radius <em>r</em> and polar angle φ the metric, the rule for converting coordinate steps to physical distance, is</p>
<math display="block" aria-label="d s squared equals four L squared times d r squared plus r squared d phi squared, divided by one minus r squared, squared"><mi>d</mi><msup><mi>s</mi><mn>2</mn></msup><mo>=</mo><mn>4</mn><msup><mi>L</mi><mn>2</mn></msup><mfrac><mrow><mi>d</mi><msup><mi>r</mi><mn>2</mn></msup><mo>+</mo><msup><mi>r</mi><mn>2</mn></msup><mi>d</mi><msup><mi>φ</mi><mn>2</mn></msup></mrow><msup><mrow><mo>(</mo><mn>1</mn><mo>−</mo><msup><mi>r</mi><mn>2</mn></msup><mo>)</mo></mrow><mn>2</mn></msup></mfrac><mo>.</mo></math>
<p>The curvature radius L sets the bulk length scale. As r approaches one the denominator vanishes. To compare lengths, stop all endpoints just short of the rim, at r = 1 − ε/R. The boundary circle has radius R in the units of the field theory and ε is its short-distance cutoff.</p>
<details><summary>Derive the logarithm from the disk metric</summary>
<p>Place two endpoints an angle θ apart at the same cutoff radius. Write their complex coordinates as <em>z</em> and <em>w</em>, where a point at angle φ has coordinate r exp(iφ). The map sending a point <em>u</em> to (u − z)/(1 − z̄u) preserves the disk metric. The bar denotes complex conjugation. The first endpoint goes to the origin and the second to radius <em>t</em> = |w − z|/|1 − z̄w|. The geodesic is now radial. Integrating 2L/(1 − r²) from 0 to t gives ℓ = 2L artanh(t).</p>
<p>Use cosh(2 artanh t) = 1 + 2t²/(1 − t²) and |w − z| = 2r sin(θ/2) to get</p>
<math display="block" aria-label="Hyperbolic cosine of length over L equals one plus eight r squared sine squared of half theta divided by the square of one minus r squared"><mi>cosh</mi><mo>(</mo><mi>ℓ</mi><mo>/</mo><mi>L</mi><mo>)</mo><mo>=</mo><mn>1</mn><mo>+</mo><mfrac><mrow><mn>8</mn><msup><mi>r</mi><mn>2</mn></msup><msup><mi>sin</mi><mn>2</mn></msup><mo>(</mo><mi>θ</mi><mo>/</mo><mn>2</mn><mo>)</mo></mrow><msup><mrow><mo>(</mo><mn>1</mn><mo>−</mo><msup><mi>r</mi><mn>2</mn></msup><mo>)</mo></mrow><mn>2</mn></msup></mfrac><mo>.</mo></math>
<p>For small ε/R, use 1 − r² ≈ 2ε/R and cosh(ℓ/L) ≈ exp(ℓ/L)/2. Taking the logarithm gives twice L times the logarithm in the next equation.</p></details>
<p>Divide by 4G<sub>3</sub> and use the <a href="https://doi.org/10.1007/BF01211590">Brown–Henneaux relation</a> c = 3L/(2G<sub>3</sub>). The central charge <em>c</em> measures the scale of the boundary theory’s degrees of freedom. For one arc of angular size θ in radians the result at small cutoff is</p>
<math display="block" aria-label="S of theta equals c over three times the natural logarithm of two R over epsilon times sine of theta over two"><mi>S</mi><mo>(</mo><mi>θ</mi><mo>)</mo><mo>≃</mo><mfrac><mi>c</mi><mn>3</mn></mfrac><mi>ln</mi><mo>[</mo><mfrac><mrow><mn>2</mn><mi>R</mi></mrow><mi>ε</mi></mfrac><mi>sin</mi><mo>(</mo><mi>θ</mi><mo>/</mo><mn>2</mn><mo>)</mo><mo>]</mo><mo>.</mo></math>
<p>As a check, replacing θ by 2π − θ gives the same answer. The two sides of a pure state have equal entanglement entropy.</p>

<h3>Four endpoints leave two choices</h3>
<ol>
<li><strong>Split.</strong> Join 1 to 2 and 3 to 4. Each selected arc gets its own piece of the disk. The entropy cost is S(a) + S(b), where a and b are the angular widths of A and B.</li>
<li><strong>Joined.</strong> Join 2 to 3 and 4 to 1. These curves cut off the gaps. The remaining connected region touches both A and B. Its cost is S(g) + S(h).</li>
</ol>
<p>A third pairing would cross. Cutting at the crossing and reconnecting gives curves with corners. Smoothing those corners shortens the total path, ruling out a crossing minimum.</p>
<p>Mutual information measures all correlations between A and B. It compares their separate entropies to the entropy of their union.</p>
<math display="block" style="font-size:clamp(14px,4.5vw,24px)" aria-label="Mutual information equals S of A plus S of B minus S of their union"><mi>I</mi><mo>(</mo><mi>A</mi><mo>:</mo><mi>B</mi><mo>)</mo><mo>=</mo><mi>S</mi><mo>(</mo><mi>A</mi><mo>)</mo><mo>+</mo><mi>S</mi><mo>(</mo><mi>B</mi><mo>)</mo><mo>−</mo><mi>S</mi><mo>(</mo><mi>A</mi><mo>∪</mo><mi>B</mi><mo>)</mo><mo>.</mo></math>
<p>Each pairing uses all four endpoints once, so every divergent cutoff term cancels in the difference. Define <em>P</em> = sin(a/2) sin(b/2) and <em>Q</em> = sin(g/2) sin(h/2). The split cost minus the joined cost, divided by c, is ln(P/Q)/3. Taking the cheaper pairing means we keep this difference only when it is positive.</p>
<p>The four-point <em>cross ratio</em> x is the product of the straight chord lengths 12 and 34 divided by the product of the diagonals 13 and 24. By Ptolemy’s theorem for a cyclic quadrilateral, the latter product equals the sum of the two opposite-side products. This gives the <a href="https://doi.org/10.1103/PhysRevD.82.126010">two-interval transition studied by Headrick</a>.</p>
<math display="block" style="font-size:clamp(15px,4.95vw,24px)" aria-label="x equals P over P plus Q. I divided by c is the maximum of zero and one third of the logarithm of x over one minus x"><mi>x</mi><mo>=</mo><mfrac><mi>P</mi><mrow><mi>P</mi><mo>+</mo><mi>Q</mi></mrow></mfrac><mo>,</mo><mspace width="0.55em"></mspace><mfrac><msub><mi>I</mi><mtext>RT</mtext></msub><mi>c</mi></mfrac><mo>=</mo><mi>max</mi><mo>(</mo><mn>0</mn><mo>,</mo><mfrac><mn>1</mn><mn>3</mn></mfrac><mi>ln</mi><mfrac><mi>x</mi><mrow><mn>1</mn><mo>−</mo><mi>x</mi></mrow></mfrac><mo>)</mo><mo>.</mo></math>
<p>At x = ½ the two total lengths coincide. Both shaded choices qualify as minima. The striped region belongs only to the joined choice. The mutual information changes continuously across this switch, while the number of connected pieces jumps.</p>

<h3>Try the arithmetic</h3>
<p>Choose <strong>Joined</strong>. Each selected arc spans 120° and each gap spans 60°. Then P = sin²(60°) = ¾ and Q = sin²(30°) = ¼. The cross ratio is ¾ and I<sub>RT</sub>/c = ln(3)/3 ≈ 0.3662 nats. Choose <strong>Split</strong> to exchange the two products. The cross ratio falls to ¼ and the leading mutual information vanishes.</p>
<details><summary>Predict what happens when A and B still cover half the circle</summary>
<p>Choose <strong>At the switch</strong>, then reduce g to 60° while keeping both selected arcs at 90°. Half of the boundary is still selected. Do the two lengths stay equal?</p>
<p>Here h = 120°. The product P remains ½ but Q falls to √3/4. Joining wins. The cross ratio is about 0.536 and I<sub>RT</sub>/c = ln(2/√3)/3 ≈ 0.0479. How the arcs are arranged matters even at fixed total size.</p></details>
<h3>What does the switch mean physically?</h3>
<p>In the semiclassical setting of <a href="https://doi.org/10.1103/PhysRevLett.117.021601">Dong, Harlow and Wall</a>, an observer with joint access to A and B can reconstruct suitable bulk observables inside their entanglement wedge within a restricted family of states. In the joined phase this can include points that neither arc could reach by itself. No traversable passage or faster-than-light signal follows from the picture.</p>
<p>The plotted result keeps the contribution proportional to c. In the split region, <a href="https://doi.org/10.1007/JHEP11(2013)074">quantum entanglement of fields in the bulk</a> can still produce mutual information of order one. A zero on the graph therefore leaves room for real, measurable correlations. Near a tie, subleading terms can matter for the choice of surface itself.</p>`;

