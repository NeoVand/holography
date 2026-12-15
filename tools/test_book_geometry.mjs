import assert from 'node:assert/strict';
import test from 'node:test';
import chapter, {boost, radial, race} from '../site/book/geometry.js';

function close(a,b,tolerance = 1e-11) {
  assert.ok(Math.abs(a-b) < tolerance, `${a} and ${b} differ`);
}

test('The flash meets the detector at three seconds and all boosts preserve light speed', () => {
  const page = chapter.pages[0];
  assert.match(page.readout(2), /1 light-second to travel/);
  assert.match(page.readout(2.9), /0\.1 light-seconds/);
  assert.match(page.readout(3), /First contact/);
  assert.match(page.readout(3.1), /0\.1 s ago/);
  for (const beta of [-.98,-.6,0,.6,.98]) {
    for (const direction of [-1,1]) {
      const event = boost(3*direction,3,beta);
      assert.ok(event.t>0);
      close(event.x,direction*event.t);
    }
  }
  for (const v of [-1,1,1.1,NaN]) assert.throws(()=>boost(1,2,v),RangeError);
});

test('Only the spacelike example reverses order along the entire velocity slider', () => {
  const {min,max,step} = chapter.pages[1].control;
  for(let v=min;v<=max;v+=step) {
    const beta = v/100;
    const event = boost(5,3,beta);
    close(event.x**2-event.t**2,16);
    close(Math.sign(event.t),Math.sign(60-v));
    const origin = boost(event.x,event.t,-beta);
    close(origin.x,5);
    close(origin.t,3);
    assert.ok(boost(5,6,beta).t>0);
  }
  close(boost(5,3,.6).x,4);
});

test('AdS ruler distances reproduce the global metric and diverge at finite coordinate time', () => {
  close(radial(0).distance,0);
  close(radial(.5).distance,Math.log(1+Math.SQRT2));
  close(radial(2/3).distance,Math.log(2+Math.sqrt(3)));
  for(const d of [1,30,45,60,75,89]) {
    const epsilon = 1e-6, x = d/90, here = radial(x);
    const left = radial(x-epsilon), right = radial(x+epsilon);
    close((right.time-left.time)/(right.rho-left.rho),1);
    close((right.distance-left.distance)/(right.rho-left.rho),1/Math.cos(here.rho),1e-6);
  }
  assert.ok(radial(1-1e-12).distance>25);
  assert.equal(radial(1).distance,Infinity);
  close(radial(1).time, Math.PI/2);
  assert.throws(()=>radial(1.01),RangeError);
});

test('Both antipodal null paths have the same arrival time despite distinct projected lengths', () => {
  assert.deepEqual(race(0).rim,[-1,0,-1]);
  assert.deepEqual(race(1).bulk,[1,0,1]);
  assert.deepEqual(race(1).rim,race(1).bulk);
  assert.deepEqual(race(.5).bulk,[0,0,0]);
  close(race(.5).rim[1],-1);
  close(race(1).time,Math.PI);
  // Independent optical lengths from the conformal metric dρ² + sin²ρ dθ².
  let prev = race(0);
  for(let i=1;i<=100;i++) {
    const next = race(i/100), dt = next.time - prev.time;
    const [x,y,z] = next.rim, [a,b] = prev.rim;
    close(x*x+y*y,1);
    close(z,next.bulk[2]);
    close(Math.abs(next.bulk[0]-prev.bulk[0])*Math.PI/2,dt);
    close(Math.atan2(a*y-b*x,a*x+b*y),dt);
    prev = next;
  }
  assert.throws(()=>race(-.01),RangeError);
});
