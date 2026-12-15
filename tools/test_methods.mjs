import {test} from 'node:test';
import assert from 'node:assert/strict';
import {methodKinds,methodLabs,claimCases} from '../site/methods.js';
import {authority as orbit} from '../site/orbits/authority.js';
import {status as collapse} from '../site/labs/collapse.js';
import {status as entanglement} from '../site/labs/entanglement.js';
import {status as reconstruction} from '../site/labs/reconstruction.js';
import {status as code} from '../site/labs/code.js';
import {status as information} from '../site/labs/information.js';

test('the methods map covers every flagship experiment with explicit claim boundaries',()=>{
  assert.deepEqual(Object.keys(methodKinds),['exact','numerical','semiclassical','toy','open']);
  assert.deepEqual(methodLabs.map(x=>x.id),['orbit','collapse','entanglement','reconstruction','code','information']);
  const allowed=new Set(Object.keys(methodKinds).filter(x=>x!=='open'));
  for(const lab of methodLabs){
    assert.ok(lab.kinds.length>0,lab.id);
    assert.ok(lab.kinds.every(x=>allowed.has(x)),lab.id);
    assert.ok(lab.title.length>5,lab.id);
    for(const text of [lab.result,lab.method,lab.assumptions,lab.limits]){
      assert.equal(typeof text,'string',lab.id);
      assert.ok(text.length>35,lab.id);
    }
    assert.ok(lab.sources.length>0,lab.id);
    for(const source of lab.sources)assert.match(source.url,/^https:\/\/doi\.org\//,lab.id);
  }
  for(const kind of allowed)assert.ok(methodLabs.some(lab=>lab.kinds.includes(kind)),kind);
});

test('the cross-lab map reuses each lab’s reviewed status instead of drifting',()=>{
  const statuses={collapse,entanglement,reconstruction,code,information};
  for(const lab of methodLabs.slice(1)){
    const status=statuses[lab.id];
    assert.equal(lab.result,status.result);
    assert.equal(lab.method,status.method);
    assert.equal(lab.assumptions,status.assumptions);
    assert.equal(lab.limits,status.limits);
    assert.deepEqual(lab.sources,[{label:status.sourceLabel,url:status.source}]);
  }
  assert.equal(methodLabs[0].result,orbit.exact);
  assert.equal(methodLabs[0].limits,orbit.limits);
  assert.deepEqual(methodLabs[0].sources,orbit.sources);
});

test('the inference clinic covers every flagship lab with one defensible answer',()=>{
  assert.deepEqual(claimCases.map(x=>x.id),methodLabs.map(x=>x.id));
  for(const item of claimCases){
    assert.ok(item.kind.length>12,item.id);
    assert.ok(item.title.length>15,item.id+' title');
    for(const key of ['observed','calculation','bridge','boundary','next']){
      assert.equal(typeof item[key],'string',item.id+' '+key);
      assert.ok(item[key].length>35,item.id+' '+key);
    }
    assert.ok(item.options.length>=3,item.id);
    assert.ok(Number.isInteger(item.correct)&&item.options[item.correct],item.id);
    for(const answer of item.options){
      assert.equal(answer.length,2,item.id);
      assert.ok(answer[0].length>25&&answer[1].length>35,item.id);
    }
  }
});
