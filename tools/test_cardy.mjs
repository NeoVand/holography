import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateTrial} from '../site/cardy.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12, a+' versus '+b);

test('Every trial on the log slider agrees with the unnormalized film exponent',()=>{
  const L=3.7, G=0.012;
  const c=3*L/(2*G);
  for(const R of [.5,1,2]){
    const r=R*L, mass=r*r/(8*G*L*L), E=mass*L;
    const S=2*Math.PI*r/(4*G);
    let best=Infinity, minimum;
    for(let k=-200;k<=200;k++){
      const t=2**(k/100), b=2*Math.PI*t;
      const {energy,vacuum,horizon,total}=evaluateTrial(R,t);
      close(energy,b*E/c);
      close(vacuum,(4*Math.PI**2/b)*(c/12)/c);
      close(total,energy+vacuum);
      close(horizon,S/c);
      assert.ok(total/horizon<=4.063 && total/horizon>=1-1e-14);
      if(total<best){minimum=t;best=total}
    }
    close(2*Math.PI*minimum,Math.PI*Math.sqrt(c/(3*E)));
    close(best,2*Math.PI*Math.sqrt(c*E/3)/c);
    close(best,S/c);
    assert.equal(minimum<1,E>c/12);
  }
});

test('Thermal exchange swaps the two terms at unit radius',()=>{
  for(const t of [.25,.37,1,2,4]){
    const a=evaluateTrial(1,t), b=evaluateTrial(1,1/t);
    close(a.vacuum,b.energy);
    close(a.total,b.total);
  }
});

test('Reject nonphysical radii and trial temperatures',()=>{
  for(const bad of [0,-1,NaN,Infinity,'1']){
    assert.throws(()=>evaluateTrial(1,bad),RangeError);
    assert.throws(()=>evaluateTrial(bad,1),RangeError);
  }
});
