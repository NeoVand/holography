import test from 'node:test';
import assert from 'node:assert/strict';
import {authority,methodFor} from '../site/orbits/authority.js';

test('orbit lab separates exact, numerical, teaching and excluded claims',()=>{
  assert.deepEqual(Object.keys(authority),['tag','title','exact','numerical','teaching','limits','sources']);
  for(const key of ['tag','title','exact','numerical','teaching','limits']){
    assert.equal(typeof authority[key],'string');
    assert.ok(authority[key].length>=20,key+' needs a useful explanation');
  }
  assert.match(authority.numerical,/shooting/i);
  assert.match(authority.limits,/untested/i);
  assert.equal(authority.sources.length,2);
  for(const source of authority.sources)assert.match(source.url,/^https:\/\/doi\.org\//);
});

test('each orbit view names its actual mathematical method',()=>{
  const labels=['pair','single','binary'].map(methodFor);
  assert.equal(new Set(labels).size,3);
  assert.match(labels[0],/Numerical/);
  assert.match(labels[1],/Closed-form/);
  assert.match(labels[2],/Exact/);
  assert.throws(()=>methodFor('unknown'),RangeError);
});
