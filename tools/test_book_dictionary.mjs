import test from 'node:test';
import assert from 'node:assert/strict';
import book, {correlation, inferDimension, massSquared, radialProfile} from '../site/book/dictionary.js';
import {dimensionRoots} from '../site/practice.js';

test('Two-point inference is independent of calibration and starting separation', () => {
  assert.deepEqual([1, 2, 4].map(r => correlation(r,1)), [16,4,1]);
  assert.deepEqual([1, 2, 4].map(r => correlation(r,2)), [16,1,1/16]);
  assert.equal(inferDimension(32,4), 1.5);
  for (const d of [.75,1,1.5,2,2.5,3]) {
    for (const b of [1.5,2,3]) {
      const first=9*correlation(2.25,d), second=9*correlation(b*2.25,d);
      assert.ok(Math.abs(inferDimension(first,second,b)-d) < 1e-12);
    }
  }
});

test('Each profile solves the AdS₄ radial equation to finite-difference precision', () => {
  const {min,max,step}=book.pages[2].control;
  for (let exponent=min; exponent<=max; exponent+=step) {
    for (const z of [.15,.5,.83]) {
      const h=.0001;
      const [left,y,right]=[z-h,z,z+h].map(depth=>radialProfile(depth,exponent));
      const slope=(right-left)/(2*h), curvature=(right-2*y+left)/(h*h);
      const residual=z*z*curvature - 2*z*slope - massSquared(exponent)*y;
      assert.ok(Math.abs(residual)<1e-6);
    }
    assert.equal(radialProfile(1,exponent),1);
    assert.equal(dimensionRoots(massSquared(exponent))[1][0],exponent);
  }
});

test('The same negative mass permits two distinct falloffs and detector ratios', () => {
  assert.equal(massSquared(1),-2);
  assert.equal(massSquared(2),-2);
  assert.equal(massSquared(1.5),-9/4);
  assert.equal(massSquared(3),0);
  const [slow,fast]=dimensionRoots(-2).map(([d])=>d);
  assert.equal(radialProfile(.5,slow),.5);
  assert.equal(radialProfile(.5,fast),.25);
  const {min,max,step}=book.pages[3].control;
  for(let r=min;r<=max;r+=step) {
    assert.ok(Math.abs(correlation(r,slow)/correlation(r,fast)-r*r)<1e-12);
  }
});
