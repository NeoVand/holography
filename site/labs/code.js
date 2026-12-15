import {Scene} from "../space.js";
// The three-qutrit erasure code. See Cleve, Gottesman & Lo (1999) and
// Almheiri, Dong & Harlow (2015), section 3.1. All digit arithmetic is mod 3.
export const title = "Quantum error correction";
export const question = "Can you erase a share and still recover a quantum state, including its phases?";
export const scope = "Exact three-qutrit erasure code · A model of overlapping reconstruction";
export const status = {
  tag: "Exact toy model",
  title: "An exact code and a limited holographic analogy",
  result: "The three-qutrit encoding and decoder exactly recover any logical qutrit after one known erasure. Every single surviving share is maximally mixed.",
  method: "Encode the state in a three-dimensional subspace, trace out erased shares and apply an explicit reversible permutation to an authorized pair.",
  assumptions: "Ideal qutrits, exact gates, a known erased share and states restricted to the code subspace.",
  limits: "The disk is an access diagram. This model has no gravity, spacetime dynamics or area law, and it does not establish that a particular CFT realizes this code.",
  source: "https://doi.org/10.1007/JHEP04(2015)163",
  sourceLabel: "Almheiri, Dong and Harlow (2015)"
};
export const checkpoint = {
  prompt: "Can any one physical qutrit reveal the encoded logical state by itself?",
  options: ["Yes—the amplitudes are copied into every share.", "Only the first share can.", "No—each single share is maximally mixed."],
  answer: 2,
  explanation: "Every single-qutrit reduced state is the identity divided by three, independent of the logical amplitudes and phases. An authorized pair can recover after a known erasure; the information was encoded nonlocally, not cloned."
};

const ABC = "ABC", DIGITS = [0, 1, 2], TURN = 2 * Math.PI;
const isShare = name => typeof name==='string' && name.length===1 && ABC.includes(name);
const mod = n => ((n % 3) + 3) % 3;
const mag = z => Math.hypot(z[0], z[1]);
const unit = n => Math.min(1, Math.max(0, n));
const zero = n => Array.from({length: n}, () => Array.from({length: n}, () => [0, 0]));
const timesConjugate = ([a,b], [u,v]) => [a*u+b*v, b*u-a*v];
const add = (z, q) => { z[0] += q[0]; z[1] += q[1]; };
const percent = p => (unit(p)*100).toFixed(1).replace(/\.0$/, "") + "%";
const fidelitySource={label:'Schumacher (1996), entanglement fidelity',url:'https://arxiv.org/abs/quant-ph/9604023'};

// Integer units allow both thirds and hundredths without slider drift.
const TOTAL = 300;
const PRESETS = [
  {name: "Basis 0", p0: 300, p1: 0, f1: 0, f2: 0},
  {name: "Equal", p0: 100, p1: 100, f1: 0, f2: 0},
  {name: "Twist", p0: 100, p1: 100, f1: 120, f2: -120},
];
const INITIAL = {kept:"AB", fault:"none", p0: 150, p1: 100, f1: 60, f2: -105};

export function settings(params) {
  function value(key, lo, hi) {
    const s = params.get(key);
    const n = s && s.trim() && Number.isFinite(+s) ? Math.round(+s) : INITIAL[key];
    return Math.max(lo, Math.min(hi, n));
  }
  const p0 = value("p0", 0, TOTAL);
  const shares = params.get("kept");
  const kept = shares === "none" ? "" : shares && /^A?B?C?$/.test(shares) ? shares : INITIAL.kept;
  const fault = isShare(params.get("fault")) ? params.get("fault") : "none";
  return {kept, fault, p0, p1: value("p1", 0, TOTAL-p0), f1: value("f1", -180, 180), f2: value("f2", -180, 180)};
}

export function prepare({p0, p1, f1, f2}) {
  return [p0, p1, TOTAL - p0 - p1].map((count, i) => {
    const length = Math.sqrt(count / TOTAL);
    const phase = [0, f1, f2][i] * TURN / 360;
    return [length * Math.cos(phase), length * Math.sin(phase)];
  });
}

// The nine possible nonzero entries of the state vector in dimension 27.
export function encode(psi) {
  return DIGITS.flatMap(i => DIGITS.map(j => ({
    i,
    digits: [j, mod(j+i), mod(j-i)],
    amplitude: psi[i].map(x => x / Math.sqrt(3))
  })));
}

// Generalized Pauli Z on one physical qutrit: |x> -> exp(2πix/3)|x>.
// This is a coherent unitary fault, not a measurement or a classical flag.
export function phaseFault(words, share) {
  if (!Number.isInteger(share) || share < 0 || share > 2) throw new RangeError('Expected share 0, 1 or 2');
  return words.map(word=>{
    const angle=TURN*word.digits[share]/3, [a,b]=word.amplitude;
    return {...word, digits:word.digits.slice(), amplitude:[a*Math.cos(angle)-b*Math.sin(angle),a*Math.sin(angle)+b*Math.cos(angle)]};
  });
}

// Explicitly sum the partial trace. Separate ket and bra allow testing
// the erasure channel on off-diagonal matrix units as well as pure states.
export function reduce(ket, indices, bra = ket) {
  const lost = DIGITS.filter(k => !indices.includes(k));
  const index = word => indices.reduce((n,k) => n*3+word.digits[k], 0);
  const rho = zero(3**indices.length);
  for (const x of ket) for (const y of bra) {
    if (lost.every(k => x.digits[k] === y.digits[k])) {
      add(rho[index(x)][index(y)], timesConjugate(x.amplitude, y.amplitude));
    }
  }
  return rho;
}

// On an ordered pair AB, BC or CA this permutation sends digits (a,b)
// to (logical label, unused digit). All nine basis pairs are distinct.
export function permutation(a, b) {
  return [mod(b-a), mod(-a-b)];
}
const DECODER = DIGITS.flatMap(a => DIGITS.map(b => permutation(a,b)));

export function decode(pairMatrix) {
  const out = zero(3);
  DECODER.forEach(([i, aux], a) => DECODER.forEach(([j, other], b) => {
    if (aux === other) add(out[i][j], pairMatrix[a][b]);
  }));
  return out;
}

function channel(ket, bra, pair, group) {
  return pair ? decode(reduce(ket,pair,bra)) : reduce(ket,[group],bra);
}

export function inspect(psi, kept, fault="none") {
  if (fault!=="none" && !isShare(fault)) throw new RangeError('Expected no fault or share A, B or C');
  const encoded=encode(psi);
  const words = fault==="none" ? encoded : phaseFault(encoded,ABC.indexOf(fault));
  const start = DIGITS.find(k => kept.includes(ABC[k]) && kept.includes(ABC[mod(k+1)]));
  const pair = start === undefined ? null : [start, mod(start+1)];
  const single = kept.length === 1 ? ABC.indexOf(kept) : null;
  const group = pair ? mod(start+2) : single;
  // With all shares in hand we deliberately use just AB. One survivor
  // is displayed unchanged. No surviving system has no qutrit output.
  const out = group===null ? null : channel(words,words,pair,group);
  if (!out) return {words, pair, group, out, fidelity:null, plus:null};
  let fidelity = 0, plus = 0;
  for (const i of DIGITS) for (const j of DIGITS) {
    const [a,b] = out[i][j], [c,d] = timesConjugate(psi[i], psi[j]);
    fidelity += a*c + b*d; // Tr(ρ |ψ⟩⟨ψ|)
    plus += a/3;           // ⟨+|ρ|+⟩
  }
  return {words, pair, group, out, fidelity:unit(fidelity), plus:unit(plus)};
}

// A second trial with the same amplitudes. Tag each logical row with
// an untouched reference digit i. Block (i,j) of the joint output is
// a_i a_j* E(|i><j|). Preserve cross terms when decoding the two rows.
export function partnerTrial(state, result=inspect(prepare(state),state.kept,state.fault)) {
  const psi=prepare(state);
  const weights=[state.p0,state.p1,TOTAL-state.p0-state.p1].map(n=>n/TOTAL);
  const entropy=weights.reduce((s,p)=>p?s-p*Math.log2(p):s,0);
  const {words,pair,group,out}=result;
  if (!out) return {entropy,match:null,fidelity:null};
  const rows=DIGITS.map(i=>words.filter(word=>word.i===i));
  let match=0, fidelity=0;
  for (const i of DIGITS) for (const j of DIGITS) {
    const [x,y]=channel(rows[i],rows[j],pair,group)[i][j];
    if (i===j) match+=x;
    const [u,v]=timesConjugate(psi[i],psi[j]);
    fidelity+=x*u+y*v;
  }
  return {entropy,match:unit(match),fidelity:unit(fidelity)};
}

export function codeClaim(kept, fault="none") {
  if (!/^(?:|A|B|C|AB|AC|BC|ABC)$/.test(kept) || (fault!=="none"&&!isShare(fault)))
    throw new RangeError('Expected a valid surviving set and fault location');
  const start = DIGITS.find(k => kept.includes(ABC[k]) && kept.includes(ABC[mod(k+1)]));
  const pair = start===undefined ? null : [start,mod(start+1)];
  if (!pair) return kept ? {
    tag:'Exact no-information result',tone:'toy',
    text:'One surviving share is exactly maximally mixed, even after a local phase fault. It contains no input-dependent statistics.'
  } : {tag:'No surviving system',tone:'neutral',text:'With every physical qutrit erased, there is no output system to decode.'};
  const unused=ABC[mod(start+2)], allSurvive=kept==='ABC';
  if (fault==='none') return {
    tag:'Exact toy-model recovery',tone:'toy',
    text:allSurvive
      ? `The ${ABC[pair[0]]}${ABC[pair[1]]} decoder exactly recovers every logical qutrit while share ${unused} remains unused.`
      : `The ${ABC[pair[0]]}${ABC[pair[1]]} decoder exactly recovers every logical qutrit after share ${unused} is erased.`
  };
  if (!pair.includes(ABC.indexOf(fault))) return {
    tag:allSurvive?'Fault outside the decoder':'Fault discarded with erasure',tone:'exact',
    text:allSurvive
      ? `The chosen decoder ignores faulty share ${fault}. The reduced ${ABC[pair[0]]}${ABC[pair[1]]} state and recovered logical qutrit are exactly unchanged.`
      : `The phase fault acts only on erased share ${fault}. The reduced ${ABC[pair[0]]}${ABC[pair[1]]} state and recovered logical qutrit are exactly unchanged.`
  };
  return {
    tag:'Outside the erasure guarantee',tone:'caution',
    text:`The decoder uses corrupted share ${fault}. This distance-two code is not guaranteed to correct an unknown single-share fault.`
  };
}

function density(psi) {
  return DIGITS.map(i=>DIGITS.map(j=>timesConjugate(psi[i],psi[j])));
}

function matrixFacts(rho) {
  if (!rho) return {trace:null,purity:null};
  let trace=0, purity=0;
  for (const i of DIGITS) {
    trace+=rho[i][i][0];
    for (const j of DIGITS) purity+=rho[i][j][0]**2+rho[i][j][1]**2;
  }
  return {trace,purity};
}

// A compact audit record for the live drawer. The matrix is the current
// numerical evaluation; `scope` states whether the accompanying channel
// identity is a theorem for every logical input or only this one example.
export function codeWorkings(state, result=inspect(prepare(state),state.kept,state.fault)) {
  codeClaim(state.kept,state.fault);
  const psi=prepare(state), ideal=density(psi), {out,pair}=result;
  const kept=state.kept, fault=state.fault;
  const unused=pair?ABC[DIGITS.find(k=>!pair.includes(k))]:'';
  const ignored=pair&&!pair.includes(ABC.indexOf(fault));
  const clean=pair&&(fault==='none'||ignored);
  const survivor=pair?ABC[pair[0]]+ABC[pair[1]]:kept;
  const erased=DIGITS.filter(k=>!kept.includes(ABC[k])).map(k=>ABC[k]).join('')||'none';
  let theorem, scope, pipeline, comparison;
  if (pair) {
    const z=fault==='none'?'':`Z${fault} ∘ `;
    theorem=`D${survivor} ∘ Tr${unused} ∘ ${z}V ${clean?'=':'≠'} id₃${clean?'':' in general'}`;
    scope=clean?'Exact channel identity for every logical density matrix':'No recovery theorem; the matrix below evaluates only this input';
    pipeline=`encode 3 → 27 · ${kept==='ABC'?'ignore':'erase'} ${unused} · decode ${survivor} → 3`;
    comparison='max |ρout − |ψ⟩⟨ψ||';
  } else if (out) {
    theorem=`ρ${kept} = I₃/3 for every logical ρ`;
    scope='Exact completely depolarizing channel for every logical density matrix';
    pipeline=`encode 3 → 27 · trace out ${ABC.replace(kept,'')} · retain ${kept} → 3`;
    comparison='max |ρout − I₃/3|';
  } else {
    theorem='No output Hilbert space remains';
    scope='No state or recovery channel exists after all three shares are erased';
    pipeline='encode 3 → 27 · trace out ABC · no output';
    comparison='not defined';
  }
  const target=pair?ideal:out?DIGITS.map(i=>DIGITS.map(j=>[i===j?1/3:0,0])):null;
  let deviation=null;
  if(out) deviation=Math.max(...out.flatMap((row,i)=>row.map((z,j)=>Math.hypot(z[0]-target[i][j][0],z[1]-target[i][j][1]))));
  return {
    logicalDimension:3, physicalDimension:27, codeDimension:3, supportSlots:9,
    survivor:survivor||'none', erased, theorem, scope, pipeline, comparison,
    matrix:out, deviation, ...matrixFacts(out), fidelity:result.fidelity, plus:result.plus
  };
}

const INK="#f3f5f8", MINT="#79edd5", SUN="#ffbf84", VIOLET="#ac9aff", GRAY="#a7bacb";
const DARK="#071019", FAINT="#395366", TONES=[MINT, SUN, VIOLET];
const degree = a => (a < 0 ? "−" : "") + Math.abs(a) + "°";

function entryText(index, out, short=false) {
  const i=Math.floor(index/3), j=index%3;
  const [a,b]=out[i][j];
  const sign = x => x<0 ? "−" : "";
  const fmt = x=>Math.abs(x).toFixed(short ? 2 : 3);
  const parts = Math.abs(a)>.0005 || Math.abs(b)<.0005 ? sign(a)+fmt(a) : "";
  const extra = Math.abs(b)<.0005 ? "" : (parts ? (b<0 ? " − " : " + ") : sign(b))+fmt(b)+"i";
  const subscript = "₀₁₂";
  return "ρ"+subscript[i]+subscript[j]+" = "+parts+extra;
}

function matrixText(out) {
  if (!out) return 'no output matrix';
  return '[ '+out.map((row,i)=>row.map((_,j)=>entryText(i*3+j,out,true).split(' = ')[1]).join('   ')).join(' ;  ')+' ]';
}

function paint(ctx, w, h, t, state, result, cell) {
  const {pair, out, words, group} = result;
  const {kept} = state;
  // Flexible layout. The top half compares supports with the actual
  // output matrix. The lower table links each logical amplitude to words.
  const small = w < 475, tiny = w < 344;
  const inset = Math.max(10, Math.min(35, w*.042));
  const usable = w-2*inset;
  const topH = h-Math.min(216, Math.max(154, h*.358));
  const split = w*.502;
  const left = split*.5, right = (w+split)*.5;
  const middle = topH*.506;
  const r = Math.min(w*.181, (topH-111)*.50);
  const node = Math.min(21, Math.max(14, r*.215));
  const tags = tiny ? 12 : small ? 13 : 15;
  const wide = w > 685;
  const focus = Math.floor(t/3)%3;
  const pulse = t/3 - Math.floor(t/3);
  const hit = [];

  function label(s,x,y,size,color=INK,align="center",face="Inter",weight=400) {
    ctx.font = weight+" "+size+"px "+face+", sans-serif";
    ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;
    ctx.fillText(s,x,y);
  }
  function stroke(a,b,col,width=1,dash=[]) {
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
    ctx.setLineDash(dash);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([]);
  }
  function circle(x,y,radius,col,width=0,begin=0,end=TURN) {
    if (radius <= 0) return;
    ctx.beginPath();ctx.arc(x,y,radius,begin,end);
    if (width) {ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();}
    else {ctx.fillStyle=col;ctx.fill();}
  }
  function glow(x,y,radius,col,amount=.22) {
    const g = ctx.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,col);g.addColorStop(1,col+"00");
    ctx.save();ctx.globalAlpha*=amount;circle(x,y,radius,g);ctx.restore();
  }
  function ray(x,y,angle,length,color,width=1.7) {
    const u=Math.cos(angle), v=-Math.sin(angle);
    const end=[x+length*u,y+length*v];
    stroke([x,y],end,color,width);
    const d=Math.min(5, length*.4);
    for (const sign of [-1,1]) stroke(end, [end[0]-d*u+sign*.65*d*v,end[1]-d*v-sign*.65*d*u],color,width);
  }

  ctx.save();
  ctx.lineCap="round";ctx.lineJoin="round";
  const headerY = Math.max(19, topH*.063);
  label("Shares", left, headerY, small ? 18:21, INK, "center", "Lora");
  label(pair ? "Decoded state" : out ? "Single share" : "No output",
        right, headerY, small ? 18:21, INK, "center", "Lora");

  // Each boundary sector is a physical register. A pulse indicates the
  // chosen joint operation, not a measurement or an independent copy.
  const centerY = middle + r*.073;
  const pos=(a,d=r)=>[left+d*Math.cos(a),centerY+d*Math.sin(a)];
  glow(left,centerY,r*1.36,pair?MINT:VIOLET,pair ? .13 : .065);
  for (let j=1;j<=4;j++) circle(left,centerY,r*j/4,FAINT+"69",1);
  circle(left,centerY,r+6,FAINT+"57",1);
  const angles=[-Math.PI/2,Math.PI/6,5*Math.PI/6];
  for (let k=0;k<3;k++) {
    const a=angles[k], selected=kept.includes(ABC[k]), used=pair?.includes(k), faulty=state.fault===ABC[k];
    const [x,y]=pos(a);
    const track=selected ? MINT : "#60778a";
    const from=a-Math.PI/3+.056, to=a+Math.PI/3-.056;
    if (selected) {
      ctx.beginPath();ctx.arc(left,centerY,r,from,to);ctx.lineTo(left,centerY);ctx.closePath();
      ctx.fillStyle=MINT+"0c";ctx.fill();
    }
    for(let j=-6;j<=6;j++) {
      const s=a+j*TURN/42;
      stroke(pos(s,r-6),pos(s,r-(j%3===0?12:9)),selected?"#649e9f":"#435669",1.25);
    }
    if (!selected) ctx.setLineDash([4,5]);
    circle(left,centerY,r,track,selected?3.2:2.1,from,to);
    ctx.setLineDash([]);
    if (used) {
      const [cx,cy]=pos(a+.52,r*.57);
      const at = q => {
        const p=1-q;
        return [p*p*x+2*p*q*cx+q*q*left, p*p*y+2*p*q*cy+q*q*centerY];
      };
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cx,cy,left,centerY);
      ctx.lineWidth=6;ctx.strokeStyle=MINT+"18";ctx.stroke();
      ctx.lineWidth=1.7;ctx.strokeStyle=MINT+"bd";ctx.stroke();
      const [px,py]=at(.12+.8*pulse);
      glow(px,py,11,MINT,.42);circle(px,py,2.55,INK);
    } else stroke([left,centerY],[x,y], FAINT, 1.25,[3,5]);
    if (selected) glow(x,y,node*2.4,MINT,.29);
    circle(x,y,node+2,DARK);
    circle(x,y,node,selected ? MINT : "#192838");
    if (!selected) circle(x,y,node,"#61758b",1.2);
    label(ABC[k],x,y+.3,node*.97,selected ? DARK : GRAY,"center","Inter",700);
    if (faulty) {
      circle(x,y,node+5,VIOLET,1.8);
      const px=x-node*.82,py=y+node*.82;
      circle(px,py,7.4,DARK);label('Z',px,py+.2,9,VIOLET,'center','Mono',700);
    }
    if (!selected) {
      // Mark an erasure without obscuring the share letter.
      const px=x+node*.81,py=y-node*.81;
      circle(px,py,7.2,DARK);
      stroke([px-3,py-3],[px+3,py+3],SUN,1.8);
      stroke([px-3,py+3],[px+3,py-3],SUN,1.8);
    }
    hit.push({x,y,k,r:Math.max(23,node+7)});
  }
  const core = Math.min(r*.32, 30);
  circle(left,centerY,core+3,DARK);
  circle(left,centerY,core,pair ? "#123f46" : "#132333");
  circle(left,centerY,core,pair ? MINT : "#536c7c",1.55);
  label("ψ", left,centerY-1,core*1.18,pair ? MINT : GRAY);
  label(kept ? (small?"Kept ":"Shares kept   ")+kept.split("").join(" + ") : "All erased",
        left, topH-19, tags, GRAY);

  // Diagonal area is probability. Off-diagonal arrows show complex
  // coherences. A positive phase turns counterclockwise on screen.
  if (out) {
    const side = Math.min(usable*.15, (topH-109)/3, 86);
    const mx=right+8, my=middle+7;
    const ring=side*.399;
    for(const j of DIGITS) {
      label(String(j),mx+(j-1)*side,my-1.5*side-9,tags,GRAY,"center","Mono");
      label(String(j),mx-1.5*side-10,my+(j-1)*side,tags,GRAY,"center","Mono");
    }
    for(const i of DIGITS) for(const j of DIGITS) {
      const q=out[i][j], length=mag(q);
      const x=mx+(j-1)*side,y=my+(i-1)*side;
      const tint=i===j ? TONES[i] : "#c5dbe9";
      const index=3*i+j;
      hit.push({x,y,r:side*.488,index});
      if (cell===index) {
        circle(x,y,ring+3.2,MINT,1.45);
        glow(x,y,ring+7,MINT,.25);
      }
      circle(x,y,ring,"#102432");
      circle(x,y,ring,i===j ? tint+"8c" : "#355266",1.15);
      if (i===j) {
        glow(x,y,ring*1.3,tint,.19*length);
        circle(x,y,ring*Math.sqrt(length),tint);
      } else {
        stroke([x-.75*ring,y],[x+.75*ring,y],"#304757");
        stroke([x,y-.75*ring],[x,y+.75*ring],"#304757");
        if (length>1e-8) {
          const angle=Math.atan2(q[1],q[0]);
          circle(x,y,1.9,tint);
          ray(x,y,angle,ring*2*length,tint,small ? 1.6 : 2);
        }
      }
    }
    if (cell!==null) {
      label(entryText(cell,out,small),right,topH-19,tiny?11:tags,MINT);
    } else {
      label(small ? "Tap a cell" : "Area = chance     Arrow = coherence",
        right,topH-19,small ? tags : 13,GRAY);
    }
  } else {
    circle(right,middle,r*.62,FAINT,1.2);
    stroke([right-r*.43,middle+r*.43],[right+r*.43,middle-r*.43],GRAY,2);
    label(small?"Restore a share":"Restore A, B or C to inspect it",right,topH-19,tags,GRAY);
  }

  // One bright term in each populated row has the highlighted digit in
  // common. The display groups terms but never samples or measures them.
  stroke([inset,topH],[w-inset,topH],"#244152");
  const tx = f => inset+f*usable;
  const headerSize = small ? 11.5 : wide ? 15 : 13;
  const yHeader = topH+20;
  const colPhase=small ? .394 : .33, colP=small ? .201 : .175;
  label(small?"In":"Input",tx(.058),yHeader,headerSize,GRAY);
  label(small?"P":"Chance",tx(colP),yHeader,headerSize,GRAY);
  label("Phase",tx(colPhase),yHeader,headerSize,GRAY);
  const groupLabel=group===null ? "ABC triples" :
    (small || w<540 ? "ABC · " : "ABC · match ")+ABC[group]+" = "+focus;
  label(groupLabel,tx(small ? .76 : .619),yHeader,headerSize,GRAY);
  if (!small) label("Magnitude",tx(.904),yHeader,headerSize,GRAY);
  const step=(h-topH-40)/3;
  for(const i of DIGITS) {
    const y=topH+34+step*(i+.5);
    const p=[state.p0,state.p1,TOTAL-state.p0-state.p1][i]/TOTAL;
    const d=[0,state.f1,state.f2][i], tone=TONES[i];
    const fs=small ? (tiny?12:13.5) : wide?18:16;
    label("|"+i+"⟩",tx(.058),y,fs+2,tone);
    label(percent(p),tx(colP),y,fs,INK,"center","Mono");
    if (!small) {
      const x=tx(.280), radius=Math.min(step*.37,usable*.027);
      circle(x,y,radius,FAINT,1.05);
      circle(x,y,1.6,tone);
      if (p) ray(x,y,d*TURN/360, radius*Math.sqrt(p),tone,1.9);
    }
    label(p ? degree(d) : "—",tx(small?colPhase:.371),y,fs,p?INK:GRAY,"center","Mono");
    if (!small) label(mag(words[i*3].amplitude).toFixed(3),tx(.904),y,fs,p ? tone : GRAY,"center","Mono");
    for(let j=0;j<3;j++) {
      const item=words[i*3+j], x=tx(small ? .595+j*.165 : .502+j*.117);
      const active=group!==null && item.digits[group]===focus;
      if (active && p>0) {
        glow(x,y,Math.min(step*.68, usable*.083),tone,.18);
        stroke([x-fs*.87,y+.75*fs],[x+fs*.87,y+.75*fs],tone,1.65);
      }
      label(item.digits.join(""),x,y,fs+.6,p ? active ? tone : INK : "#718499","center","Mono");
    }
  }
  ctx.restore();
  return hit;
}

export function registerScene(c,w,h,cam,state,result,preview=false){
  const s=new Scene(c,w,h,cam,{box:[1,1,1],pad:preview?17:38});
  const origin=[-1,-1,-1];
  for(let k=0;k<3;k++){
    const axis=ABC[k],kept=state.kept.includes(axis),faulty=state.fault===axis;
    const pos=(u,v,r)=>[0,1,2].map(j=>[r,u,v][mod(j-k)]);
    for(const i of [-1,0,1])for(const j of [-1,0,1]){
      const main=i===-1&&j===-1;
      s.line([pos(i,j,-1),pos(i,j,1)],main?(faulty?VIOLET:kept?MINT:SUN):kept?'#a4d3ff56':'#ffbf8433',main?2:1,kept?[]:[4,5]);
    }

  }

  const location=word=>word.digits.map(i=>i-1);
  // Probability is disk area. The phase hands live in the screen plane
  // so rotating the camera cannot change the phase convention.
  const words=[...result.words].sort((a,b)=>s.at(location(a))[2]-s.at(location(b))[2]);
  for(const word of words){
    const p=location(word),z=word.amplitude,r=Math.min(23,s.scale*.28)*mag(z)*Math.sqrt(3);
    if(!r)continue;
    s.point(p,TONES[word.i],r);
    const [x,y]=s.at(p),a=Math.atan2(z[1],z[0]);
    s.path([[x,y],[x+.85*r*Math.cos(a),y-.85*r*Math.sin(a)]],DARK,2);
  }
  if(!preview){
    s.label(origin,'000',INK,0,31);
    for(let k=0;k<3;k++){
      const q=origin.slice();q[k]=1;
      s.label(q,ABC[k]+' = 2'+(state.fault===ABC[k]?' · Z fault':''),state.fault===ABC[k]?VIOLET:state.kept.includes(ABC[k])?MINT:SUN,k===1?36:0,k===2?-23:22);
    }
  }
  return 'Drag to inspect the encoded state before loss. A, B and C each run from 0 to 2. Area gives probability, the hand gives phase from the right. Dashed axes are erased. Open Decoder for the surviving state.';
}

export default function mount({canvas, controls, readout, params, update, claim}) {
  let state = settings(params), result, hit=[];
  let cell = /^[0-8]$/.test(params.get("cell") ?? "") ? Number(params.get("cell")) : null;
  canvas.setAttribute("aria-keyshortcuts","A B C ArrowUp ArrowDown ArrowLeft ArrowRight Escape");
  const ranges=[
    ["p0","Chance of 0",0,TOTAL], ["p1","Chance of 1",0,TOTAL],
    ["f1","Phase of 1",-180,180], ["f2","Phase of 2",-180,180]
  ];
  readout.setAttribute("aria-live","polite");
  readout.setAttribute("aria-atomic","true");
  controls.innerHTML =
    '<div class="caption" id="q-keep">Keep these shares</div>'+
    '<div class="choices" role="group" aria-labelledby="q-keep">'+
    DIGITS.map(i=>'<button style="min-width:60px" type="button" data-k="'+i+'" aria-label="Keep share '+ABC[i]+'"></button>').join("")+
    '</div><div class="caption" style="margin-top:11px" id="q-fault">Hidden phase fault</div>'+
    '<div class="choices" role="group" aria-labelledby="q-fault">'+
    '<button type="button" data-fault="none">None</button>'+ABC.split('').map(x=>'<button type="button" data-fault="'+x+'">Z on '+x+'</button>').join('')+
    '</div>'+
    `<details id="q-partner">
      <summary>Test with a partner</summary>
      <p>In a second trial, start with the same amplitudes on matching pairs of digits. Keep one partner safe and send the other through the code. Compare the digits, then test the full state on a fresh pair.</p>
      <div role="status" aria-atomic="true">
        <p id="q-entropy"></p>
        <div id="q-scores">
          <div>Digits match <strong id="q-match"></strong></div>
          <div>Pass joint state test <strong id="q-joint"></strong></div>
        </div>
        <p id="q-explain"></p>
      </div>
      <a href="#partner-math">Derive both probabilities ↓</a>
    </details>`+
    '<div class="caption" style="margin-top:11px" id="q-input">Prepare a qutrit</div>'+
    '<div class="choices" role="group" aria-labelledby="q-input">'+
    PRESETS.map((p,i)=>'<button type="button" data-preset="'+i+'">'+p.name+'</button>').join("")+
    '</div>'+ranges.map(([key,name,min,max])=>
    '<label style="margin-top:7px" for="q-'+key+'">'+name+'<output aria-live="off" for="q-'+key+'"></output></label>'+
    '<input id="q-'+key+'" type="range" min="'+min+'" max="'+max+'" step="1">').join("")+
    '<p class="hint" id="q-rest"></p>'+
    '<details class="calculation" data-workings><summary><span>Show the channel</span><span data-work-kind>Exact code map</span></summary>'+
    '<div class="workBody" data-work-body></div></details>';

  const keepButtons = Array.from(controls.querySelectorAll("[data-k]"));
  const faultButtons = Array.from(controls.querySelectorAll("[data-fault]"));
  const presetButtons = Array.from(controls.querySelectorAll("[data-preset]"));
  const fields = ranges.map(([key])=>({
    key, input:controls.querySelector("#q-"+key),
    box:controls.querySelector('output[for="q-'+key+'"]')
  }));
  const workKind=controls.querySelector('[data-work-kind]');
  const workBody=controls.querySelector('[data-work-body]');
  const partner=controls.querySelector('#q-partner');
  partner.open=params.get('partner')==='1';
  partner.ontoggle=()=>update({partner:partner.open?1:null});
  function showPartner(corrupted) {
    const {entropy,match,fidelity}=partnerTrial(state,result);
    partner.querySelector('#q-entropy').textContent='Partner entropy · '+entropy.toFixed(3)+(entropy===1?' bit':' bits');
    partner.querySelector('#q-scores').hidden=match===null;
    if (match!==null) for (const [key,p] of [['match',match],['joint',fidelity]]) {
      const value=partner.querySelector('#q-'+key);
      value.textContent=percent(p);
      value.parentElement.style.setProperty('--score',100*p+'%');
    }
    partner.querySelector('#q-explain').textContent=match===null ?
      'The partner is safe, but there is no output to compare with it.' :
      !result.pair ? 'One share is independent of the partner. Even unrelated digits match one third of the time here.' :
      entropy===0 ? 'Only one digit is possible. A phase on that term is invisible. Choose Equal to test a superposition.' :
      corrupted ? 'Every digit still matches. The fault rotates relative phases, so the joint state can fail the test even though its entanglement is unchanged.' :
      'The decoder preserves the whole pair. Try Z on '+ABC[result.pair[0]]+'. Which score will fall?';
  }
  function refresh(save=true) {
    const {kept,fault,p0,p1}=state;
    const p2=TOTAL-p0-p1;
    result=inspect(prepare(state), kept, fault);
    const {out,pair,plus,fidelity}=result;
    const corrupted=pair&&fault!=="none"&&pair.includes(ABC.indexOf(fault));
    showPartner(corrupted);
    const status = pair ? corrupted ? "Uncorrected phase fault" : "Exact recovery" : out ? "No information" : "All shares erased";
    const unused=pair?ABC[result.group]:'';
    const description = pair ? "Decode "+ABC[pair[0]]+" and "+ABC[pair[1]]+" together. "+
        (kept==='ABC' ? "Share "+unused+" is left unused." : "Share "+unused+" is erased.")+
        (fault!=="none"?(corrupted?" The decoder includes faulty "+fault+".":" Faulty "+fault+" is outside the decoder."):"") :
        out ? "Share "+kept+" alone is maximally mixed." : "Restore any two shares to decode.";
    claim(codeClaim(kept,fault));
    if (!out) cell=null;
    const metrics = out ? "Fidelity "+fidelity.toFixed(3)+" &nbsp; · &nbsp; P(+) "+percent(plus) : "No qutrit remains to measure.";
    readout.innerHTML='<strong>'+status+'</strong><p>'+description+'</p><p>'+metrics+'</p>';
    const work=codeWorkings(state,result);
    workKind.textContent=!out?'No output system':pair&&corrupted?'Current input only':'Exact channel';
    const current=out
      ? '<div class="workFormula"><code>ρout = '+matrixText(work.matrix)+'</code></div>'+ 
        '<p class="workResult"><strong>Current output:</strong> Tr ρ = '+work.trace.toFixed(3)+
        ' · Tr ρ² = '+work.purity.toFixed(3)+' · F = '+work.fidelity.toFixed(3)+
        ' · P(+) = '+percent(work.plus)+'</p>'+ 
        '<p class="workCaveat">'+work.comparison+' = '+work.deviation.toExponential(2)+'. These displayed decimals are a numerical evaluation of the finite exact algebra.</p>'
      : '<p class="workCaveat">There is no density matrix, fidelity or measurement probability after every output register is removed.</p>';
    workBody.innerHTML=
      '<p class="workScope"><strong>Statement:</strong> '+work.scope+'.</p>'+ 
      '<div class="workValues">'+
        '<div><span>Encoding space</span><code>dim 3 code ⊂ dim 27 physical · 9 support slots</code></div>'+ 
        '<div><span>Available registers</span><code>survivor '+work.survivor+' · erased '+work.erased+'</code></div>'+ 
        '<div><span>Pipeline</span><code>'+work.pipeline+'</code></div>'+ 
        '<div><span>Channel statement</span><code>'+work.theorem+'</code></div>'+ 
      '</div>'+current+
      '<p class="workCaveat">A whole-code channel identity concerns all nine logical matrix units |i⟩⟨j|, including phase coherences. One high fidelity value for one input would not prove it.</p>';
    keepButtons.forEach((button,i)=>{
      const keptHere=kept.includes(ABC[i]);
      button.textContent=(keptHere?"✓ ":"+ ")+ABC[i];
      button.title=(keptHere?"Erase share ":"Restore share ")+ABC[i];
      button.setAttribute("aria-pressed",String(keptHere));
    });
    faultButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.fault===fault)));
    presetButtons.forEach((button,i)=>{
      button.setAttribute("aria-pressed",String(ranges.every(([key])=>state[key]===PRESETS[i][key])));
    });
    for(const {key,input,box} of fields) {
      const disabled = key==="p1" && p0===TOTAL || key==="f1" && !p1 || key==="f2" && !p2;
      if (key==="p1") input.max=Math.max(1,TOTAL-p0);
      input.value=state[key];
      input.disabled=disabled;
      input.style.opacity=disabled?".36":"1";
      input.style.cursor=disabled?"default":"";
      box.textContent=key[0]==="p" ? percent(state[key]/TOTAL) : disabled ? "—" : degree(state[key]);
      input.setAttribute("aria-valuetext",disabled&&key[0]==="f" ? "Zero amplitude" : box.textContent);
    }
    controls.querySelector("#q-rest").textContent="Outcome 2 gets the remaining "+percent(p2/TOTAL)+".";
    const numbers = out ? out.map(row=>row.map(([a,b])=>
      (Math.abs(a)<1e-10?0:a).toFixed(3)+(Math.abs(b)<1e-10?"":" "+(b<0?"minus ":"plus ")+Math.abs(b).toFixed(3)+" i")).join(", ")).join(". ") : "";
    canvas.setAttribute("aria-label", "Three-qutrit code. "+description+" Input probabilities "+
      [p0,p1,p2].map(p=>percent(p/TOTAL)).join(", ")+". "+
      (out ? "Output density matrix by rows. "+numbers+". " : "")+
      (fault==="none"?"No phase fault. ":"A hidden Z phase fault acts on share "+fault+". ")+
      "Press A, B or C to toggle shares. Use arrows to inspect matrix entries.");
    if (cell!==null) {
      const excerpt=document.createElement("span");
      excerpt.style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
      excerpt.textContent="Selected matrix entry "+entryText(cell,out);
      readout.append(excerpt);
    }
    if(save) update({...state, kept:kept || "none", cell,partner:partner.open?1:null});
  }
  function toggle(i) {
    const was = state.kept;
    state.kept=DIGITS.filter(k=>(k===i)!==was.includes(ABC[k])).map(k=>ABC[k]).join("");
    refresh();
  }
  keepButtons.forEach((button,i)=>{button.onclick=()=>toggle(i);});
  faultButtons.forEach(button=>{button.onclick=()=>{state.fault=button.dataset.fault;refresh();};});
  presetButtons.forEach((button,i)=>{
    button.onclick=()=>{for (const [key] of ranges) state[key]=PRESETS[i][key]; refresh();};
  });
  for (const {key,input} of fields) {
    input.oninput=()=>{
      state[key]=input.valueAsNumber;
      if (key==="p0") state.p1=Math.min(state.p1,TOTAL-state.p0);
      refresh();
    };
  }
  const locate=e=>{
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)*canvas.clientWidth/box.width;
    const y=(e.clientY-box.top)*canvas.clientHeight/box.height;
    return hit.find(p=>Math.hypot(x-p.x,y-p.y)<=p.r);
  };
  canvas.addEventListener("pointermove",e=>{
    const p=locate(e);
    canvas.style.cursor=p?"pointer":"";
    canvas.title=!p ? "" : p.index!==undefined && result.out ? entryText(p.index,result.out) :
      (state.kept.includes(ABC[p.k])?"Erase ":"Restore ")+ABC[p.k];
  });
  canvas.addEventListener("click",e=>{
    const p=locate(e);
    canvas.title="";
    if (p?.k!==undefined) {toggle(p.k);return;}
    cell=p && cell!==p.index && result.out ? p.index : null;
    refresh();
  });
  canvas.addEventListener("keydown",e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const share=ABC.indexOf(e.key.toUpperCase());
    if (share>=0 && !e.repeat) {e.preventDefault();toggle(share);return;}
    const steps={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
    if (e.key==="Escape") cell=null;
    else if (result.out && Object.hasOwn(steps,e.key)) {
      const [di,dj]=steps[e.key];
      cell=cell===null ? 0 : mod(Math.floor(cell/3)+di)*3+mod(cell%3+dj);
    } else return;
    e.preventDefault();
    refresh();
  });
  refresh(false);
  return {
    recordTrial(){
      if(!partner.open) return null;
      const {entropy,match,fidelity}=partnerTrial(state,result);
      const text='Partner trial with matched input digits. Reference entropy in bits = '+entropy.toFixed(6)+'. '+
        (match===null?'No output to compare.':'Digit agreement = '+match.toFixed(6)+
        '. Entanglement fidelity = '+fidelity.toFixed(6)+'. Values rounded after tracing out unused registers.');
      return {text,source:fidelitySource};
    },
    draw(ctx,w,h,time,cam) {
      if(cam)return registerScene(ctx,w,h,cam,state,result);
      hit=paint(ctx,w,h,time,state,result,cell); },
    restore(query){ state=settings(query);cell=null;partner.open=query.get('partner')==='1';refresh(); },
    reset(){ state={...INITIAL};cell=null;partner.open=false;refresh(); }
  };
}

export const lesson = `
<h2>Try losing the wrong piece</h2>
<p>Imagine giving three people, A, B and C, one piece each of a quantum message. Any two can recover the entire message together. Even with unlimited computing power, a person holding one piece alone can learn nothing about the message. Where does its information live?</p>
<ol>
<li>Open <strong>Decoder</strong>. Keep A and B. Choose <strong>Equal</strong>, then <strong>Twist</strong>. Watch the arrows in the grid and the number P(+). The three colored disks stay the same size.</li>
<li>Tap B to erase it. Switch between the two inputs again. Now even the arrows fail to distinguish them.</li>
<li>Restore C. The phases reappear. A different pair just recovered the same information.</li>
<li>Keep A and B, choose <strong>Equal</strong>, then apply <strong>Z on A</strong>. Fidelity falls to zero. Erase A and restore C so the decoder uses B and C: the faulty share is now outside the pair and recovery is exact.</li>
</ol>
<p>Each change reruns the experiment from the displayed input. Restoring a share means trying a fresh encoding under a different loss scenario.</p>

<h3>Read the input as three arrows</h3>
<p>A <strong>qutrit</strong> is a quantum system with three distinguishable basis states, written |0⟩, |1⟩ and |2⟩. The vertical line and angle bracket enclose a state label. A general pure state, denoted by the Greek letter ψ, combines the three basis states.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mrow><mo stretchy="false" form="prefix">|</mo><mi>ψ</mi><mo stretchy="false" form="postfix">⟩</mo><mo>=</mo><msub><mi>a</mi><mn>0</mn></msub><mo stretchy="false" form="postfix">|</mo></mrow><mn>0</mn><mo stretchy="false" form="postfix">⟩</mo><mo>+</mo><msub><mi>a</mi><mn>1</mn></msub><mrow><mo stretchy="false" form="prefix">|</mo><mn>1</mn><mo stretchy="false" form="postfix">⟩</mo><mo>+</mo><msub><mi>a</mi><mn>2</mn></msub><mo stretchy="false" form="postfix">|</mo></mrow><mn>2</mn><mo stretchy="false" form="postfix">⟩</mo></mrow></math>
<p>Each coefficient is a complex <strong>amplitude</strong>. Picture it as an arrow of length √p, turned counterclockwise by an angle called its phase. Squaring the length gives the chance p of that basis outcome. Probabilities sum to one. Set the chance of 0 first. The next slider splits the remaining probability between 1 and 2. An extra turn applied equally to every amplitude has no measurable effect. We take the phase of the first amplitude to be zero.</p>
<p>The <strong>density matrix</strong> in the upper right describes the qutrit available after the chosen loss and any decoding. A disk on the diagonal fills a fraction of its circle equal to the corresponding probability. An arrow off the diagonal represents a <strong>coherence</strong>, a complex number that governs interference. A vanishing coherence leaves an empty crosshair.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>ρ</mi><mrow><mi>i</mi><mi>j</mi></mrow></msub><mo>=</mo><msub><mi>a</mi><mi>i</mi></msub><mspace width="0.167em"></mspace><msubsup><mi>a</mi><mi>j</mi><mo>*</mo></msubsup></mrow></math>
<p>This formula applies to the pure input and to a perfectly recovered output. The star conjugates an amplitude, reversing its phase. Entry i, j therefore points along the difference of the two phases. Its length on the display is twice its magnitude in units of the circle radius. The largest possible coherence occurs when two outcomes each have probability one half. The factor of two lets this arrow just reach the edge.</p>
<p><strong>Try a cell.</strong> Tap a circle in the matrix to reveal its complex value. Tap again to dismiss it. With the figure focused, the arrow keys move through the grid, Escape clears the selection and A, B or C toggles that share. Watch the same entry change as you turn a phase slider.</p>

<details><summary>Predict why a phase change can take P(+) from 100% to zero</summary>
<p>The plus state is the equally weighted sum of all three basis states, with their phases aligned. P(+) asks how often a test for that state succeeds. For a pure state, add the three amplitudes before squaring.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>P</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>+</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mfrac><msup><mrow><mo stretchy="false" form="prefix">|</mo><msub><mi>a</mi><mn>0</mn></msub><mo>+</mo><msub><mi>a</mi><mn>1</mn></msub><mo>+</mo><msub><mi>a</mi><mn>2</mn></msub><mo stretchy="false" form="postfix">|</mo></mrow><mn>2</mn></msup><mn>3</mn></mfrac></mrow></math>
<p>With <strong>Equal</strong>, each arrow has length 1/√3. Together they reach √3, giving probability one. With <strong>Twist</strong>, the angles are 0°, 120° and −120°. The arrows form a closed triangle, giving probability zero. A measurement in the original basis would give each outcome one third of the time in either case. That is why an erasure code has to preserve relative phases as well as chances.</p>
</details>

<h2>Follow one amplitude into the code</h2>
<p>The input qutrit is called <strong>logical</strong> because it carries the message. Three <strong>physical</strong> qutrits store it jointly. Each string in the table is a basis label for these three shares in ABC order. For example, 120 means |1⟩ on A, |2⟩ on B and |0⟩ on C.</p>
<p>Use arithmetic modulo three, like a clock with just the digits 0, 1 and 2. A step past 2 returns to 0, while −1 means 2. For logical digit s, cycle a starting digit j through that clock. Put j in A, j + s in B and j − s in C. The encoding map V superposes all three possibilities.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>V</mi><mrow><mo stretchy="false" form="prefix">|</mo><mi>s</mi><mo stretchy="false" form="postfix">⟩</mo><mo>=</mo><mfrac><mn>1</mn><msqrt><mn>3</mn></msqrt></mfrac><munderover><mo>∑</mo><mrow><mi>j</mi><mo>=</mo><mn>0</mn></mrow><mn>2</mn></munderover><mo stretchy="false" form="postfix">|</mo></mrow><mi>j</mi><mo>,</mo><mspace width="0.167em"></mspace><mi>j</mi><mo>+</mo><mi>s</mi><mo>,</mo><mspace width="0.167em"></mspace><mi>j</mi><mo>−</mo><mi>s</mi><mo stretchy="false" form="postfix">⟩</mo></mrow></math>
<p>For s = 1, this gives 012, 120 and 201. Every triple in that row receives the same amplitude a₁/√3. The phase stays unchanged. Its magnitude is √(p₁/3), where p₁ is the input chance of 1. At the starting settings p₁ = 1/3, so the magnitude of each of these three terms is 1/3 and its individual probability is 1/9. The table shows the original encoding, including the shares you later erase.</p>
<p>All nine triples are distinct. Each input probability splits into three equal parts and their sum remains one. The three normalized, mutually perpendicular encoded basis states span a three-dimensional <strong>code subspace</strong> inside the 27-dimensional space of the three shares.</p>

<h3>Recover the message without reading the digits</h3>
<p>Suppose C is lost. For every AB label, apply the following reversible rearrangement to the two digits a and b.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>U</mi><mrow><mo stretchy="false" form="prefix">|</mo><mi>a</mi><mo>,</mo><mi>b</mi><mo stretchy="false" form="postfix">⟩</mo><mo>=</mo><mo stretchy="false" form="postfix">|</mo></mrow><mi>b</mi><mo>−</mo><mi>a</mi><mo>,</mo><mspace width="0.167em"></mspace><mo>−</mo><mi>a</mi><mo>−</mo><mi>b</mi><mo stretchy="false" form="postfix">⟩</mo></mrow></math>
<p>Substitute a = j and b = j + s. The first result is s. The second is −2j − s, which equals j − s modulo three. That is precisely the missing digit on C. The rule permutes the nine basis labels. A quantum device applies the permutation to all amplitudes together, preserving their relative phases. Reading the two digits separately would disturb a superposition.</p>
<p>The moving lights identify the pair used by the decoder. If all three survive, the device chooses AB. With AB selected, underlines group triples with the same C digit. When the header shows C = 0, look for 000, 120 and 210. Their AB parts transform together.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mn>00</mn><mo>→</mo><mn>00</mn><mo>,</mo><mspace width="1.0em"></mspace><mn>12</mn><mo>→</mo><mn>10</mn><mo>,</mo><mspace width="1.0em"></mspace><mn>21</mn><mo>→</mo><mn>20</mn></mrow></math>
<p>The second output is always zero in this group. The other two groups work identically with second outputs one and two. The highlighting is a way to read the sum. No measurement occurs.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mo stretchy="false" form="prefix">|</mo><mi>ψ</mi><mo stretchy="false" form="postfix">⟩</mo><mo>⊗</mo><mfrac><mrow><mrow><mo stretchy="false" form="prefix">|</mo><mn>00</mn><mo stretchy="false" form="postfix">⟩</mo><mo>+</mo><mo stretchy="false" form="postfix">|</mo></mrow><mn>11</mn><mo stretchy="false" form="postfix">⟩</mo><mo>+</mo><mo stretchy="false" form="prefix">|</mo><mn>22</mn><mo stretchy="false" form="postfix">⟩</mo></mrow><msqrt><mn>3</mn></msqrt></mfrac></mrow></math>
<p>This is the resulting three-system state if we include the inaccessible C in the bookkeeping. The tensor product sign ⊗ means the recovered qutrit factors out independently of the remaining pair. The pair itself is entangled. Nothing in the decoding acted on C, so losing C before the operation gives the very same recovered state. Cycling the labels gives the decoders for BC and CA. The order CA matters for the subtraction.</p>

<details><summary>Predict the decoder output for AC when the triple is 201</summary>
<p>Read C first, then A. The ordered pair is 12. The first output is 2 − 1 = 1 and the second is −1 − 2 = 0 modulo three. The output 10 identifies logical row 1 and has the unused B digit 0 as its second component.</p>
</details>

<h3>Why one share knows nothing</h3>
<p>Suppose only A survives. To obtain its state, sum over the inaccessible B and C labels. This operation, the <strong>partial trace</strong>, keeps a product of amplitudes only when the two discarded labels match. Each BC pair occurs exactly once in the table. No cross term between different triples survives.</p>
<p>In each logical row, A takes each of its three values once. For any fixed A digit the probability is therefore (p₀ + p₁ + p₂)/3 = 1/3. Underlines now show groups with that same surviving digit. The result is the <strong>maximally mixed</strong> state. I is the three-dimensional identity matrix.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msub><mi>ρ</mi><mi>A</mi></msub><mo>=</mo><mfrac><mi>I</mi><mn>3</mn></mfrac></mrow></math>
<p>Every possible input produces exactly this matrix. Every measurement on A has input-independent statistics, including P(+) = 1/3. The same holds for either other single share. With no shares left there is no output qutrit to inspect.</p>
<p>The lab compares the available state ρ with the original pure state using the squared <strong>fidelity</strong>.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>F</mi><mo>=</mo><mo stretchy="false" form="prefix">⟨</mo><mi>ψ</mi><mrow><mo stretchy="false" form="prefix">|</mo><mi>ρ</mi><mo stretchy="false" form="postfix">|</mo></mrow><mi>ψ</mi><mo stretchy="false" form="postfix">⟩</mo></mrow></math>
<p>Think of this as the chance of passing a test for the original state. A decoded pair gives one. A lone share, displayed unchanged, gives one third for every input. That one-third overlap is a baseline for a completely mixed qutrit. It gives no way to tell which message was sent.</p>

<h3>Known erasure is not an unknown error</h3>
<p>The fault buttons apply the qutrit phase operator Z to one physical share. If that share carries digit x, Z multiplies its amplitude by ω<sup>x</sup>, where ω = exp(2πi/3). This is a coherent unitary change: it preserves every basis probability while rotating relative phases.</p>
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>Z</mi><mo stretchy="false">|</mo><mi>x</mi><mo stretchy="false">⟩</mo><mo>=</mo><msup><mi>ω</mi><mi>x</mi></msup><mo stretchy="false">|</mo><mi>x</mi><mo stretchy="false">⟩</mo><mo>,</mo><mspace width="1em"/><mi>ω</mi><mo>=</mo><msup><mi>e</mi><mrow><mn>2</mn><mi>π</mi><mi>i</mi><mo>/</mo><mn>3</mn></mrow></msup><mo>.</mo></mrow></math>
<p>If faulty A is erased, every prediction made from BC is unchanged. Mathematically, a unitary acting only on a system that is later traced out cannot change the reduced state: Tr<sub>A</sub>(Z<sub>A</sub>ρZ<sub>A</sub><sup>†</sup>) = Tr<sub>A</sub>ρ. If the decoder instead uses A, the phase error can pass into the recovered logical qutrit. For the Equal input, it produces a state orthogonal to the original, so the displayed fidelity is zero.</p>
<p>This code has distance two. A distance-d quantum code can correct d − 1 erasures when their locations are known, but only ⌊(d − 1)/2⌋ arbitrary errors of unknown location. Thus this code exactly corrects one erasure, but it is not promised to correct one unknown corrupted share. The fault control runs the specified decoder; it does not model an error-syndrome measurement.</p>

<h2 id="partner-math">Can the digits agree while the state changes?</h2>
<p><a href="?lab=code&amp;partner=1&amp;kept=AB&amp;p0=150&amp;p1=150&amp;f1=0&amp;f2=0">Try the equal two-level pair</a> from <a href="../book.html#quantum/4?x=50">Book 2.4</a>. Call H digit 0 and V digit 1. Keep A and B, then apply Z on A. The first trial in the plot sends a single qutrit. <strong>Test with a partner</strong> runs a separate calculation with the same amplitudes, adding an untouched reference R. Each colored row now carries its own reference digit.</p>
<p>Write the input as |Ψ⟩ = ∑ᵢ aᵢ |i⟩<sub>R</sub>|i⟩<sub>Q</sub>, where Q enters the encoder and pᵢ = |aᵢ|². The partner’s entropy is −∑ᵢ pᵢ log₂ pᵢ bits, skipping zero weights. It measures the entanglement of this pure input. Local processing on Q leaves the partner’s own state unchanged, even if recovery fails.</p>
<p>Use fresh preparations for two tests. First, read both digits and count a success whenever they agree. Second, project the joint output ρ onto the original pair. The success probability Fₑ = ⟨Ψ|ρ|Ψ⟩ is <a href="${fidelitySource.url}">Schumacher’s entanglement fidelity</a>. This test also compares phases. It requires access to the partner and knowledge of the target state.</p>
<details><summary>Work out the 100% and 25% result</summary>
<p>In row i, the digits satisfy A = C + i modulo three. A fault on A supplies a factor ω<sup>C</sup>ω<sup>i</sup>. The first factor acts on the discarded digit and disappears on tracing it out. The second survives decoding AB. Each digit still matches its partner, but the amplitude for returning to the original pair is ∑ᵢ pᵢ ω<sup>i</sup>.</p>
<p>With equal weights on 0 and 1 this gives |(1 + ω)/2|² = (2 + 2 cos 120°)/4 = 1/4. With <strong>Equal</strong> across all three levels, 1 + ω + ω² = 0. The pair has rotated to an orthogonal state while retaining its entanglement. Switch to BC to discard the faulty share and recover the original pair.</p>
<p>Keep just one share instead. The joint output factors into the partner’s diagonal state times I/3. Matching digits then has probability ∑ᵢ pᵢ/3 = 1/3. Projecting onto the original pair gives ∑ᵢ pᵢ²/3, or 1/6 for the two equal weights. These are exact results in this code. The display evaluates the partial traces numerically.</p></details>

<p><a href="#workbench">Return to the experiment ↑</a></p>
<h2>Why this matters for holography</h2>
<p>Consider a logical operation that gives basis state |s⟩ a phase of 120° times s. One way to do it is to subtract 120° times A’s digit and add 120° times B’s digit. Their difference is s modulo three. Doing the same with BC or CA has exactly the same effect on every encoded state.</p>
<details><summary>Predict whether those operations still agree outside the code</summary>
<p>Try 001, which appears in no encoded row. The AB difference is zero and the BC difference is one. To detect that phase difference, superpose 001 with 000 and compare the outgoing relative phases. The physical operations agree only on a restricted set of states.</p>
</details>
<p>This is the useful analogy. In a suitable sector of a holographic theory, the same interior observable can have representations supported on different overlapping boundary regions. Here any two authorized pairs share a physical qutrit. The overlap prevents two independent receivers from decoding separate copies of an unknown state, as required by the <a href="https://doi.org/10.1038/299802a0">no-cloning theorem</a>.</p>
<p>The disk is a diagram of access to three registers. The example has no spacetime dynamics, gravitational equations or area law. Its exact guarantee covers one <strong>known erasure</strong>, where the receiver knows which share is missing. The phase-fault experiment shows why that guarantee must not be silently promoted to unknown-error correction.</p>
<h3>Read the original arguments</h3>
<p><a href="https://doi.org/10.1103/PhysRevLett.83.648">Cleve, Gottesman and Lo (1999)</a> introduce quantum secret sharing and the three-qutrit example. <a href="https://doi.org/10.1103/PhysRevA.55.900">Knill and Laflamme (1997)</a> give the exact conditions for quantum error correction. <a href="https://doi.org/10.1007/JHEP04(2015)163">Almheiri, Dong and Harlow (2015)</a> work through the decoder in section 3.1 and explain the connection to operator reconstruction in AdS/CFT.</p>
`;

