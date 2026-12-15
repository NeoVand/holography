import assert from 'node:assert/strict';
import test from 'node:test';
import {canSignal, cutRadius, estimate, sprinkle, volume} from '../site/diamond.js';

const close = (x,y,tol=1e-12) => assert.ok(Math.abs(x-y)<tol, `${x} vs ${y}`);

test('Integrating the permitted disks reproduces the 2+1 Minkowski volume',()=>{
  for (const duration of [2,3.4,4]) {
    const dt=duration/4000;
    let integral=0;
    for(let i=0;i<4000;i++) {
      const t=(i+.5)*dt, r=cutRadius(duration,t);
      close(r,cutRadius(duration,duration-t));
      integral+=Math.PI*r*r*dt;
    }
    close(integral,volume(duration),2e-6);
    close(volume(2*duration),8*volume(duration));
    close(estimate(40,40/volume(duration)),duration);
  }
  assert.throws(()=>volume(-1),RangeError);
  assert.throws(()=>cutRadius(2,3),RangeError);
  assert.throws(()=>estimate(-1,4),RangeError);
  assert.throws(()=>estimate(1,0),RangeError);
  assert.equal(estimate(0,1),0);
});

test('Signals respect future order with the null case included',()=>{
  const a=[-.5,0,1.5];
  for(let i=5;i<=19;i++) {
    const b=[i/10-.5,0,2.5];
    assert.ok(canSignal([0,0,0],b) && canSignal(b,[0,0,4]));
    assert.equal(canSignal(a,b),i<=10);
    assert.equal(canSignal(b,a),false);
  }
  assert.equal(canSignal([0,0,0],[3,4,5]),true);
  assert.equal(canSignal([0,0,0],[3,4,4.99]),false);
  assert.equal(canSignal(a,a),false);
});

test('The seeded sample nests as density rises and excludes the two fixed endpoints',()=>{
  assert.deepEqual(sprinkle(4,0,5),[]);
  for(let i=0;i<100;i++) {
    const duration=2+i/50;
    const full=sprinkle(duration,16,i);
    const sparse=sprinkle(duration,1,i);
    assert.deepEqual(full.slice(0,sparse.length),sparse);
    for(const p of full){
      assert.ok(canSignal([0,0,0],p) && canSignal(p,[0,0,duration]));
      assert.ok(Math.hypot(p[0],p[1]) < cutRadius(duration,p[2]));
    }
  }
  assert.throws(()=>sprinkle(4,-1,0),RangeError);
  assert.throws(()=>sprinkle(4,Infinity,0),RangeError);
});

test('Poisson count moments and uniform volume law in both half-cones',()=>{
  const trials=12000, duration=4, mu=volume(duration);
  let n=0, n2=0, early=0, inner=0, narrow=0, positive=0;
  for(let i=0;i<trials;i++){
    const points=sprinkle(duration,1,i);
    n+=points.length;
    n2+=points.length**2;
    for(const [x,y,t] of points){
      const radius=cutRadius(duration,t);
      if(t<2) early++;
      if(radius<1) narrow++;
      if(Math.hypot(x,y)<radius/2) inner++;
      if(x>0) positive++;
    }
  }
  close(n/trials,mu,.15);
  close(n2/trials-(n/trials)**2,mu,.85);
  close(early/n,.5,.005);
  close(positive/n,.5,.005);
  close(narrow/n,1/8,.005);
  close(inner/n,1/4,.005);
});
