import test from 'node:test';
import assert from 'node:assert/strict';
import quantum, {polarization, diagonalPairs, entropy} from '../site/book/quantum.js';

function near(actual, expected) {
  assert.ok(Math.abs(actual-expected)<1e-12, actual+' differs from '+expected);
}

test('Single-photon state map has unit radius and agrees with diagonal amplitude addition',()=>{
  for(const q of [0,.125,.36,.5,.98,1]){
    for(let phase=0;phase<=360;phase+=5){
      const [x,y,z] = polarization(q,phase);
      near(Math.hypot(x,y,z),1);
      near((1-z)/2,q);
      // Build the diagonal probability from two complex amplitudes independently.
      const t = phase*Math.PI/180;
      const plus = Math.hypot(Math.sqrt(1-q)+Math.sqrt(q)*Math.cos(t),Math.sqrt(q)*Math.sin(t))**2/2;
      near((1+x)/2,plus);
    }
  }
  near(polarization(.5,90)[1],1);
  near(polarization(.5,270)[1],-1);
  assert.match(quantum.pages[0].readout(60),/36%.*64%/);
  assert.match(quantum.pages[1].readout(60),/75%/);
});

test('Pair phase changes the joint record without changing either local detector',()=>{
  for(let phase=0;phase<=360;phase+=5){
    const outcomes = diagonalPairs(phase);
    const [pp,pm,mp,mm] = outcomes;
    assert.ok(outcomes.every(p=>p>=0 && p<=.5));
    near(pp+pm+mp+mm,1);
    near(pp+pm,.5);
    near(pp+mp,.5);
    near(pp+mm,Math.cos(phase*Math.PI/360)**2);
  }
  assert.deepEqual(diagonalPairs(0),[.5,0,0,.5]);
  assert.deepEqual(diagonalPairs(180),[0,.5,.5,0]);
  for(const p of diagonalPairs(90))near(p,.25);
});

test('Entropy surface agrees with the partial trace along the full H/V diameter',()=>{
  for(let tick=0;tick<=100;tick++){
    const q=tick/100, r=Math.abs(1-2*q);
    near(entropy(q),entropy((1+r)/2));
    assert.ok(entropy(q)>=0 && entropy(q)<=1);
    if(tick<50)assert.ok(entropy(q)<entropy((tick+1)/100));
  }
  near(entropy(0),0);
  near(entropy(1),0);
  near(entropy(.5),1);
  near(entropy(.25),2-.75*Math.log2(3));
  assert.match(quantum.pages[3].readout(25),/0\.811 bits/);
});
