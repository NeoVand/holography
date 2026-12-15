import {test} from 'node:test';
import assert from 'node:assert/strict';
import {partners, decodePartner} from '../site/partners.js';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12,`${x} differs from ${y}`);

// Independent check from the eight computational amplitudes. For a pure
// three-qubit state every pair entropy is its complement's one-qubit entropy.
function single(amplitudes,mask){
  let p=0,c=0;
  for(let i=0;i<8;i++)if(!(i&mask)){
    p+=amplitudes[i]**2;
    c+=amplitudes[i]*amplitudes[i|mask];
  }
  const radius=Math.hypot(2*p-1,2*c);
  return entropy([(1-radius)/2,(1+radius)/2]);
}
const entropy=weights=>weights.reduce((s,p)=>p>0?s-p*Math.log2(p):s,0);
function marginal(amplitudes,mask){
  const weights=Array(8).fill(0);
  amplitudes.forEach((x,i)=>{weights[i&mask]+=x*x});
  return entropy(weights);
}

test('Conditional entropies from explicit traces, for every slider angle and both preparations',()=>{
  for(let angle=0;angle<=90;angle++){
    const t=angle*Math.PI/180;
    const psi=[0,Math.sin(t),1,0,Math.cos(t),0,0,0].map(v=>v/Math.sqrt(2));
    for(const coherent of [true,false]){
      const d=partners(angle,coherent);
      near(d.a,single(psi,4));
      near(d.r,single(psi,1));
      near(d.b,single(psi,2));
      const ab=coherent?single(psi,1):marginal(psi,6);
      const br=coherent?single(psi,4):marginal(psi,3);
      near(d.ab,ab);
      near(d.br,br);
      near(d.withA,ab-single(psi,4));
      near(d.withR,br-single(psi,1));
      if(coherent)near(d.withA+d.withR,0);
      else assert.ok(d.withA>=-1e-12 && d.withR>=-1e-12);
    }
  }
  near(partners(0).withA,-1);
  near(partners(90).withR,-1);
  near(partners(45).withR,0);
  near(partners(45,false).withA,0.6887218755408672);
});

test('The overlapping-register decoder can lower both entropies without copying a qubit',()=>{
  for(let angle=0;angle<=90;angle++){
    const t=angle*Math.PI/180;
    const psi=[1,0,0,0,0,0,Math.sin(t),Math.cos(t)].map(v=>v/Math.sqrt(2));
    const d=decodePartner(angle);
    near(d.r2,single(psi,1));
    near(d.withOne,single(psi,1)-single(psi,2));
    near(d.withBoth,-single(psi,4));
    if(angle)assert.ok(d.withOne<0 && d.withBoth<0);
  }
  near(decodePartner(0).withOne,0);
  near(decodePartner(90).withOne,-1);
  for(const f of [partners,decodePartner])for(const x of [-1,91,NaN,Infinity,'45'])
    assert.throws(()=>f(x),RangeError);
});
