import test from 'node:test';
import assert from 'node:assert/strict';
import lesson,{nearTime,spinPair} from '../site/masses.js';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12,`${x} differs from ${y}`);
const square=x=>x*x;

test('Path geometry and SI hold time yield a half turn across the short gap',()=>{
  assert.equal(lesson.id,'masses');
  assert.equal(lesson.steps.length,6);
  const {branches}=spinPair(1);
  near(nearTime,4.963868979473563);
  branches.forEach(({distance,phase},i)=>{
    near(distance,[1,2,2,1][i]);
    near(phase,6.67430e-11*1e-28*nearTime/(1.054571817e-34*distance*1e-4));
  });
});

test('Local offsets cancel. Direct complex determinants reproduce the pure-state concurrence',()=>{
  for(const a of [0,.73,Math.PI])for(const b of [0,.92,-1.6])for(let k=0;k<=100;k++){
    const t=k/50, {branches,delta,idealConcurrence}=spinPair(t,a,b);
    const [p,q,r,s]=branches.map(v=>v.phase);
    const dx=Math.cos(p+s)-Math.cos(q+r),dy=Math.sin(p+s)-Math.sin(q+r);
    near(idealConcurrence,Math.hypot(dx,dy)/2);
    near(delta,Math.PI*t);
    near(idealConcurrence,spinPair(t).idealConcurrence);
  }
  [0,1,2].forEach(t=>near(spinPair(t).idealConcurrence,t===1?1:0));
});

test('Projection on the fixed target with white noise respects the strict witness threshold',()=>{
  for(const noise of [0,.3,.5,2/3,.75,1])for(let k=0;k<=100;k++){
    const {branches,fidelity}=spinPair(k/50,0,0,noise);
    const relative=branches.map((v,i)=>v.phase-Math.PI*[1,.5,.5,1][i]);
    const re=relative.reduce((s,p)=>s+Math.cos(p)/4,0);
    const im=relative.reduce((s,p)=>s+Math.sin(p)/4,0);
    near(fidelity,(1-noise)*(square(re)+square(im))+noise/4);
  }
  assert.equal(spinPair(1,0,0,.5).certified,true);
  assert.equal(spinPair(1,0,0,2/3).certified,false);
  assert.equal(spinPair(1,0,0,.75).certified,false);
  assert.equal(spinPair(0).certified,false);
  assert.equal(spinPair(2).certified,false);
  for(const args of [[-1],[3],[NaN],[.4,Infinity],[.7,0,0,-.1],[0,0,0,1.01]])
    assert.throws(()=>spinPair(...args),RangeError);
});
