// Check that students, the published figures and the app use the same data.
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {single,pair} from '../site/orbits/physics.js';

const tau=Math.PI/2;
const data=name=>readFileSync(new URL('../research/'+name,import.meta.url),'utf8');
function rows(name){
  // These generated CSVs contain only named numeric fields and empty cells.
  const [head,...records]=data(name).trim().split(/\r?\n/);
  const keys=head.split(',');
  return records.map(record=>{
    assert.match(record,/^[0-9eE.,+-]+$/);
    const fields=record.split(',');
    assert.equal(fields.length,keys.length);
    return Object.fromEntries(fields.map((val,i)=>[keys[i],val===''?null:Number(val)]));
  });
}
function compare(x,y,eps=2e-10){
  assert.ok(Number.isFinite(x) && Number.isFinite(y) && Math.abs(x-y)<eps, x+' vs '+y);
}
test('the 181 angle samples reproduce the four curves and reference values',()=>{
  const obs=rows('peaks.csv'),a=single(.5,.5,.12),b=pair(.5,.12);
  assert.equal(obs.length,181);
  let max=0;
  for(const [i,o] of obs.entries()){
    assert.equal(o.degree,2*i);
    compare(o.phi,o.degree*Math.PI/180);
    compare(o.centred_one,a.energy(o.phi,tau)-a.E);
    compare(o.centred_pair,b.energy(o.phi,tau)-b.E);
    compare(o.flux_one,a.flux(o.phi,tau));
    compare(o.flux_pair,b.flux(o.phi,tau));
    max=Math.max(max,Math.abs(o.centred_one-o.centred_pair));
  }
  const ref=JSON.parse(data('summary.json')).reference;
  compare(ref.A,max);
  compare(ref.B,(obs[45].flux_one-obs[135].flux_one)/2);
  compare(ref.B/ref.A,1331.30665,1e-4);
});
test('the published parameter grid agrees with the solver and contrast bound',()=>{
  const table=rows('sweep.csv');
  assert.equal(table.length,61*31);
  let n=0;
  for(const [i,o] of table.entries()){
    const r=(15+Math.floor(i/31))/100,d=(5+i%31)/100;
    assert.equal(o.r,r);assert.equal(o.d,d);
    const m=pair(r,d);
    compare(o.K,m.K);compare(o.mean_pair,m.E);
    compare(o.f2a,m.flux(tau,tau));compare(o.f2b,m.flux(3*tau,tau));
    compare(o.C2,0);
    compare(o.B,d*(2-d)*r*(1+r*r)/(3*(1-r*r)**2));
    compare(o.A,Math.abs(m.K)*r*r/(3*(1-r*r)**2*(1+r*r)));
    compare(o.ratio_bound,r*(1-r)**4/(4*(1+r*r)**2));
    compare(o.ratio,o.A/o.B);
    assert.ok(o.ratio<=o.ratio_bound+1e-12);
    if(o.oblique_K!==null){
      n++;
      compare(o.oblique_K,m.K);
      compare(o.adaptive_K,m.K);
    }
  }
  assert.equal(n,12);
});
