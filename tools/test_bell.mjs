import {test} from 'node:test';
import assert from 'node:assert/strict';
import {match,measure,pairEntropy,interfere} from '../site/bell.js';

function close(a,b){
  assert.ok(Math.abs(a-b)<2e-14, a+' != '+b);
}

// Independent Born-rule projection onto both real spinors at each detector.
// A full turn of the Bloch vector gives a half turn of the spinor.
function bases(a){
  const c=Math.cos(a*Math.PI/360),s=Math.sin(a*Math.PI/360);
  return [[c,s],[-s,c]];
}
test('Bell and lottery correlations agree with joint amplitudes and have fair marginals',()=>{
  for(let a=0;a<=180;a++)for(let b=0;b<=180;b++){
    const x=bases(a),y=bases(b);
    for(const v of [0,.4,1]){
      const p=match(a,b,v);
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        const u=x[i][0]*y[j][0],w=x[i][1]*y[j][1];
        const born=(v*(u+w)**2+(1-v)*(u*u+w*w))/2;
        close(born,(i===j?p:1-p)/2);
      }
    }
  }
});
test('opposite X results cancel only for the coherent preparation',()=>{
  for(const outcome of ['++','+−','−+','−−']){
    const q=interfere(outcome);
    close(q.bell,outcome[0]===outcome[1]?.5:0);
    close(q.lottery,.25);
  }
  assert.equal(match(90,90),1);
  assert.equal(match(90,90,0),.5);
  assert.equal(match(0,0,0),1);
  assert.equal(match(0,180),0);
});
test('simulated measurements draw the first sign independently of agreement',()=>{
  for(const x of [.15,.85])for(const y of [.1,.9]){
    const stream=[x,y];
    const draw=measure(.5,()=>stream.shift());
    assert.equal(draw[0],x<.5?'+':'−');
    assert.equal(draw[0]===draw[1],y<.5);
  }
  assert.equal(measure(1,()=>.99),'−−');
  assert.equal(measure(0,()=>0),'+−');
});
test('restoring coherence lowers pair entropy from one bit to zero',()=>{
  assert.equal(pairEntropy(0),1);
  close(pairEntropy(.5),.8112781244591328);
  assert.equal(pairEntropy(1),0);
  for(let k=1;k<=100;k++)assert.ok(pairEntropy(k/100)<pairEntropy((k-1)/100));
});
