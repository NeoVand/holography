import {test} from 'node:test';
import assert from 'node:assert/strict';
import {multiply,relativeMass} from '../site/branes.js';

const ids=[1,2,3];
const pairs=ids.flatMap(i=>ids.map(j=>[i,j]));
const basis=pair=>ids.map(i=>ids.map(j=>Number(pair?.[0]===i && pair?.[1]===j)));

test('All 81 endpoint products agree with dense matrix multiplication',()=>{
  for(const a of pairs)for(const b of pairs){
    const A=basis(a), B=basis(b);
    const result=A.map(row=>B[0].map((_,col)=>row.reduce((sum,x,k)=>sum+x*B[k][col],0)));
    assert.deepEqual(basis(multiply(a,b)),result);
  }
  assert.deepEqual(multiply([1,2],[2,3]),[1,3]);
  assert.equal(multiply([2,3],[1,2]),null);
});

test('The full grid follows tension times distance at all selectable scales and gaps',()=>{
  const b0=3.2, length0=.781;
  const m0=b0/(2*Math.PI*length0**2);
  for(const scale of [1,.5,.25])for(let n=0;n<=16;n++){
    const b=n/16;
    const positions=[-b*b0,0,b*b0];
    const tension=1/(2*Math.PI*(length0*scale)**2);
    for(const [i,j] of pairs){
      const value=relativeMass([i,j],b,scale);
      const expected=Math.abs(positions[i-1]-positions[j-1])*tension;
      assert.ok(Math.abs(value*m0-expected)<1e-13);
      assert.equal(value,relativeMass([j,i],b,scale));
      assert.equal(value===0,i===j || n===0);
    }
  }
});

test('Halving both lengths doubles the mass. Scaling the gap with alpha prime preserves it.',()=>{
  for(const pair of pairs){
    const original=relativeMass(pair,1,1);
    assert.equal(relativeMass(pair,.5,.5),2*original);
    for(const s of [.5,.25])assert.equal(relativeMass(pair,s*s,s),original);
  }
});
