import {Scene,sample,polar,white} from "../space.js";
// A real, source-free, massless scalar on global AdS3. The sampling and
// inversion are separate so the decoder has no access to hidden amplitudes.
export const title = 'Rebuild a wave from the rim';
export const question = 'Can two different waves give exactly the same readings all around the boundary?';
export const scope = 'Free scalar in global AdS₃ · 42 real coefficients · synthetic boundary data';
export const status = {
  tag: "Exact finite model",
  title: "Exact linear algebra in a truncated free field",
  result: "Within the displayed 21-mode basis, noiseless boundary samples determine the shown coefficients exactly when the sampling matrix has full rank.",
  method: "Project 16 angular sensors onto seven harmonics, then solve the time samples with a two-pass QR factorization. Short records use the minimum-norm solution.",
  assumptions: "A real source-free massless scalar on fixed global AdS₃, 42 real coefficients, ideal sensor positions and the stated synthetic noise model.",
  limits: "Mode truncation, interactions, gravitational backreaction and detector systematics are omitted. The lab demonstrates linear reconstruction, not full interacting bulk recovery.",
  source: "https://doi.org/10.1103/PhysRevD.74.066009",
  sourceLabel: "Hamilton, Kabat, Lifschytz and Lowe (2006)"
};
export const checkpoint = {
  prompt: "If one noiseless snapshot matches all 16 boundary sensors, is the complete bulk field uniquely known?",
  options: ["Yes—zero residual means unique reconstruction.", "No—one snapshot leaves unmeasured quadratures and null directions.", "Only the field near the center is unique."],
  answer: 1,
  explanation: "A perfect fit constrains only the measured data inside the chosen mode model. Time samples can separate more coefficients, but neither one snapshot nor a finite 21-mode truncation establishes uniqueness for a complete interacting bulk theory."
};

const {PI, sin, cos, sqrt, hypot, abs} = Math;
const turn = 2*PI, sensors = 16, dt = PI/12;
const harmonic = g => (g+1) >> 1;
const angle = (g,x) => g === 0 ? 1 : Math.SQRT2*(g%2 ? cos(harmonic(g)*x) : sin(harmonic(g)*x));
const phase = (m,k,t) => (k%2 ? sin : cos)((2+m+2*(k>>1))*t);
const clamp = (x,a,b) => Math.min(b, Math.max(a,x));

// P_n^(1,m)(2s−1)/(n+1), normalized to 1 at the conformal boundary.
export function radial(m,n,r) {
  const s = r*r, z = s-1;
  const polynomial = n === 0 ? 1 : n === 1 ? ((m+3)*s-m-1)/2 :
    s*s+(m+2)*s*z+((m+1)*(m+2)/6)*z*z;
  return (1-s)*r**m*polynomial;
}

// Order: 1, √2 cos θ, √2 sin θ, √2 cos 2θ, ..., √2 sin 3θ.
// Each row contains cosine / sine amplitudes for radial orders 0, 1, 2.
const packet = [
   .22, .09, -.42, .12,  .2,-.3,
  1.05, .22,  .22, .32, -.4, .2,
  -.22,1.05, -.32, .22, -.2,-.4,
   .55,-.15, -.47, .16,  .3, .1,
   .15, .55, -.16,-.47, -.1, .3,
   .43, .44,  .5, -.25, -.1,-.3,
  -.44, .43,  .25, .5,   .3,-.1,
];

export function preset(name) {
  if (name === 'twin') {
    // Swapping radial orders and reversing velocities preserves the first
    // boundary snapshot and total squared coefficient norm.
    return packet.map((v,i) => (i%2 ? -1 : 1)*packet[i+4-4*Math.floor((i%6)/2)]);
  }
  const c = new Array(42).fill(0);
  if (name === 'ground') c[0]=1;
  else if (name === 'overtone') c[2]=1;
  else if (name === 'pulse') c.splice(0,6, .72,0, -1.05,0, .84,0);
  else if (name === 'turn') c[18] = c[25] = 1.8;
  else return packet.slice();
  return c;
}

function amplitudes(c,t) {
  const a = new Float64Array(21);
  for (let i=0;i<21;i++) {
    const w = 2+harmonic(Math.floor(i/3))+2*(i%3);
    a[i] = c[2*i]*cos(w*t)+c[2*i+1]*sin(w*t);
  }
  return a;
}
export function field(c,t,r,x,a=amplitudes(c,t)) {
  let sum = 0;
  for (let g=0;g<7;g++) {
    const m = harmonic(g);
    for (let n=0;n<3;n++) sum += a[3*g+n]*radial(m,n,r)*angle(g,x);
  }
  return sum;
}
export function boundary(c,t,x) {
  let sum = 0;
  for (let g=0;g<7;g++) {
    let value = 0;
    for (let k=0;k<6;k++) value += c[6*g+k]*phase(harmonic(g),k,t);
    sum += value*angle(g,x);
  }
  return sum;
}
const dot = (a,b) => a.reduce((v,x,i) => v + x*b[i], 0);
const transpose = a => a[0].map((_,i) => a.map(row => row[i]));

// Reproducible, nested measurements. Requesting more times keeps all
// previously observed pixels. Noise is a percentage of full boundary RMS.
export function measure(c,count,noise=0) {
  const scale = noise/100*sqrt(dot(c,c)/2);
  let seed = 47941;
  return Array.from({length:count}, (_,j) => Array.from({length:sensors}, (_,i) => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    const random = Math.sqrt(12)*(seed/4294967296-.5);
    return boundary(c,j*dt,turn*i/sensors)+scale*random;
  }));
}

// Thin QR with two passes of modified Gram-Schmidt. For a short record,
// factor Aᵀ = Q R and solve Rᵀ z = y. Q z is the minimum-norm fit.
// For a tall record, solve R c = Qᵀ y. No normal equations are formed.
function solver(m,count) {
  const A = Array.from({length:count}, (_,j) =>
    Array.from({length:6}, (_,k) => phase(m,k,j*dt)));
  const short = count < 6;
  const Q = short ? A : transpose(A);
  const R = Q.map(() => Q.map(() => 0));
  Q.forEach((v,i) => {
    for (let pass=0;pass<2;pass++) for (let k=0;k<i;k++) {
      const proj = dot(v,Q[k]);
      R[k][i] += proj;
      for (let j=0;j<v.length;j++) v[j] -= proj*Q[k][j];
    }
    const s = R[i][i] = hypot(...v);
    if (s < 1e-12) throw new RangeError('Degenerate time samples');
    for (let j=0;j<v.length;j++) v[j] /= s;
  });
  return y => {
    if (short) {
      const z = [];
      for (let i=0;i<count;i++) {
        let v = y[i];
        for (let j=0;j<i;j++) v -= R[j][i]*z[j];
        z[i] = v/R[i][i];
      }
      return transpose(Q).map(row => dot(row,z));
    }
    const z = Q.map(row => dot(row,y));
    for (let i=5;i>=0;i--) {
      for (let j=i+1;j<6;j++) z[i] -= R[i][j]*z[j];
      z[i] /= R[i][i];
    }
    return z;
  };
}
export function reconstruct(readings) {
  if (!Array.isArray(readings) || readings.length<1 || readings.length>12 ||
      readings.some(r => !r || r.length!==sensors || !Array.from(r).every(Number.isFinite))) {
    throw new RangeError('Supply 1 to 12 frames of 16 finite readings each');
  }
  const solvers = [0,1,2,3].map(m => solver(m,readings.length));
  const answer = [];
  for (let g=0;g<7;g++) {
    const weights = Array.from({length:sensors}, (_,i) => angle(g,i*turn/sensors)/sensors);
    answer.push(...solvers[harmonic(g)](readings.map(row => dot(row,weights))));
  }
  return answer;
}

// In s = sin²ρ, R² is a polynomial of degree at most 9. Five Gauss-Legendre
// nodes therefore integrate the projected area weighting exactly up to roundoff.
const radialWeights = packet.map((_,i) => {
  const nodes = [0,.5384693101056831,-.5384693101056831,.906179845938664,-.906179845938664];
  const weights = [128/225,.4786286704993665,.4786286704993665,.2369268850561891,.2369268850561891];
  return nodes.reduce((s,x,j) => s + weights[j]*radial(harmonic(Math.floor(i/6)),
    Math.floor(i%6/2),sqrt((x+1)/2))**2/2,0);
});
export function relativeError(truth,fit) {
  const squared = c => radialWeights.reduce((v,w,i) => v+w*c[i]**2,0);
  const num = squared(truth.map((v,i) => v-fit[i])), den = squared(truth);
  return den === 0 && num === 0 ? 0 : sqrt(num/den);
}

// Separate agreement with the supplied observations from prediction at times
// the solver never receives. Both are dimensionless relative RMS scores.
export function measuredResidual(readings, fit) {
  if (!Array.isArray(readings) || readings.length < 1 || readings.length > 12 ||
      readings.some(row => !row || row.length !== sensors || !Array.from(row).every(Number.isFinite)) ||
      !fit || fit.length !== 42 || !Array.from(fit).every(Number.isFinite)) {
    throw new RangeError('Expected measured frames and 42 finite fitted coefficients');
  }
  let error=0, scale=0;
  for(let j=0;j<readings.length;j++) for(let i=0;i<sensors;i++) {
    const observed=readings[j][i];
    const residual=boundary(fit,j*dt,turn*i/sensors)-observed;
    error+=residual*residual;scale+=observed*observed;
  }
  return scale===0 ? (error===0 ? 0 : Infinity) : sqrt(error/scale);
}

export function forecastError(truth, fit, first, last=25) {
  if (!truth || truth.length !== 42 || !Array.from(truth).every(Number.isFinite) ||
      !fit || fit.length !== 42 || !Array.from(fit).every(Number.isFinite) ||
      !Number.isInteger(first) || !Number.isInteger(last) || first < 1 || first >= last || last > 25) {
    throw new RangeError('Expected two finite coefficient vectors and 1 ≤ first < last ≤ 25');
  }
  let error=0, scale=0;
  for(let j=first;j<last;j++) for(let i=0;i<sensors;i++) {
    const original=boundary(truth,j*dt,turn*i/sensors);
    const residual=boundary(fit,j*dt,turn*i/sensors)-original;
    error+=residual*residual;scale+=original*original;
  }
  return scale===0 ? (error===0 ? 0 : Infinity) : sqrt(error/scale);
}

export function reconstructionClaim(frames, noise) {
  if (!Number.isInteger(frames) || frames < 1 || frames > 12 ||
      !Number.isFinite(noise) || noise < 0 || noise > 12) {
    throw new RangeError('Expected 1 to 12 frames and 0% to 12% noise');
  }
  const remaining=42-7*Math.min(frames,6);
  if (remaining) return {
    tag: noise === 0 ? 'Underdetermined exact fit' : 'Underdetermined projected fit', tone: 'caution',
    text: noise === 0
      ? `The minimum-norm solution matches the ${frames === 1 ? 'single snapshot' : frames+' snapshots'}, but ${remaining} independent coefficient choices remain.`
      : `The minimum-norm solution fits the seven retained angular projections; raw sensor noise can lie outside the finite mode basis. ${remaining} independent coefficient choices remain.`
  };
  if (noise === 0) return {
    tag: 'Exact within the finite basis', tone: 'exact',
    text: 'At π/12 spacing, six or more noiseless snapshots give full rank and recover all 42 displayed coefficients to numerical roundoff.'
  };
  return {
    tag: 'Numerical least squares', tone: 'numerical',
    text: 'The full-rank fit uses noisy readings. The known synthetic original is used only to score the reconstruction error.'
  };
}

export function reconstructionWorkings(frames, noise) {
  // Validate through the same public claim boundary used by the interface.
  reconstructionClaim(frames,noise);
  const rank=7*Math.min(frames,6), nullity=42-rank;
  return {
    frames,noise,rawReadings:16*frames,projectedEquations:7*frames,
    rowsPerChannel:frames,columnsPerChannel:6,rank,nullity,
    solve:frames<6?'minimum-norm':frames===6?'square QR':'least-squares QR',
    regime:nullity?'underdetermined':frames===6?'determined':'overdetermined'
  };
}

function workingsHTML(work,scores) {
  const conclusion=work.nullity
    ? `${work.nullity} independent coefficient directions are not fixed by these times.`
    : work.frames===6 && work.noise===0
      ? 'The 42 coefficients are unique inside this finite basis, to numerical roundoff.'
      : 'The coefficient rank is full; extra projected equations constrain a numerical fit.';
  return `<p class="workScope"><strong>Finite inverse problem.</strong> Six amplitudes belong to each of seven angular harmonics. The original wave is withheld from the solver and used only for scoring.</p>
    <div class="workValues">
      <div><span>Raw boundary samples</span><code>16 sensors × ${work.frames} times = ${work.rawReadings}</code></div>
      <div><span>After angular projection</span><code>7 harmonics × ${work.frames} times = ${work.projectedEquations} equations</code></div>
      <div><span>Time solve per harmonic</span><code>${work.rowsPerChannel} × ${work.columnsPerChannel} matrix · ${work.solve}</code></div>
      <div><span>Complete coefficient system</span><code>rank ${work.rank} of 42 · nullity ${work.nullity}</code></div>
    </div>
    <p class="workResult"><strong>${work.regime}.</strong> ${conclusion}</p>
    <div class="workFormula"><code>seen residual ${scores.observed} · unseen rim ${scores.predicted} · bulk ${scores.bulk}</code></div>
    <p class="workCaveat">Only the seen residual enters the fit. The other two diagnostics compare against the known synthetic teaching example.</p>`;
}

const mint='#79edd5', warm='#ffbf84', ink='#f3f5f8', ash='#a7bacb', lilac='#b6a8ff';
const paletteSize=2048;
function palette(lines) {
  const colors = new Uint8ClampedArray(4*(2*paletteSize+1));
  for(let i=-paletteSize;i<=paletteSize;i++) {
    const x = abs(i)/paletteSize*2, intensity=Math.tanh(1.9*x);
    const stops = i < 0 ?
      [[14,31,49],[117,56,66],[233,129,83],[255,215,158]] :
      [[14,31,49],[16,87,105],[32,184,170],[172,255,230]];
    const k=Math.min(2,Math.floor(3*intensity)), u=3*intensity-k;
    // Fine contour bands at fixed increments of field amplitude.
    const line = lines && x>.08 ? Math.max(0,1-abs(8*x-Math.round(8*x))*18) : 0;
    for(let j=0;j<3;j++)
      colors[4*(i+paletteSize)+j]=(1-u)*stops[k][j]+u*stops[k+1][j]+line*32;
    colors[4*(i+paletteSize)+3]=255;
  }
  return colors;
}
const tint = value => paletteSize + clamp(Math.round(value*(paletteSize/2)), -paletteSize,paletteSize);
function colorScale() {
  const table=palette(false);
  const css=Array.from({length:table.length/4},(_,i) =>
    'rgb('+table[4*i]+','+table[4*i+1]+','+table[4*i+2]+')');
  return value => css[tint(value)];
}

// Rasterize both views on one cached, real-valued spatial basis.
// The animation only recombines this basis with 21 time-dependent weights.
function texture(size) {
  const buffer=document.createElement('canvas');
  buffer.width=buffer.height=size;
  const pen=buffer.getContext('2d');
  const image=pen.createImageData(size,size), pixels=new Uint32Array(image.data.buffer);
  const lut=new Uint32Array(palette(true).buffer);
  const basis=new Float32Array(size*size*21), points=[];
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const x=(2*i+1)/size-1, y=1-(2*j+1)/size, r=hypot(x,y);
    if (r>1) continue;
    const pixel=j*size+i, theta=Math.atan2(y,x);
    points.push(pixel);
    for (let g=0;g<7;g++) {
      const v = angle(g,theta);
      for (let n=0;n<3;n++) basis[21*pixel+3*g+n]=radial(harmonic(g),n,r)*v;
    }
  }
  return a => {
    for (let i=0;i<points.length;i++) {
      const p=points[i], start=p*21;
      let value=0;
      for(let k=0;k<21;k++) value+=a[k]*basis[start+k];
      pixels[p]=lut[tint(value)];
    }
    pen.putImageData(image,0,0);
    return buffer;
  };
}

function layout(w,h) {
  const radius=Math.min(w*.208,w*.247-16,(h-233)/2);
  const top=45, y=top+radius;
  const plot = Math.min(h-105, Math.max(y+radius+105,h-185));
  return {radius,y,left:w*.252,right:w*.748,x0:w<440?30:44,x1:w-(w<440?16:26),plot,end:h-29};
}
function arc(ctx,x,y,r,start=0,end=turn) {
  ctx.beginPath();
  ctx.arc(x,y,r,start,end);
}
function text(ctx,x,y,value,color=ink,size=13,align='center',font='Inter') {
  ctx.fillStyle=color;
  ctx.font=size+'px '+font+', sans-serif';
  ctx.textAlign=align;
  ctx.textBaseline='middle';
  ctx.fillText(value,x,y);
}
function segment(ctx,x1,y1,x2,y2,color,width=1) {
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke();
}
function signed(x) {
  if (abs(x)<.0005) return '0.000';
  return (x<0?'−':'+')+abs(x).toFixed(3);
}
function disk(ctx,x,y,r,heading,c,t,probe,raster,color,compact) {
  const a=amplitudes(c,t);
  text(ctx,x,16,heading,ink,compact?13:16);
  ctx.save();
  arc(ctx,x,y,r);
  ctx.clip();
  ctx.drawImage(raster(a),x-r,y-r,2*r,2*r);
  ctx.strokeStyle='#d5ede82b';
  ctx.lineWidth=.75;
  for (const f of [.333,.667,1]) { arc(ctx,x,y,r*f); ctx.stroke(); }
  for(let k=0;k<4;k++) {
    const u=r*cos(k*PI/4),v=r*sin(k*PI/4);
    segment(ctx,x-u,y-v,x+u,y+v,'#e6eeff22',.7);
  }
  ctx.restore();

  // The thin outside band shows the finite rescaled boundary limit.
  const rimWidth=compact?4:6, rim=r+rimWidth/2+2;
  const dt=turn/168;
  const rimAmps = Array.from({length:7},(_,g) => a[3*g]+a[3*g+1]+a[3*g+2]);
  ctx.lineWidth=rimWidth;
  for (let k=0;k<168;k++) {
    let value=0;
    for(let g=0;g<7;g++) value+=rimAmps[g]*angle(g,-(k+.5)*dt);
    arc(ctx,x,y,rim,dt*k,dt*(k+1)+.012);
    ctx.strokeStyle=color(value/4);
    ctx.stroke();
  }
  ctx.lineWidth=.7;
  ctx.strokeStyle='#e2fbff57';
  arc(ctx,x,y,rim+rimWidth/2);
  ctx.stroke();
  for(let i=0;i<sensors;i++) {
    const u=cos(i*turn/sensors), v=sin(i*turn/sensors);
    const outer=rim+rimWidth/2+2, length=i%4===0?5:2;
    segment(ctx,x+u*outer,y+v*outer,x+u*(outer+length),y+v*(outer+length),
      i%4===0?'#d3e9f7ad':'#d3e9f774',1);
  }
  const [px,py]=probe, dx=x+r*px, dy=y-r*py;
  arc(ctx,dx,dy,4.2);
  ctx.fillStyle='#04131b';
  ctx.fill();
  ctx.strokeStyle=ink;
  ctx.lineWidth=1.7;
  ctx.stroke();
  const value=field(c,t,hypot(px,py),Math.atan2(py,px));
  const label=compact?'': 'Probe  ';
  text(ctx,x,y+r+32,label+signed(value),value<-.0005?warm:value>.0005?mint:ash,compact?12:13,'center','Mono');
  return value;
}

// Columns left of the marker contain the only data used by the fit.
// Unmeasured times are displayed at reduced contrast, entirely from the fit.
function forecastMap(fit) {
  const buffer=document.createElement('canvas');
  const w=buffer.width=600,h=buffer.height=136;
  const pen=buffer.getContext('2d'), image=pen.createImageData(w,h);
  const pixel=new Uint32Array(image.data.buffer), lut=new Uint32Array(palette(false).buffer);
  const weights = Array.from({length:h}, (_,i) =>
    Array.from({length:7}, (_,g) => angle(g,turn*(16.5-(i+.5)*17/h)/16)));
  for (let j=0;j<w;j++) {
    const a=amplitudes(fit,dt*((j+.5)*25/w-.5));
    const v=Array.from({length:7}, (_,g) => a[g*3]+a[g*3+1]+a[g*3+2]);
    for (let i=0;i<h;i++) {
      let s=0;
      for(let g=0;g<7;g++) s+=v[g]*weights[i][g];
      pixel[i*w+j]=lut[tint(s/4)];
    }
  }
  pen.putImageData(image,0,0);
  return buffer;
}

function strip(ctx,box,w,t,readings,forecast,color) {
  const {x0,x1,plot,end}=box, width=x1-x0, height=end-plot;
  const dx=width/25, dy=height/17, frames=readings.length;
  const compact=w<430;
  const split=x0+frames*dx;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0,plot,width,height);
  ctx.clip();
  ctx.fillStyle='#111f32';
  ctx.fillRect(x0,plot,width,height);
  ctx.globalAlpha=.74;
  ctx.drawImage(forecast,x0,plot,width,height);
  ctx.globalAlpha=1;
  ctx.fillStyle='#081321';
  ctx.fillRect(x0,plot,frames*dx,height);
  for (let j=0;j<frames;j++) {
    const row=readings[j];
    for (let i=0;i<=16;i++) {
      ctx.fillStyle=color(row[i%16]/4);
      const gap=Math.min(1,dy*.16);
      ctx.fillRect(x0+j*dx,plot+(16-i)*dy,dx-gap,dy-gap);
    }
  }
  ctx.globalAlpha=1;
  for (let k=1;k<4;k++) {
    const x=x0+(.5+k*6)*dx;
    segment(ctx,x,plot,x,end,'#d2eeff38',.8);
  }
  segment(ctx,x0,plot+height/2,x1,plot+height/2,'#d2eeff38',.8);
  segment(ctx,split,plot,split,end,mint,1.8);
  const cursor=x0+dx*(.5+t/dt);
  segment(ctx,cursor,plot,cursor,end,ink,1.4);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(cursor-4,plot-5);ctx.lineTo(cursor+4,plot-5);ctx.lineTo(cursor,plot);
  ctx.closePath();ctx.fillStyle=ink;ctx.fill();
  for (let i=0;i<3;i++) text(ctx,x0-7,end-(.5+8*i)*dy,['0','π','2π'][i],ash,11,'right','Mono');
  for(let i=0;i<5;i++) text(ctx,x0+(.5+i*6)*dx,end+16,
    ['0','π/2','π','3π/2','2π'][i],ash,11,'center','Mono');
  const labelY=plot-20;
  const key=(x,caption,tone) => {
    ctx.fillStyle=tone;ctx.fillRect(x,labelY-3,7,7);
    text(ctx,x+12,labelY,caption,ash,compact?11:12,'left');
  };
  key(x0,'Measured',mint);
  key(x0+(compact?77:94),'Forecast','#596e8c');
  if(w>485) text(ctx,w*.555,labelY,w>650?'Boundary · angle × time':'Rim data',ash,12);
  text(ctx,x1,labelY,'τ = '+(t/PI).toFixed(2)+'π',ink,compact?11:13,'right','Mono');
}

function chartKey(ctx,w,box,color) {
  const y=box.radius+box.y+32;
  const full=w>=740;
  const width=Math.min(110,w*.167);
  const x=w/2-width/2;
  const fade=ctx.createLinearGradient(x,y,x+width,y);
  for(let i=0;i<=16;i++) fade.addColorStop(i/16,color(2*(i/16-.5)));
  ctx.fillStyle=fade;
  ctx.fillRect(x,y-3,width,6);
  text(ctx,x-9,y,full?'Negative':'−',warm,12,'right');
  text(ctx,x+width+9,y,full?'Positive':'+',mint,12,'left');
}

const defaults = {wave:'packet',frames:4,noise:0,show:'fit',px:.75,py:0};
function settings(params) {
  function number(key,min,max) {
    const raw=params.get(key);
    return raw!==null && raw.trim()!=='' && Number.isFinite(+raw) ?
      clamp(+raw,min,max) : defaults[key];
  }
  const px=number('px',-1,1), py=number('py',-1,1), norm=Math.max(1,hypot(px,py)/.988);
  return {
    wave:['packet','twin','turn','pulse','ground','overtone'].includes(params.get('wave'))?params.get('wave'):'packet',
    frames:Math.round(number('frames',1,12)),
    noise:Math.round(2*number('noise',0,12))/2,
    show:params.get('show')==='diff'?'diff':'fit',
    px:px/norm,py:py/norm
  };
}

export function waveScene(c,w,h,cam,truth,other,t,state,preview=false){
  const stacked=w<545&&!preview;
  const W=stacked?w:w/2,H=stacked?h/2:h;
  const {px,py}=state;
  const values=[truth,other].map(coef=>{
    const a=amplitudes(coef,t);
    return (r,x)=>field(coef,t,r,x,a);
  });
  const probes=values.map(f=>f(hypot(px,py),Math.atan2(py,px)));
  // Use one common vertical scale. Enlarge the range only if needed for
  // an ill-conditioned noisy fit. Keep zero at the rim of both plots.
  const n=56,m=20,node=1/sqrt(3),overtone=state.wave==='overtone';
  // Put a mesh row exactly on the analytic node, on both graphs for comparison.
  const radius=v=>(overtone || state.wave==='ground') && Math.round(v*m)===Math.round(node*m) ? node : v;
  const grids=values.map(f=>sample(m,v=>sample(n,u=>f(radius(v),u*turn))));
  const limit=Math.max(1.5,...grids.flat(2).map(Math.abs),...probes.map(Math.abs));
  const Z=v=>v*.65/limit;
  grids.forEach((grid,i)=>{
    const x=stacked?0:i*W,y=stacked?i*H:0;
    const s=new Scene(c,W,H-(preview?0:24),cam,{x,y:y+(preview?0:22),round:true,box:[1,1,.65],pad:preview?13:8});
    s.mesh((u,v)=>polar(radius(v),u*turn,Z(grid[Math.round(v*m)][Math.round(u*n)])),n,m,(u,v)=>{
      const i=Math.floor(v*m),j=Math.floor(u*n);
      const q=(grid[i][j]+grid[i+1][j]+grid[i][j+1]+grid[i+1][j+1])/4;
      const k=Math.min(4,Math.round(10*Math.abs(q)));
      return (q>0?['#536f94','#478eab','#42b2bb','#50d1c0','#85ffdb']:
        ['#536f94','#957c8f','#c78a7c','#e9986a','#ffc085'])[k];
    },.65,.33);
    s.flush();
    s.curve(u=>polar(1,u*turn,0),'#b9e3ffad',1.3);
    if (overtone && i===0) s.curve(u=>polar(node,u*turn,0),white,1.45,120,[4,4]);
    const p=[px,py,Z(probes[i])];
    s.line([[px,py,0],p],white,1,[2,3]);s.point(p,white,3.7);
    if(!preview)text(c,x+W/2,y+14,(i?state.show==='diff'?'Error':'Fit':'Original')+'   '+signed(probes[i]),white,13);
  });
  const guide=overtone?' The dashed ring marks the original wave’s node. At r = 1/√3 the field stays zero throughout the cycle.':'';
  return 'This is a field graph—not curved spacetime. Drag to rotate both disks. Height gives the signed field on a shared scale. Mint is positive, amber negative.'+guide+' Numbers sample the white dots. Move them in Probes.';
}

// Six consecutive samples at spacing π/d. Each angular sector has its own
// six-column Vandermonde problem. Integer residues avoid a rank tolerance.
const schedules = new Map([
  [3, 'Both rows repeat 1, −½, −½. Between flashes the overtone makes twice as many cycles. Try π/6 to catch it.'],
  [6, 'The second flash separates the pair. Another possible signal, sin(6τ), still reads zero at every flash. Try π/12.'],
  [12, 'This is the lab spacing. Even sin(6τ) reaches 1 at the second flash. All 42 amplitudes are recoverable in this noiseless finite model.'],
  [1, 'Both waves complete whole cycles between flashes. Every sine term vanishes, and each angular pattern supplies only one independent number.']
]);

export function snapshotSchedule(d) {
  if (!schedules.has(d)) throw new RangeError('Unknown snapshot spacing');
  const ranks=Array.from({length:7},(_,g)=>{
    const residues=new Set();
    for (let n=0;n<3;n++) {
      const w=2+harmonic(g)+2*n;
      residues.add(w%(2*d));
      residues.add((2*d-w%(2*d))%(2*d));
    }
    return residues.size;
  });
  const times=Array.from({length:6},(_,j)=>j*PI/d);
  return {times,ranks,rank:ranks.reduce((a,b)=>a+b,0)};
}

function mountTiming(root) {
  const plot=root.querySelector('[data-traces]');
  const buttons=root.querySelectorAll('[data-spacing]');
  const reveal=root.querySelector('[data-reveal]');
  function draw(d) {
    const {times,ranks,rank}=snapshotSchedule(d);
    for (const b of buttons) b.setAttribute('aria-pressed',+b.dataset.spacing===d);
    root.querySelector('[data-span]').textContent='τ = 0 to 5π'+(d===1?'':'/'+d);
    plot.innerHTML=['ground','overtone'].map((mode,i)=>{
      const c=preset(mode);
      const sample=t=>boundary(c,t,0);
      const height=v=>50-42*v;
      const path=Array.from({length:481},(_,k)=>
        (k?'L':'M')+k+' '+height(sample(times[5]*k/480)).toFixed(3)).join('');
      const readings=times.map(sample);
      return `<div class="trace">
        <div>${i?'Overtone · cos(4τ)':'Fundamental · cos(2τ)'}</div>
        <div class="signal" aria-hidden="true">
          <svg viewBox="0 0 480 100" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
          ${readings.map((v,j)=>`<span style="left:${j*20}%"><i style="top:${height(v)}%"></i></span>`).join('')}
        </div>
        <div class="samples">${readings.map(v=>`<span>${String(+v.toFixed(3)).replace('-','−')}</span>`).join('')}</div>
      </div>`;
    }).join('');
    root.querySelector('[data-ranks]').textContent=ranks.join(' + ')+' = '+rank;
    root.querySelector('[data-result]').innerHTML=`<strong>${rank} independent constraints from 96 readings.</strong> ${schedules.get(d)}`;
  }
  for (const b of buttons) b.onclick=()=>draw(+b.dataset.spacing);
  reveal.onchange=()=>plot.classList.toggle('sample-only',!reveal.checked);
  draw(3);
  // The lesson arrives by dynamic import, sometimes after fragment navigation.
  if (location.hash==='#timing') requestAnimationFrame(()=>root.scrollIntoView());
}

export default function mount({canvas, controls, readout, params, update, claim}) {
  mountTiming(document.getElementById('timing'));
  const state=settings(params), color=colorScale();
  let truth,fit,readings,difference,forecast,box,width,height,clock=0,side,raster;
  controls.innerHTML=`
    <label for="rec-wave">Hidden wave</label>
    <select id="rec-wave" style="width:100%;margin-top:5px">
      <option value="packet">Wave packet A</option>
      <option value="twin">Wave packet B · same first reading</option>
      <option value="ground">Fundamental · no interior node</option>
      <option value="overtone">Overtone · one interior node</option>
      <option value="pulse">Concentric pulse</option>
      <option value="turn">Rotating quadrupole</option>
    </select>
    <div id="rec-pair" hidden>
      <table>
        <caption>Ideal values · only the rim is measured</caption>
        <thead><tr><th scope="col">Wave</th><th scope="col">Center<br>τ = 0</th><th scope="col">Rim<br>τ = 0</th><th scope="col">Rim<br>τ = π/12</th></tr></thead>
        <tbody>${[['ground','Fundamental'],['overtone','Overtone']].map(([name,label])=>{
          const c=preset(name);
          return `<tr><th scope="row"><button type="button" data-mode="${name}">${label}</button></th>
            <td>${field(c,0,0,0)}</td><td>${boundary(c,0,0)}</td><td data-next="${boundary(c,dt,0).toFixed(3)}"></td></tr>`;
        }).join('')}</tbody>
      </table>
      <p id="rec-reason" role="status"></p>
      <a href="#timing">Can six snapshots still fool you? ↓</a>
    </div>
    <label for="rec-frames">Boundary snapshots <output id="rec-n"></output></label>
    <input type="range" min="1" max="12" step="1" id="rec-frames">
    <div class="choices" role="group" aria-label="Observation presets">
      <button data-count="1">One</button><button data-count="2">Two</button><button data-count="6">Six</button><button data-count="12">Twelve</button>
    </div>
    <label for="rec-noise">Sensor noise <output id="rec-sigma"></output></label>
    <input type="range" min="0" max="12" step="0.5" id="rec-noise">
    <div class="choices" role="group" aria-label="Right disk">
      <button data-show="fit">Reconstruction</button><button data-show="diff">Difference</button>
    </div>
    <p class="hint">In Probes, tap either disk or use the arrow keys to move both probes. The strip shows rim angle against time.</p>
    <details class="calculation" data-workings><summary><span>Show the solve</span><span data-work-kind>Finite inverse problem</span></summary>
      <div class="workBody" data-work-body></div>
    </details>
    <span id="rec-access" style="position:absolute;clip-path:inset(50%);height:1px;width:1px;overflow:hidden"></span>`;
  const get=id => controls.querySelector('#rec-'+id);
  canvas.setAttribute('aria-label','Original and estimated waves on two disks, with measured and forecast boundary data. Use the arrows to move the probe.');
  canvas.setAttribute('aria-describedby','rec-access');
  readout.setAttribute('aria-live','polite');
  readout.setAttribute('aria-atomic','true');
  function sync() {
    const {wave,frames,noise,show}=state;
    truth=preset(wave);
    readings=measure(truth,frames,noise);
    fit=reconstruct(readings);
    difference=fit.map((x,i) => x-truth[i]);
    forecast=forecastMap(fit);
    const percentScore=value=>!Number.isFinite(value)?'∞':value<1e-10?'≈ 0%':
      (value*100<1?(value*100).toFixed(2):(value*100).toFixed(1))+'%';
    const metric=percentScore(relativeError(truth,fit));
    const observed=percentScore(measuredResidual(readings,fit));
    const predicted=percentScore(forecastError(truth,fit,frames));
    const rank=7*Math.min(frames,6);
    claim(reconstructionClaim(frames,noise));
    const note=rank<42?(42-rank)+' independent choices remain. Try six snapshots.':
      noise?'The fit uses all readings, including noise.':'All 42 coefficients are determined.';
    readout.innerHTML=`<div class="caption">Relative bulk RMS error</div>
      <div class="metric">${metric}</div>
      <div class="diagnostics">
        <div><span class="caption">Seen-data residual</span><strong id="rec-fit-error">${observed}</strong></div>
        <div><span class="caption">Unseen-rim error</span><strong id="rec-forecast-error">${predicted}</strong></div>
      </div>
      <p>${16*frames} readings · rank ${rank} of 42</p>
      <p class="hint">${note}</p>`;
    controls.querySelector('[data-work-body]').innerHTML=workingsHTML(
      reconstructionWorkings(frames,noise),{observed,predicted,bulk:metric});
    get('wave').value=wave;
    get('pair').hidden=wave!=='ground' && wave!=='overtone';
    if (!get('pair').hidden) {
      for (const cell of get('pair').querySelectorAll('[data-next]'))
        cell.textContent=frames>1?cell.dataset.next:'?';
      const message=frames===1 ?
        'Switch waves. The center flips sign but both rim signals start at 1. Which falls faster? Choose Two.' :
        'The overtone oscillates twice as fast. At the second snapshot, cos(π/3) is below cos(π/6).';
      get('reason').textContent=message+(noise?' The table omits sensor noise.':
        frames===1?'':frames<6?' That separates this pair. The full fit still has '+(42-rank)+' free choices.':
        ' Now all 42 coefficients are fixed within this model.');
    }
    get('frames').value=frames;
    get('n').value=frames+' / 12';
    get('noise').value=noise;
    get('sigma').value=noise+'%';
    for (const input of [get('frames'),get('noise')]) {
      input.style.setProperty('--fill', (input.value-input.min)/(input.max-input.min)*100+'%');
    }
    for (const b of controls.querySelectorAll('button')) {
      b.setAttribute('aria-pressed',b.dataset.mode ? b.dataset.mode===wave :
        b.dataset.show ? b.dataset.show===show : Number(b.dataset.count)===frames);
    }
  }
  function change(key,value) {
    state[key]=value;
    sync();update({...state});
  }
  get('wave').onchange=e=>change('wave',e.target.value);
  get('frames').oninput=e=>change('frames',+e.target.value);
  get('noise').oninput=e=>change('noise',+e.target.value);
  for (const b of controls.querySelectorAll('button')) b.onclick=()=>{
    if (b.dataset.mode) change('wave',b.dataset.mode);
    else if (b.dataset.show) change('show',b.dataset.show);
    else change('frames',+b.dataset.count);
  };

  function move(px,py) {
    const norm=Math.max(1,hypot(px,py)/.988);
    state.px=+((px/norm).toFixed(3));
    state.py=+((py/norm).toFixed(3));
    update({...state});
  }
  function pointer(e) {
    if (!box) return;
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left)*width/rect.width, y=(e.clientY-rect.top)*height/rect.height;
    const cx=x<width/2?box.left:box.right;
    if (hypot(x-cx,y-box.y)<=box.radius+6) move((x-cx)/box.radius,(box.y-y)/box.radius);
  }
  canvas.addEventListener('pointerdown',pointer);
  canvas.addEventListener('pointermove', e => { if(e.buttons===1) pointer(e); });
  canvas.addEventListener('keydown',e => {
    const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if (!v) return;
    e.preventDefault();
    move(state.px+.05*v[0],state.py+.05*v[1]);
  });
  sync();
  return {
    draw(ctx,w,h,time,cam) {
      if(cam)return waveScene(ctx,w,h,cam,truth,state.show==="diff"?difference:fit,(time*.43)%turn,state);

      clock=(time*.43)%turn;
      width=w;height=h;box=layout(w,h);
      const size=clamp(Math.round(2.45*box.radius),168,310);
      if (side!==size) { side=size;raster=texture(size); }
      const isDiff=state.show==='diff';
      const probe=[state.px,state.py];
      ctx.save();
      const first=disk(ctx,box.left,box.y,box.radius,'Original',truth,clock,probe,raster,color,w<540);
      const second=disk(ctx,box.right,box.y,box.radius,isDiff?'Fit − original':'Reconstruction',
        isDiff?difference:fit,clock,probe,raster,color,w<540);
      chartKey(ctx,w,box,color);
      strip(ctx,box,w,clock,readings,forecast,color);
      ctx.restore();
      get('access').textContent='Time '+(clock/PI).toFixed(2)+' π. Probe coordinates '+state.px+
        ', '+state.py+'. Original '+signed(first)+'. '+(isDiff?'Difference ':'Prediction ')+signed(second)+'.';
    },
    reset() {Object.assign(state,defaults);sync();update({...state});}
  };
}

export const lesson = `
<h2>Two waves, one snapshot</h2>
<p>Imagine trying to hear the shape of a vibrating drum using microphones only around its edge. A single recording can mix several patterns of vibration. Their different frequencies give you a way to separate them. In this experiment the drum is a curved space, and the microphones sample a particular limit of a field at its boundary.</p>
<p><a href="?lab=reconstruction&amp;wave=ground&amp;frames=1&amp;px=0&amp;py=0&amp;clock=0">Start with a single standing wave</a>. Select <strong>Overtone</strong> in the table. A ring where the field stays zero, called a node, separates an amber center from a mint outer region. Why does the fit stay the same? The solver gets only the rim column. Switch to <strong>Two</strong> snapshots to give it a second instant. Pressing Play moves the picture through time while the recorded data stay fixed.</p>
<section id="timing" aria-labelledby="timing-title" tabindex="-1">
<h3 id="timing-title">Can six snapshots still fool you?</h3>
<p>A strobe light freezes two waves at the same six instants. Can you tell them apart from the dots alone? Reveal the curves, then change the time between flashes.</p>
<div class="timing-bar">
  <div role="group" aria-label="Time between flashes">
    <span>Spacing</span>
    ${[12,6,3,1].map(d=>`<button type="button" data-spacing="${d}">π${d===1?'':'/'+d}</button>`).join('')}
  </div>
  <label><input type="checkbox" data-reveal autocomplete="off"> Show between flashes</label>
</div>
<div data-span></div>
<div class="sample-only" data-traces></div>
<p role="status" data-result></p>
<p>Each row shows one sensor’s readings, rounded to three decimals. For either wave every sensor gives the same row. The count includes all 16 sensors and all 21 modes. Only the timing here changes. The <a href="#workbench">3D solver</a> keeps its π/12 spacing.</p>
<details><summary>How can we count the missing information?</summary>
<p>Each angular pattern carries six unknown amplitudes. Its three frequencies are 2 + m, 4 + m and 6 + m, where m counts cycles around the rim. A cosine and a sine at each frequency can be written as two waves rotating in opposite directions. Count both signs.</p>
<p>Write the spacing as π/d. Frequencies that differ by 2d accumulate a phase difference of 2d × π/d = 2π per flash, one full turn. They give identical samples forever. This confusion is called <strong>aliasing</strong>. At π/3, for instance, +4 and −2 differ by 6. And a cosine looks the same running backward, so cos(4τ) and cos(2τ) agree at every flash.</p>
<p>Count the distinct rotations for each pattern in order (m = 0, 1, 1, 2, 2, 3, 3). Each nonzero m occurs twice because it has both a sine and a cosine around the rim. Six flashes suffice to separate the distinct rotations by the <a href="#six-times">argument below</a>. Adding their counts gives the rank.</p>
<strong data-ranks></strong>
</details>
</section>
<h3>Try the harder case</h3>
<ol>
<li><a href="?lab=reconstruction&amp;frames=1&amp;clock=0&amp;display=diagram">Freeze packet A in Probes at time zero with one snapshot</a>. The white dot sits three quarters of the way from the center to the right edge. Read the field there.</li>
<li>Switch <strong>Hidden wave</strong> to packet B. Watch the left disk, the measured column and the prediction. Which of them changes?</li>
<li>Press play. Increase the number of snapshots to six, then select <strong>Difference</strong>. Add sensor noise before trying twelve snapshots.</li>
</ol>
<details><summary>Predict the value at the white dot for the second packet</summary>
<p>At time zero, A gives about +0.822 and B gives −0.304. Yet the first boundary readings agree at <em>every</em> angle. The right disk predicts +0.177 for both. The solver has no way to choose between them from that first frame. Even infinitely many microphones around the rim at that instant would leave the ambiguity intact.</p>
<p>The two packets swap their lowest and highest radial amplitudes within each angular pattern and reverse their initial velocities. The swap preserves the sum visible at the rim. The velocity terms vanish at the first instant. Deeper inside, each radial pattern has a different shape, so swapping them changes the field.</p></details>

<h3>How to read Probes</h3>
<p>Amber means negative, teal means positive, and the darkest blue means close to zero. The two disks use the same scale. White dots read the same point in each. The right disk shows either the fitted wave or the signed difference, fit minus original. Fine contours mark steps of one eighth in field amplitude. Color intensity compresses large values, so use the probes for numbers.</p>
<p>The thin band outside each disk shows its rescaled boundary signal. Its color scale covers four times the amplitude range of the interior. Below, read one vertical column from angle zero at the bottom to a full turn at the top. The two ends repeat the same sensor. Time increases to the right. Only the blocks before the mint divider enter the fit. The smooth region beyond it is the forecast. The moving white cursor selects the instant shown above. The measurement window stays fixed while you watch.</p>
<p>The three scores ask different questions. <strong>Seen-data residual</strong> checks only the colored blocks supplied to the solver. <strong>Unseen-rim error</strong> checks the smooth forecast against withheld synthetic readings through the rest of the displayed period. <strong>Bulk error</strong> compares the fields throughout the disk and a full period. The latter two use the known teaching example only for scoring; the solver never sees that answer.</p>
<details><summary>Why can zero residual still be a bad prediction?</summary>
<p>Fitting asks whether a candidate reproduces the equations already imposed. Prediction asks whether it gets new equations right. With one noiseless snapshot, the minimum-norm candidate matches every supplied sensor, so its seen-data residual is zero. Thirty-five coefficient directions remain unconstrained, however, and they affect later boundary values and the interior. Six independent snapshots remove those directions inside this finite basis. This is why a small training residual is not by itself evidence of unique reconstruction.</p></details>

<h2>How a vanishing wave leaves a signal</h2>
<p>We use a real, massless scalar field Φ, one number at each point of a fixed three-dimensional anti-de Sitter spacetime. Its two spatial coordinates are a radial angle ρ and an ordinary angle θ around the circle. Global time τ is measured in units of the AdS radius with light speed set to one. The center has ρ = 0 and the boundary is approached as ρ tends to π/2. The drawing uses disk radius <em>r</em> = sin ρ.</p>
<p>A <strong>normalizable mode</strong> here is a regular standing wave with the rapidly decaying behavior at the rim. We have set the external boundary source to zero. Our waves vanish like cos²ρ. To keep the coefficient of that decay, divide first and take the limit second.</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>B</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>τ</mi><mo>,</mo><mi>θ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><munder><mo>lim</mo><mrow><mi>ρ</mi><mo>→</mo><mi>π</mi><mi>/</mi><mn>2</mn></mrow></munder><mfrac><mrow><mi>Φ</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>τ</mi><mo>,</mo><mi>ρ</mi><mo>,</mo><mi>θ</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><msup><mo>cos</mo><mn>2</mn></msup><mi>ρ</mi></mrow></mfrac></mrow></semantics></math></div>
<p>The result B is what the sensors read. In the usual holographic dictionary it is proportional to the expectation value of a dimension-two boundary operator. We choose units that absorb the proportionality constant. A classical wave can have a nonzero response even with the external source switched off.</p>

<details><summary>Why did Δ change from the book?</summary>
<p>The <a href="../book.html#dictionary/3?x=3">massless example in Book 4.3</a> has three boundary spacetime directions. Here the boundary is a circle evolving in time. Count those directions as <i>d</i>. In the book’s near-boundary equation the flux factor becomes (L/z)<sup>d−1</sup>. A depth power z<sup>Δ</sup> then gives Δ(Δ − 1) − (d − 1)Δ = Δ(Δ − d) = m²L², where m is the scalar mass.</p>
<p>For zero mass, the constant branch would turn on a boundary source. We keep the decaying branch Δ = d. Here d = 2, so the wave falls as cos²ρ = 1 − r². The field itself tends to zero. Its coefficient can still vary with time. See <a href="https://arxiv.org/abs/hep-th/9905104">Klebanov and Witten, section 2</a>.</p></details>
<h3>Finding the radial information in time</h3>
<p>Pick an angular pattern. The simplest is constant around the rim. Other patterns use the cosine or sine of <em>m</em> times the angle, so <em>m</em> counts oscillations in a full turn. Each can vibrate with different numbers of radial nodes. If <em>n</em> counts these interior zeros along a radius, the allowed angular frequency is</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>ω</mi><mrow><mi>m</mi><mi>n</mi></mrow></msub><mo>=</mo><mn>2</mn><mo>+</mo><mi>m</mi><mo>+</mo><mn>2</mn><mi>n</mi><mi>.</mi></mrow></semantics></math></div>
<p>Consider two circularly symmetric patterns with <em>m</em> = 0. The first has no radial node and frequency 2. The second has one node and frequency 4. Their radial profiles are</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>R</mi><mn>00</mn></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>r</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mn>1</mn><mo>−</mo><msup><mi>r</mi><mn>2</mn></msup><mo>,</mo></mrow></semantics></math></div>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>R</mi><mn>01</mn></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>r</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>−</mo><msup><mi>r</mi><mn>2</mn></msup><mo stretchy="true" form="postfix">)</mo></mrow><mfrac><mrow><mn>3</mn><msup><mi>r</mi><mn>2</mn></msup><mo>−</mo><mn>1</mn></mrow><mn>2</mn></mfrac><mi>.</mi></mrow></semantics></math></div>
<p>Take each wave separately with unit amplitude and zero initial velocity. Divide by 1 − r² and let r approach one. Both radial factors now tend to one. Only the time factors remain. The fundamental gives cos(2τ) and the overtone gives cos(4τ). At τ = π/12 these are √3/2 and 1/2. That difference would identify the wave if you knew it had to be one of these two. Our numerical solver allows a mixture of all 21 modes, so it needs more data.</p>
<p>Now add the two waves. At τ = 0 they give a combined boundary reading of two. At the center the field is only 1 − 1/2 = 1/2.</p>
<details><summary>Predict the rim and center readings at τ = π/2</summary>
<p>The first cosine becomes cos π = −1. The second becomes cos 2π = 1. They cancel on the rim, yet at the center they add to −1 − 1/2 = −3/2. A zero boundary reading at one instant is compatible with considerable interior motion.</p></details>
<details><summary>Derive the mode shapes from the wave equation</summary>
<p>The line element is the squared spacetime interval. With curvature radius L it takes the following form.</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mfrac><mrow><mi>d</mi><msup><mi>s</mi><mn>2</mn></msup></mrow><msup><mi>L</mi><mn>2</mn></msup></mfrac><mo>=</mo><mfrac><mrow><mi>−</mi><mi>d</mi><msup><mi>τ</mi><mn>2</mn></msup><mo>+</mo><mi>d</mi><msup><mi>ρ</mi><mn>2</mn></msup><mo>+</mo><msup><mo>sin</mo><mn>2</mn></msup><mi>ρ</mi><mspace width="0.167em"></mspace><mi>d</mi><msup><mi>θ</mi><mn>2</mn></msup></mrow><mrow><msup><mo>cos</mo><mn>2</mn></msup><mi>ρ</mi></mrow></mfrac><mi>.</mi></mrow></semantics></math></div>
<p>Separate the wave into a radial function R, an angular sine or cosine with index <em>m</em> and a time sine or cosine of frequency ω. The massless wave equation reduces to the following ordinary differential equation. Primes here differentiate with respect to ρ.</p>
<div class="equation"><math style="font-size:clamp(15px,4.6vw,24px)" display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mfrac><mrow><mrow><mo stretchy="true" form="prefix">(</mo><mo>tan</mo><mi>ρ</mi><mspace width="0.167em"></mspace><mi>R</mi><mi>′</mi><mo stretchy="true" form="postfix">)</mo></mrow><mi>′</mi></mrow><mrow><mo>tan</mo><mi>ρ</mi></mrow></mfrac><mo>+</mo><mrow><mo stretchy="true" form="prefix">(</mo><msup><mi>ω</mi><mn>2</mn></msup><mo>−</mo><mfrac><msup><mi>m</mi><mn>2</mn></msup><mrow><msup><mo>sin</mo><mn>2</mn></msup><mi>ρ</mi></mrow></mfrac><mo stretchy="true" form="postfix">)</mo></mrow><mi>R</mi><mo>=</mo><mn>0</mn><mi>.</mi></mrow></semantics></math></div>
<p>Write s = sin²ρ and factor out the regular behavior at the center and the boundary by setting R = (1 − s) s<sup>m/2</sup> P(s). Substitution gives a polynomial equation. Now primes differentiate with respect to s. Let q(s) = m + 1 − (m + 3)s.</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>s</mi><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>−</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mi>P</mi><mi>″</mi><mo>+</mo><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mi>P</mi><mi>′</mi><mo>+</mo><mi>λ</mi><mi>P</mi><mo>=</mo><mn>0</mn><mi>.</mi></mrow></semantics></math></div>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>λ</mi><mo>=</mo><mfrac><mrow><msup><mi>ω</mi><mn>2</mn></msup><mo>−</mo><msup><mrow><mo stretchy="true" form="prefix">(</mo><mi>m</mi><mo>+</mo><mn>2</mn><mo stretchy="true" form="postfix">)</mo></mrow><mn>2</mn></msup></mrow><mn>4</mn></mfrac><mi>.</mi></mrow></semantics></math></div>
<p>For a polynomial of degree <em>n</em>, the highest power cancels when λ = n(n + m + 2). Solving for the positive frequency gives the rule above. These polynomial solutions are called Jacobi polynomials. Choosing P(1) = 1 fixes the boundary normalization. With conventional Jacobi notation the normalized factor P in the radial profile is</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>P</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mfrac><mrow><msubsup><mi>P</mi><mi>n</mi><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>,</mo><mi>m</mi><mo stretchy="true" form="postfix">)</mo></mrow></msubsup><mrow><mo stretchy="true" form="prefix">(</mo><mn>2</mn><mi>s</mi><mo>−</mo><mn>1</mn><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></mfrac><mi>.</mi></mrow></semantics></math></div>
</details>

<h3 id="six-times">Why six snapshots work here</h3>
<p>The lab allows seven angular patterns. There is one constant and a cosine and sine for each of m = 1, 2, 3. For each pattern we keep n = 0, 1, 2. Each vibration has a cosine amplitude and a sine amplitude in time. That makes 7 × 3 × 2 = <strong>42 real unknowns</strong>.</p>
<p>At every snapshot, sixteen equally spaced readings separate the seven angular patterns by a discrete Fourier transform. Multiply the readings by the chosen pattern and average around the circle. Other patterns cancel. We scale the nonconstant angular functions by √2 so each pattern has mean square one. For a chosen angular pattern Y(θ), label the time factor of each radial mode by b<sub>n</sub>. Its two unknown coefficients are C<sub>n</sub> and D<sub>n</sub>. The sensor signal for that angular pattern is their sum over radial modes.</p>
<div class="equation"><math style="font-size:clamp(15px,4.75vw,24px)" display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>b</mi><mi>n</mi></msub><mo>=</mo><msub><mi>C</mi><mi>n</mi></msub><mo>cos</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mi>ω</mi><mrow><mi>m</mi><mi>n</mi></mrow></msub><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>+</mo><msub><mi>D</mi><mi>n</mi></msub><mo>sin</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mi>ω</mi><mrow><mi>m</mi><mi>n</mi></mrow></msub><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>,</mo></mrow></semantics></math></div>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>b</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><munderover><mo>∑</mo><mrow><mi>n</mi><mo>=</mo><mn>0</mn></mrow><mn>2</mn></munderover><msub><mi>b</mi><mi>n</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mi>.</mi></mrow></semantics></math></div>
<p>Each snapshot supplies just one equation for these six amplitudes. The <strong>rank</strong> counts independent equations across all patterns. Four snapshots give 64 readings, yet only 28 independent equations. A fifth and a sixth bring the rank up to 42. The decoder receives the measured numbers and the known mode shapes. The original coefficients are used separately to score the result.</p>
<p>Once we have the amplitudes, we can evaluate each time factor at any instant. To move inward from the rim, put the radial weights back. This gives the contribution of the chosen angular pattern to the interior field.</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>Φ</mi><mi>Y</mi></msub><mo>=</mo><mi>Y</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>θ</mi><mo stretchy="true" form="postfix">)</mo></mrow><munderover><mo>∑</mo><mrow><mi>n</mi><mo>=</mo><mn>0</mn></mrow><mn>2</mn></munderover><msub><mi>R</mi><mrow><mi>m</mi><mi>n</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>r</mi><mo stretchy="true" form="postfix">)</mo></mrow><msub><mi>b</mi><mi>n</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mi>.</mi></mrow></semantics></math></div>
<p>Adding the seven contributions gives the reconstructed disk. The error display subtracts the known original at every point.</p>
<details><summary>Why are those six times independent?</summary>
<p>Snapshot j comes at τ = jπ/12, starting with j = 0. Replace each cosine and sine by its two complex exponentials. For one angular pattern we obtain six distinct signed frequencies, all between −9 and 9. Their one-step phase factors are distinct because two frequencies would need to differ by 24 to coincide.</p>
<p>The six successive rows contain powers zero through five of those factors. This is a Vandermonde matrix. Its determinant is the product of all pairwise differences of the six factors, up to sign. None vanish. This proves invertibility for these sample times. Taking every snapshot at an integer multiple of π instead would lose every sine amplitude.</p></details>

<h3>What the error measures</h3>
<p>For a short recording the decoder chooses the fit with the smallest sum of squared coefficients among equally good fits. Extra observations let it minimize the sum of squared discrepancies at the sensors. It uses a QR factorization, which replaces the columns of a matrix by perpendicular directions and solves a triangular system.</p>
<p>The displayed root mean square error compares the fit and original over a complete period and uniform area of the <em>drawn</em> disk. This convention weights each pixel equally. Proper spatial area in AdS would weight the outer region differently.</p>
<div class="equation"><math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mrow><mi mathvariant="normal">e</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">o</mi><mi mathvariant="normal">r</mi></mrow><mo>=</mo><msqrt><mfrac><mrow><mo stretchy="false" form="prefix">⟨</mo><msup><mrow><mo stretchy="true" form="prefix">(</mo><msub><mi>Φ</mi><mrow><mi mathvariant="normal">f</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">t</mi></mrow></msub><mo>−</mo><mi>Φ</mi><mo stretchy="true" form="postfix">)</mo></mrow><mn>2</mn></msup><mo stretchy="false" form="postfix">⟩</mo></mrow><mrow><mo stretchy="false" form="prefix">⟨</mo><msup><mi>Φ</mi><mn>2</mn></msup><mo stretchy="false" form="postfix">⟩</mo></mrow></mfrac></msqrt><mi>.</mi></mrow></semantics></math></div>
<p>For packet A with four noiseless snapshots the error is about 44.2%. With six it falls to numerical roundoff. The score stays fixed as time advances because it already includes the whole period. An error above 100% means the discrepancy has larger root mean square amplitude than the original wave.</p>
<p>The noise control sets the standard deviation of uniform sensor errors as a percentage of the original boundary signal’s root mean square amplitude. The same seeded pseudo-random sequence makes comparisons repeatable. More snapshots can improve the estimate, although a particular noisy sample can make it worse.</p>

<h3>Where the demonstration ends</h3>
<p>The six-frame result depends on a strict limit on the allowed modes, complete angular coverage, known background geometry and free evolution. A general field has infinitely many unknowns. Reconstructing interacting quantum operators or recovering the geometry itself requires additional information.</p>
<p>For the original global mode expansion and boundary limit, see equations 4 and 5 of <a href="https://doi.org/10.1103/PhysRevD.74.066009">Hamilton, Kabat, Lifschytz and Lowe, Physical Review D 74, 066009 (2006)</a>. The finite sampling and twin packets are teaching choices in this lab. For why stability depends on which boundary data are available, see <a href="https://doi.org/10.1103/PhysRevD.88.064057">Bousso and collaborators, Physical Review D 88, 064057 (2013)</a>.</p>
`;

