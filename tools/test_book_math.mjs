import test from 'node:test';
import assert from 'node:assert/strict';
import chapter,{shell,doubling,address} from '../site/book/math.js';
import {readings} from '../site/first-steps.js';

const close = (x,y) => assert.ok(Math.abs(x-y)<1e-10, x+' differs from '+y);

test('The same lamp reproduces the opening readings and conserves power through each shell',()=>{
  assert.deepEqual([1,2,4].map(r=>shell(r).E), readings(2));
  for(const {control} of chapter.pages.slice(0,2)){
    for(let r=control.min;r<=control.max;r+=control.step){
      const {E,area,patch}=shell(r);
      close(E,16/(r*r));
      close(area*E,64*Math.PI);
      close(patch/area,1/8);
      close(E*patch,8*Math.PI);
      close(shell(2*r).patch,4*patch);
    }
  }
});

test('A distance doubling costs exactly two halvings of irradiance',()=>{
  for(const [i,r,E,patches] of [[0,1,16,1],[1,2,4,4],[2,4,1,16],[3,8,.25,64]]){
    assert.deepEqual(doubling(i),{radius:r,E,tiles:patches,halvings:2*i});
    close(Math.log2(E/16),-2*i);
  }
});

test('The same flash gets a nested address, with one extra bit per split',()=>{
  let previous;
  for(const bits of [0,1,2,3,4,5]){
    const {sectors,start,end,code}=address(bits);
    close(sectors*(end-start),2*Math.PI);
    const probability=(end-start)/(2*Math.PI);
    close(-sectors*probability*Math.log2(probability),bits);
    assert.ok(start<-.45 && end>-.45);
    assert.equal(code,'01010'.slice(0,bits));
    if(previous){
      assert.ok(start>=previous.start-1e-12 && end<=previous.end+1e-12);
      close((start+end)/2,previous.start+(code.endsWith('0') ? .25 : .75)*(previous.end-previous.start));
    }
    previous={start,end};
  }
});
