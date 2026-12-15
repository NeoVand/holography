import test from 'node:test';
import assert from 'node:assert/strict';
import {leaves,locate} from '../site/book/catalog.js';
import {transfer,reference,compare} from '../site/book/transfer.js';
import {pairing} from '../site/book/emergence.js';
import {splitPairs} from '../site/book/blackholes.js';
import * as wedge from '../site/labs/entanglement.js';
import * as info from '../site/labs/information.js';
import * as code from '../site/labs/code.js';
import {entropy} from '../site/book/quantum.js';

function launch(id,x) {
  const ref=transfer(id,x);
  const url=new URL(ref.href,'https://example.org/holography/');
  const params=url.searchParams;
  assert.deepEqual(reference(params),ref);
  const back=new URL(ref.back,url);
  const page=locate(back.hash);
  assert.equal(page.leaf.id,id);
  assert.equal(page.value,x);
  assert.equal(back.pathname,'/holography/book.html');
  if (ref.modelChange) {
    assert.equal(id,'#dictionary/3');
    assert.equal(params.get('wave'),'ground');
    assert.equal(params.get('frames'),'1');
    assert.equal(params.get('clock'),'0');
  } else {
    const mod={code,entanglement:wedge,information:info}[ref.lab];
    assert.ok(compare(ref,params,mod).same);
  }
  return params;
}

test('All transferable book settings reopen the intended experiment and return to the same tick',()=>{
  let count=0;
  for(const {id,page,chapter} of leaves){
    const {min,max,step,initial}=page.control;
    if(!transfer(id,initial))continue;
    const destination=(page.lab||chapter.lab)[1];
    assert.equal(transfer(id,min-step),null);
    assert.equal(transfer(id,max+step),null);
    for(let x=min;x<=max;x+=step) {
      const params=launch(id,x);
      assert.equal('labs/?lab='+params.get('lab'),destination);
      count++;
    }
  }
  assert.equal(count,250);
});

test('All 101 book pairs retain their entropy after embedding in two qutrit levels',()=>{
  for(let x=0;x<=100;x++){
    const params=launch('#quantum/4',x);
    const state=code.settings(params);
    assert.deepEqual([state.p0,state.p1,state.f1,state.f2],[300-3*x,3*x,0,0]);
    assert.ok(Math.abs(code.partnerTrial(state).entropy-entropy(x/100))<1e-12);
    params.set('fault','A');
    assert.equal(compare(reference(params),params,code).same,false);
  }
});

test('The wedge lab preserves the actual endpoints and the symmetric switch',()=>{
  for(let gap=45;gap<=135;gap++){
    const params=launch('#emergence/4',gap);
    const m=wedge.intervals(wedge.parseIntervals(params));
    assert.deepEqual(m,pairing(gap));
    assert.equal(m.phase,gap===90?'tie':gap<90?'joined':'split');
    assert.ok(Math.abs(m.x-Math.cos(gap*Math.PI/360)**2)<1e-12);
    params.set('a',gap);
    const tie=wedge.intervals(wedge.parseIntervals(params));
    assert.equal(tie.phase,'tie');
    assert.equal(tie.info,0);
    assert.equal(compare(reference(params),params,wedge).same,gap===90);
    for(const dx of [-1,1]){
      params.set('a',gap+dx);
      assert.equal(wedge.intervals(wedge.parseIntervals(params)).phase,dx>0?'joined':'split');
    }
  }
});

test('The Bell-pair example and Page mean share a cut, with different states',()=>{
  for (const id of ['#blackholes/1','#blackholes/3']) for(let k=0;k<=8;k++){
    const params=launch(id,k);
    const {model,qubits,emitted}=info.readSettings(params);
    assert.deepEqual([model,qubits,emitted],['qubits',8,k]);
    const diff=splitPairs(k).length-info.pageBits(8,k);
    const ref=reference(params);
    const msg=compare(ref,params,info).text;
    if(k===0||k===8)assert.match(msg,/zero/);
    else { assert.ok(diff>0);assert.ok(msg.includes(diff.toFixed(3))); }
    params.set('qubits',10);
    assert.equal(compare(ref,params,info).same,false);
    assert.doesNotMatch(compare(ref,params,info).text,/bits lower/);
  }
});

test('The lifetime URL retains both winning saddles at one third of the area lost',()=>{
  for(let i=0;i<=30;i++){
    const params=launch('#blackholes/4',i);
    const {model,start,at}=info.readSettings(params);
    assert.equal(model,'islands');
    assert.equal(start,0);
    const result=info.islandInterval(0,at/100);
    assert.ok(Math.abs(result.last-(1-i/30))<1e-12);
    assert.ok(Math.abs(result.entropy-Math.min(2*i,30-i)/30)<1e-12);
    assert.deepEqual(result.winners,i===10?[0,1]:i<10?[0]:[1]);
    if(i===10)assert.match(compare(reference(params),params,info).text,/33.3% area lost at 45.6%/);
  }
});

test('The comparison ignores mismatched origins and unrecognized return addresses',()=>{
  for(const query of ['lab=reconstruction&lesson=dictionary/3&tick=2.4',
    'lab=information','lab=collapse&lesson=blackholes/1&tick=2',
    'lab=information&lesson=blackholes/3&tick=','lab=information&lesson=blackholes/3&tick=3.5',
    'lab=information&lesson=blackholes/1&tick=9','lab=information&lesson=https://example.org&tick=0'])
    assert.equal(reference(new URLSearchParams(query)),null);
});
