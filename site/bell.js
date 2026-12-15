import {project,polar,tau,mint,gold,white,ice,fade} from './space.js';

// Real Bloch directions in the XZ plane, measured in degrees from +Z.
// v scales the off-diagonals of rho on span{00,11}: rho = (I + vX)/2 there.
const rad=a=>a*Math.PI/180;
export function match(a,b,v=1){
  const x=rad(a), y=rad(b);
  const corr=Math.cos(x)*Math.cos(y)+v*Math.sin(x)*Math.sin(y);
  return Math.max(0,Math.min(1,(1+corr)/2));
}
export function pairEntropy(v){
  return [(1+v)/2,(1-v)/2].reduce((s,p)=>p?s-p*Math.log2(p):s,0);
}
export function measure(p,rng=Math.random){
  const a=rng()<.5?'+':'−';
  return a+(rng()<p?a:a==='+'?'−':'+');
}
// At X the 11 path picks up a minus sign for each negative detector.
export function interfere(signs){
  const sign=signs[0]===signs[1]?1:-1;
  return {sign,bell:(1+sign)**2/8,lottery:1/8+1/8};
}

const steps=[
  {
    title:'Can one detector tell the difference?',
    body:`<p>Two machines send out pairs of <strong>qubits</strong>. Each qubit is a two-level quantum system. You can ask it a yes-or-no question. Our detector calls the answers + and −.</p>
      <p>The <strong>lottery</strong> flips a fair coin and sets both qubits to 0 or both to 1. The <strong>Bell machine</strong> keeps the two possibilities together in a single quantum state. We call this entangled pair a <strong>Bell pair</strong>.</p>
      <p>Take only the first qubit, A, from each pair. Measure a few. The sphere shows which question the detector asks. Its vertical setting reads 0 as + and 1 as −.</p>`,
    challenge:{prompt:'Would a million readings of A settle which machine you have?',correct:1,
      answers:[['Yes, the percentages would separate','Small differences come from sampling. Both sources predict a fair split, even if you turn this detector.'],['No, both predict the same split','Every measurement on A alone has the same statistics for the two sources. Let’s collect the second qubit.']]}
  },
  {
    title:'Now keep both receipts',
    body:`<p>Give B its own detector. Both point up along the axis called <strong>Z</strong>. Read each pair of signs from left to right, A first. The bars now predict how often the signs <strong>match</strong>.</p>
      <p>The lottery always produces 00 or 11. The Bell state also gives only those two results here. Each sign looks random on its own, yet knowing A lets you predict B.</p>
      <details><summary>Read the Bell state</summary><math display="block"><mrow><mo>|</mo><msup><mi>Φ</mi><mo>+</mo></msup><mo>⟩</mo></mrow><mo>=</mo><mfrac><mrow><mo>|</mo><mn>00</mn><mo>⟩</mo><mo>+</mo><mo>|</mo><mn>11</mn><mo>⟩</mo></mrow><msqrt><mn>2</mn></msqrt></mfrac></math>
      <p>The brackets name a state. In this measurement each term contributes an amplitude of 1/√2 to its own result. Square its magnitude to get ½. Later, two amplitudes will feed the same result.</p></details>`,
    challenge:{prompt:'You saw 100 matches in a row. Is that evidence for the Bell machine over this lottery?',correct:0,
      answers:[['No, both guarantee a match','This test checks the correlation they share. Another direction will reveal the difference.'],['Yes, that streak is too unlikely','The lottery uses one shared coin for both digits. Two independent coins would give a very different streak.']]}
  },
  {
    title:'Change the question',
    body:`<p>Turn both detectors from Z to <strong>X</strong>, a quarter turn. Use fresh pairs. Each lottery qubit now gives either sign with equal chance, independently of its partner for each coin result.</p>
      <p>There are four equally likely lottery records. Just ++ and −− match. A Bell pair still matches every time. Take 50 pairs from each machine and compare the samples with the bars.</p>
      <details><summary>How much can a streak tell us?</summary><p>At X the lottery’s chance of ten matches in ten independent trials is (½)¹⁰ = 1/1024. A streak favors the Bell source over this specific lottery. A real experiment also has noise and other possible sources. This comparison alone is no test of Bell’s inequality.</p></details>`,
    challenge:{prompt:'At X you see +− once. Which ideal source could have sent that pair?',correct:1,
      answers:[['Either one','A Bell pair never gives different signs at these matched settings.'],['Only the lottery','One mismatch rules out the ideal Bell machine here. Next, find out what made that outcome impossible.']]}
  },
  {
    title:'Where did +− go?',
    body:`<p>Think of an <strong>amplitude</strong> as an arrow. Add the arrows for ways to reach the same result, then square the length to get its probability.</p>
      <p>At X a 0 can give either sign with amplitude 1/√2. A 1 has the same amplitudes except for a <strong>minus sign</strong> on the − result. That flips the arrow.</p>
      <math display="block"><mrow><mo>|</mo><mn>1</mn><mo>⟩</mo></mrow><mo>=</mo><mfrac><mrow><mo>|</mo><mo>+</mo><mo>⟩</mo><mo>−</mo><mo>|</mo><mo>−</mo><mo>⟩</mo></mrow><msqrt><mn>2</mn></msqrt></mfrac></math>
      <p>Follow +−. The 00 and 11 terms in the Bell state each supply an amplitude. Multiply the three factors, one for the term and one per detector. You get <strong>+1/(2√2)</strong> and <strong>−1/(2√2)</strong>. Add first, then square. The two paths cancel.</p>
      <p>The lottery already picked a term. Weight each path’s probability by its coin chance. They add to ⅛ + ⅛ = ¼. Select ++ to make the two Bell amplitudes reinforce instead.</p>`
  },
  {
    title:'Can B send a message to A?',
    body:`<p>Give the two detectors separate dials. Keep A fixed at X. Let a friend at B choose X for “yes” and Z for “no”. Watch what happens to the agreement rate.</p>
      <p>To count matches you need <strong>both records</strong>. A’s own chances stay half and half. Your friend must still send you their results over an ordinary channel.</p>
      <details><summary>Calculate any setting</summary><p>Let a and b be the angles from Z toward X on these measurement spheres. Multiply the two signs. The average product C is +1 for perfect agreement and 0 for a fair split. Therefore the chance of a match is (1 + C)/2.</p>
      <p>For the lottery, the mean sign on a 0 is cos a, and on a 1 it is −cos a. Averaging the two products gives C = cos a cos b. The Bell amplitudes add an interference term sin a sin b, giving C = cos(a − b) in this plane.</p></details>`,
    challenge:{prompt:'What does A alone see when B turns from X to Z?',correct:0,
      answers:[['Still a fair split','The change is in the relationship between records. It becomes visible once you compare them.'],['A drop in the chance of +','It is the joint agreement that drops. Count the + signs on A alone and the prediction stays ½.']]}
  },
  {
    title:'How can the whole have less entropy?',
    body:`<p>Slide from the lottery to the Bell state. The dial restores <strong>coherence</strong>, the ability of the two paths to interfere. Compare the entropy of A with the entropy of the pair AB before measurement.</p>
      <p>Entropy here counts uncertainty in the quantum state in bits. A stays at one bit. The pair goes from an equal mixture of two distinguishable states to one definite quantum state, with <strong>zero entropy</strong>. Even then, the Z measurement has two possible results.</p>
      <p>So random-looking radiation by itself tells you little about the whole. What else might carry its correlations?</p>
      <details><summary>Compute both entropies</summary><p>In the 00, 11 subspace the state matrix has ½ on both diagonals and v/2 in both off-diagonal positions. Here v is the dial from 0 to 1. The symmetric and antisymmetric combinations have weights p = (1 ± v)/2. These are the eigenvalues.</p>
      <math display="block"><mi>S</mi><mo>=</mo><mo>−</mo><munder><mo>∑</mo><mi>i</mi></munder><msub><mi>p</mi><mi>i</mi></msub><msub><mi>log</mi><mn>2</mn></msub><msub><mi>p</mi><mi>i</mi></msub></math>
      <p>Skip weights of zero. Ignoring B means summing only terms with the same B digit on both sides of the matrix. The two off-diagonal entries connect different B digits, so they disappear. A’s weights are always ½, ½.</p></details>`
  }
];

function sphere(c,x,y,r,angle,color){
  c.save();c.translate(x,y);
  const view={yaw:-.42,pitch:.25};
  const at=p=>project(p,view).map(t=>t*r);
  const point=t=>at([Math.sin(t),0,Math.cos(t)]);
  const disk=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()};
  const glow=c.createRadialGradient(0,0,0,0,0,r*1.24);
  glow.addColorStop(0,fade(color,.04));glow.addColorStop(.68,fade(color,.12));glow.addColorStop(1,fade(color,0));
  disk(0,0,1.24*r,glow);
  const surface=c.createRadialGradient(-.35*r,-.5*r,0,0,0,r);
  surface.addColorStop(0,fade(color,.19));surface.addColorStop(.78,'#08162377');surface.addColorStop(1,fade(color,.16));
  disk(0,0,r,surface);
  c.strokeStyle=fade(color,.6);c.lineWidth=1;c.stroke();
  function arc(f,stroke,width=1){
    for(const near of [false,true]){
      c.beginPath();
      for(let i=0,prev;i<=96;i++){
        const p=f(tau*i/96);
        if(prev && (p[2]>=0)===near){c.moveTo(...prev);c.lineTo(...p)}
        prev=p;
      }
      c.lineWidth=width;c.strokeStyle=fade(color,near?stroke:stroke*.28);c.stroke();
    }
  }
  for(let k=-4;k<=4;k++){
    const b=k*tau/20;
    arc(a=>at(polar(Math.cos(b),a,Math.sin(b))),k?.22:.54);
  }
  for(let k=1;k<10;k++)arc(a=>at(polar(Math.sin(a),k*tau/20,Math.cos(a))),.22);
  arc(point,.83,1.4);
  const n=rad(angle), p=point(n), m=point(n+Math.PI);
  c.beginPath();c.moveTo(...m);c.lineTo(...p);c.lineWidth=2;c.strokeStyle=color;c.stroke();
  disk(0,0,3,white);
  c.font='bold '+(r<68?14:17)+'px Inter';c.textBaseline='middle';
  for(const [tip,s] of [[p,'+'],[m,'−']]){
    c.shadowColor=color;c.shadowBlur=16;disk(tip[0],tip[1],10,color);c.shadowBlur=0;
    c.fillStyle='#071826';c.fillText(s,tip[0],tip[1]);
  }
  c.restore();
}

function mount({canvas,step,state,controls,caption,redraw}){
  const local=step===0, paths=step===3, free=step===4, entropy=step===5;
  const s=state[step]??={a:step>=3?90:0,b:step>=3?90:0,v:1,outcome:'+−'};
  let n=0,rows;
  const reset=()=>{n=0;rows=[{hits:0,a:0,last:''},{hits:0,a:0,last:''}]};
  reset();
  const slider=(key,label,max,value)=>'<label for="bell-'+key+'">'+label+'<output for="bell-'+key+'"></output></label><input id="bell-'+key+'" type="range" min="0" max="'+max+'" value="'+value+'">';
  controls.innerHTML=(free||step===2?slider('a',free?'Detector A':'Both detectors',free?180:90,s.a):'')+
    (free?slider('b','Detector B',180,s.b):'')+
    (entropy?slider('v','Coherence',100,100*s.v):'')+
    (paths?'<div>'+['+−','++','−+','−−'].map(x=>'<button data-outcome="'+x+'">'+x+'</button>').join('')+'</div>':
     entropy?'':'<div><button id="single">Measure one</button><button id="many">Measure 50</button><button id="reset">Clear</button></div>');
  const label=()=>paths?'Chance of '+s.outcome:entropy?'Entropy in bits':local?'Chance of + on A':'Chance of a match';
  const names=entropy?['A','AB']:['Bell','Lottery'];
  const pct=p=>Number((100*p).toFixed(2))+'%';
  const fmt=p=>entropy?Number(p.toFixed(3)).toString():pct(p);
  function values(){
    if(entropy)return [1,pairEntropy(s.v)];
    if(local)return [.5,.5];
    if(paths){
      const {bell,lottery}=interfere(s.outcome);
      return [bell,lottery];
    }
    return [match(s.a,s.b),match(s.a,s.b,0)];
  }
  const axis=a=>a+'°'+(a===0?' · Z':a===90?' · X':a===180?' · −Z':'');
  function sync(){
    controls.querySelectorAll('input').forEach(el=>{
      const val=el.id==='bell-v'?el.value+'%':axis(+el.value);
      el.previousElementSibling.querySelector('output').textContent=val;
      el.setAttribute('aria-valuetext',val);
    });
    controls.querySelectorAll('[data-outcome]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.outcome===s.outcome)));
    const result=values().map((p,i)=>names[i]+' '+fmt(p)).join(' · ');
    const settings='A '+axis(s.a)+(local?'':' and B '+axis(s.b));
    canvas.setAttribute('aria-label',(entropy?'':settings+'. ')+label()+'. '+result);
    if(entropy)caption.textContent='Chance of a match at X is '+pct((1+s.v)/2)+'. Adding B changes the entropy by '+Number((pairEntropy(s.v)-1).toFixed(3))+' bits.';
    else if(paths)caption.textContent=s.outcome+' from 00 and 11. '+(values()[0]?'The amplitudes add. Bell gives ½.':'The amplitudes cancel. Bell gives zero.')+' The lottery gives ¼.';
    else if(n)caption.replaceChildren(...rows.map((row,i)=>{
      const record=document.createElement('span');
      record.style.display='block';
      record.textContent=names[i]+'   '+row.last+'   ·   '+row.hits+'/'+n+(local?' plus':free?' matches, '+row.a+' plus on A':' matches');
      return record;
    }));
    else caption.textContent=(free?'A alone always gives + with probability ½. ':'')+'Bars show predictions. Measure fresh pairs from each source to see simulated results.';
    redraw();
  }
  controls.oninput=e=>{
    const k=e.target.id.slice(5);
    s[k]=Number(e.target.value)/(k==='v'?100:1);
    if(!free&&!entropy)s.b=s.a;
    reset();sync();
  };
  controls.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.outcome)s.outcome=b.dataset.outcome;
    else if(b.id==='reset')reset();
    else{
      const count=b.id==='single'?1:50;
      n+=count;
      values().forEach((p,i)=>{
        const row=rows[i];
        for(let j=0;j<count;j++){
          const r=measure(p);
          row.last=local?r[0]:r;
          row.a+=Number(r[0]==='+');
          row.hits+=Number(local?r[0]==='+':r[0]===r[1]);
        }
      });
    }
    sync();
  };
  sync();
  return (c,w,h)=>{
    const small=w<400, fs=small?12:15;
    c.textAlign='center';c.textBaseline='middle';
    const text=(t,x,y,color=white,size=fs)=>{c.fillStyle=color;c.font=size+'px Inter';c.fillText(t,x,y)};
    const gap=small?27:35, base=h-gap-12, room=base-gap-22;
    const cy=room/2+10,r=Math.min((room-56)/2,w*(local?.33:.184));
    const d=w*(local?.5:.26);
    if(paths){
      // Signed contributions, tip to tail, in units of 1/(2√2).
      const sign=interfere(s.outcome).sign;
      const u=Math.min(w*.19,room*.47), center=w/2;
      function arrow(from,to,y,col,txt){
        c.strokeStyle=col;c.lineWidth=3;c.beginPath();
        c.moveTo(from,y);c.lineTo(to,y);c.stroke();
        const dx=9*Math.sign(to-from);
        c.beginPath();c.moveTo(to-dx,y-6);c.lineTo(to,y);c.lineTo(to-dx,y+6);c.stroke();
        text(txt,(from+to)/2,y-19,col);
      }
      const a=room*.38,b=room*.69;
      c.strokeStyle=fade(ice,.42);c.lineWidth=1;c.setLineDash([3,4]);
      for(const x of [center-u,center,center+u]){
        c.beginPath();c.moveTo(x,a-6);c.lineTo(x,b+8);c.stroke();
      }
      c.setLineDash([]);
      text('Bell amplitudes for '+s.outcome,center,12,white);
      arrow(center-u,center,a,mint,'00');
      arrow(center,center+sign*u,b,sign>0?mint:gold,'11');
      text(sign>0?'Two steps forward':'Back to zero',center,room*.90,white);
    }else{
      sphere(c,d,cy,r,s.a,entropy?mint:ice);
      text('A   '+axis(s.a),d,cy-r-22,entropy?mint:ice);
      if(!local){
        sphere(c,w-d,cy,r,s.b,ice);
        text('B   '+axis(s.b),w-d,cy-r-22,ice);
      }
    }
    text(label(),w/2,base-gap-5,ice);
    const x=small?53:80, range=w-2*x-(small?9:13);
    values().forEach((p,i)=>{
      const y=base+i*gap,col=i?gold:mint;
      c.textAlign='left';text(names[i],4,y,white);
      c.textAlign='right';text(fmt(p),w-3,y,col);
      c.lineCap='round';c.lineWidth=small?6:9;
      for(const [v,ink] of [[1,'#233746'],[p,col]]){
        if(!v)continue;
        c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(x+v*range,y);c.stroke();
      }
    });
  };
}
export default {
  id:'bell', title:'Could a coin fake a Bell pair?',
  teaser:'Compare two sources that fool one detector. Find the measurement that separates them.',
  status:'Exact two-qubit predictions · Simulated trials',steps,mount,
  sources:[
    ['Bennett, Brassard & Mermin · Entangled pairs','https://doi.org/10.1103/PhysRevLett.68.557'],
    ['Tóth & Gühne · Testing entanglement with two settings','https://arxiv.org/abs/quant-ph/0405165'],
    ['Almheiri et al. · The entropy of Hawking radiation','https://arxiv.org/abs/2006.06872']
  ],
  links:[['Film I · A pair of matching coins','watch.html?part=1&lesson=72&guided=1'],['Trace out a qubit','practice.html#trace'],['Black hole information','labs/?lab=information&model=qubits']]
};
